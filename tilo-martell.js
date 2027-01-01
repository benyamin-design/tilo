/**
 * tilo | ماژول «برنامه / تایم‌بلاک» — نسخه v65 (Soft Matte Glass + Habits + Glow + Zero-Lag)
 * ---------------------------------------------------------------
 * - کلید داده بدون تغییر: localStorage → tilo_martell_planner
 * - تنظیمات ظاهری جداگانه: localStorage → tilo_martell_ui_prefs (سوییچ هاله رنگی ملایم)
 * - اتصال مستقیم به ماژول عادت‌ها (window.tiloHabits.open) + پنل سبک جایگزین سازگار با tilo_habits_v1
 * - رندر جراحی‌شده بدون بازسازی اضافی DOM، انیمیشن آرام تیک (220ms بدون bounce)، پس‌زمینه آرام سبز/زیتونی
 * - منطقه زمانی مرجع: Asia/Tehran | شروع هفته: شنبه | RTL فارسی | اعداد ساعت انگلیسی (0-9)
 */
(function () {
    'use strict';

    /* ==================== گارد بارگذاری تکراری ==================== */

    if (window.__TILO_LIFE_TIMEBLOCK_LOADED__) return;
    window.__TILO_LIFE_TIMEBLOCK_LOADED__ = true;

    /* ==================== ثابت‌ها ==================== */

    const STORAGE_KEY = 'tilo_martell_planner';
    const BACKUP_KEY = 'tilo_martell_planner_ai_backup';
    const CUSTOM_COLORS_KEY = 'tilo_martell_custom_colors';
    const UI_PREFS_KEY = 'tilo_martell_ui_prefs';
    const HABITS_KEY = 'tilo_habits_v1';
    const TILO_PARTS_KEY = 'sp_pro_parts';
    const TILO_NOTES_KEY = 'tilo_notes';
    const SCHEMA_VERSION = 2;

    const WEEKDAYS_FA = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
    const WEEKDAYS_SHORT_FA = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
    const WEEKDAY_KEYS = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];

    const HOUR_HEIGHT_PX = 64;
    const MIN_EVENT_HEIGHT_PX = 28;
    const WHEEL_ITEM_HEIGHT = 36;
    const WHEEL_HOURS = Array.from({ length: 24 }, (_, i) => i);
    const WHEEL_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

    const DEFAULT_START_MIN = 5 * 60;
    const DEFAULT_END_MIN = 23 * 60;
    const DEFAULT_DURATION_MIN = 60;

    const COLOR_PRESETS = [
        '#10b981', '#14b8a6', '#38bdf8', '#6366f1',
        '#f59e0b', '#f43f5e', '#a855f7', '#64748b'
    ];

    const SHIFT_CHIPS = [-60, -30, -15, 15, 30, 45, 60];

    const CATEGORIES = {
        deep: {
            id: 'deep', label: 'کار عمیق / تخصصی', short: 'عمیق', icon: '🎯',
            studyRelevant: true, defaultColor: '#10b981',
            palette: ['#10b981', '#059669', '#14b8a6', '#34d399']
        },
        general: {
            id: 'general', label: 'نیمه‌عمیق / عمومی', short: 'عمومی', icon: '📘',
            studyRelevant: true, defaultColor: '#38bdf8',
            palette: ['#38bdf8', '#6366f1', '#60a5fa', '#818cf8']
        },
        recovery: {
            id: 'recovery', label: 'ریکاوری و استراحت', short: 'استراحت', icon: '☕',
            studyRelevant: false, defaultColor: '#64748b',
            palette: ['#64748b']
        },
        growth: {
            id: 'growth', label: 'رشد فردی', short: 'رشد فردی', icon: '🌱',
            studyRelevant: true, defaultColor: '#f59e0b',
            palette: ['#f59e0b', '#eab308', '#d97706']
        },
        health: {
            id: 'health', label: 'ورزش و سلامت', short: 'سلامت', icon: '💪',
            studyRelevant: false, defaultColor: '#f43f5e',
            palette: ['#f43f5e', '#fb7185', '#ec4899']
        }
    };

    const TOOLS = [
        { id: 'habits', icon: '🌿', label: 'عادت‌ها و کارهای روزانه', sub: 'پیگیری عادت‌ها و تودوی جدا از زمان‌بندی' },
        { id: 'paste', icon: '📋', label: 'پیست برنامه از متن', sub: 'چسباندن برنامه متنی با پیش‌نمایش' },
        { id: 'copy', icon: '📅', label: 'کپی روز به روز دیگر', sub: 'افزودن یا جایگزینی در مقصد' },
        { id: 'shift', icon: '⏱', label: 'تأخیر / جلو انداختن', sub: 'جابه‌جایی گروهی بلاک‌های زمان‌دار روز' },
        { id: 'energy', icon: '⚡', label: 'تعادل انرژی و تایمر', sub: 'ترکیب روز و ارسال به تایمر مطالعه' },
        { id: 'review', icon: '🌙', label: 'بازبینی شب', sub: 'یادداشت جمع‌بندی و انتقال مانده‌ها' },
        { id: 'share', icon: '📤', label: 'اشتراک‌گذاری برنامه', sub: 'تصویر رنگی PNG یا کپی متن' },
        { id: 'notify', icon: '🔔', label: 'یادآور و نوتیف', sub: 'تنظیم اعلان ثابت، هشدار شروع و تقویم گوشی', requiresNotify: true },
        { id: 'backup', icon: '🗂', label: 'سطل بازیابی و پشتیبان', sub: 'بازگردانی حذف‌شده‌ها و فایل JSON' }
    ];

    /* ==================== ابزارهای رنگ ==================== */

    function hexToRgb(hex) {
        const clean = String(hex || '#10b981').replace('#', '').trim();
        let r = 16, g = 185, b = 129;
        if (clean.length === 3) {
            r = parseInt(clean[0] + clean[0], 16);
            g = parseInt(clean[1] + clean[1], 16);
            b = parseInt(clean[2] + clean[2], 16);
        } else if (clean.length >= 6) {
            r = parseInt(clean.slice(0, 2), 16);
            g = parseInt(clean.slice(2, 4), 16);
            b = parseInt(clean.slice(4, 6), 16);
        }
        if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return { r: 16, g: 185, b: 129 };
        return { r, g, b };
    }

    function hexToRgba(hex, alpha) {
        const { r, g, b } = hexToRgb(hex);
        return `rgba(${r}, ${g}, ${b}, ${alpha === undefined ? 0.14 : alpha})`;
    }

    function isValidHex(color) {
        return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(String(color || '').trim());
    }

    function normalizeHex6(color) {
        const c = String(color || '').trim();
        if (/^#[0-9a-fA-F]{6}$/.test(c)) return c.toLowerCase();
        if (/^#[0-9a-fA-F]{3}$/.test(c)) {
            return ('#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]).toLowerCase();
        }
        return '#10b981';
    }

    function getContrastText(hex) {
        const { r, g, b } = hexToRgb(normalizeHex6(hex));
        const toLin = v => {
            const c = v / 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        };
        const lum = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
        return lum > 0.44 ? '#0c1511' : '#ffffff';
    }

    function mixWithDarkOrLight(hex, isDay) {
        const { r, g, b } = hexToRgb(normalizeHex6(hex));
        if (isDay) {
            return `rgb(${Math.round(r * 0.54)}, ${Math.round(g * 0.54)}, ${Math.round(b * 0.54)})`;
        }
        return `rgb(${Math.round(r + (255 - r) * 0.38)}, ${Math.round(g + (255 - g) * 0.38)}, ${Math.round(b + (255 - b) * 0.38)})`;
    }

    function darkenHex(hex, ratio) {
        const { r, g, b } = hexToRgb(normalizeHex6(hex));
        const f = Math.max(0, Math.min(1, ratio));
        return `rgb(${Math.round(r * f)}, ${Math.round(g * f)}, ${Math.round(b * f)})`;
    }

    /* ==================== ابزارهای متن، رقم و HTML ==================== */

    function toEnDigits(str) {
        return String(str ?? '')
            .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
            .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    }

    function pad2(n) {
        return String(Math.max(0, Math.floor(Number(n) || 0))).padStart(2, '0');
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function isLightTheme() {
        try { return document.body.classList.contains('tilo-theme-day'); } catch (_) { return false; }
    }

    /* ==================== تاریخ و ساعت (Asia/Tehran) ==================== */

    function getTehranTodayISO() {
        try {
            return toEnDigits(new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit'
            }).format(new Date()));
        } catch (_) {
            const d = new Date();
            return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
        }
    }

    function getTehranNowMinutes() {
        try {
            const parts = new Intl.DateTimeFormat('en-GB', {
                timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', hour12: false
            }).formatToParts(new Date());
            const h = Number(parts.find(p => p.type === 'hour')?.value || 0);
            const m = Number(parts.find(p => p.type === 'minute')?.value || 0);
            return h * 60 + m;
        } catch (_) {
            const d = new Date();
            return d.getHours() * 60 + d.getMinutes();
        }
    }

    function parseISOToUTCNoon(iso) {
        const [y, m, d] = String(iso || getTehranTodayISO()).split('-').map(Number);
        return new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
    }

    function addDaysISO(iso, deltaDays) {
        const dt = parseISOToUTCNoon(iso);
        dt.setUTCDate(dt.getUTCDate() + deltaDays);
        return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
    }

    function getSaturdayOfWeekISO(iso) {
        const dt = parseISOToUTCNoon(iso);
        const jsDay = dt.getUTCDay();
        return addDaysISO(iso, -((jsDay + 1) % 7));
    }

    const persianDateCache = {};
    function getPersianDateInfo(iso) {
        if (persianDateCache[iso]) return persianDateCache[iso];
        try {
            const dt = parseISOToUTCNoon(iso);
            const weekday = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', weekday: 'long' }).format(dt);
            const dayNum = toEnDigits(new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', day: 'numeric' }).format(dt));
            const monthName = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', month: 'long' }).format(dt);
            const fullDate = toEnDigits(new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', year: 'numeric', month: 'long', day: 'numeric' }).format(dt));
            const info = { weekday, dayNum, monthName, fullDate, shortDate: `${dayNum} ${monthName}` };
            persianDateCache[iso] = info;
            return info;
        } catch (_) {
            return { weekday: 'روز', dayNum: '', monthName: '', fullDate: iso, shortDate: iso };
        }
    }

    const jalaliPartsCache = {};
    function getJalaliParts(iso) {
        if (jalaliPartsCache[iso]) return jalaliPartsCache[iso];
        try {
            const dt = parseISOToUTCNoon(iso);
            const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
                timeZone: 'Asia/Tehran', year: 'numeric', month: 'numeric', day: 'numeric'
            }).formatToParts(dt);
            const num = t => Number((parts.find(p => p.type === t) || {}).value || 0);
            const res = { year: num('year'), month: num('month'), day: num('day') };
            jalaliPartsCache[iso] = res;
            return res;
        } catch (_) {
            return null;
        }
    }

    function getJalaliMonthBounds(iso) {
        const parts = getJalaliParts(iso);
        if (!parts) return null;
        let first = iso;
        for (let i = 0; i < 32; i++) {
            const prev = addDaysISO(first, -1);
            const p = getJalaliParts(prev);
            if (!p || p.month !== parts.month || p.year !== parts.year) break;
            first = prev;
        }
        let last = iso;
        for (let i = 0; i < 32; i++) {
            const next = addDaysISO(last, 1);
            const p = getJalaliParts(next);
            if (!p || p.month !== parts.month || p.year !== parts.year) break;
            last = next;
        }
        return { first, last, year: parts.year, month: parts.month };
    }

    function getJalaliMonthTitle(iso) {
        try {
            const dt = parseISOToUTCNoon(iso);
            const monthName = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: 'Asia/Tehran', month: 'long' }).format(dt);
            const jp = getJalaliParts(iso);
            return toEnDigits(`${monthName} ${jp ? jp.year : ''}`.trim());
        } catch (_) {
            return getPersianDateInfo(iso).monthName;
        }
    }

    function minutesToHHMM(mins) {
        if (mins === null || mins === undefined || Number.isNaN(Number(mins))) return '';
        const clamped = Math.max(0, Math.min(1440, Math.round(Number(mins))));
        return `${pad2(Math.floor(clamped / 60))}:${pad2(clamped % 60)}`;
    }

    function minutesToWheelParts(mins) {
        const clamped = Math.max(0, Math.min(1439, Math.round(Number(mins) || 0)));
        const h = Math.min(23, Math.floor(clamped / 60));
        const m = Math.min(55, Math.round((clamped % 60) / 5) * 5);
        return { h, m };
    }

    function parseTextTimeToMinutes(input) {
        const raw = toEnDigits(String(input || '')).trim().replace(/[٫.,،]/g, ':');
        if (!raw) return null;
        let h = null, m = 0;
        if (/^\d{1,2}:\d{2}$/.test(raw)) {
            const parts = raw.split(':');
            h = parseInt(parts[0], 10);
            m = parseInt(parts[1], 10);
        } else if (/^\d{1,2}$/.test(raw)) {
            h = parseInt(raw, 10);
            m = 0;
        } else {
            return null;
        }
        if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 24 || m < 0 || m > 59) return null;
        if (h === 24 && m > 0) return null;
        return Math.min(1440, h * 60 + m);
    }

    function fmtDurShort(mins) {
        const m = Math.max(0, Math.round(Number(mins) || 0));
        if (m === 0) return '0m';
        const h = Math.floor(m / 60);
        const rem = m % 60;
        if (h > 0 && rem > 0) return `${h}h ${rem}m`;
        if (h > 0) return `${h}h`;
        return `${rem}m`;
    }

    function fmtDurFa(mins) {
        const m = Math.max(0, Math.round(Number(mins) || 0));
        if (m === 0) return '0 دقیقه';
        const h = Math.floor(m / 60);
        const rem = m % 60;
        if (h > 0 && rem > 0) return `${h} ساعت و ${rem} دقیقه`;
        if (h > 0) return `${h} ساعت`;
        return `${rem} دقیقه`;
    }

    function generateId(prefix) {
        return `${prefix || 'blk'}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    }

    /* ==================== پل اتصال به ماژول یادآور / نوتیف (tilo-notify.js) ==================== */

    function hasNotifyBridge() {
        try {
            if (window.TiloNotify && typeof window.TiloNotify.open === 'function') return true;
            if (window.tiloNotify && typeof window.tiloNotify.open === 'function') return true;
            if (document.getElementById('tnf-open-btn')) return true;
        } catch (_) {}
        return false;
    }

    function openNotifyBridge() {
        try {
            if (window.TiloNotify && typeof window.TiloNotify.open === 'function') { window.TiloNotify.open(); return true; }
            if (window.tiloNotify && typeof window.tiloNotify.open === 'function') { window.tiloNotify.open(); return true; }
            const btn = document.getElementById('tnf-open-btn');
            if (btn) { btn.click(); return true; }
        } catch (err) {
            console.warn('tilo-martell: openNotifyBridge failed', err);
        }
        showToast('ماژول نوتیف روی این صفحه فعال نیست');
        return false;
    }

    /* ==================== تنظیمات ظاهر (جدا از tilo_martell_planner) ==================== */

    function loadUiPrefs() {
        try {
            const raw = localStorage.getItem(UI_PREFS_KEY);
            const parsed = raw ? JSON.parse(raw) : {};
            return {
                blockGlow: parsed.blockGlow !== false
            };
        } catch (_) {
            return { blockGlow: true };
        }
    }

    function saveUiPrefs(prefs) {
        try { localStorage.setItem(UI_PREFS_KEY, JSON.stringify(prefs)); } catch (_) {}
    }

    function applyGlowStateToRoot() {
        const root = document.getElementById('tltb-root');
        if (root) root.setAttribute('data-glow', ui.prefs.blockGlow ? '1' : '0');
    }

    /* ==================== پل ماژول عادت‌ها (tilo-habits.js) + پنل سبک جایگزین ==================== */

    function hasExternalHabits() {
        try {
            return Boolean(window.tiloHabits && typeof window.tiloHabits.open === 'function');
        } catch (_) {
            return false;
        }
    }

    function loadFallbackHabitsStore() {
        try {
            const raw = localStorage.getItem(HABITS_KEY);
            const parsed = raw ? JSON.parse(raw) : {};
            const obj = (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
            return {
                ...obj,
                version: Number(obj.version) || 2,
                updatedAt: Number(obj.updatedAt) || Date.now(),
                habits: Array.isArray(obj.habits) ? obj.habits : [],
                dailies: Array.isArray(obj.dailies) ? obj.dailies : [],
                todos: Array.isArray(obj.todos) ? obj.todos : []
            };
        } catch (_) {
            return { version: 2, updatedAt: Date.now(), habits: [], dailies: [], todos: [] };
        }
    }

    function saveFallbackHabitsStore(store) {
        try {
            store.updatedAt = Date.now();
            const serialized = JSON.stringify(store);
            localStorage.setItem(HABITS_KEY, serialized);
            try { window.dispatchEvent(new StorageEvent('storage', { key: HABITS_KEY, newValue: serialized })); } catch (_) {}
        } catch (_) {}
    }

    function isFallbackHabitDoneToday(h, todayISO) {
        if (!h) return false;
        if (h.logs && h.logs[todayISO] && h.logs[todayISO].status && h.logs[todayISO].status !== 'skip') return true;
        if (h.doneDates && h.doneDates[todayISO]) return true;
        if (h.lastDate === todayISO && Number(h.countToday) > 0) return true;
        return false;
    }

    function toggleFallbackHabit(habitId) {
        const todayISO = getTehranTodayISO();
        const store = loadFallbackHabitsStore();
        const item = store.habits.find(h => h && String(h.id) === String(habitId));
        if (!item) return;
        item.logs = (item.logs && typeof item.logs === 'object') ? item.logs : {};
        item.doneDates = (item.doneDates && typeof item.doneDates === 'object') ? item.doneDates : {};
        const wasDone = isFallbackHabitDoneToday(item, todayISO);
        if (wasDone) {
            delete item.logs[todayISO];
            delete item.doneDates[todayISO];
            if (item.lastDate === todayISO) item.countToday = 0;
        } else {
            item.logs[todayISO] = { status: 'full', note: '', reason: '', at: Date.now() };
            item.doneDates[todayISO] = true;
            item.lastDate = todayISO;
            item.countToday = Math.max(1, Number(item.countToday) || 0);
            try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {}
        }
        saveFallbackHabitsStore(store);
    }

    function addFallbackHabitOrTodo(title, kind) {
        const clean = String(title || '').trim();
        if (!clean) return false;
        const todayISO = getTehranTodayISO();
        const store = loadFallbackHabitsStore();
        if (kind === 'todo') {
            store.todos.unshift({
                id: generateId('td'),
                title: clean,
                dueDate: todayISO,
                done: false,
                doneAt: null,
                createdAt: Date.now()
            });
        } else {
            store.habits.unshift({
                id: generateId('hb'),
                title: clean,
                note: '',
                identity: '',
                category: 'routine',
                icon: '🌱',
                cueTime: '',
                days: [0, 1, 2, 3, 4, 5, 6],
                durationMins: 0,
                status: 'active',
                startDate: todayISO,
                logs: {},
                doneDates: {},
                createdAt: Date.now()
            });
        }
        saveFallbackHabitsStore(store);
        showToast(kind === 'todo' ? 'تودوی روزانه اضافه شد ✓' : 'عادت جدید اضافه شد ✓');
        return true;
    }

    function toggleFallbackTodo(todoId) {
        const store = loadFallbackHabitsStore();
        const item = store.todos.find(t => t && String(t.id) === String(todoId));
        if (!item) return;
        item.done = !item.done;
        item.doneAt = item.done ? Date.now() : null;
        if (item.done) {
            try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {}
        }
        saveFallbackHabitsStore(store);
    }

    function deleteFallbackHabitItem(kind, itemId) {
        const store = loadFallbackHabitsStore();
        if (kind === 'todo') store.todos = store.todos.filter(t => t && String(t.id) !== String(itemId));
        else store.habits = store.habits.filter(h => h && String(h.id) !== String(itemId));
        saveFallbackHabitsStore(store);
        showToast('حذف شد');
    }

    function openHabitsPanel() {
        ui.drawerOpen = false;
        render('drawer');
        if (hasExternalHabits()) {
            try {
                window.tiloHabits.open('habits');
                return;
            } catch (err) {
                console.warn('tilo-martell: tiloHabits.open failed, using fallback panel', err);
            }
        }
        ui.sheet = 'habits';
        render('sheet');
    }

    /* ==================== قفل اسکرول صفحه (فقط هنگام باز بودن پنل) ==================== */

    const scrollLock = { locked: false, y: 0, mainTop: 0, prev: null };

    function lockPageScroll() {
        if (scrollLock.locked) return;
        scrollLock.locked = true;
        scrollLock.y = window.scrollY || window.pageYOffset || 0;
        const mainEl = document.querySelector('main');
        scrollLock.mainTop = mainEl ? mainEl.scrollTop : 0;
        const bs = document.body.style;
        scrollLock.prev = { position: bs.position, top: bs.top, left: bs.left, right: bs.right, width: bs.width, overflow: bs.overflow };
        bs.position = 'fixed';
        bs.top = `-${scrollLock.y}px`;
        bs.left = '0';
        bs.right = '0';
        bs.width = '100%';
        bs.overflow = 'hidden';
    }

    function unlockPageScroll() {
        if (!scrollLock.locked) return;
        scrollLock.locked = false;
        const bs = document.body.style;
        const p = scrollLock.prev || {};
        bs.position = p.position || '';
        bs.top = p.top || '';
        bs.left = p.left || '';
        bs.right = p.right || '';
        bs.width = p.width || '';
        bs.overflow = p.overflow || '';
        try { window.scrollTo({ top: scrollLock.y, left: 0, behavior: 'instant' }); }
        catch (_) { window.scrollTo(0, scrollLock.y); }
        const mainEl = document.querySelector('main');
        if (mainEl) mainEl.scrollTop = scrollLock.mainTop;
    }

    /* ==================== داده: نرمال‌سازی، ذخیره، پشتیبان ==================== */

    function loadCustomColors() {
        try {
            const raw = localStorage.getItem(CUSTOM_COLORS_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(arr)) return [];
            const presetSet = new Set(COLOR_PRESETS.map(c => c.toLowerCase()));
            return arr.filter(isValidHex).map(normalizeHex6)
                .filter((c, i, a) => !presetSet.has(c) && a.indexOf(c) === i).slice(0, 10);
        } catch (_) { return []; }
    }

    function rememberCustomColor(hex) {
        if (!isValidHex(hex)) return;
        const norm = normalizeHex6(hex);
        if (COLOR_PRESETS.map(c => c.toLowerCase()).includes(norm)) return;
        ui.customColors = [norm, ...ui.customColors.filter(c => c !== norm)].slice(0, 10);
        try { localStorage.setItem(CUSTOM_COLORS_KEY, JSON.stringify(ui.customColors)); } catch (_) {}
    }

    function normalizeBlock(raw, index) {
        const catKey = CATEGORIES[raw?.category] ? raw.category : 'deep';
        const catObj = CATEGORIES[catKey];
        let start = raw?.start !== null && raw?.start !== undefined && raw?.start !== '' ? Number(raw.start) : null;
        let end = raw?.end !== null && raw?.end !== undefined && raw?.end !== '' ? Number(raw.end) : null;

        if (start !== null && (Number.isNaN(start) || start < 0 || start > 1440)) start = null;
        if (end !== null && (Number.isNaN(end) || end < 0 || end > 1440)) end = null;
        if (start !== null && end !== null && end <= start) end = Math.min(1440, start + 30);
        if (start === null || end === null) { start = null; end = null; }

        const color = isValidHex(raw?.color) ? normalizeHex6(raw.color) : catObj.palette[(index || 0) % catObj.palette.length];
        const dom = Boolean(raw?.domino || raw?.isDomino);

        return {
            ...(raw && typeof raw === 'object' ? raw : {}),
            id: String(raw?.id || generateId('blk')),
            date: /^\d{4}-\d{2}-\d{2}$/.test(String(raw?.date || '')) ? raw.date : getTehranTodayISO(),
            title: String(raw?.title || 'بدون عنوان').trim(),
            note: String(raw?.note || '').trim(),
            category: catKey,
            color,
            start,
            end,
            done: Boolean(raw?.done),
            domino: dom,
            isDomino: dom
        };
    }

    function enforceSingleDominoPerDay(blocks, preferredDominoId) {
        const seenDates = new Set();
        if (preferredDominoId) {
            const target = blocks.find(b => b.id === preferredDominoId && (b.domino || b.isDomino));
            if (target) {
                seenDates.add(target.date);
                blocks.forEach(b => {
                    if (b.date === target.date && b.id !== target.id) { b.domino = false; b.isDomino = false; }
                });
            }
        }
        blocks.forEach(b => {
            if (!b.domino && !b.isDomino) return;
            if (seenDates.has(b.date)) { b.domino = false; b.isDomino = false; }
            else { b.domino = true; b.isDomino = true; seenDates.add(b.date); }
        });
        return blocks;
    }

    function normalizeStore(raw) {
        let parsed = raw;
        if (typeof raw === 'string') {
            try { parsed = JSON.parse(raw); } catch (_) { parsed = null; }
        }
        if (Array.isArray(parsed)) parsed = { blocks: parsed };
        if (!parsed || typeof parsed !== 'object') parsed = {};

        const blocks = Array.isArray(parsed.blocks)
            ? enforceSingleDominoPerDay(parsed.blocks.map((b, i) => normalizeBlock(b, i)))
            : [];
        const trash = Array.isArray(parsed.trash) ? parsed.trash.map((b, i) => normalizeBlock(b, i)) : [];
        const finalized = parsed.finalized && typeof parsed.finalized === 'object' && !Array.isArray(parsed.finalized) ? parsed.finalized : {};

        return { version: SCHEMA_VERSION, updatedAt: Number(parsed.updatedAt) || Date.now(), blocks, trash, finalized };
    }

    function loadStore() {
        try { return normalizeStore(localStorage.getItem(STORAGE_KEY)); }
        catch (_) { return normalizeStore(null); }
    }

    function createAutoBackup() {
        try {
            const current = localStorage.getItem(STORAGE_KEY);
            if (current) localStorage.setItem(BACKUP_KEY, current);
        } catch (_) {}
    }

    let isSavingSelf = false;
    let plannedDatesCache = { stamp: -1, set: new Set() };

    function getPlannedDatesSet() {
        const stamp = Number(ui.store && ui.store.updatedAt) || 0;
        if (plannedDatesCache.stamp === stamp) return plannedDatesCache.set;
        const set = new Set();
        const blocks = (ui.store && Array.isArray(ui.store.blocks)) ? ui.store.blocks : [];
        for (let i = 0; i < blocks.length; i++) {
            if (blocks[i] && blocks[i].date) set.add(blocks[i].date);
        }
        plannedDatesCache = { stamp, set };
        return set;
    }

    function saveStore(store, options) {
        try {
            if (options && options.backup) createAutoBackup();
            const normalized = normalizeStore(store);
            normalized.updatedAt = Date.now();
            const serialized = JSON.stringify(normalized);
            localStorage.setItem(STORAGE_KEY, serialized);
            plannedDatesCache.stamp = -1;
            isSavingSelf = true;
            try {
                window.dispatchEvent(new CustomEvent('tilo:planner-updated', { detail: normalized }));
                window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: serialized }));
            } catch (_) {}
            isSavingSelf = false;
            return normalized;
        } catch (err) {
            isSavingSelf = false;
            console.warn('tilo-martell: saveStore failed', err);
            return store;
        }
    }

    /* ==================== پل یادداشت‌ها (بازبینی شب) ==================== */

    function saveNightReviewToNotes(dateISO, noteText, doneCount, totalCount) {
        const info = getPersianDateInfo(dateISO);
        const title = `بازبینی شب — ${info.weekday} ${info.shortDate}`;
        const cleanText = String(noteText || '').trim();
        const body = cleanText || `جمع‌بندی روز: ${doneCount} از ${totalCount} تایم‌بلاک انجام شد.`;
        const noteId = `night_review_${dateISO}`;
        const nowTs = Date.now();

        const notePayload = {
            id: noteId, source: 'tilo_martell_review', date: dateISO, dateStr: info.fullDate,
            title, text: body, content: body, note: body, updatedAt: nowTs, createdAt: nowTs
        };

        try {
            if (window.tiloNotes && typeof window.tiloNotes.upsert === 'function') window.tiloNotes.upsert(notePayload);
            else if (window.tiloNotes && typeof window.tiloNotes.add === 'function') window.tiloNotes.add(notePayload);
            else if (window.TiloNotes && typeof window.TiloNotes.add === 'function') window.TiloNotes.add(notePayload);
        } catch (_) {}

        try {
            const existingRaw = localStorage.getItem(TILO_NOTES_KEY);
            let notesArr = [];
            if (existingRaw) {
                const parsed = JSON.parse(existingRaw);
                if (Array.isArray(parsed)) notesArr = parsed;
            }
            const idx = notesArr.findIndex(n => n && (n.id === noteId || n.title === title));
            if (idx !== -1) notesArr[idx] = { ...notesArr[idx], ...notePayload, createdAt: notesArr[idx].createdAt || nowTs };
            else notesArr.unshift(notePayload);
            const serialized = JSON.stringify(notesArr);
            localStorage.setItem(TILO_NOTES_KEY, serialized);

            if (window.TiloPlus && window.TiloPlus.vueState && Array.isArray(window.TiloPlus.vueState.notes)) {
                const vIdx = window.TiloPlus.vueState.notes.findIndex(n => n && (n.id === noteId || n.title === title));
                if (vIdx !== -1) window.TiloPlus.vueState.notes[vIdx] = notesArr[idx !== -1 ? idx : 0];
                else window.TiloPlus.vueState.notes.unshift(notePayload);
            }
            window.dispatchEvent(new CustomEvent('tilo:notes-updated', { detail: notePayload }));
            window.dispatchEvent(new StorageEvent('storage', { key: TILO_NOTES_KEY, newValue: serialized }));
        } catch (_) {}
    }

    /* ==================== وضعیت برنامه (State) ==================== */

    const ui = {
        open: false,
        shellMounted: false,
        store: loadStore(),
        prefs: loadUiPrefs(),
        customColors: loadCustomColors(),
        selectedDate: getTehranTodayISO(),
        weekStartISO: getSaturdayOfWeekISO(getTehranTodayISO()),
        monthAnchor: getTehranTodayISO(),
        viewMode: 'list',          // 'list' | 'hour' | 'month'
        drawerOpen: false,
        sheet: null,               // 'edit' | 'habits' | 'paste' | 'copy' | 'shift' | 'energy' | 'review' | 'share' | 'backup'
        habitsTab: 'habits',       // 'habits' | 'todos'
        habitsDraft: '',
        _sigHead: '',
        _sigView: '',
        _sigTop: '',
        sheetBlockId: null,
        openCardMenuId: null,
        expandedNotes: {},
        form: null,
        paste: { raw: '', target: 'selected', apply: 'replace', preview: null },
        copy: { target: 'tomorrow', apply: 'append' },
        shift: { delta: 30, customMins: '20', includeDone: false },
        energyChecked: {},
        shareScope: 'day',
        shareTheme: 'dark',
        shareDataUrl: '',
        toastMsg: '',
        toastTimer: null,
        needsAutoScroll: true,
        _lastView: null,
        _lastDate: null
    };

    function showToast(msg) {
        ui.toastMsg = toEnDigits(msg);
        clearTimeout(ui.toastTimer);
        const rootEl = getToastEl();
        if (rootEl) {
            rootEl.textContent = ui.toastMsg;
            rootEl.classList.add('show');
        }
        ui.toastTimer = setTimeout(() => {
            ui.toastMsg = '';
            const el = document.getElementById('tltb-toast');
            if (el) el.classList.remove('show');
        }, 2600);
    }

    /* ==================== پارسر آفلاین برنامه متنی ==================== */

    function inferCategoryFromText(text) {
        const t = String(text || '').toLowerCase();
        if (/استراحت|ریکاوری|ناهار|شام|صبحانه|خواب|چرت|میان.?وعده|نفس/.test(t)) return 'recovery';
        if (/ورزش|سلامت|باشگاه|دویدن|پیاده.?روی|تمرین بدنی|یوگا|کشش/.test(t)) return 'health';
        if (/رشد فردی|کتاب|پادکست|زبان|مهارت|طراحی|برنامه.?نویسی|مدیتیشن|ژورنال|بازبینی/.test(t)) return 'growth';
        if (/عمومی|نیمه.?عمیق|مدرسه|فارسی|ادبیات|عربی|دینی|دین و زندگی|زبان انگلیسی|هویت|سلامت و بهداشت|مرور|خلاصه/.test(t)) return 'general';
        return 'deep';
    }

    function parseCategoryLabel(rawCat, fallbackText) {
        const c = String(rawCat || '').trim();
        if (!c) return inferCategoryFromText(fallbackText);
        if (/عمیق|تخصصی|deep/i.test(c)) return 'deep';
        if (/نیمه|عمومی|general/i.test(c)) return 'general';
        if (/ریکاوری|استراحت|recovery/i.test(c)) return 'recovery';
        if (/رشد|growth/i.test(c)) return 'growth';
        if (/ورزش|سلامت|health/i.test(c)) return 'health';
        return inferCategoryFromText(`${c} ${fallbackText}`);
    }

    function parseScheduleText(rawText) {
        const normalized = toEnDigits(rawText || '').trim();
        if (!normalized) return null;
        const lines = normalized.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        if (!lines.length) return null;

        let detectedTarget = null, detectedApplyMode = null, startIdx = 0;
        const firstLine = lines[0];
        if (!/\d{1,2}:\d{2}/.test(firstLine)) {
            if (/فردا/.test(firstLine)) detectedTarget = 'tomorrow';
            else if (/امروز/.test(firstLine)) detectedTarget = 'today';
            else {
                const dayNames = [
                    { key: 'sun', re: /یکشنبه|یک\s*شنبه/ },
                    { key: 'mon', re: /دوشنبه|دو\s*شنبه/ },
                    { key: 'tue', re: /سه‌شنبه|سه\s*شنبه/ },
                    { key: 'wed', re: /چهارشنبه|چهار\s*شنبه/ },
                    { key: 'thu', re: /پنج‌شنبه|پنج\s*شنبه/ },
                    { key: 'fri', re: /جمعه/ },
                    { key: 'sat', re: /شنبه/ }
                ];
                for (const d of dayNames) {
                    if (d.re.test(firstLine)) { detectedTarget = d.key; break; }
                }
            }
            if (/جایگزین|پاک|ریست|بجای|به جای/.test(firstLine)) detectedApplyMode = 'replace';
            else if (/اضافه|افزودن|الحاق/.test(firstLine)) detectedApplyMode = 'append';
            if (detectedTarget || detectedApplyMode) startIdx = 1;
        }

        const catCounters = { deep: 0, general: 0, recovery: 0, growth: 0, health: 0 };
        const parsedBlocks = [];

        for (let i = startIdx; i < lines.length; i++) {
            let line = lines[i].trim();
            if (!/^\d{1,2}:\d{2}/.test(toEnDigits(line))) {
                line = line.replace(/^([-•*▪▫]+|\d+[.)])\s+/, '').trim();
            }
            if (!line) continue;

            let start = null, end = null;
            const warnings = [];
            const timeRangeMatch = line.match(/(\d{1,2}(?::\d{1,2})?)\s*(?:تا|الی|-|–|—|to)\s*(\d{1,2}(?::\d{1,2})?)/i);
            if (timeRangeMatch) {
                const ps = parseTextTimeToMinutes(timeRangeMatch[1]);
                const pe = parseTextTimeToMinutes(timeRangeMatch[2]);
                if (ps === null || pe === null) warnings.push('ساعت نامعتبر (' + timeRangeMatch[0] + ')');
                else if (pe <= ps) { start = ps; end = pe; warnings.push('ساعت پایان از شروع کوچک‌تر یا مساوی است'); }
                else { start = ps; end = pe; }
                line = line.replace(timeRangeMatch[0], '').replace(/^\s*\|\s*/, '').trim();
            } else if (/:/.test(line.split('|')[0] || '') && !/^(?:عنوان|کار|مبحث|دسته|توضیح|title|category|note)\s*:/i.test(line.split('|')[0].trim())) {
                warnings.push('فرمت بازه ساعت نامعتبر است');
            }

            const segments = line.split('|').map(s => s.trim()).filter(Boolean);
            let title = '', rawCat = '', note = '', isDomino = false;
            segments.forEach(seg => {
                if (/^(?:سنگ بزرگ|domino|⭐)+$/i.test(seg)) { isDomino = true; return; }
                if (/سنگ بزرگ|domino|⭐/i.test(seg)) isDomino = true;
                if (/^(?:عنوان|کار|مبحث|title)\s*:/i.test(seg)) title = seg.replace(/^(?:عنوان|کار|مبحث|title)\s*:/i, '').trim();
                else if (/^(?:دسته|دسته‌بندی|نوع|category)\s*:/i.test(seg)) rawCat = seg.replace(/^(?:دسته|دسته‌بندی|نوع|category)\s*:/i, '').trim();
                else if (/^(?:توضیح|توضیحات|یادداشت|نکته|note)\s*:/i.test(seg)) note = seg.replace(/^(?:توضیح|توضیحات|یادداشت|نکته|note)\s*:/i, '').trim();
                else if (!title) title = seg;
                else if (!note) note = seg;
            });

            title = title.replace(/⭐/g, '').trim();
            if (!title) warnings.push('عنوان پارت خالی است');

            const category = parseCategoryLabel(rawCat, `${title} ${note}`);
            const catObj = CATEGORIES[category];
            const color = category === 'recovery' ? catObj.defaultColor : catObj.palette[catCounters[category] % catObj.palette.length];
            catCounters[category]++;

            parsedBlocks.push({
                id: generateId('blk'), title, note, category, color, start, end,
                done: false, domino: isDomino, selected: true, warnings, hasError: warnings.length > 0
            });
        }
        return { detectedTarget, detectedApplyMode, blocks: parsedBlocks };
    }

    /* ==================== عملیات بلاک‌ها + الگوریتم بدون هم‌پوشانی محور ساعتی ==================== */

    function getBlocksForDate(dateISO) {
        return ui.store.blocks
            .filter(b => b.date === dateISO)
            .sort((a, b) => {
                if (a.start === null && b.start === null) return 0;
                if (a.start === null) return 1;
                if (b.start === null) return -1;
                return a.start - b.start || (a.end - b.end);
            });
    }

    function findOverlap(dateISO, start, end, excludeId) {
        if (start === null || end === null) return null;
        return getBlocksForDate(dateISO).find(b => {
            if (b.id === excludeId || b.start === null || b.end === null) return false;
            return start < b.end && end > b.start;
        }) || null;
    }

    /**
     * چیدمان دقیق ستونی مثل تقویم گوگل:
     * ارتفاع بصری حداقل هر کارت (MIN_EVENT_HEIGHT_PX + 3px فاصله) در تشخیص تداخل لحاظ می‌شود
     * تا حتی دو بلاک کوتاهِ پشت‌سرهم (مثلاً 10:00-10:15 و 10:15-10:45) هرگز روی هم نیفتند!
     * همچنین هر بلاک در صورت خالی بودن ستون‌های کناری، عرض خود را تا جای ممکن گسترش می‌دهد (colSpan).
     */
    function computeOverlapLayout(timed, pxPerMin) {
        if (!timed.length) return [];
        const minVisualMins = Math.ceil((MIN_EVENT_HEIGHT_PX + 3) / (pxPerMin || (HOUR_HEIGHT_PX / 60)));

        const items = timed.map(b => {
            const s = Math.max(0, Math.min(1435, Number(b.start)));
            const e = Math.max(s + 1, Math.min(1440, Number(b.end)));
            const visEnd = Math.min(1440, Math.max(e, s + minVisualMins));
            return { b, start: s, end: e, visEnd };
        }).sort((a, b) => a.start - b.start || (b.visEnd - b.start) - (a.visEnd - a.start));

        const result = [];
        let cluster = [];
        let clusterMaxVisEnd = -1;

        const flush = () => {
            if (!cluster.length) return;
            const colEnds = [];
            const placed = cluster.map(item => {
                let col = colEnds.findIndex(endMin => endMin <= item.start);
                if (col === -1) {
                    col = colEnds.length;
                    colEnds.push(item.visEnd);
                } else {
                    colEnds[col] = item.visEnd;
                }
                return { b: item.b, start: item.start, visEnd: item.visEnd, col, span: 1, cols: 1 };
            });

            const totalCols = Math.max(1, colEnds.length);
            placed.forEach(p => {
                p.cols = totalCols;
                // گسترش عرض تا ستون بعدی در صورت نبود تداخل بصری (دقیقاً مثل Google Calendar)
                let span = 1;
                while (p.col + span < totalCols) {
                    const nextCol = p.col + span;
                    const blocked = placed.some(other =>
                        other !== p &&
                        other.col === nextCol &&
                        p.start < other.visEnd &&
                        p.visEnd > other.start
                    );
                    if (blocked) break;
                    span++;
                }
                p.span = span;
                result.push(p);
            });

            cluster = [];
            clusterMaxVisEnd = -1;
        };

        items.forEach(item => {
            if (!cluster.length || item.start < clusterMaxVisEnd) {
                cluster.push(item);
                clusterMaxVisEnd = Math.max(clusterMaxVisEnd, item.visEnd);
            } else {
                flush();
                cluster.push(item);
                clusterMaxVisEnd = item.visEnd;
            }
        });
        flush();
        return result;
    }

    function upsertBlock(blockData) {
        const existing = blockData.id ? ui.store.blocks.find(b => b.id === blockData.id) : null;
        const isEdit = Boolean(existing);
        const normalized = normalizeBlock({
            ...(existing || {}),
            ...blockData,
            id: isEdit ? blockData.id : generateId('blk')
        });

        rememberCustomColor(normalized.color);

        let nextBlocks = [...ui.store.blocks];
        if (isEdit) nextBlocks = nextBlocks.map(b => (b.id === normalized.id ? normalized : b));
        else nextBlocks.push(normalized);

        if (normalized.domino) nextBlocks = enforceSingleDominoPerDay(nextBlocks, normalized.id);
        ui.store.blocks = nextBlocks;
        ui.store = saveStore(ui.store);
        showToast(isEdit ? 'تغییرات ذخیره شد ✓' : 'تایم‌بلاک اضافه شد ✓');
    }

    function toggleBlockDone(blockId) {
        const blk = ui.store.blocks.find(b => b.id === blockId);
        if (!blk) return null;
        blk.done = !blk.done;
        ui.store = saveStore(ui.store);
        if (blk.done) {
            try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {}
            showToast(blk.domino ? '⭐ سنگ بزرگ امروز کامل شد ✓' : 'تسک کامل شد ✓');
        } else {
            showToast('از حالت تکمیل خارج شد');
        }
        return blk.done;
    }

    function toggleBlockDomino(blockId) {
        const target = ui.store.blocks.find(b => b.id === blockId);
        if (!target) return false;
        const willBeDomino = !target.domino;
        ui.store.blocks.forEach(b => {
            if (b.date === target.date) {
                const flag = willBeDomino ? (b.id === target.id) : false;
                b.domino = flag;
                b.isDomino = flag;
            }
        });
        ui.store = saveStore(ui.store);
        showToast(willBeDomino ? `«${target.title}» سنگ بزرگ روز شد ⭐` : 'سنگ بزرگ برداشته شد');
        return willBeDomino;
    }

    function toggleAllDayDone(dateISO) {
        const dayBlocks = getBlocksForDate(dateISO);
        if (!dayBlocks.length) return;
        const nextVal = !dayBlocks.every(b => b.done);
        ui.store.blocks.forEach(b => {
            if (b.date === dateISO) b.done = nextVal;
        });
        ui.store = saveStore(ui.store);
        if (nextVal) {
            try { if (navigator.vibrate) navigator.vibrate([14, 35, 14]); } catch (_) {}
            showToast('همه تسک‌های این روز کامل شدند ✓');
        } else {
            showToast('وضعیت تکمیل همه تسک‌ها برداشته شد');
        }
    }

    function deleteBlockToTrash(blockId) {
        const idx = ui.store.blocks.findIndex(b => b.id === blockId);
        if (idx === -1) return;
        const removed = ui.store.blocks.splice(idx, 1)[0];
        ui.store.trash.unshift(removed);
        ui.store.trash = ui.store.trash.slice(0, 40);
        if (ui.sheetBlockId === blockId) { ui.sheet = null; ui.sheetBlockId = null; ui.form = null; }
        if (ui.openCardMenuId === blockId) ui.openCardMenuId = null;
        ui.store = saveStore(ui.store, { backup: true });
        showToast('به سطل بازیابی منتقل شد');
    }

    function restoreFromTrash(blockId) {
        const idx = ui.store.trash.findIndex(b => b.id === blockId);
        if (idx === -1) return;
        const restored = ui.store.trash.splice(idx, 1)[0];
        restored.domino = false;
        restored.isDomino = false;
        ui.store.blocks.push(restored);
        ui.store = saveStore(ui.store);
        showToast('کار بازیابی شد ✓');
    }

    function nudgeBlockTime(blockId, deltaMinutes) {
        const blk = ui.store.blocks.find(b => b.id === blockId);
        if (!blk || blk.start === null || blk.end === null) {
            showToast('این بلاک ساعت مشخص ندارد');
            return false;
        }
        const duration = Math.max(5, blk.end - blk.start);
        const nextStart = Math.max(0, Math.min(1440 - duration, blk.start + deltaMinutes));
        if (nextStart === blk.start) {
            showToast('بیشتر از بازه 00:00 تا 24:00 قابل جابه‌جایی نیست');
            return false;
        }
        blk.start = nextStart;
        blk.end = nextStart + duration;
        ui.store = saveStore(ui.store);
        const absMin = Math.abs(deltaMinutes);
        showToast(deltaMinutes > 0 ? `+${absMin} دقیقه عقب افتاد (${minutesToHHMM(blk.start)})` : `-${absMin} دقیقه جلو افتاد (${minutesToHHMM(blk.start)})`);
        return true;
    }

    function moveBlockOrder(blockId, direction) {
        const dayBlocks = getBlocksForDate(ui.selectedDate);
        const idx = dayBlocks.findIndex(b => b.id === blockId);
        const targetIdx = idx + direction;
        if (idx === -1 || targetIdx < 0 || targetIdx >= dayBlocks.length) return false;
        const curr = dayBlocks[idx];
        const adj = dayBlocks[targetIdx];

        if (curr.start !== null && curr.end !== null && adj.start !== null && adj.end !== null) {
            const first = direction < 0 ? adj : curr;
            const second = direction < 0 ? curr : adj;
            const baseStart = first.start;
            const gap = Math.max(0, second.start - first.end);
            const durFirst = Math.max(5, first.end - first.start);
            const durSecond = Math.max(5, second.end - second.start);
            second.start = baseStart;
            second.end = Math.min(1440, baseStart + durSecond);
            first.start = Math.max(0, Math.min(1440 - durFirst, second.end + gap));
            first.end = Math.min(1440, first.start + durFirst);
        }

        const idxA = ui.store.blocks.findIndex(b => b.id === curr.id);
        const idxB = ui.store.blocks.findIndex(b => b.id === adj.id);
        if (idxA !== -1 && idxB !== -1) {
            const tmp = ui.store.blocks[idxA];
            ui.store.blocks[idxA] = ui.store.blocks[idxB];
            ui.store.blocks[idxB] = tmp;
        }
        ui.store = saveStore(ui.store);
        showToast(direction < 0 ? 'یک ردیف بالا رفت ↑' : 'یک ردیف پایین آمد ↓');
        return true;
    }

    function applyBatchShift(dateISO, deltaMins, includeDone) {
        const delta = Math.round(Number(deltaMins) || 0);
        if (delta === 0) { showToast('مقدار دقیقه معتبر وارد کنید'); return 0; }
        const dayBlocks = getBlocksForDate(dateISO);
        const timedBlocks = dayBlocks.filter(b => b.start !== null && b.end !== null && b.end > b.start);
        if (!timedBlocks.length) { showToast('هیچ بلاک زمان‌داری در این روز ثبت نشده است'); return 0; }
        const eligible = timedBlocks.filter(b => includeDone || !b.done);
        if (!eligible.length) { showToast('همه بلاک‌های زمان‌دار انجام شده‌اند؛ تیک «شامل انجام‌شده‌ها» را بزنید'); return 0; }

        let shiftedCount = 0;
        eligible.forEach(b => {
            const dur = b.end - b.start;
            const nextStart = Math.max(0, Math.min(1440 - dur, b.start + delta));
            if (nextStart !== b.start) {
                b.start = nextStart;
                b.end = nextStart + dur;
                shiftedCount++;
            }
        });

        if (shiftedCount > 0) {
            ui.store = saveStore(ui.store, { backup: true });
            const absMin = Math.abs(delta);
            showToast(delta > 0 ? `${shiftedCount} بلاک ${absMin} دقیقه عقب افتاد (+${absMin}m)` : `${shiftedCount} بلاک ${absMin} دقیقه جلو افتاد (-${absMin}m)`);
        } else {
            showToast('بلاک‌ها در مرز 00:00 یا 24:00 هستند و جابه‌جا نشدند');
        }
        return shiftedCount;
    }

    function copyDay(sourceISO, targetDate, applyMode) {
        const sourceBlocks = getBlocksForDate(sourceISO);
        if (!sourceBlocks.length) { showToast('روز مبدأ خالی است'); return false; }
        if (targetDate === sourceISO) { showToast('روز مبدأ و مقصد یکسان هستند'); return false; }
        const cloned = sourceBlocks.map(b => ({ ...b, id: generateId('blk'), date: targetDate, done: false }));
        let nextAll = [...ui.store.blocks];
        if (applyMode === 'replace') nextAll = nextAll.filter(b => b.date !== targetDate);
        ui.store.blocks = enforceSingleDominoPerDay([...nextAll, ...cloned]);
        ui.store = saveStore(ui.store, { backup: true });
        showToast(`کپی شد به ${getPersianDateInfo(targetDate).weekday} ✓`);
        return true;
    }

    function carryUndoneToTomorrow(dateISO) {
        const undone = getBlocksForDate(dateISO).filter(b => !b.done);
        if (!undone.length) { showToast('کار انجام‌نشده‌ای برای انتقال نیست'); return false; }
        const tomorrow = addDaysISO(dateISO, 1);
        const moved = undone.map(b => ({ ...b, id: generateId('blk'), date: tomorrow, domino: false, isDomino: false }));
        ui.store.blocks.push(...moved);
        ui.store = saveStore(ui.store, { backup: true });
        showToast(`${moved.length} کار ناتمام به فردا منتقل شد`);
        return true;
    }

    function applyPastePreview() {
        const preview = ui.paste.preview;
        if (!preview || !Array.isArray(preview.blocks)) return false;
        const chosen = preview.blocks.filter(b => b.selected);
        if (!chosen.length) { showToast('حداقل یک پارت را انتخاب کنید'); return false; }
        const targetDate = resolveTargetDateFromMode(preview.target);

        const payload = chosen.map(b => ({
            id: generateId('blk'),
            date: targetDate,
            title: b.title || 'بدون عنوان',
            note: b.note || '',
            category: b.category,
            color: b.color,
            start: b.start,
            end: b.end,
            done: false,
            domino: Boolean(b.domino)
        }));

        let nextAll = [...ui.store.blocks];
        if (preview.apply === 'replace') nextAll = nextAll.filter(b => b.date !== targetDate);
        ui.store.blocks = enforceSingleDominoPerDay([...nextAll, ...payload]);
        ui.store = saveStore(ui.store, { backup: true });

        const targetInfo = getPersianDateInfo(targetDate);
        showToast(`${payload.length} پارت به ${targetInfo.weekday} اضافه شد ✓`);
        ui.paste.raw = '';
        ui.paste.preview = null;
        ui.sheet = null;
        return true;
    }

    function resolveTargetDateFromMode(mode) {
        const today = getTehranTodayISO();
        if (mode === 'today') return today;
        if (mode === 'tomorrow') return addDaysISO(today, 1);
        if (mode === 'selected') return ui.selectedDate;
        const map = { sat: 0, sun: 1, mon: 2, tue: 3, wed: 4, thu: 5, fri: 6 };
        if (mode in map) return addDaysISO(ui.weekStartISO, map[mode]);
        return ui.selectedDate;
    }

    function getDaySelectorOptionsHtml(selectedMode, includeSelectedOption) {
        const todayISO = getTehranTodayISO();
        const tomorrowISO = addDaysISO(todayISO, 1);
        const selInfo = getPersianDateInfo(ui.selectedDate);
        const todayInfo = getPersianDateInfo(todayISO);
        const tomInfo = getPersianDateInfo(tomorrowISO);

        let html = '';
        if (includeSelectedOption) {
            html += `<option value="selected" ${selectedMode === 'selected' ? 'selected' : ''}>روز انتخاب‌شده (${selInfo.weekday} ${selInfo.shortDate})</option>`;
        }
        html += `<option value="today" ${selectedMode === 'today' ? 'selected' : ''}>امروز (${todayInfo.weekday} ${todayInfo.shortDate})</option>`;
        html += `<option value="tomorrow" ${selectedMode === 'tomorrow' ? 'selected' : ''}>فردا (${tomInfo.weekday} ${tomInfo.shortDate})</option>`;
        WEEKDAY_KEYS.forEach((key, idx) => {
            const info = getPersianDateInfo(addDaysISO(ui.weekStartISO, idx));
            html += `<option value="${key}" ${selectedMode === key ? 'selected' : ''}>${WEEKDAYS_FA[idx]} (${info.shortDate})</option>`;
        });
        return html;
    }

    /* ==================== پل تایمر مطالعه ==================== */

    function sendBlocksToStudyTimer(blockIds) {
        const selected = ui.store.blocks.filter(b => blockIds.includes(b.id));
        if (!selected.length) { showToast('حداقل یک پارت انتخاب کنید'); return false; }

        const todayISO = getTehranTodayISO();
        const todayFa = getPersianDateInfo(todayISO).fullDate;
        const readPartsList = () => {
            try {
                const raw = localStorage.getItem(TILO_PARTS_KEY);
                const parsed = raw ? JSON.parse(raw) : [];
                return Array.isArray(parsed) ? parsed : [];
            } catch (_) { return []; }
        };

        const beforeCount = readPartsList().length;
        const payloads = selected.map((b, i) => {
            const dur = (b.start !== null && b.end !== null && b.end > b.start) ? Math.max(15, Math.round(b.end - b.start)) : 60;
            const isNonStudy = b.category === 'recovery' || b.category === 'health';
            const catObj = CATEGORIES[b.category] || CATEGORIES.deep;
            return {
                eventDetail: {
                    id: b.id, title: b.title, topic: b.title, minutes: dur, plannedTime: dur,
                    note: b.note || '', category: b.category, isNonStudy, isLife: isNonStudy
                },
                storagePart: {
                    id: Date.now() + i, sourceBlockId: b.id, dateISO: todayISO, dateStr: todayFa,
                    isNonStudy, isLife: isNonStudy, subjects: isNonStudy ? [] : [catObj.short],
                    topic: b.title, description: b.note || 'ارسال‌شده از تایم‌بلاک زندگی',
                    type: isNonStudy ? 'کار شخصی / غیردرسی' : (b.category === 'deep' ? 'تست و مطالعه تخصصی' : 'مطالعه و مرور'),
                    category: b.category, plannedTime: dur, realTime: 0, status: 'pending',
                    tests: { correct: 0, wrong: 0, unanswered: 0, total: 0 }
                }
            };
        });

        payloads.forEach(item => { try { window.dispatchEvent(new CustomEvent('tilo:queue-part', { detail: item.eventDetail })); } catch (_) {} });
        try { window.dispatchEvent(new CustomEvent('tilo:send-to-timer', { detail: { blocks: payloads.map(p => p.eventDetail) } })); } catch (_) {}

        let queueUpdated = false;
        const afterBridge = readPartsList();
        if (afterBridge.length > beforeCount) {
            queueUpdated = true;
        } else {
            try {
                const newParts = payloads.map(p => p.storagePart);
                const serialized = JSON.stringify([...newParts, ...afterBridge]);
                localStorage.setItem(TILO_PARTS_KEY, serialized);
                if (window.TiloPlus && window.TiloPlus.vueState && Array.isArray(window.TiloPlus.vueState.parts)) {
                    window.TiloPlus.vueState.parts.unshift(...newParts);
                }
                if (window.TiloPlus && typeof window.TiloPlus.reloadParts === 'function') {
                    window.TiloPlus.reloadParts();
                }
                try { window.dispatchEvent(new StorageEvent('storage', { key: TILO_PARTS_KEY, newValue: serialized })); } catch (_) {}
                if (readPartsList().length > beforeCount) queueUpdated = true;
            } catch (err) { console.warn('tilo-martell: failed writing sp_pro_parts', err); }
        }

        if (queueUpdated) {
            ui.energyChecked = {};
            showToast(`${selected.length} پارت به صف تایمر مطالعه اضافه شد 🚀`);
            return true;
        }
        showToast('خطا در به‌روزرسانی صف تایمر؛ دوباره تلاش کنید');
        return false;
    }

    /* ==================== متن و تصویر رنگی اشتراک‌گذاری (Canvas PNG) ==================== */

    function buildPlainTextSchedule(scope) {
        const daysList = scope === 'week'
            ? WEEKDAYS_FA.map((_, idx) => {
                const iso = addDaysISO(ui.weekStartISO, idx);
                return { info: getPersianDateInfo(iso), blocks: getBlocksForDate(iso) };
            }).filter(d => d.blocks.length > 0)
            : [{ info: getPersianDateInfo(ui.selectedDate), blocks: getBlocksForDate(ui.selectedDate) }];

        const lines = [];
        daysList.forEach(day => {
            lines.push(`📅 ${day.info.weekday} · ${day.info.fullDate}`);
            if (!day.blocks.length) {
                lines.push('  (برنامه‌ای ثبت نشده)');
            } else {
                day.blocks.forEach(b => {
                    const t = (b.start !== null && b.end !== null) ? `${minutesToHHMM(b.start)} - ${minutesToHHMM(b.end)}` : 'بدون ساعت';
                    const mark = b.done ? '✅' : '⬜';
                    const star = b.domino ? ' ⭐' : '';
                    lines.push(`${mark} ${t} | ${b.title}${star}${b.note ? ` (${b.note})` : ''}`);
                });
            }
            lines.push('');
        });
        return lines.join('\n').trim();
    }

    function drawRoundRect(ctx, x, y, w, h, r) {
        const radius = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx.lineTo(x + w, y + h - radius);
        ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        ctx.lineTo(x + radius, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }

    function trimCanvasText(ctx, text, maxW) {
        const str = String(text || '');
        if (ctx.measureText(str).width <= maxW) return str;
        let out = str;
        while (out.length > 1 && ctx.measureText(out + '…').width > maxW) out = out.slice(0, -1);
        return out + '…';
    }

    function buildShareCanvas(scope, themeMode) {
        const isLight = themeMode === 'light';
        const palette = isLight ? {
            bg: '#f4f6f3', card: '#ffffff', text: '#16231c', muted: '#556a5f',
            border: '#d3dfd8', accent: '#1d6b4c', accentSoft: '#e2f1ea'
        } : {
            bg: '#0f1714', card: '#17231e', text: '#edf5f0', muted: '#95ada1',
            border: '#2b3f36', accent: '#7ce4b9', accentSoft: 'rgba(110, 231, 183, 0.14)'
        };

        const dpr = Math.min(2, window.devicePixelRatio || 2);
        const W = 760;
        const PAD = 30;
        const FONT = 'Vazirmatn, Tahoma, sans-serif';
        const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

        const daysList = scope === 'week'
            ? WEEKDAYS_FA.map((_, idx) => {
                const iso = addDaysISO(ui.weekStartISO, idx);
                return { iso, info: getPersianDateInfo(iso), blocks: getBlocksForDate(iso) };
            }).filter(d => d.blocks.length > 0)
            : [{ iso: ui.selectedDate, info: getPersianDateInfo(ui.selectedDate), blocks: getBlocksForDate(ui.selectedDate) }];

        const allBlocks = daysList.flatMap(d => d.blocks);
        const doneCount = allBlocks.filter(b => b.done).length;
        const totalMins = allBlocks.reduce((acc, b) => (b.start !== null && b.end !== null && b.end > b.start ? acc + (b.end - b.start) : acc), 0);

        let H = 132;
        if (!allBlocks.length) H += 120;
        else {
            daysList.forEach(day => {
                if (scope === 'week') H += 40;
                day.blocks.forEach(b => { H += (b.note ? 84 : 64) + 10; });
                H += 6;
            });
        }
        H += 52;

        const canvas = document.createElement('canvas');
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable');
        ctx.scale(dpr, dpr);
        ctx.textBaseline = 'middle';

        ctx.fillStyle = palette.bg;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(0, 0, W, 6);

        drawRoundRect(ctx, PAD, 28, 84, 34, 10);
        ctx.fillStyle = palette.accentSoft;
        ctx.fill();
        ctx.direction = 'ltr';
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.accent;
        ctx.font = `800 16px ${FONT}`;
        ctx.fillText('tilo', PAD + 42, 46);

        const headerInfo = getPersianDateInfo(ui.selectedDate);
        const titleText = scope === 'week'
            ? `برنامه هفتگی (${getPersianDateInfo(ui.weekStartISO).shortDate} تا ${getPersianDateInfo(addDaysISO(ui.weekStartISO, 6)).shortDate})`
            : `برنامه ${headerInfo.weekday} · ${headerInfo.fullDate}`;

        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillStyle = palette.text;
        ctx.font = `800 21px ${FONT}`;
        ctx.fillText(trimCanvasText(ctx, titleText, W - PAD * 2 - 104), W - PAD, 45);

        ctx.fillStyle = palette.muted;
        ctx.font = `600 13.5px ${FONT}`;
        ctx.fillText(`${doneCount}/${allBlocks.length} انجام‌شده  ·  مجموع: ${fmtDurShort(totalMins)}`, W - PAD, 82);

        ctx.fillStyle = palette.border;
        ctx.fillRect(PAD, 104, W - PAD * 2, 1);

        let y = 122;

        if (!allBlocks.length) {
            drawRoundRect(ctx, PAD, y, W - PAD * 2, 92, 16);
            ctx.fillStyle = palette.card;
            ctx.fill();
            ctx.strokeStyle = palette.border;
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.direction = 'rtl';
            ctx.textAlign = 'center';
            ctx.fillStyle = palette.muted;
            ctx.font = `700 15px ${FONT}`;
            ctx.fillText('هنوز تایم‌بلاکی برای این بازه ثبت نشده است', W / 2, y + 46);
        } else {
            daysList.forEach(day => {
                if (scope === 'week') {
                    ctx.direction = 'rtl';
                    ctx.textAlign = 'right';
                    ctx.fillStyle = palette.accent;
                    ctx.font = `800 15.5px ${FONT}`;
                    ctx.fillText(`${day.info.weekday} · ${day.info.shortDate}`, W - PAD, y + 18);
                    y += 40;
                }

                day.blocks.forEach(b => {
                    const cardH = b.note ? 84 : 64;
                    const c = normalizeHex6(b.color);
                    const cat = CATEGORIES[b.category] || CATEGORIES.deep;
                    const hasTime = b.start !== null && b.end !== null && b.end > b.start;
                    const timeStr = hasTime ? `${minutesToHHMM(b.start)} – ${minutesToHHMM(b.end)}` : 'بدون ساعت';
                    const durStr = hasTime ? fmtDurShort(b.end - b.start) : '';

                    drawRoundRect(ctx, PAD, y, W - PAD * 2, cardH, 16);
                    ctx.fillStyle = isLight ? hexToRgba(c, 0.14) : hexToRgba(c, 0.22);
                    ctx.fill();
                    ctx.strokeStyle = hexToRgba(c, isLight ? 0.42 : 0.48);
                    ctx.lineWidth = 1.4;
                    ctx.stroke();

                    drawRoundRect(ctx, W - PAD - 7, y + 2, 7, cardH - 4, 3.5);
                    ctx.fillStyle = c;
                    ctx.fill();

                    const chkX = W - PAD - 32;
                    const chkY = y + cardH / 2;
                    ctx.beginPath();
                    ctx.arc(chkX, chkY, 11, 0, Math.PI * 2);
                    if (b.done) {
                        ctx.fillStyle = c;
                        ctx.fill();
                        ctx.direction = 'ltr';
                        ctx.textAlign = 'center';
                        ctx.fillStyle = getContrastText(c);
                        ctx.font = `800 12.5px ${FONT}`;
                        ctx.fillText('✓', chkX, chkY + 1);
                    } else {
                        ctx.strokeStyle = c;
                        ctx.lineWidth = 2;
                        ctx.stroke();
                    }

                    const titleRight = W - PAD - 54;
                    const maxTitleW = W - PAD * 2 - 220;
                    ctx.direction = 'rtl';
                    ctx.textAlign = 'right';
                    ctx.fillStyle = b.done ? palette.muted : palette.text;
                    ctx.font = `800 15px ${FONT}`;
                    const trimmedTitle = trimCanvasText(ctx, (b.domino ? '⭐ ' : '') + (b.title || 'بدون عنوان'), maxTitleW);
                    ctx.fillText(trimmedTitle, titleRight, y + 22);

                    if (b.done) {
                        const tw = ctx.measureText(trimmedTitle).width;
                        ctx.strokeStyle = palette.muted;
                        ctx.lineWidth = 1.2;
                        ctx.beginPath();
                        ctx.moveTo(titleRight, y + 22);
                        ctx.lineTo(titleRight - tw, y + 22);
                        ctx.stroke();
                    }

                    ctx.fillStyle = palette.muted;
                    ctx.font = `600 12px ${FONT}`;
                    ctx.fillText(`${cat.icon} ${cat.short}${durStr ? '  ·  ' + durStr : ''}`, titleRight, y + 45);

                    if (b.note) {
                        ctx.fillStyle = palette.muted;
                        ctx.font = `500 11.5px ${FONT}`;
                        ctx.fillText(trimCanvasText(ctx, b.note, W - PAD * 2 - 84), titleRight, y + 67);
                    }

                    const badgeW = 132;
                    const badgeH = 29;
                    const badgeX = PAD + 14;
                    const badgeY = y + (b.note ? 16 : 17.5);
                    drawRoundRect(ctx, badgeX, badgeY, badgeW, badgeH, 9);
                    ctx.fillStyle = c;
                    ctx.fill();
                    ctx.direction = 'ltr';
                    ctx.textAlign = 'center';
                    ctx.fillStyle = getContrastText(c);
                    ctx.font = `800 12.5px ${MONO}`;
                    ctx.fillText(timeStr, badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5);

                    y += cardH + 10;
                });
                y += 6;
            });
        }

        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.muted;
        ctx.font = `600 12px ${FONT}`;
        ctx.fillText('ساخته‌شده با برنامه و تایم‌بلاک tilo', W / 2, H - 22);

        return canvas;
    }

    function canvasToPngBlob(canvas) {
        return new Promise(resolve => {
            try {
                if (typeof canvas.toBlob === 'function') {
                    canvas.toBlob(blob => {
                        if (blob) { resolve(blob); return; }
                        try {
                            const url = canvas.toDataURL('image/png');
                            const bin = atob(url.split(',')[1]);
                            const arr = new Uint8Array(bin.length);
                            for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
                            resolve(new Blob([arr], { type: 'image/png' }));
                        } catch (_) { resolve(null); }
                    }, 'image/png');
                    return;
                }
                const url = canvas.toDataURL('image/png');
                const bin = atob(url.split(',')[1]);
                const arr = new Uint8Array(bin.length);
                for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
                resolve(new Blob([arr], { type: 'image/png' }));
            } catch (_) { resolve(null); }
        });
    }

    function generateSharePreview() {
        try {
            ui.shareDataUrl = buildShareCanvas(ui.shareScope, ui.shareTheme).toDataURL('image/png');
        } catch (err) {
            console.warn('tilo-martell: canvas preview failed', err);
            ui.shareDataUrl = '';
            showToast('ساخت پیش‌نمایش تصویر با خطا مواجه شد');
        }
    }

    function isMobileDevice() {
        try { return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') || window.innerWidth < 768; }
        catch (_) { return false; }
    }

    async function shareOrDownloadColorfulImage(forceDownload) {
        try {
            const canvas = buildShareCanvas(ui.shareScope, ui.shareTheme);
            const fileName = `tilo-schedule-${ui.shareScope === 'week' ? 'week-' : ''}${ui.selectedDate}.png`;
            const blob = await canvasToPngBlob(canvas);
            if (!blob) { showToast('ساخت فایل تصویر PNG ناموفق بود'); return; }

            if (!forceDownload && isMobileDevice() && navigator.share && typeof File !== 'undefined') {
                const file = new File([blob], fileName, { type: 'image/png' });
                if (!navigator.canShare || navigator.canShare({ files: [file] })) {
                    await navigator.share({
                        files: [file],
                        title: 'برنامه رنگی tilo',
                        text: `برنامه ${getPersianDateInfo(ui.selectedDate).weekday} (${getPersianDateInfo(ui.selectedDate).shortDate})`
                    });
                    showToast('آماده ارسال شد ✓');
                    return;
                }
            }

            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 1800);
            showToast('تصویر PNG ذخیره شد ✓');
        } catch (err) {
            if (err && err.name === 'AbortError') return;
            console.warn('tilo-martell: share/download error', err);
            showToast('ذخیره یا ارسال تصویر ناموفق بود');
        }
    }

    async function copyPlainTextSchedule() {
        const text = buildPlainTextSchedule(ui.shareScope);
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
            } else {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.cssText = 'position:fixed;top:-999px;left:-999px;';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            }
            showToast('متن برنامه کپی شد ✓');
        } catch (_) {
            showToast('کپی متن ناموفق بود');
        }
    }

    /* ==================== استایل‌ها (شیشه‌ای سبک و GPU-دوست + حس تقویم گوگل) ==================== */

    function injectStyles() {
        if (document.getElementById('tltb-styles')) return;
        const style = document.createElement('style');
        style.id = 'tltb-styles';
        style.textContent = `
            /* ---------- متغیرهای محلی ماژول (هماهنگ با تم tilo) ---------- */
            #tltb-root {
                --tl-font: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                --tl-bg: var(--t-bg, #0e1613);
                --tl-card: var(--t-card, #18231e);
                --tl-inset: var(--t-inset, #131c18);
                --tl-text: var(--t-text, #eef5f0);
                --tl-muted: var(--t-muted, #94aba0);
                --tl-border: var(--t-border, rgba(161, 207, 182, 0.16));
                --tl-field-border: var(--t-field-border, rgba(161, 207, 182, 0.28));
                --tl-accent: var(--t-accent, #7ce4b9);
                --tl-accent-solid: var(--t-accent-solid, #2b6b4f);
                --tl-accent-soft: var(--t-accent-soft, rgba(124, 228, 185, 0.14));
                --tl-on-accent: var(--t-on-accent, #ffffff);
                --tl-danger: var(--t-danger, #ff9f96);
                --tl-warning: var(--t-warning, #f2c97d);
                --tl-now: #f28b82;
                --tl-ease: cubic-bezier(0.22, 1, 0.36, 1);
                --tl-glass-surface: rgba(26, 39, 33, 0.62);
                --tl-glass-rim: rgba(206, 232, 218, 0.15);
                --tl-glass-top: rgba(255, 255, 255, 0.14);
                --tl-glass-shadow: 0 4px 16px rgba(0, 0, 0, 0.22);
                --tl-glass-blur: 10px;
                --tl-ambient-a: rgba(45, 148, 104, 0.15);
                --tl-ambient-b: rgba(114, 140, 92, 0.12);
            }
            body.tilo-theme-day #tltb-root {
                --tl-bg: var(--t-bg, #eff2ec);
                --tl-card: var(--t-card, #fcfdf9);
                --tl-inset: var(--t-inset, #e6ece5);
                --tl-text: var(--t-text, #16241d);
                --tl-muted: var(--t-muted, #51665b);
                --tl-border: var(--t-border, rgba(22, 36, 29, 0.11));
                --tl-field-border: var(--t-field-border, rgba(22, 36, 29, 0.22));
                --tl-accent: var(--t-accent, #1d6b4c);
                --tl-accent-solid: var(--t-accent-solid, #1d6b4c);
                --tl-accent-soft: var(--t-accent-soft, rgba(29, 107, 76, 0.11));
                --tl-now: #d93025;
                --tl-glass-surface: rgba(253, 254, 250, 0.68);
                --tl-glass-rim: rgba(255, 255, 255, 0.88);
                --tl-glass-top: rgba(255, 255, 255, 0.96);
                --tl-glass-shadow: 0 4px 14px rgba(20, 38, 28, 0.06);
                --tl-ambient-a: rgba(42, 134, 94, 0.12);
                --tl-ambient-b: rgba(126, 148, 96, 0.10);
            }

            /* ---------- لانچر و پنهان‌سازی هنگام باز بودن ---------- */
            html body > #tltb-floating-launcher {
                position: fixed !important;
                right: 16px;
                bottom: calc(84px + env(safe-area-inset-bottom, 0px));
                z-index: 99980;
                display: inline-flex;
            }
            @media (min-width: 768px) {
                html body > #tltb-floating-launcher { bottom: 24px; right: 24px; }
            }
            #tltb-launcher-btn {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                min-height: 44px;
                background: var(--t-accent-solid, #2b6b4f);
                color: var(--t-on-accent, #ffffff);
                border: 1px solid var(--t-border, rgba(255, 255, 255, 0.18));
                border-radius: 14px;
                padding: 8px 14px;
                font-family: Vazirmatn, Tahoma, sans-serif;
                font-size: 12.5px;
                font-weight: 800;
                cursor: pointer;
                direction: rtl;
                touch-action: manipulation;
                box-shadow: 0 6px 18px rgba(0, 0, 0, 0.24);
            }
            body.tltb-planner-open #tn2-fab,
            body.tltb-planner-open #tilo-martell-launcher,
            body.tltb-planner-open #tltb-floating-launcher,
            body.tltb-planner-open #tltb-launcher-btn,
            body.tltb-planner-open nav.soft-card {
                display: none !important;
                pointer-events: none !important;
            }

            /* ---------- ریشه اورلی (مقاوم در برابر body > div:not(#app){display:none!important}) ---------- */
            html body > #tltb-root {
                position: fixed !important;
                inset: 0 !important;
                z-index: 2147483000 !important;
                display: none !important;
                pointer-events: none !important;
                font-family: var(--tl-font);
                direction: rtl;
            }
            html body > #tltb-root.is-open {
                display: block !important;
                pointer-events: auto !important;
            }
            #tltb-root * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }

            /* اسکریم سبک بدون blur تمام‌صفحه (رفع لگ روی موبایل و لپ‌تاپ) */
            .tl-scrim {
                position: absolute;
                inset: 0;
                background: rgba(6, 12, 9, 0.68);
            }

            /* پس‌زمینه لطیف محیطی برای جان بخشیدن به کارت‌های شیشه‌ای (کاملاً ایستا و بدون هزینه GPU) */
            .tl-panel {
                position: absolute;
                inset: 0;
                display: flex;
                flex-direction: column;
                background-color: var(--tl-bg);
                background-image:
                    radial-gradient(ellipse 68% 42% at 88% 8%, var(--tl-ambient-a), transparent 70%),
                    radial-gradient(ellipse 56% 38% at 12% 92%, var(--tl-ambient-b), transparent 70%);
                color: var(--tl-text);
                overflow: hidden;
                padding-bottom: env(safe-area-inset-bottom, 0px);
            }

            /* ---------- هدر ---------- */
            .tl-head {
                flex: none;
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 12px 14px 8px;
                padding-top: calc(12px + env(safe-area-inset-top, 0px));
            }
            .tl-head-title { flex: 1; min-width: 0; direction: rtl; text-align: right; }
            .tl-head-title b {
                display: block;
                font-size: 18px;
                font-weight: 800;
                line-height: 1.3;
                letter-spacing: -0.25px;
            }
            .tl-head-title span {
                display: block;
                font-size: 11.5px;
                color: var(--tl-muted);
                font-weight: 600;
                margin-top: 1px;
                font-variant-numeric: tabular-nums;
            }
            .tl-head-actions { flex: none; display: flex; align-items: center; gap: 6px; }
            .tl-iconbtn {
                flex: none;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                min-width: 40px;
                min-height: 40px;
                width: 40px;
                height: 40px;
                border-radius: 12px;
                border: 1px solid var(--tl-border);
                background: var(--tl-glass-surface);
                color: var(--tl-text);
                font-size: 17px;
                cursor: pointer;
                font-family: var(--tl-font);
                font-weight: 700;
                line-height: 1;
                touch-action: manipulation;
                transition: transform 0.14s var(--tl-ease), background-color 0.15s ease;
            }
            .tl-iconbtn:active { transform: scale(0.93); }
            .tl-iconbtn.is-ghost { border-color: transparent; background: transparent; color: var(--tl-muted); font-size: 18px; }
            .tl-today-btn {
                flex: none;
                display: inline-flex;
                align-items: center;
                min-height: 40px;
                padding: 0 13px;
                border-radius: 12px;
                border: 1px solid color-mix(in srgb, var(--tl-accent) 32%, transparent);
                background: var(--tl-accent-soft);
                color: var(--tl-accent);
                font-family: var(--tl-font);
                font-size: 12px;
                font-weight: 800;
                cursor: pointer;
                touch-action: manipulation;
                transition: transform 0.14s var(--tl-ease);
            }
            .tl-today-btn:active { transform: scale(0.95); }

            /* ---------- سوییچ سه نما (سبک تقویم گوگل / iOS Pill) ---------- */
            .tl-viewbar {
                flex: none;
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 4px;
                margin: 0 14px 8px;
                padding: 3px;
                background: var(--tl-glass-surface);
                border: 1px solid var(--tl-border);
                border-radius: 13px;
                box-shadow: inset 0 1px 0 var(--tl-glass-top);
            }
            .tl-seg {
                min-height: 35px;
                border: none;
                border-radius: 10px;
                background: transparent;
                color: var(--tl-muted);
                font-family: var(--tl-font);
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
                touch-action: manipulation;
                transition: background-color 0.16s var(--tl-ease), color 0.16s ease, box-shadow 0.16s ease;
            }
            .tl-seg.is-on {
                background: var(--tl-card);
                color: var(--tl-text);
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.14);
            }

            /* ---------- نوار ۷ روزه با ناوبری سریع هفته (مثل Google Calendar) ---------- */
            .tl-week-wrap {
                flex: none;
                display: flex;
                align-items: center;
                gap: 4px;
                padding: 0 10px 8px;
            }
            .tl-week-navbtn {
                flex: none;
                width: 28px;
                min-height: 44px;
                border: none;
                border-radius: 10px;
                background: transparent;
                color: var(--tl-muted);
                font-size: 17px;
                font-weight: 800;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                touch-action: manipulation;
            }
            .tl-week-navbtn:active { background: var(--tl-glass-surface); color: var(--tl-text); }
            .tl-week {
                flex: 1;
                display: grid;
                grid-template-columns: repeat(7, 1fr);
                gap: 4px;
            }
            .tl-week-day {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: 1px;
                min-height: 48px;
                border-radius: 13px;
                border: 1px solid transparent;
                background: transparent;
                color: var(--tl-muted);
                cursor: pointer;
                font-family: var(--tl-font);
                touch-action: manipulation;
                transition: background-color 0.15s var(--tl-ease), transform 0.12s var(--tl-ease);
            }
            .tl-week-day:active { transform: scale(0.94); }
            .tl-week-day b {
                font-size: 14px;
                font-weight: 800;
                color: var(--tl-text);
                font-variant-numeric: tabular-nums;
                line-height: 1.2;
            }
            .tl-week-day i {
                font-style: normal;
                font-size: 9.5px;
                font-weight: 700;
                opacity: 0.85;
                line-height: 1.2;
            }
            .tl-week-day .tl-dot {
                width: 4.5px;
                height: 4.5px;
                border-radius: 50%;
                background: transparent;
                margin-top: 2px;
            }
            .tl-week-day.has-plan .tl-dot { background: var(--tl-accent); }
            .tl-week-day.is-selected {
                background: var(--tl-accent-solid);
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
            }
            .tl-week-day.is-selected b,
            .tl-week-day.is-selected i { color: var(--tl-on-accent); }
            .tl-week-day.is-selected .tl-dot { background: var(--tl-on-accent); }
            .tl-week-day.is-today:not(.is-selected) {
                border-color: color-mix(in srgb, var(--tl-accent) 60%, transparent);
                background: var(--tl-accent-soft);
            }
            .tl-week-day.is-today:not(.is-selected) b { color: var(--tl-accent); }

            /* ---------- خلاصه روز (شیشه‌ای و فشرده) ---------- */
            .tl-summary {
                flex: none;
                margin: 0 14px 8px;
                padding: 9px 12px;
                background: var(--tl-glass-surface);
                border: 1px solid var(--tl-border);
                border-radius: 14px;
                box-shadow: inset 0 1px 0 var(--tl-glass-top);
            }
            .tl-summary-row {
                display: flex;
                align-items: center;
                gap: 7px;
                font-size: 12px;
                color: var(--tl-muted);
                font-weight: 600;
                flex-wrap: wrap;
            }
            .tl-summary-row b { color: var(--tl-text); font-weight: 800; font-variant-numeric: tabular-nums; }
            .tl-summary-dur { font-variant-numeric: tabular-nums; direction: ltr; unicode-bidi: isolate; }
            .tl-allbtn {
                margin-inline-start: auto;
                flex: none;
                display: inline-flex;
                align-items: center;
                gap: 4px;
                min-height: 28px;
                padding: 0 10px;
                border-radius: 9px;
                border: 1px solid var(--tl-border);
                background: var(--tl-card);
                color: var(--tl-muted);
                font-family: var(--tl-font);
                font-size: 10.5px;
                font-weight: 700;
                cursor: pointer;
                touch-action: manipulation;
            }
            .tl-allbtn.is-done { color: var(--tl-accent); border-color: var(--tl-accent); }
            .tl-progress {
                height: 4px;
                border-radius: 99px;
                background: rgba(128, 128, 128, 0.18);
                margin-top: 7px;
                overflow: hidden;
            }
            .tl-progress span {
                display: block;
                height: 100%;
                border-radius: 99px;
                background: linear-gradient(90deg, var(--tl-accent-solid), var(--tl-accent));
                transition: width 0.28s var(--tl-ease);
            }

            /* ---------- بدنه ---------- */
            .tl-body {
                flex: 1;
                min-height: 0;
                overflow-y: auto;
                overscroll-behavior: contain;
                -webkit-overflow-scrolling: touch;
                padding: 2px 14px 108px;
            }
            .tl-empty {
                text-align: center;
                padding: 40px 20px;
                color: var(--tl-muted);
                font-size: 12.5px;
                line-height: 1.95;
            }
            .tl-empty b { display: block; font-size: 14.5px; color: var(--tl-text); font-weight: 800; margin-bottom: 4px; }

            /* ---------- کارت لیست شیشه‌ای جمع‌وجور (Compact Frosted Glass — سریع و 60fps) ---------- */
            .tl-card {
                position: relative;
                display: flex;
                flex-direction: column;
                margin-bottom: 8px;
                border-radius: 16px;
                background: var(--tl-glass-surface);
                border: 1px solid var(--tl-glass-rim);
                color: var(--tl-text);
                overflow: hidden;
                contain: layout style paint;
                box-shadow: inset 0 1px 0 var(--tl-glass-top), var(--tl-glass-shadow);
                backdrop-filter: blur(var(--tl-glass-blur)) saturate(112%);
                -webkit-backdrop-filter: blur(var(--tl-glass-blur)) saturate(112%);
                transition: transform 0.16s var(--tl-ease), opacity 0.2s var(--tl-ease), box-shadow 0.22s var(--tl-ease);
            }
            .tl-card[data-tone] {
                background: linear-gradient(
                    135deg,
                    color-mix(in srgb, var(--tone) 26%, var(--tl-glass-surface)) 0%,
                    color-mix(in srgb, var(--tone) 11%, var(--tl-glass-surface)) 100%
                );
                border-color: color-mix(in srgb, var(--tone) 42%, var(--tl-glass-rim));
            }
            body.tilo-theme-day .tl-card[data-tone] {
                background: linear-gradient(
                    135deg,
                    color-mix(in srgb, var(--tone) 19%, rgba(255, 255, 255, 0.78)) 0%,
                    color-mix(in srgb, var(--tone) 8%, rgba(255, 255, 255, 0.68)) 100%
                );
                border-color: color-mix(in srgb, var(--tone) 36%, rgba(255, 255, 255, 0.94));
            }
            #tltb-root[data-glow="1"] .tl-card[data-tone]:not(.is-done) {
                box-shadow:
                    inset 0 1px 0 var(--tl-glass-top),
                    0 5px 18px -4px var(--tone-glow, rgba(16, 185, 129, 0.28)),
                    0 0 0 1px var(--tone-border, var(--tl-border));
            }
            body.tilo-theme-day #tltb-root[data-glow="1"] .tl-card[data-tone]:not(.is-done) {
                box-shadow:
                    inset 0 1px 0 var(--tl-glass-top),
                    0 6px 16px -5px var(--tone-glow, rgba(16, 185, 129, 0.22)),
                    var(--tl-glass-shadow);
            }
            @supports not (background: color-mix(in srgb, red 10%, blue)) {
                .tl-card[data-tone] {
                    background: var(--tone-fallback, var(--tl-card));
                    border-color: var(--tone-border, var(--tl-border));
                }
            }
            @supports not (backdrop-filter: blur(1px)) {
                .tl-card[data-tone] {
                    background: var(--tone-fallback, var(--tl-card));
                }
            }
            .tl-card[data-tone]::before {
                content: '';
                position: absolute;
                top: 8px;
                bottom: 8px;
                right: 0;
                width: 3.5px;
                border-radius: 4px 0 0 4px;
                background: var(--tone);
                pointer-events: none;
            }
            .tl-card-top {
                display: flex;
                align-items: center;
                gap: 9px;
                padding: 8px 11px 8px 9px;
            }
            .tl-check {
                position: relative;
                flex: none;
                width: 44px;
                height: 44px;
                margin: -6px -4px -6px -6px;
                border: none;
                background: transparent;
                color: transparent;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                padding: 0;
                touch-action: manipulation;
            }
            .tl-check-dot {
                position: relative;
                width: 27px;
                height: 27px;
                border-radius: 50%;
                border: 2px solid var(--tone, var(--tl-accent));
                background: rgba(255, 255, 255, 0.08);
                color: transparent;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 13px;
                font-weight: 900;
                line-height: 1;
                transition: transform 0.18s var(--tl-ease), background-color 0.2s var(--tl-ease), color 0.18s ease;
            }
            .tl-check:active .tl-check-dot { transform: scale(0.90); }
            .tl-card.is-done .tl-check-dot {
                background: var(--tone, var(--tl-accent));
                color: var(--tone-fg, #ffffff);
            }
            .tl-check-dot::after {
                content: '';
                position: absolute;
                inset: -3px;
                border-radius: 50%;
                border: 2px solid var(--tone, var(--tl-accent));
                opacity: 0;
                pointer-events: none;
            }
            .tl-check.is-just-done .tl-check-dot {
                animation: tl-check-settle 0.22s var(--tl-ease);
            }
            .tl-check.is-just-done .tl-check-dot::after {
                animation: tl-check-ring 0.26s ease-out;
            }
            .tl-empty-cta {
                margin-top: 14px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                min-height: 44px;
                padding: 0 20px;
                border: none;
                border-radius: 13px;
                background: var(--tl-accent-solid);
                color: var(--tl-on-accent);
                font-family: var(--tl-font);
                font-size: 13px;
                font-weight: 800;
                cursor: pointer;
                touch-action: manipulation;
            }
            .tl-card-main {
                flex: 1;
                min-width: 0;
                cursor: pointer;
                text-align: right;
            }
            .tl-meta-line {
                display: flex;
                align-items: center;
                gap: 6px;
                flex-wrap: wrap;
                line-height: 1.3;
            }
            .tl-time-range {
                font-size: 11.5px;
                font-weight: 800;
                color: var(--tone-text, var(--tl-accent));
                direction: ltr;
                unicode-bidi: isolate;
                font-variant-numeric: tabular-nums;
                letter-spacing: 0.2px;
            }
            .tl-dur {
                font-size: 10px;
                font-weight: 700;
                color: var(--tl-muted);
                direction: ltr;
                unicode-bidi: isolate;
                font-variant-numeric: tabular-nums;
                background: rgba(0, 0, 0, 0.14);
                padding: 1px 6px;
                border-radius: 99px;
            }
            body.tilo-theme-day .tl-dur { background: rgba(18, 36, 26, 0.07); }
            .tl-chip {
                display: inline-flex;
                align-items: center;
                gap: 3px;
                height: 19px;
                padding: 0 7px;
                border-radius: 99px;
                font-size: 10px;
                font-weight: 800;
                background: rgba(0, 0, 0, 0.14);
                color: var(--tone-text, var(--tl-accent));
                border: 1px solid var(--tone-border, var(--tl-border));
            }
            body.tilo-theme-day .tl-chip { background: rgba(255, 255, 255, 0.72); }
            .tl-chip.domino {
                color: var(--tl-warning);
                border-color: rgba(245, 158, 11, 0.45);
            }
            body.tilo-theme-day .tl-chip.domino { color: #b45309; }
            .tl-title {
                margin-top: 3px;
                font-size: 13.8px;
                font-weight: 800;
                line-height: 1.42;
                color: var(--tl-text);
                overflow: hidden;
                text-overflow: ellipsis;
                display: -webkit-box;
                -webkit-line-clamp: 2;
                -webkit-box-orient: vertical;
            }
            .tl-note {
                margin-top: 2px;
                font-size: 11px;
                color: var(--tl-muted);
                line-height: 1.5;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .tl-note.is-expanded {
                white-space: normal;
                margin-top: 4px;
                background: rgba(0, 0, 0, 0.14);
                padding: 5px 8px;
                border-radius: 9px;
            }
            body.tilo-theme-day .tl-note.is-expanded { background: rgba(18, 36, 26, 0.05); }

            .tl-card-side {
                flex: none;
                display: flex;
                align-items: center;
                gap: 4px;
            }
            .tl-mini-btn {
                min-width: 31px;
                min-height: 31px;
                padding: 0 7px;
                border-radius: 9px;
                border: 1px solid rgba(255, 255, 255, 0.12);
                background: rgba(0, 0, 0, 0.16);
                color: var(--tl-text);
                font-family: var(--tl-font);
                font-size: 11.5px;
                font-weight: 800;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 4px;
                touch-action: manipulation;
                font-variant-numeric: tabular-nums;
                transition: transform 0.12s var(--tl-ease), background-color 0.14s ease;
            }
            body.tilo-theme-day .tl-mini-btn {
                background: rgba(255, 255, 255, 0.78);
                border-color: rgba(18, 36, 26, 0.11);
            }
            .tl-mini-btn:active { transform: scale(0.92); }
            .tl-mini-btn.is-on {
                background: var(--tl-accent-soft);
                border-color: var(--tl-accent);
                color: var(--tl-accent);
            }
            .tl-mini-btn.is-star { color: var(--tl-warning); border-color: rgba(245, 158, 11, 0.45); }
            body.tilo-theme-day .tl-mini-btn.is-star { color: #b45309; }
            .tl-mini-btn.is-danger { color: var(--tl-danger); }
            body.tilo-theme-day .tl-mini-btn.is-danger { color: #c53030; }
            .tl-mini-btn:disabled { opacity: 0.34; cursor: default; }

            .tl-card-actions {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
                flex-wrap: wrap;
                padding: 7px 10px 8px;
                border-top: 1px solid rgba(255, 255, 255, 0.1);
                background: rgba(0, 0, 0, 0.18);
            }
            body.tilo-theme-day .tl-card-actions {
                border-top-color: rgba(18, 36, 26, 0.08);
                background: rgba(255, 255, 255, 0.6);
            }
            .tl-act-grp { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
            .tl-ltr { direction: ltr; unicode-bidi: isolate; font-variant-numeric: tabular-nums; }

            .tl-card.is-done .tl-title { color: var(--tl-muted); text-decoration: line-through; text-decoration-thickness: 1.5px; }
            .tl-card.is-done { opacity: 0.72; }

            /* ---------- محور ساعتی (سبک تقویم گوگل + ضدهم‌پوشانی قطعی) ---------- */
            .tl-hr-hint {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 0 2px 8px;
                font-size: 11px;
                color: var(--tl-muted);
                font-weight: 600;
            }
            .tl-hint-btn {
                flex: none;
                min-height: 30px;
                padding: 0 10px;
                border-radius: 9px;
                border: 1px solid var(--tl-border);
                background: var(--tl-card);
                color: var(--tl-accent);
                font-family: var(--tl-font);
                font-size: 11px;
                font-weight: 800;
                cursor: pointer;
                touch-action: manipulation;
            }
            .tl-untimed { margin-bottom: 10px; }
            .tl-untimed-label {
                font-size: 10.5px;
                font-weight: 800;
                color: var(--tl-muted);
                margin: 0 2px 5px;
            }
            .tl-hr-day {
                position: relative;
                display: grid;
                grid-template-columns: 50px minmax(0, 1fr);
                direction: ltr;
                user-select: none;
                margin-top: 4px;
            }
            .tl-hr-axis { position: relative; height: 100%; }
            .tl-hr-label {
                position: absolute;
                right: 8px;
                transform: translateY(-50%);
                font-size: 10.5px;
                font-weight: 700;
                color: var(--tl-muted);
                font-variant-numeric: tabular-nums;
                line-height: 1;
                direction: ltr;
            }
            .tl-hr-canvas {
                position: relative;
                height: 100%;
                border-left: 1px solid var(--tl-border);
            }
            .tl-hr-line {
                position: absolute;
                left: 0;
                right: 0;
                height: 1px;
                background: var(--tl-border);
                opacity: 0.65;
                pointer-events: none;
                z-index: 0;
            }
            .tl-hr-line.is-half {
                background: transparent;
                border-top: 1px dashed var(--tl-border);
                opacity: 0.32;
            }
            .tl-hr-hit {
                position: absolute;
                left: 0;
                right: 0;
                border: none;
                background: transparent;
                padding: 0;
                margin: 0;
                z-index: 1;
                cursor: pointer;
                touch-action: manipulation;
            }
            .tl-hr-hit:hover { background: var(--tl-accent-soft); }
            .tl-hr-event {
                position: absolute;
                z-index: 3;
                border-radius: 10px;
                overflow: hidden;
                display: flex;
                align-items: stretch;
                direction: rtl;
                cursor: pointer;
                border: 1px solid rgba(255, 255, 255, 0.22);
                box-shadow: 0 2px 7px rgba(0, 0, 0, 0.18);
                contain: layout style paint;
                transition: transform 0.12s var(--tl-ease), opacity 0.15s ease;
            }
            .tl-hr-event:active { transform: scale(0.99); }
            #tltb-root[data-glow="1"] .tl-hr-event:not(.is-done) {
                box-shadow: 0 4px 15px -3px var(--ev-glow, rgba(16, 185, 129, 0.34)), 0 2px 6px rgba(0, 0, 0, 0.16);
            }
            .tl-hr-event.is-done { opacity: 0.52; }
            .tl-hr-event.is-done .tl-hr-title { text-decoration: line-through; }
            .tl-hr-event.is-domino { box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.72), 0 3px 10px rgba(0, 0, 0, 0.22); }
            .tl-hr-checkbox.is-just-done { animation: tl-check-settle 0.22s var(--tl-ease); }
            .tl-hr-accent {
                width: 4px;
                flex: none;
                background: var(--ev-bar, rgba(0, 0, 0, 0.28));
            }
            .tl-hr-check {
                width: 30px;
                flex: none;
                border: none;
                background: rgba(0, 0, 0, 0.12);
                color: inherit;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                padding: 0;
                touch-action: manipulation;
            }
            .tl-hr-checkbox {
                width: 16px;
                height: 16px;
                border-radius: 5px;
                border: 1.8px solid currentColor;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 10px;
                font-weight: 900;
                line-height: 1;
            }
            .tl-hr-checkbox.on { background: currentColor; }
            .tl-hr-checkbox i { font-style: normal; color: transparent; }
            .tl-hr-checkbox.on i { color: #0e1613; }
            .tl-hr-body {
                flex: 1;
                min-width: 0;
                padding: 3px 7px;
                display: flex;
                flex-direction: column;
                justify-content: center;
                gap: 1px;
                text-align: right;
            }
            .tl-hr-title {
                font-size: 12px;
                font-weight: 800;
                line-height: 1.25;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .tl-hr-time {
                font-size: 10px;
                font-weight: 700;
                opacity: 0.9;
                direction: ltr;
                unicode-bidi: isolate;
                text-align: right;
                font-variant-numeric: tabular-nums;
            }
            .tl-hr-nudge {
                flex: none;
                display: flex;
                flex-direction: column;
                justify-content: center;
                gap: 2px;
                padding: 2px 4px;
                background: rgba(0, 0, 0, 0.14);
            }
            .tl-hr-nudge button {
                border: none;
                border-radius: 5px;
                background: rgba(255, 255, 255, 0.2);
                color: inherit;
                font-size: 9px;
                font-weight: 800;
                padding: 2px 4px;
                cursor: pointer;
                line-height: 1.1;
                direction: ltr;
                font-variant-numeric: tabular-nums;
                touch-action: manipulation;
            }
            .tl-hr-now {
                position: absolute;
                left: 0;
                right: 0;
                height: 2px;
                background: var(--tl-now);
                z-index: 8;
                pointer-events: none;
            }
            .tl-hr-now-dot {
                position: absolute;
                left: -5px;
                top: -4px;
                width: 10px;
                height: 10px;
                border-radius: 50%;
                background: var(--tl-now);
                box-shadow: 0 0 0 3px rgba(242, 139, 130, 0.24);
            }
            .tl-hr-now-pill {
                position: absolute;
                left: -46px;
                top: -9px;
                background: var(--tl-now);
                color: #ffffff;
                font-size: 9.5px;
                font-weight: 800;
                padding: 1px 5px;
                border-radius: 6px;
                font-variant-numeric: tabular-nums;
                direction: ltr;
            }

            /* ---------- نمای ماه ---------- */
            .tl-month-nav {
                flex: none;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 0 14px 8px;
            }
            .tl-month-nav .tl-iconbtn { min-width: 38px; min-height: 38px; width: 38px; height: 38px; font-size: 18px; }
            .tl-month-title { font-size: 15px; font-weight: 800; }
            .tl-month-dow {
                flex: none;
                display: grid;
                grid-template-columns: repeat(7, 1fr);
                gap: 4px;
                padding: 0 14px 5px;
            }
            .tl-month-dow span {
                text-align: center;
                font-size: 10.5px;
                font-weight: 700;
                color: var(--tl-muted);
            }
            .tl-month-grid {
                display: grid;
                grid-template-columns: repeat(7, 1fr);
                gap: 4px;
            }
            .tl-month-cell {
                position: relative;
                min-height: 50px;
                border-radius: 12px;
                border: 1px solid transparent;
                background: var(--tl-glass-surface);
                color: var(--tl-text);
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: 5px;
                cursor: pointer;
                font-family: var(--tl-font);
                padding: 4px 0;
                touch-action: manipulation;
                transition: transform 0.12s var(--tl-ease), background-color 0.14s ease;
            }
            .tl-month-cell:active { transform: scale(0.95); }
            .tl-month-cell b { font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1.2; }
            .tl-month-cell.is-out { opacity: 0.3; background: transparent; }
            .tl-month-cell.is-today:not(.is-selected) { border-color: var(--tl-accent); background: var(--tl-accent-soft); }
            .tl-month-cell.is-today:not(.is-selected) b { color: var(--tl-accent); }
            .tl-month-cell.is-selected { background: var(--tl-accent-solid); color: var(--tl-on-accent); }
            .tl-month-dots { display: flex; align-items: center; gap: 3px; height: 5px; }
            .tl-month-dots i { display: block; width: 5px; height: 5px; border-radius: 50%; }
            .tl-month-cell.is-selected .tl-month-dots i { box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.55); }

            /* ---------- نوار پایین ثابت (افزودن بلاک + دکمه واضح عادت‌ها) ---------- */
            .tl-cta {
                flex: none;
                position: absolute;
                bottom: 0;
                left: 0;
                right: 0;
                z-index: 12;
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 12px 14px calc(12px + env(safe-area-inset-bottom, 0px));
                background: linear-gradient(180deg, transparent, var(--tl-bg) 44%);
                pointer-events: none;
            }
            .tl-cta-primary {
                pointer-events: auto;
                flex: 1;
                min-height: 48px;
                border: none;
                border-radius: 15px;
                background: var(--tl-accent-solid);
                color: var(--tl-on-accent);
                font-family: var(--tl-font);
                font-size: 14px;
                font-weight: 800;
                cursor: pointer;
                box-shadow: 0 8px 22px rgba(0, 0, 0, 0.26);
                touch-action: manipulation;
                transition: transform 0.14s var(--tl-ease);
            }
            .tl-cta-habits {
                pointer-events: auto;
                flex: none;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 7px;
                min-height: 48px;
                padding: 0 15px;
                border-radius: 15px;
                border: 1px solid color-mix(in srgb, var(--tl-accent) 34%, var(--tl-border));
                background: var(--tl-glass-surface);
                color: var(--tl-text);
                font-family: var(--tl-font);
                font-size: 13px;
                font-weight: 800;
                cursor: pointer;
                box-shadow: inset 0 1px 0 var(--tl-glass-top), 0 6px 18px rgba(0, 0, 0, 0.22);
                backdrop-filter: blur(10px);
                -webkit-backdrop-filter: blur(10px);
                touch-action: manipulation;
                transition: transform 0.14s var(--tl-ease), border-color 0.16s ease;
            }
            .tl-cta-habits-dot {
                width: 8px;
                height: 8px;
                border-radius: 3px;
                background: var(--tl-accent);
                transform: rotate(45deg);
                flex: none;
            }
            .tl-cta-primary:active, .tl-cta-habits:active { transform: scale(0.97); }

            /* ---------- پنل سبک عادت‌ها (جایگزین در نبود tilo-habits.js) ---------- */
            .tl-hb-tabs {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 4px;
                padding: 3px;
                border-radius: 12px;
                background: var(--tl-inset);
                border: 1px solid var(--tl-border);
            }
            .tl-hb-tab {
                min-height: 36px;
                border: none;
                border-radius: 9px;
                background: transparent;
                color: var(--tl-muted);
                font-family: var(--tl-font);
                font-size: 12px;
                font-weight: 800;
                cursor: pointer;
            }
            .tl-hb-tab.is-on { background: var(--tl-card); color: var(--tl-text); }
            .tl-hb-add { display: flex; gap: 7px; align-items: center; }
            .tl-hb-add .tl-input { flex: 1; }
            .tl-hb-add .tl-btn { flex: none; min-width: 74px; }
            .tl-hb-list { display: flex; flex-direction: column; gap: 6px; }
            .tl-hb-row {
                display: flex;
                align-items: center;
                gap: 8px;
                min-height: 46px;
                padding: 6px 10px;
                border-radius: 12px;
                border: 1px solid var(--tl-border);
                background: var(--tl-inset);
            }
            .tl-hb-row.is-done { opacity: 0.64; }
            .tl-hb-row.is-done .tl-hb-title { text-decoration: line-through; color: var(--tl-muted); }
            .tl-hb-chk {
                width: 34px;
                height: 34px;
                border-radius: 50%;
                border: none;
                background: transparent;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                padding: 0;
                flex: none;
            }
            .tl-hb-chk span {
                width: 22px;
                height: 22px;
                border-radius: 50%;
                border: 2px solid var(--tl-accent);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 11px;
                font-weight: 900;
                color: transparent;
                transition: background-color 0.18s var(--tl-ease), transform 0.18s var(--tl-ease);
            }
            .tl-hb-row.is-done .tl-hb-chk span {
                background: var(--tl-accent-solid);
                border-color: var(--tl-accent-solid);
                color: var(--tl-on-accent);
            }
            .tl-hb-title { flex: 1; min-width: 0; font-size: 13px; font-weight: 700; color: var(--tl-text); }

            /* ---------- باتم‌شیت‌ها و کشو ---------- */
            .tl-sheetwrap {
                position: absolute;
                inset: 0;
                z-index: 2147483200;
                display: flex;
                align-items: flex-end;
                justify-content: center;
            }
            .tl-sheetwrap.is-drawer { z-index: 2147483100; }
            .tl-backdrop {
                position: absolute;
                inset: 0;
                background: rgba(0, 0, 0, 0.48);
                pointer-events: auto;
            }
            .tl-sheet {
                position: relative;
                width: 100%;
                max-width: 620px;
                max-height: 90%;
                display: flex;
                flex-direction: column;
                background: var(--tl-card);
                border: 1px solid var(--tl-border);
                border-radius: 22px 22px 0 0;
                padding-bottom: env(safe-area-inset-bottom, 0px);
                overflow: hidden;
                box-shadow: 0 -12px 36px rgba(0, 0, 0, 0.3);
            }
            .tl-sheet-handle {
                width: 38px;
                height: 4px;
                border-radius: 99px;
                background: var(--tl-border);
                margin: 8px auto 0;
                flex: none;
            }
            .tl-sheet-head {
                flex: none;
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 10px 16px 10px;
                border-bottom: 1px solid var(--tl-border);
            }
            .tl-sheet-head h3 { margin: 0; flex: 1; font-size: 14.5px; font-weight: 800; text-align: right; }
            .tl-sheet-body {
                flex: 1;
                overflow-y: auto;
                overscroll-behavior: contain;
                -webkit-overflow-scrolling: touch;
                padding: 12px 16px 16px;
                display: flex;
                flex-direction: column;
                gap: 11px;
                text-align: right;
            }
            .tl-sheet-foot {
                flex: none;
                display: flex;
                gap: 8px;
                padding: 10px 16px 14px;
                border-top: 1px solid var(--tl-border);
            }

            /* ---------- کشوی ابزارها ---------- */
            .tl-drawer-list { display: flex; flex-direction: column; gap: 3px; }
            .tl-tool {
                display: flex;
                align-items: center;
                gap: 11px;
                width: 100%;
                min-height: 50px;
                padding: 9px 11px;
                border: none;
                border-radius: 13px;
                background: transparent;
                color: var(--tl-text);
                font-family: var(--tl-font);
                cursor: pointer;
                text-align: right;
                touch-action: manipulation;
                transition: background-color 0.14s ease;
            }
            .tl-tool:hover, .tl-tool:active { background: var(--tl-inset); }
            .tl-tool .tl-ico {
                flex: none;
                width: 38px;
                height: 38px;
                border-radius: 11px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 17px;
                background: var(--tl-inset);
                border: 1px solid var(--tl-border);
            }
            .tl-tool .tl-txt { flex: 1; min-width: 0; }
            .tl-tool .tl-txt b { display: block; font-size: 13px; font-weight: 800; }
            .tl-tool .tl-txt span { display: block; font-size: 11px; color: var(--tl-muted); margin-top: 1px; }
            .tl-tool .tl-arrow { flex: none; color: var(--tl-muted); font-size: 16px; }

            /* ---------- فرم‌ها ---------- */
            .tl-field { display: flex; flex-direction: column; gap: 5px; }
            .tl-field > label { font-size: 11.5px; font-weight: 800; color: var(--tl-muted); }
            .tl-input, .tl-textarea, .tl-select {
                width: 100%;
                min-height: 44px;
                border: 1px solid var(--tl-field-border);
                background: var(--tl-inset);
                color: var(--tl-text);
                border-radius: 12px;
                padding: 10px 12px;
                font-family: var(--tl-font);
                font-size: 14px;
                font-weight: 600;
                outline: none;
                text-align: right;
                direction: rtl;
            }
            @media (max-width: 767px) {
                .tl-input, .tl-textarea, .tl-select { font-size: 16px; }
            }
            .tl-input:focus, .tl-textarea:focus, .tl-select:focus { border-color: var(--tl-accent); }
            .tl-textarea { resize: vertical; min-height: 84px; line-height: 1.8; }
            .tl-select { appearance: none; }
            .tl-numinput {
                width: 96px;
                min-height: 44px;
                border: 1px solid var(--tl-field-border);
                background: var(--tl-inset);
                color: var(--tl-text);
                border-radius: 12px;
                padding: 8px 10px;
                font-family: var(--tl-font);
                font-size: 14.5px;
                font-weight: 800;
                outline: none;
                text-align: center;
                direction: ltr;
                font-variant-numeric: tabular-nums;
            }
            .tl-chiprow { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
            .tl-chipbtn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                min-height: 36px;
                padding: 0 11px;
                border-radius: 11px;
                border: 1px solid var(--tl-border);
                background: var(--tl-inset);
                color: var(--tl-text);
                font-family: var(--tl-font);
                font-size: 12px;
                font-weight: 800;
                cursor: pointer;
                touch-action: manipulation;
                font-variant-numeric: tabular-nums;
            }
            .tl-chipbtn.is-on { background: var(--tl-accent-soft); border-color: var(--tl-accent); color: var(--tl-accent); }
            .tl-swatch {
                width: 32px;
                height: 32px;
                border-radius: 11px;
                border: 2px solid transparent;
                cursor: pointer;
                padding: 0;
                flex: none;
            }
            .tl-swatch.is-on { border-color: var(--tl-text); box-shadow: 0 0 0 2px var(--tl-card) inset; }
            .tl-colorwrap { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
            .tl-colorinput {
                width: 32px;
                height: 32px;
                padding: 0;
                border: 1px dashed var(--tl-border);
                border-radius: 11px;
                background: transparent;
                cursor: pointer;
            }
            .tl-checkrow {
                display: flex;
                align-items: center;
                gap: 10px;
                min-height: 42px;
                padding: 8px 12px;
                border: 1px solid var(--tl-border);
                background: var(--tl-inset);
                border-radius: 12px;
                cursor: pointer;
                font-size: 12.5px;
                font-weight: 700;
            }
            .tl-checkrow input { width: 18px; height: 18px; accent-color: var(--tl-accent-solid); flex: none; }
            .tl-checkrow-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }

            .tl-banner {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                flex-wrap: wrap;
                padding: 9px 12px;
                border-radius: 12px;
                font-size: 11.8px;
                font-weight: 700;
                line-height: 1.6;
            }
            .tl-banner.warn { background: rgba(245, 158, 11, 0.14); color: var(--tl-warning); }
            body.tilo-theme-day .tl-banner.warn { color: #92400e; }
            .tl-banner.danger { background: rgba(239, 68, 68, 0.14); color: var(--tl-danger); }
            body.tilo-theme-day .tl-banner.danger { color: #b91c1c; }
            .tl-banner.info { background: var(--tl-accent-soft); color: var(--tl-accent); }
            .tl-muted-note { font-size: 11.5px; color: var(--tl-muted); line-height: 1.8; font-weight: 600; }

            .tl-btn {
                flex: 1;
                min-height: 45px;
                padding: 0 14px;
                border: none;
                border-radius: 13px;
                background: var(--tl-accent-solid);
                color: var(--tl-on-accent);
                font-family: var(--tl-font);
                font-size: 13.5px;
                font-weight: 800;
                cursor: pointer;
                touch-action: manipulation;
                transition: transform 0.12s var(--tl-ease);
            }
            .tl-btn:active { transform: scale(0.98); }
            .tl-btn.ghost { flex: none; background: transparent; color: var(--tl-text); border: 1px solid var(--tl-border); }
            .tl-btn.danger-ghost { flex: none; background: transparent; color: var(--tl-danger); border: 1px solid var(--tl-danger); }
            body.tilo-theme-day .tl-btn.danger-ghost { color: #c53030; border-color: #c53030; }

            /* ---------- چرخ ساعت لمسی ---------- */
            .tl-time-panel {
                background: var(--tl-inset);
                border: 1px solid var(--tl-border);
                border-radius: 15px;
                padding: 10px 10px 12px;
            }
            .tl-time-summary {
                display: flex;
                align-items: baseline;
                justify-content: center;
                gap: 10px;
                margin-bottom: 8px;
            }
            .tl-time-summary .tl-time-range {
                font-size: 19px;
                font-weight: 900;
                font-variant-numeric: tabular-nums;
                direction: ltr;
                unicode-bidi: isolate;
                color: var(--tl-text);
                letter-spacing: 0.4px;
            }
            .tl-time-summary .tl-time-dur { font-size: 11.5px; font-weight: 700; color: var(--tl-accent); }
            .tl-wheel-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
            .tl-wheel-card {
                background: var(--tl-card);
                border: 1px solid var(--tl-border);
                border-radius: 13px;
                padding: 6px 6px 8px;
                min-width: 0;
            }
            .tl-wheel-title { font-size: 11px; font-weight: 800; color: var(--tl-muted); text-align: center; margin-bottom: 4px; }
            .tl-wheel-pair {
                position: relative;
                display: grid;
                grid-template-columns: 1fr 12px 1fr;
                align-items: center;
                height: 108px;
                direction: ltr;
                overflow: hidden;
            }
            .tl-wheel-band {
                position: absolute;
                left: 3px;
                right: 3px;
                top: 36px;
                height: 36px;
                border-radius: 8px;
                background: var(--tl-accent-soft);
                border-top: 1px solid var(--tl-border);
                border-bottom: 1px solid var(--tl-border);
                pointer-events: none;
                z-index: 1;
            }
            .tl-wheel-colon {
                text-align: center;
                font-family: ui-monospace, monospace;
                font-size: 15px;
                font-weight: 900;
                color: var(--tl-accent);
                position: relative;
                z-index: 2;
                pointer-events: none;
            }
            .tl-wheel-col {
                height: 108px;
                overflow-y: auto;
                scroll-snap-type: y mandatory;
                scrollbar-width: none;
                padding: 36px 0;
                position: relative;
                z-index: 2;
                -webkit-overflow-scrolling: touch;
                overscroll-behavior: contain;
            }
            .tl-wheel-col::-webkit-scrollbar { display: none; }
            .tl-wheel-item {
                height: 36px;
                display: flex;
                align-items: center;
                justify-content: center;
                scroll-snap-align: center;
                font-family: ui-monospace, monospace;
                font-size: 13.5px;
                font-weight: 700;
                color: var(--tl-muted);
                opacity: 0.42;
                cursor: pointer;
                user-select: none;
                font-variant-numeric: tabular-nums;
            }
            .tl-wheel-item.active { color: var(--tl-accent); opacity: 1; font-size: 15.5px; font-weight: 900; }
            .tl-dur-chips { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; margin-top: 9px; }
            .tl-dur-chips .tl-chipbtn { min-height: 30px; padding: 0 10px; font-size: 11px; }

            /* ---------- پیش‌نمایش پیست، انرژی، سطل، اشتراک ---------- */
            .tl-preview-item {
                display: flex;
                align-items: flex-start;
                gap: 9px;
                padding: 8px 10px;
                border-radius: 11px;
                border: 1px solid var(--tl-border);
                font-size: 12px;
                line-height: 1.65;
            }
            .tl-preview-item input { margin-top: 4px; flex: none; accent-color: var(--tl-accent-solid); }
            .tl-preview-item.is-unchecked { opacity: 0.45; }
            .tl-preview-item .tl-pv-head b { font-weight: 800; font-variant-numeric: tabular-nums; direction: ltr; unicode-bidi: isolate; }
            .tl-preview-item .tl-pv-warn { color: var(--tl-warning); font-size: 10.5px; font-weight: 700; }

            .tl-energybar {
                display: flex;
                height: 11px;
                border-radius: 99px;
                overflow: hidden;
                background: var(--tl-inset);
                border: 1px solid var(--tl-border);
            }
            .tl-energybar div { height: 100%; }
            .tl-energy-row { display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; font-weight: 700; color: var(--tl-muted); }
            .tl-energy-row .tl-er-head { display: flex; justify-content: space-between; }
            .tl-energy-row .tl-er-head strong { color: var(--tl-text); }
            .tl-energy-track { height: 5px; border-radius: 99px; background: var(--tl-inset); overflow: hidden; }
            .tl-energy-track div { height: 100%; border-radius: 99px; }

            .tl-tr-item {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 8px 10px;
                border: 1px solid var(--tl-border);
                border-radius: 11px;
                background: var(--tl-inset);
                font-size: 12px;
                font-weight: 700;
            }
            .tl-tr-item input { accent-color: var(--tl-accent-solid); width: 17px; height: 17px; flex: none; }
            .tl-tr-item span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            .tl-tr-item em { font-style: normal; color: var(--tl-muted); font-size: 10.5px; direction: ltr; unicode-bidi: isolate; }

            .tl-share-controls { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
            .tl-share-preview-box {
                background: var(--tl-inset);
                border: 1px solid var(--tl-border);
                border-radius: 13px;
                padding: 8px;
                max-height: 44dvh;
                overflow-y: auto;
            }
            .tl-share-img { width: 100%; border-radius: 10px; display: block; }

            /* ---------- توست ---------- */
            html body > #tltb-toast {
                position: fixed !important;
                bottom: calc(24px + env(safe-area-inset-bottom, 0px));
                left: 50%;
                transform: translateX(-50%) translateY(10px);
                z-index: 2147483600 !important;
                display: block !important;
                max-width: min(88vw, 420px);
                padding: 9px 16px;
                border-radius: 12px;
                background: var(--t-card, #18231e);
                color: var(--t-text, #eef5f0);
                border: 1px solid var(--t-border, rgba(161, 207, 182, 0.25));
                font-family: Vazirmatn, Tahoma, sans-serif;
                font-size: 12px;
                font-weight: 700;
                text-align: center;
                opacity: 0;
                pointer-events: none !important;
                transition: opacity 0.18s ease, transform 0.2s var(--tl-ease);
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
            }
            html body > #tltb-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

            /* ---------- انیمیشن‌های فقط-GPU (سبک، نرم و بدون لگ) ---------- */
            @media (prefers-reduced-motion: no-preference) {
                .tl-panel.is-entering { animation: tl-panel-in 0.22s var(--tl-ease); }
                @keyframes tl-panel-in {
                    from { opacity: 0; transform: translateY(14px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .tl-body.is-swap { animation: tl-body-fade 0.16s var(--tl-ease); }
                @keyframes tl-body-fade {
                    from { opacity: 0.45; transform: translateY(5px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .tl-sheet { animation: tl-sheet-up 0.2s var(--tl-ease); }
                @keyframes tl-sheet-up {
                    from { transform: translateY(22px); opacity: 0.5; }
                    to { transform: translateY(0); opacity: 1; }
                }
                .tl-backdrop { animation: tl-fade 0.16s ease; }
                @keyframes tl-fade { from { opacity: 0; } to { opacity: 1; } }
                @keyframes tl-check-settle {
                    0% { transform: scale(0.86); }
                    60% { transform: scale(1.07); }
                    100% { transform: scale(1); }
                }
                @keyframes tl-check-ring {
                    0% { transform: scale(0.95); opacity: 0.48; }
                    100% { transform: scale(1.52); opacity: 0; }
                }
            }
            @media (prefers-reduced-motion: reduce) {
                #tltb-root *, html body > #tltb-toast { animation: none !important; transition-duration: 0.01ms !important; }
            }

            .tl-body::-webkit-scrollbar, .tl-sheet-body::-webkit-scrollbar { width: 4px; }
            .tl-body::-webkit-scrollbar-thumb, .tl-sheet-body::-webkit-scrollbar-thumb {
                background: var(--tl-border);
                border-radius: 99px;
            }

            /* ---------- دسکتاپ / ویندوز (≥768px) ---------- */
            @media (min-width: 768px) {
                #tltb-root { --tl-glass-blur: 10px; }
                .tl-panel {
                    inset: 18px auto 18px 50%;
                    transform: translateX(-50%);
                    width: min(780px, calc(100vw - 48px));
                    border-radius: 24px;
                    border: 1px solid var(--tl-border);
                    box-shadow: 0 28px 72px rgba(0, 0, 0, 0.44);
                }
                @keyframes tl-panel-in {
                    from { opacity: 0; transform: translateX(-50%) scale(0.98); }
                    to { opacity: 1; transform: translateX(-50%) scale(1); }
                }
                .tl-head { padding: 18px 22px 10px; }
                .tl-head-title b { font-size: 21px; }
                .tl-viewbar { margin: 0 20px 10px; }
                .tl-week-wrap { padding: 0 14px 10px; }
                .tl-week-day { min-height: 54px; }
                .tl-summary { margin: 0 20px 10px; padding: 10px 14px; }
                .tl-body { padding: 2px 20px 112px; }
                .tl-card-top { padding: 9px 13px 9px 11px; }
                .tl-title { font-size: 14.5px; }
                .tl-hr-day { grid-template-columns: 58px minmax(0, 1fr); }
                .tl-hr-label { right: 10px; }
                .tl-hr-now-pill { left: -50px; }
                .tl-month-nav, .tl-month-dow { padding-left: 20px; padding-right: 20px; }
                .tl-month-cell { min-height: 62px; }
                .tl-month-cell b { font-size: 14px; }
                .tl-cta { padding: 14px 20px 18px; }
                .tl-sheet { border-radius: 22px; margin-bottom: 18px; max-height: 85%; }
                .tl-sheetwrap { padding: 16px; }
            }
        `;
        document.head.appendChild(style);
    }

    /* ==================== DOM پایه و Shell پایدار (ضد لگ) ==================== */

    function getRootEl() {
        let el = document.getElementById('tltb-root');
        if (!el) {
            el = document.createElement('div');
            el.id = 'tltb-root';
            document.body.appendChild(el);
        }
        return el;
    }

    function getToastEl() {
        let el = document.getElementById('tltb-toast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'tltb-toast';
            el.setAttribute('role', 'status');
            document.body.appendChild(el);
        }
        return el;
    }

    function ensureShell(root) {
        if (ui.shellMounted && root.querySelector('#tl-body')) return false;
        root.innerHTML = `
            <div class="tl-scrim" data-act="close"></div>
            <div class="tl-panel is-entering" id="tl-panel">
                <div id="tl-head-slot"></div>
                <div id="tl-viewbar-slot"></div>
                <div id="tl-top-slot"></div>
                <div id="tl-summary-slot"></div>
                <div class="tl-body" id="tl-body"></div>
                <div class="tl-cta">
                    <button type="button" class="tl-cta-primary" data-act="add">+ افزودن بلاک</button>
                    <button type="button" class="tl-cta-habits" data-act="open-habits" aria-label="عادت‌ها">
                        <span class="tl-cta-habits-dot" aria-hidden="true"></span>
                        <span>عادت‌ها</span>
                    </button>
                </div>
            </div>
            <div id="tl-drawer-slot"></div>
            <div id="tl-sheet-slot"></div>
        `;
        ui.shellMounted = true;
        const panel = root.querySelector('#tl-panel');
        if (panel) setTimeout(() => panel.classList.remove('is-entering'), 260);
        return true;
    }

    /* ==================== سازنده‌های HTML بخش اصلی ==================== */

    function renderHeaderHtml() {
        const info = getPersianDateInfo(ui.selectedDate);
        const isToday = ui.selectedDate === getTehranTodayISO();
        const todayBtn = isToday ? '' : `<button type="button" class="tl-today-btn" data-act="go-today">امروز</button>`;
        const notifyBtn = hasNotifyBridge()
            ? `<button type="button" class="tl-iconbtn" data-act="open-notify" aria-label="یادآور و نوتیف" title="یادآور و نوتیف">🔔</button>`
            : '';
        return `
            <header class="tl-head">
                <div class="tl-head-title">
                    <b>${info.weekday} ${info.shortDate}</b>
                    <span>${info.fullDate}</span>
                </div>
                <div class="tl-head-actions">
                    ${todayBtn}
                    ${notifyBtn}
                    <button type="button" class="tl-iconbtn" data-act="open-drawer" aria-label="ابزارها" title="ابزارها">⋯</button>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close" aria-label="بستن" title="بستن">✕</button>
                </div>
            </header>
        `;
    }

    function renderViewbarHtml() {
        const items = [
            { id: 'list', label: 'لیست' },
            { id: 'hour', label: 'محور ساعتی' },
            { id: 'month', label: 'ماه' }
        ];
        return `
            <div class="tl-viewbar" role="tablist">
                ${items.map(it => `<button type="button" role="tab" class="tl-seg ${ui.viewMode === it.id ? 'is-on' : ''}" data-act="view-${it.id}">${it.label}</button>`).join('')}
            </div>
        `;
    }

    function renderWeekStripHtml() {
        const todayISO = getTehranTodayISO();
        const plannedSet = getPlannedDatesSet();
        const cells = WEEKDAY_KEYS.map((key, idx) => {
            const iso = addDaysISO(ui.weekStartISO, idx);
            const hasPlan = plannedSet.has(iso);
            const classes = ['tl-week-day'];
            if (iso === ui.selectedDate) classes.push('is-selected');
            if (iso === todayISO) classes.push('is-today');
            if (hasPlan) classes.push('has-plan');
            return `
                <button type="button" class="${classes.join(' ')}" data-act="pick-day" data-day="${iso}">
                    <i>${WEEKDAYS_SHORT_FA[idx]}</i>
                    <b>${getPersianDateInfo(iso).dayNum || '·'}</b>
                    <span class="tl-dot"></span>
                </button>
            `;
        }).join('');
        return `
            <div class="tl-week-wrap">
                <button type="button" class="tl-week-navbtn" data-act="week-prev" aria-label="هفته قبل" title="هفته قبل">›</button>
                <nav class="tl-week">${cells}</nav>
                <button type="button" class="tl-week-navbtn" data-act="week-next" aria-label="هفته بعد" title="هفته بعد">‹</button>
            </div>
        `;
    }

    function renderSummaryHtml(dayBlocks) {
        const total = dayBlocks.length;
        if (!total) return '';
        const done = dayBlocks.filter(b => b.done).length;
        const totalMins = dayBlocks.reduce((acc, b) => acc + (b.start !== null && b.end !== null && b.end > b.start ? b.end - b.start : 0), 0);
        const pct = Math.round((done / total) * 100);
        const allDone = done === total;
        return `
            <div class="tl-summary">
                <div class="tl-summary-row">
                    <span><b>${done}</b> از <b>${total}</b> انجام شد</span>
                    <span class="tl-summary-dur">· ${fmtDurShort(totalMins)}</span>
                    <button type="button" class="tl-allbtn ${allDone ? 'is-done' : ''}" data-act="toggle-all">
                        ${allDone ? 'برداشتن همه' : 'همه انجام شد'}
                    </button>
                </div>
                <div class="tl-progress"><span style="width:${pct}%"></span></div>
            </div>
        `;
    }

    function renderBlockCardHtml(b, index, totalCount) {
        const cat = CATEGORIES[b.category] || CATEGORIES.deep;
        const timed = b.start !== null && b.end !== null;
        const dur = timed ? b.end - b.start : 0;
        const timeText = timed ? `${minutesToHHMM(b.start)} – ${minutesToHHMM(b.end)}` : 'بدون ساعت';
        const fg = getContrastText(b.color);
        const isDay = isLightTheme();
        const toneText = mixWithDarkOrLight(b.color, isDay);
        const toneFallback = hexToRgba(b.color, isDay ? 0.16 : 0.24);
        const toneBorder = hexToRgba(b.color, isDay ? 0.36 : 0.46);
        const toneGlow = hexToRgba(b.color, isDay ? 0.28 : 0.38);
        const menuOpen = ui.openCardMenuId === b.id;
        const noteExpanded = Boolean(ui.expandedNotes[b.id]);
        const isFirst = index === 0;
        const isLast = typeof totalCount === 'number' ? index >= totalCount - 1 : true;

        return `
            <article class="tl-card ${b.done ? 'is-done' : ''}" data-tone
                     style="--tone:${b.color}; --tone-fg:${fg}; --tone-text:${toneText}; --tone-fallback:${toneFallback}; --tone-border:${toneBorder}; --tone-glow:${toneGlow};"
                     data-id="${b.id}">
                <div class="tl-card-top">
                    <button type="button" class="tl-check" data-act="toggle-done" data-id="${b.id}" aria-label="انجام شد"><span class="tl-check-dot">✓</span></button>
                    <div class="tl-card-main" data-act="edit" data-id="${b.id}" role="button">
                        <div class="tl-meta-line">
                            <span class="tl-time-range">${timeText}</span>
                            ${timed ? `<span class="tl-dur">${fmtDurShort(dur)}</span>` : ''}
                            <span class="tl-chip">${cat.icon} ${cat.short}</span>
                            ${b.domino ? '<span class="tl-chip domino">⭐ سنگ بزرگ</span>' : ''}
                        </div>
                        <div class="tl-title">${escapeHtml(b.title)}</div>
                        ${b.note ? `<div class="tl-note ${noteExpanded ? 'is-expanded' : ''}">${escapeHtml(b.note)}</div>` : ''}
                    </div>
                    <div class="tl-card-side">
                        <button type="button" class="tl-mini-btn ${b.domino ? 'is-star' : ''}" data-act="toggle-domino" data-id="${b.id}" aria-label="سنگ بزرگ" title="سنگ بزرگ روز">${b.domino ? '⭐' : '☆'}</button>
                        <button type="button" class="tl-mini-btn ${menuOpen ? 'is-on' : ''}" data-act="card-menu" data-id="${b.id}" aria-label="اکشن‌های کارت" title="جابه‌جایی و ابزارها">⋯</button>
                    </div>
                </div>
                ${menuOpen ? `
                    <div class="tl-card-actions">
                        <div class="tl-act-grp">
                            <button type="button" class="tl-mini-btn" data-act="move-block" data-id="${b.id}" data-dir="-1" ${isFirst ? 'disabled' : ''} aria-label="انتقال به بالا" title="جابه‌جایی به بالا">↑</button>
                            <button type="button" class="tl-mini-btn" data-act="move-block" data-id="${b.id}" data-dir="1" ${isLast ? 'disabled' : ''} aria-label="انتقال به پایین" title="جابه‌جایی به پایین">↓</button>
                            ${timed ? `<button type="button" class="tl-mini-btn tl-ltr" data-act="nudge-block" data-id="${b.id}" data-delta="-15" title="15 دقیقه جلو">-15</button>` : ''}
                            ${timed ? `<button type="button" class="tl-mini-btn tl-ltr" data-act="nudge-block" data-id="${b.id}" data-delta="15" title="15 دقیقه عقب">+15</button>` : ''}
                        </div>
                        <div class="tl-act-grp">
                            ${b.note ? `<button type="button" class="tl-mini-btn" data-act="toggle-note" data-id="${b.id}">${noteExpanded ? 'بستن متن' : '📝 متن'}</button>` : ''}
                            <button type="button" class="tl-mini-btn" data-act="send-single-timer" data-id="${b.id}" title="ارسال به تایمر مطالعه">⏱ تایمر</button>
                            <button type="button" class="tl-mini-btn is-on" data-act="edit" data-id="${b.id}">✎ ویرایش</button>
                            <button type="button" class="tl-mini-btn is-danger" data-act="quick-delete" data-id="${b.id}" aria-label="حذف" title="حذف">🗑</button>
                        </div>
                    </div>
                ` : ''}
            </article>
        `;
    }

    function renderListBodyHtml(dayBlocks) {
        if (!dayBlocks.length) {
            return `
                <div class="tl-empty">
                    <b>این روز هنوز خالی است</b>
                    <button type="button" class="tl-empty-cta" data-act="add">+ افزودن بلاک</button>
                </div>
            `;
        }
        return dayBlocks.map((b, idx) => renderBlockCardHtml(b, idx, dayBlocks.length)).join('');
    }

    function renderHourBodyHtml(dayBlocks) {
        const timed = dayBlocks.filter(b => b.start !== null && b.end !== null && b.end > b.start);
        const untimed = dayBlocks.filter(b => b.start === null || b.end === null);
        const isToday = ui.selectedDate === getTehranTodayISO();
        const nowMins = getTehranNowMinutes();

        let rangeStart = DEFAULT_START_MIN;
        let rangeEnd = DEFAULT_END_MIN;
        if (timed.length) {
            rangeStart = Math.max(0, Math.min(rangeStart, Math.floor(Math.min(...timed.map(b => b.start)) / 60) * 60));
            rangeEnd = Math.min(1440, Math.max(rangeEnd, Math.ceil(Math.max(...timed.map(b => b.end)) / 60) * 60));
        }
        if (isToday) {
            rangeStart = Math.min(rangeStart, Math.max(0, Math.floor(nowMins / 60) * 60));
            rangeEnd = Math.max(rangeEnd, Math.min(1440, Math.ceil((nowMins + 60) / 60) * 60));
        }
        const PX = HOUR_HEIGHT_PX;
        const pxPerMin = PX / 60;
        const totalHeight = Math.round((rangeEnd - rangeStart) * pxPerMin);

        let axisHtml = '', linesHtml = '', hitsHtml = '';
        for (let m = rangeStart; m <= rangeEnd; m += 60) {
            const top = Math.round((m - rangeStart) * pxPerMin);
            if (m < rangeEnd) {
                axisHtml += `<div class="tl-hr-label" style="top:${top}px">${minutesToHHMM(m)}</div>`;
                linesHtml += `<div class="tl-hr-line" style="top:${top}px"></div>`;
                linesHtml += `<div class="tl-hr-line is-half" style="top:${top + PX / 2}px"></div>`;
                hitsHtml += `<button type="button" class="tl-hr-hit" style="top:${top}px;height:${PX / 2}px" data-act="add-slot" data-min="${m}" aria-label="افزودن در ${minutesToHHMM(m)}"></button>`;
                hitsHtml += `<button type="button" class="tl-hr-hit" style="top:${top + PX / 2}px;height:${PX / 2}px" data-act="add-slot" data-min="${m + 30}" aria-label="افزودن در ${minutesToHHMM(m + 30)}"></button>`;
            } else {
                linesHtml += `<div class="tl-hr-line" style="top:${top}px"></div>`;
            }
        }

        const layout = computeOverlapLayout(timed, pxPerMin);
        const eventsHtml = layout.map(item => {
            const b = item.b;
            const top = Math.round((item.start - rangeStart) * pxPerMin) + 1;
            const rawHeight = Math.round((b.end - item.start) * pxPerMin) - 3;
            const height = Math.max(MIN_EVENT_HEIGHT_PX, rawHeight);
            const colWidthPct = 100 / item.cols;
            const widthPct = colWidthPct * item.span;
            const rightPct = item.col * colWidthPct;
            const color = normalizeHex6(b.color);
            const barColor = darkenHex(color, 0.68);
            const glowColor = hexToRgba(color, isLightTheme() ? 0.30 : 0.42);
            const fg = getContrastText(color);
            const showTime = height >= 44;
            const showNudge = height >= 50 && item.cols <= 2;

            return `
                <div class="tl-hr-event ${b.done ? 'is-done' : ''} ${b.domino ? 'is-domino' : ''}"
                     data-act="edit" data-id="${b.id}" role="button"
                     style="top:${top}px; height:${height}px; right:calc(${rightPct.toFixed(3)}% + 2px); width:calc(${widthPct.toFixed(3)}% - 4px); background:${color}; color:${fg}; --ev-bar:${barColor}; --ev-glow:${glowColor};">
                    <span class="tl-hr-accent"></span>
                    <button type="button" class="tl-hr-check" data-act="toggle-done" data-id="${b.id}" aria-label="انجام شد">
                        <span class="tl-hr-checkbox ${b.done ? 'on' : ''}"><i>${b.done ? '✓' : ''}</i></span>
                    </button>
                    <div class="tl-hr-body">
                        <span class="tl-hr-title">${b.domino ? '⭐ ' : ''}${escapeHtml(b.title)}</span>
                        ${showTime ? `<span class="tl-hr-time">${minutesToHHMM(b.start)} – ${minutesToHHMM(b.end)}</span>` : ''}
                    </div>
                    ${showNudge ? `
                        <div class="tl-hr-nudge">
                            <button type="button" data-act="nudge-block" data-id="${b.id}" data-delta="-15" title="15 دقیقه جلو">-15</button>
                            <button type="button" data-act="nudge-block" data-id="${b.id}" data-delta="15" title="15 دقیقه عقب">+15</button>
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');

        const nowHtml = (isToday && nowMins >= rangeStart && nowMins <= rangeEnd)
            ? `<div class="tl-hr-now" id="tl-hr-now" style="top:${Math.round((nowMins - rangeStart) * pxPerMin)}px"><span class="tl-hr-now-dot"></span><span class="tl-hr-now-pill">${minutesToHHMM(nowMins)}</span></div>`
            : '';

        const hintBar = `
            <div class="tl-hr-hint">
                <span>روی هر ساعت خالی بزن تا سریع اضافه شود</span>
                ${!dayBlocks.length ? '<button type="button" class="tl-hint-btn" data-act="tool" data-tool="paste">پیست از متن</button>' : ''}
            </div>
        `;

        const untimedHtml = untimed.length ? `
            <div class="tl-untimed">
                <div class="tl-untimed-label">بدون ساعت</div>
                ${untimed.map((b, idx) => renderBlockCardHtml(b, idx, untimed.length)).join('')}
            </div>
        ` : '';

        return `
            ${hintBar}
            ${untimedHtml}
            <div class="tl-hr-day" style="height:${totalHeight}px" data-range-start="${rangeStart}">
                <div class="tl-hr-axis">${axisHtml}</div>
                <div class="tl-hr-canvas">
                    ${linesHtml}
                    ${hitsHtml}
                    ${eventsHtml}
                    ${nowHtml}
                </div>
            </div>
        `;
    }

    function buildMonthInfo(anchorISO) {
        const bounds = getJalaliMonthBounds(anchorISO) || getJalaliMonthBounds(getTehranTodayISO());
        if (!bounds) return { cells: [], bounds: null };
        const gridStart = getSaturdayOfWeekISO(bounds.first);
        const gridEnd = addDaysISO(getSaturdayOfWeekISO(bounds.last), 6);
        const todayISO = getTehranTodayISO();
        const cells = [];
        let cur = gridStart;
        let guard = 0;
        while (guard++ < 70) {
            const jp = getJalaliParts(cur);
            cells.push({
                iso: cur,
                dayNum: jp ? jp.day : '',
                inMonth: Boolean(jp && jp.month === bounds.month && jp.year === bounds.year),
                isToday: cur === todayISO,
                isSelected: cur === ui.selectedDate,
                blocks: getBlocksForDate(cur)
            });
            if (cur === gridEnd) break;
            cur = addDaysISO(cur, 1);
        }
        return { bounds, cells };
    }

    function renderMonthNavHtml() {
        return `
            <div class="tl-month-nav">
                <button type="button" class="tl-iconbtn" data-act="month-prev" aria-label="ماه قبل">›</button>
                <div class="tl-month-title">${getJalaliMonthTitle(ui.monthAnchor)}</div>
                <button type="button" class="tl-iconbtn" data-act="month-next" aria-label="ماه بعد">‹</button>
            </div>
        `;
    }

    function renderMonthDowHtml() {
        return `<div class="tl-month-dow">${WEEKDAYS_SHORT_FA.map(d => `<span>${d}</span>`).join('')}</div>`;
    }

    function renderMonthSummaryHtml(monthInfo) {
        const inMonth = monthInfo.cells.filter(c => c.inMonth);
        const activeDays = inMonth.filter(c => c.blocks.length > 0).length;
        const totalBlocks = inMonth.reduce((acc, c) => acc + c.blocks.length, 0);
        return `
            <div class="tl-summary">
                <div class="tl-summary-row">
                    <span><b>${activeDays}</b> روز دارای برنامه</span>
                    <span class="tl-summary-dur">· ${totalBlocks} بلاک</span>
                </div>
            </div>
        `;
    }

    function renderMonthBodyHtml(monthInfo) {
        return `
            <div class="tl-month-grid">
                ${monthInfo.cells.map(c => {
                    const dots = c.blocks.slice(0, 3).map(b => `<i style="background:${b.color};"></i>`).join('');
                    const cls = ['tl-month-cell'];
                    if (!c.inMonth) cls.push('is-out');
                    if (c.isToday) cls.push('is-today');
                    if (c.isSelected) cls.push('is-selected');
                    return `
                        <button type="button" class="${cls.join(' ')}" data-act="pick-day" data-day="${c.iso}">
                            <b>${c.dayNum}</b>
                            <span class="tl-month-dots">${dots}</span>
                        </button>
                    `;
                }).join('')}
            </div>
        `;
    }

    /* ==================== کشوی ابزارها (⋯) ==================== */

    function renderDrawerHtml() {
        if (!ui.drawerOpen) return '';
        const notifyReady = hasNotifyBridge();
        const visibleTools = TOOLS.filter(t => !t.requiresNotify || notifyReady);
        const rows = visibleTools.map(t => `
            <button type="button" class="tl-tool" data-act="tool" data-tool="${t.id}">
                <span class="tl-ico">${t.icon}</span>
                <span class="tl-txt"><b>${t.label}</b>${t.sub ? `<span>${t.sub}</span>` : ''}</span>
                <span class="tl-arrow">‹</span>
            </button>
        `).join('');
        return `
            <div class="tl-sheetwrap is-drawer">
                <div class="tl-backdrop" data-act="close-drawer"></div>
                <div class="tl-sheet">
                    <div class="tl-sheet-handle"></div>
                    <div class="tl-sheet-head">
                        <h3>ابزارهای برنامه</h3>
                        <button type="button" class="tl-iconbtn is-ghost" data-act="close-drawer" aria-label="بستن">✕</button>
                    </div>
                    <div class="tl-sheet-body">
                        <label class="tl-checkrow">
                            <input type="checkbox" data-act="toggle-glow" ${ui.prefs.blockGlow ? 'checked' : ''} />
                            <span>هاله رنگی ملایم دور بلاک‌ها</span>
                        </label>
                        <div class="tl-drawer-list">${rows}</div>
                    </div>
                </div>
            </div>
        `;
    }

    /* ==================== باتم‌شیت‌های ابزار ==================== */

    function renderHabitsSheetHtml() {
        const todayISO = getTehranTodayISO();
        const store = loadFallbackHabitsStore();
        const isTodos = ui.habitsTab === 'todos';
        const habits = store.habits.filter(h => h && h.status !== 'archived');
        const todos = store.todos.filter(Boolean);

        const listHtml = isTodos
            ? (todos.length ? todos.map(t => `
                <div class="tl-hb-row ${t.done ? 'is-done' : ''}">
                    <button type="button" class="tl-hb-chk" data-act="hb-toggle-todo" data-id="${escapeHtml(t.id)}" aria-label="انجام شد"><span>✓</span></button>
                    <span class="tl-hb-title">${escapeHtml(t.title)}</span>
                    <button type="button" class="tl-mini-btn is-danger" data-act="hb-del-todo" data-id="${escapeHtml(t.id)}" aria-label="حذف">✕</button>
                </div>
            `).join('') : '<div class="tl-muted-note" style="text-align:center; padding:18px 0;">کار روزانه‌ای ثبت نشده است.</div>')
            : (habits.length ? habits.map(h => {
                const done = isFallbackHabitDoneToday(h, todayISO);
                return `
                    <div class="tl-hb-row ${done ? 'is-done' : ''}">
                        <button type="button" class="tl-hb-chk" data-act="hb-toggle-habit" data-id="${escapeHtml(h.id)}" aria-label="انجام امروز"><span>✓</span></button>
                        <span class="tl-hb-title">${escapeHtml(h.title)}</span>
                        <button type="button" class="tl-mini-btn is-danger" data-act="hb-del-habit" data-id="${escapeHtml(h.id)}" aria-label="حذف">✕</button>
                    </div>
                `;
            }).join('') : '<div class="tl-muted-note" style="text-align:center; padding:18px 0;">هنوز عادتی اضافه نشده است.</div>');

        return `
            <div class="tl-sheet">
                <div class="tl-sheet-handle"></div>
                <div class="tl-sheet-head">
                    <h3>عادت‌ها و کارهای روزانه</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet" aria-label="بستن">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div class="tl-hb-tabs" role="tablist">
                        <button type="button" role="tab" class="tl-hb-tab ${!isTodos ? 'is-on' : ''}" data-act="hb-tab" data-tab="habits">عادت‌های روزانه (${habits.length})</button>
                        <button type="button" role="tab" class="tl-hb-tab ${isTodos ? 'is-on' : ''}" data-act="hb-tab" data-tab="todos">تودوی روزانه (${todos.length})</button>
                    </div>
                    <div class="tl-hb-add">
                        <input id="tl-hb-input" class="tl-input" type="text" value="${escapeHtml(ui.habitsDraft)}" placeholder="${isTodos ? 'کار روزانه جدید...' : 'عادت جدید (مثلاً 20 دقیقه مطالعه)...'}" data-act="hb-draft" />
                        <button type="button" class="tl-btn" data-act="hb-add">افزودن</button>
                    </div>
                    <div class="tl-hb-list">${listHtml}</div>
                </div>
            </div>
        `;
    }


    function renderPasteSheetHtml() {
        const p = ui.paste;
        let previewHtml = '';
        if (p.preview && Array.isArray(p.preview.blocks)) {
            const items = p.preview.blocks;
            const checkedCount = items.filter(b => b.selected).length;
            const targetDate = resolveTargetDateFromMode(p.target);
            const targetInfo = getPersianDateInfo(targetDate);
            const modeText = p.preview.apply === 'replace' ? 'جایگزینی کامل' : 'اضافه کردن';
            previewHtml = `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
                    <span style="font-size:11.5px; font-weight:800; color:var(--tl-accent);">
                        پیش‌نمایش (${checkedCount}/${items.length}) · ${targetInfo.weekday} ${targetInfo.shortDate}
                    </span>
                    <span style="display:flex; gap:5px;">
                        <button type="button" class="tl-chipbtn" data-act="paste-all" data-on="1">همه</button>
                        <button type="button" class="tl-chipbtn" data-act="paste-all" data-on="0">هیچ‌کدام</button>
                    </span>
                </div>
                ${items.map((b, idx) => {
                    const tLabel = (b.start !== null && b.end !== null) ? `${minutesToHHMM(b.start)} – ${minutesToHHMM(b.end)}` : 'بدون ساعت';
                    return `
                        <label class="tl-preview-item ${!b.selected ? 'is-unchecked' : ''}" style="background:${hexToRgba(b.color, 0.09)};">
                            <input type="checkbox" data-act="paste-chk" data-idx="${idx}" ${b.selected ? 'checked' : ''} />
                            <div style="flex:1; min-width:0;">
                                <div class="tl-pv-head"><b>${tLabel}</b> | ${escapeHtml(b.title || '(بدون عنوان)')} ${b.domino ? '⭐' : ''}</div>
                                ${b.note ? `<div style="font-size:10.5px; color:var(--tl-muted);">${escapeHtml(b.note)}</div>` : ''}
                                ${b.warnings && b.warnings.length ? `<div class="tl-pv-warn">⚠️ ${escapeHtml(b.warnings.join(' · '))}</div>` : ''}
                            </div>
                        </label>
                    `;
                }).join('')}
                <button type="button" class="tl-btn" data-act="apply-paste">اعمال ${checkedCount} پارت (${modeText} + پشتیبان خودکار)</button>
            `;
        }

        return `
            <div class="tl-sheet">
                <div class="tl-sheet-handle"></div>
                <div class="tl-sheet-head">
                    <h3>پیست برنامه از متن</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet" aria-label="بستن">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <textarea id="tl-paste-ta" class="tl-textarea" rows="5" data-act="paste-raw"
                        placeholder="مثال:&#10;07:15 تا 08:45 | حسابان 2 | دسته: عمیق | سنگ بزرگ&#10;15:30 تا 16:55 | فیزیک 3 | تست فصل 2">${escapeHtml(p.raw)}</textarea>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                        <div class="tl-field"><label>روز هدف</label>
                            <select id="tl-paste-target" class="tl-select" data-act="paste-target">${getDaySelectorOptionsHtml(p.target, true)}</select>
                        </div>
                        <div class="tl-field"><label>حالت اعمال</label>
                            <select id="tl-paste-mode" class="tl-select" data-act="paste-mode">
                                <option value="replace" ${p.apply === 'replace' ? 'selected' : ''}>جایگزینی کامل همان روز</option>
                                <option value="append" ${p.apply === 'append' ? 'selected' : ''}>اضافه به همان روز</option>
                            </select>
                        </div>
                    </div>
                    <button type="button" class="tl-btn ghost" data-act="parse-paste" style="flex:1;">پیش‌نمایش هوشمند متن</button>
                    ${previewHtml}
                </div>
            </div>
        `;
    }

    function renderCopySheetHtml() {
        const info = getPersianDateInfo(ui.selectedDate);
        const count = getBlocksForDate(ui.selectedDate).length;
        return `
            <div class="tl-sheet">
                <div class="tl-sheet-handle"></div>
                <div class="tl-sheet-head">
                    <h3>کپی روز به روز دیگر</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet" aria-label="بستن">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div style="font-size:12px; color:var(--tl-muted); font-weight:600;">
                        مبدأ: <strong style="color:var(--tl-text);">${info.weekday} (${info.shortDate})</strong> — ${count} تایم‌بلاک
                    </div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                        <div class="tl-field"><label>روز مقصد</label>
                            <select id="tl-copy-target" class="tl-select" data-act="copy-target">${getDaySelectorOptionsHtml(ui.copy.target, false)}</select>
                        </div>
                        <div class="tl-field"><label>حالت کپی</label>
                            <select id="tl-copy-mode" class="tl-select" data-act="copy-mode">
                                <option value="append" ${ui.copy.apply === 'append' ? 'selected' : ''}>اضافه به مقصد</option>
                                <option value="replace" ${ui.copy.apply === 'replace' ? 'selected' : ''}>جایگزینی مقصد</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="tl-sheet-foot">
                    <button type="button" class="tl-btn" data-act="exec-copy">کپی برنامه به روز مقصد</button>
                </div>
            </div>
        `;
    }

    function renderShiftSheetHtml() {
        const dayBlocks = getBlocksForDate(ui.selectedDate);
        const timed = dayBlocks.filter(b => b.start !== null && b.end !== null && b.end > b.start);
        const eligible = timed.filter(b => ui.shift.includeDone || !b.done);
        const chips = SHIFT_CHIPS.map(m => {
            const label = m > 0 ? `+${m}m` : `${m}m`;
            return `<button type="button" class="tl-chipbtn tl-ltr ${Number(ui.shift.delta) === m ? 'is-on' : ''}" data-act="shift-chip" data-delta="${m}">${label}</button>`;
        }).join('');

        let statusKind = 'info';
        let statusMsg = `${eligible.length} بلاک زمان‌دار جابه‌جا می‌شود (بدون محدودیت گذشته بودن ساعت).`;
        if (!timed.length) {
            statusKind = 'warn';
            statusMsg = 'در این روز هیچ بلاک زمان‌داری ثبت نشده است.';
        } else if (!eligible.length) {
            statusKind = 'warn';
            statusMsg = `همه ${timed.length} بلاک زمان‌دار این روز انجام شده‌اند؛ برای جابه‌جایی آن‌ها تیک «شامل انجام‌شده‌ها» را بزنید.`;
        }

        const selDelta = Number(ui.shift.delta) || 30;
        const applyLabel = selDelta > 0 ? `اعمال +${selDelta} دقیقه (عقب)` : `اعمال ${selDelta} دقیقه (جلو)`;

        return `
            <div class="tl-sheet">
                <div class="tl-sheet-handle"></div>
                <div class="tl-sheet-head">
                    <h3>تأخیر / جلو انداختن برنامه</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet" aria-label="بستن">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div class="tl-field">
                        <label>جابه‌جایی سریع (دقیقه)</label>
                        <div class="tl-chiprow">${chips}</div>
                    </div>

                    <div class="tl-field">
                        <label>مقدار دلخواه (دقیقه)</label>
                        <div class="tl-chiprow">
                            <input id="tl-shift-custom" class="tl-numinput" type="number" min="1" max="720" step="5" value="${escapeHtml(ui.shift.customMins)}" data-act="shift-custom" />
                            <button type="button" class="tl-chipbtn is-on" data-act="shift-custom-apply" data-sign="1">عقب (+)</button>
                            <button type="button" class="tl-chipbtn" data-act="shift-custom-apply" data-sign="-1">جلو (−)</button>
                        </div>
                    </div>

                    <label class="tl-checkrow">
                        <input type="checkbox" data-act="shift-include-done" ${ui.shift.includeDone ? 'checked' : ''} />
                        <span>شامل بلاک‌های انجام‌شده هم باشد</span>
                    </label>

                    <div class="tl-banner ${statusKind}">${statusMsg}</div>
                    <div class="tl-muted-note">مدت هر بلاک ثابت می‌ماند و ساعت‌ها درون بازه 00:00 تا 24:00 نگه داشته می‌شوند.</div>
                </div>
                <div class="tl-sheet-foot">
                    <button type="button" class="tl-btn" data-act="exec-shift">${applyLabel}</button>
                </div>
            </div>
        `;
    }

    function renderEnergySheetHtml() {
        const dayBlocks = getBlocksForDate(ui.selectedDate);
        const minsByCat = { deep: 0, general: 0, recovery: 0, growth: 0, health: 0 };
        let totalMins = 0;
        dayBlocks.forEach(b => {
            if (b.start !== null && b.end !== null && b.end > b.start) {
                const d = b.end - b.start;
                minsByCat[b.category] = (minsByCat[b.category] || 0) + d;
                totalMins += d;
            }
        });

        const studyMins = minsByCat.deep + minsByCat.general;
        const deepPct = totalMins > 0 ? Math.round((minsByCat.deep / totalMins) * 100) : 0;
        const recPct = totalMins > 0 ? Math.round((minsByCat.recovery / totalMins) * 100) : 0;
        let statusText = 'هنوز تایم‌بلاک زمان‌داری برای تحلیل ثبت نشده است.';
        if (totalMins > 0) {
            if (studyMins >= 180 && recPct < 10) statusText = '⚠️ استراحت کم است؛ بین پارت‌های سنگین کمی ریکاوری اضافه کن.';
            else if (deepPct > 70 && totalMins >= 240) statusText = '🔥 فشار کار عمیق بالاست؛ کمی استراحت بگذار.';
            else if (studyMins === 0) statusText = '📌 هنوز پارت درسی ثبت نشده است.';
            else if (recPct >= 10 && studyMins >= 120) statusText = '✅ تعادل انرژی و مطالعه عالی است.';
            else statusText = '🌿 ترکیب انرژی قابل قبول است.';
        }

        const segs = Object.values(CATEGORIES).filter(c => minsByCat[c.id] > 0).map(c => {
            const pct = (minsByCat[c.id] / totalMins) * 100;
            return `<div style="width:${pct.toFixed(1)}%; background:${c.defaultColor};"></div>`;
        }).join('');

        const legend = Object.values(CATEGORIES).filter(c => minsByCat[c.id] > 0).map(c => {
            const mins = minsByCat[c.id];
            const pct = Math.round((mins / totalMins) * 100);
            return `
                <div class="tl-energy-row">
                    <div class="tl-er-head">
                        <span>${c.icon} ${c.short}</span>
                        <span class="tl-ltr"><strong>${mins}m</strong> · ${pct}%</span>
                    </div>
                    <div class="tl-energy-track"><div style="width:${pct}%; background:${c.defaultColor};"></div></div>
                </div>
            `;
        }).join('');

        const studyBlocks = dayBlocks.filter(b => CATEGORIES[b.category]?.studyRelevant);
        const timerSection = studyBlocks.length ? `
            <div style="border-top:1px solid var(--tl-border); padding-top:10px; display:flex; flex-direction:column; gap:7px;">
                <div style="font-size:12px; font-weight:800;">ارسال پارت‌های درسی به صف تایمر</div>
                ${studyBlocks.map(b => `
                    <label class="tl-tr-item">
                        <input type="checkbox" data-act="timer-chk" data-id="${b.id}" ${ui.energyChecked[b.id] ? 'checked' : ''} />
                        <span>${escapeHtml(b.title)}</span>
                        <em>${b.start !== null ? fmtDurShort(b.end - b.start) : fmtDurShort(60)}</em>
                    </label>
                `).join('')}
                <button type="button" class="tl-btn" data-act="send-timer">ارسال انتخاب‌شده‌ها به تایمر ⏱</button>
            </div>
        ` : '';

        return `
            <div class="tl-sheet">
                <div class="tl-sheet-handle"></div>
                <div class="tl-sheet-head">
                    <h3>تعادل انرژی و تایمر</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet" aria-label="بستن">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div class="tl-energybar">${segs || ''}</div>
                    <div class="tl-banner warn">${statusText}</div>
                    ${legend}
                    ${timerSection}
                </div>
            </div>
        `;
    }

    function renderReviewSheetHtml() {
        const dayBlocks = getBlocksForDate(ui.selectedDate);
        const done = dayBlocks.filter(b => b.done).length;
        const rest = dayBlocks.length - done;
        const savedNote = (ui.store.finalized[ui.selectedDate] || {}).note || '';
        return `
            <div class="tl-sheet">
                <div class="tl-sheet-handle"></div>
                <div class="tl-sheet-head">
                    <h3>بازبینی شب</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet" aria-label="بستن">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:700;">
                        <span>انجام‌شده: <strong class="tl-ltr" style="color:var(--tl-accent);">${done}</strong></span>
                        <span>باقی‌مانده: <strong class="tl-ltr" style="color:var(--tl-warning);">${rest}</strong></span>
                    </div>
                    <textarea id="tl-review-ta" class="tl-textarea" rows="3" placeholder="امروز چطور گذشت؟">${escapeHtml(savedNote)}</textarea>
                </div>
                <div class="tl-sheet-foot">
                    <button type="button" class="tl-btn ghost" data-act="carry-tomorrow" ${rest ? '' : 'disabled style="opacity:.45;"'}>انتقال مانده‌ها به فردا</button>
                    <button type="button" class="tl-btn" data-act="save-review">ثبت در یادداشت‌ها 🌙</button>
                </div>
            </div>
        `;
    }

    function renderShareSheetHtml() {
        return `
            <div class="tl-sheet">
                <div class="tl-sheet-handle"></div>
                <div class="tl-sheet-head">
                    <h3>اشتراک‌گذاری برنامه</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet" aria-label="بستن">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div class="tl-share-controls">
                        <div class="tl-chiprow">
                            <button type="button" class="tl-chipbtn ${ui.shareScope === 'day' ? 'is-on' : ''}" data-act="share-scope" data-scope="day">همین روز</button>
                            <button type="button" class="tl-chipbtn ${ui.shareScope === 'week' ? 'is-on' : ''}" data-act="share-scope" data-scope="week">کل هفته</button>
                        </div>
                        <div class="tl-chiprow">
                            <button type="button" class="tl-chipbtn ${ui.shareTheme === 'dark' ? 'is-on' : ''}" data-act="share-theme" data-theme="dark">کارت تیره</button>
                            <button type="button" class="tl-chipbtn ${ui.shareTheme === 'light' ? 'is-on' : ''}" data-act="share-theme" data-theme="light">کارت روشن</button>
                        </div>
                    </div>
                    <div class="tl-share-preview-box">
                        ${ui.shareDataUrl
                            ? `<img src="${ui.shareDataUrl}" alt="پیش‌نمایش کارت برنامه" class="tl-share-img" />`
                            : '<div style="text-align:center; color:var(--tl-muted); font-size:12px; padding:22px;">در حال آماده‌سازی تصویر…</div>'
                        }
                    </div>
                </div>
                <div class="tl-sheet-foot">
                    <button type="button" class="tl-btn ghost" data-act="share-download">ذخیره PNG</button>
                    <button type="button" class="tl-btn ghost" data-act="share-copytext">کپی متن</button>
                    <button type="button" class="tl-btn" data-act="share-send">ارسال 📤</button>
                </div>
            </div>
        `;
    }

    function renderBackupSheetHtml() {
        const trash = ui.store.trash || [];
        const trashHtml = trash.length ? `
            <div style="display:flex; flex-direction:column; gap:5px;">
                <div style="font-size:12px; font-weight:800;">سطل بازیابی (${trash.length})</div>
                ${trash.slice(0, 12).map(t => `
                    <div class="tl-tr-item">
                        <span>${escapeHtml(t.title)}</span>
                        <em>${getPersianDateInfo(t.date).shortDate}</em>
                        <button type="button" class="tl-chipbtn" data-act="restore-trash" data-id="${t.id}">بازیابی</button>
                    </div>
                `).join('')}
            </div>
        ` : '<div style="color:var(--tl-muted); font-size:12px;">سطل بازیابی خالی است.</div>';

        return `
            <div class="tl-sheet">
                <div class="tl-sheet-handle"></div>
                <div class="tl-sheet-head">
                    <h3>سطل بازیابی و پشتیبان</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet" aria-label="بستن">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div class="tl-chiprow">
                        <button type="button" class="tl-chipbtn" data-act="export-json">دانلود پشتیبان ⬇️</button>
                        <label class="tl-chipbtn" style="cursor:pointer;">بازیابی فایل ⬆️
                            <input type="file" id="tl-import-file" accept=".json" style="display:none;" data-act="import-json" />
                        </label>
                        ${localStorage.getItem(BACKUP_KEY) ? '<button type="button" class="tl-chipbtn" data-act="restore-autobackup">بازگردانی بکاپ خودکار ↩️</button>' : ''}
                    </div>
                    ${trashHtml}
                </div>
            </div>
        `;
    }

    /* ==================== باتم‌شیت افزودن/ویرایش + چرخ ساعت لمسی ==================== */

    function renderWheelPairHtml(kind, mins) {
        const parts = minutesToWheelParts(mins);
        const isStart = kind === 'start';
        return `
            <div class="tl-wheel-card">
                <div class="tl-wheel-title">${isStart ? 'شروع' : 'پایان'}</div>
                <div class="tl-wheel-pair">
                    <div class="tl-wheel-band"></div>
                    <div class="tl-wheel-col" data-wheel-col="${kind}-h">
                        ${WHEEL_HOURS.map(v => `<div class="tl-wheel-item ${v === parts.h ? 'active' : ''}" data-wheel-val="${v}">${pad2(v)}</div>`).join('')}
                    </div>
                    <div class="tl-wheel-colon">:</div>
                    <div class="tl-wheel-col" data-wheel-col="${kind}-m">
                        ${WHEEL_MINUTES.map(v => `<div class="tl-wheel-item ${v === parts.m ? 'active' : ''}" data-wheel-val="${v}">${pad2(v)}</div>`).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    function renderEditSheetHtml() {
        const f = ui.form;
        if (!f) return '';
        const isEdit = Boolean(ui.sheetBlockId);
        const hasTime = f.hasTime !== false;
        const overlap = hasTime ? findOverlap(f.date, f.startMin, f.endMin, ui.sheetBlockId) : null;
        const overlapHtml = overlap ? `
            <div class="tl-banner danger">
                <span>تداخل با «${escapeHtml(overlap.title)}» (${minutesToHHMM(overlap.start)} – ${minutesToHHMM(overlap.end)})</span>
                <button type="button" class="tl-chipbtn" data-act="fix-overlap" style="margin-inline-start:auto;">جدا کردن خودکار</button>
            </div>
        ` : '';

        const catChips = Object.values(CATEGORIES).map(c => `
            <button type="button" class="tl-chipbtn ${f.category === c.id ? 'is-on' : ''}" data-act="form-cat" data-cat="${c.id}">${c.icon} ${c.short}</button>
        `).join('');

        const swatches = COLOR_PRESETS.map(c => `
            <button type="button" class="tl-swatch ${f.color === c ? 'is-on' : ''}" style="background:${c};" data-act="form-color" data-color="${c}" aria-label="${c}"></button>
        `).join('');
        const customSwatches = ui.customColors.map(c => `
            <button type="button" class="tl-swatch ${f.color === c ? 'is-on' : ''}" style="background:${c};" data-act="form-color" data-color="${c}" aria-label="${c}"></button>
        `).join('');

        const dur = Math.max(0, f.endMin - f.startMin);
        const durChips = [30, 45, 60, 90, 120].map(m => `
            <button type="button" class="tl-chipbtn tl-ltr ${dur === m ? 'is-on' : ''}" data-act="form-dur" data-min="${m}">${fmtDurShort(m)}</button>
        `).join('');

        const notifyRow = hasNotifyBridge() ? `
            <div class="tl-banner info">
                <span>🔔 یادآوری و نوتیف این بلاک از طریق سامانه اعلان مدیریت می‌شود</span>
                <button type="button" class="tl-chipbtn is-on" data-act="open-notify">تنظیم نوتیف</button>
            </div>
        ` : '';

        const editQuickRow = isEdit ? `
            <div class="tl-chiprow">
                ${hasTime ? `<button type="button" class="tl-chipbtn tl-ltr" data-act="form-nudge" data-delta="-15">-15m</button>` : ''}
                ${hasTime ? `<button type="button" class="tl-chipbtn tl-ltr" data-act="form-nudge" data-delta="15">+15m</button>` : ''}
                <button type="button" class="tl-chipbtn" data-act="send-single-timer" data-id="${ui.sheetBlockId}">⏱ ارسال به تایمر</button>
            </div>
        ` : '';

        return `
            <div class="tl-sheet">
                <div class="tl-sheet-handle"></div>
                <div class="tl-sheet-head">
                    <h3>${isEdit ? 'ویرایش تایم‌بلاک' : 'تایم‌بلاک جدید'}</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet" aria-label="بستن">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div class="tl-field">
                        <label>عنوان</label>
                        <input id="tl-f-title" class="tl-input" type="text" value="${escapeHtml(f.title)}" placeholder="مثلاً حسابان — فصل 3" data-act="form-title" />
                    </div>

                    <label class="tl-checkrow">
                        <input type="checkbox" data-act="form-hastime" ${hasTime ? 'checked' : ''} />
                        <span>دارای بازه ساعت مشخص</span>
                    </label>

                    ${hasTime ? `
                        <div class="tl-time-panel">
                            <div class="tl-time-summary">
                                <span id="tl-wheel-range" class="tl-time-range">${minutesToHHMM(f.startMin)} – ${minutesToHHMM(f.endMin)}</span>
                                <span id="tl-wheel-dur" class="tl-time-dur">${fmtDurFa(dur)}</span>
                            </div>
                            <div class="tl-wheel-grid">
                                ${renderWheelPairHtml('start', f.startMin)}
                                ${renderWheelPairHtml('end', f.endMin)}
                            </div>
                            <div class="tl-dur-chips">${durChips}</div>
                        </div>
                    ` : ''}
                    <div id="tl-overlap-slot">${overlapHtml}</div>

                    <div class="tl-field"><label>دسته</label><div class="tl-chiprow">${catChips}</div></div>
                    <div class="tl-field"><label>رنگ</label>
                        <div class="tl-colorwrap">${swatches}${customSwatches}
                            <input type="color" class="tl-colorinput" value="${isValidHex(f.color) ? f.color : '#10b981'}" data-act="form-color-input" aria-label="رنگ دلخواه" />
                        </div>
                        <label class="tl-checkrow" style="margin-top:4px;">
                            <input type="checkbox" data-act="toggle-glow" ${ui.prefs.blockGlow ? 'checked' : ''} />
                            <span>هاله رنگی ملایم دور بلاک‌ها</span>
                        </label>
                    </div>

                    <div class="tl-field">
                        <label>یادداشت (اختیاری)</label>
                        <input id="tl-f-note" class="tl-input" type="text" value="${escapeHtml(f.note)}" placeholder="نکته کوتاه" data-act="form-note" />
                    </div>

                    <div class="tl-checkrow-grid">
                        <label class="tl-checkrow"><input type="checkbox" data-act="form-done" ${f.done ? 'checked' : ''} /> انجام شد</label>
                        <label class="tl-checkrow"><input type="checkbox" data-act="form-domino" ${f.domino ? 'checked' : ''} /> ⭐ سنگ بزرگ</label>
                    </div>

                    ${editQuickRow}
                    ${notifyRow}
                </div>
                <div class="tl-sheet-foot">
                    ${isEdit ? '<button type="button" class="tl-btn danger-ghost" data-act="delete-block">حذف</button>' : ''}
                    <button type="button" class="tl-btn" data-act="save-block">ذخیره</button>
                </div>
            </div>
        `;
    }

    /* ==================== چرخ ساعت: منطق لمسی ==================== */

    function syncWheelPositions(scopeEl, smooth) {
        if (!ui.form || ui.form.hasTime === false) return;
        const f = ui.form;
        const sp = minutesToWheelParts(f.startMin);
        const ep = minutesToWheelParts(f.endMin);
        const targets = {
            'start-h': sp.h,
            'start-m': Math.round(sp.m / 5),
            'end-h': ep.h,
            'end-m': Math.round(ep.m / 5)
        };
        Object.keys(targets).forEach(key => {
            const col = scopeEl.querySelector(`[data-wheel-col="${key}"]`);
            if (!col) return;
            const idx = Math.max(0, targets[key]);
            const top = idx * WHEEL_ITEM_HEIGHT;
            if (smooth && typeof col.scrollTo === 'function') col.scrollTo({ top, behavior: 'smooth' });
            else col.scrollTop = top;
            col.querySelectorAll('.tl-wheel-item').forEach((item, i) => item.classList.toggle('active', i === idx));
        });
    }

    function setFormWheelValue(kind, isHour, val) {
        const f = ui.form;
        if (!f) return false;
        const cur = kind === 'start' ? f.startMin : f.endMin;
        const h = Math.floor(cur / 60);
        const m = Math.round((cur % 60) / 5) * 5;
        const nextH = isHour ? val : h;
        const nextM = isHour ? m : val;
        let total = Math.max(0, Math.min(1435, nextH * 60 + nextM));
        let clamped = false;
        if (kind === 'start') {
            const dur = Math.max(5, f.endMin - f.startMin);
            f.startMin = total;
            f.endMin = Math.min(1440, f.startMin + dur);
        } else {
            if (total <= f.startMin) {
                total = Math.min(1440, f.startMin + 5);
                clamped = true;
            }
            f.endMin = Math.max(f.startMin + 5, Math.min(1440, total));
        }
        return clamped;
    }

    function updateWheelSummary(scopeEl) {
        if (!ui.form) return;
        const f = ui.form;
        const rangeEl = scopeEl.querySelector('#tl-wheel-range');
        if (rangeEl) rangeEl.textContent = `${minutesToHHMM(f.startMin)} – ${minutesToHHMM(f.endMin)}`;
        const durEl = scopeEl.querySelector('#tl-wheel-dur');
        if (durEl) durEl.textContent = fmtDurFa(Math.max(0, f.endMin - f.startMin));
        const slot = scopeEl.querySelector('#tl-overlap-slot');
        if (slot) {
            const overlap = f.hasTime !== false ? findOverlap(f.date, f.startMin, f.endMin, ui.sheetBlockId) : null;
            slot.innerHTML = overlap ? `
                <div class="tl-banner danger">
                    <span>تداخل با «${escapeHtml(overlap.title)}» (${minutesToHHMM(overlap.start)} – ${minutesToHHMM(overlap.end)})</span>
                    <button type="button" class="tl-chipbtn" data-act="fix-overlap" style="margin-inline-start:auto;">جدا کردن خودکار</button>
                </div>` : '';
        }
    }

    function bindWheelColumns(scopeEl) {
        scopeEl.querySelectorAll('.tl-wheel-col').forEach(col => {
            const key = col.getAttribute('data-wheel-col');
            const isHour = key.endsWith('-h');
            const kind = key.indexOf('start') === 0 ? 'start' : 'end';
            const count = isHour ? WHEEL_HOURS.length : WHEEL_MINUTES.length;

            const applyScroll = () => {
                const idx = Math.max(0, Math.min(count - 1, Math.round(col.scrollTop / WHEEL_ITEM_HEIGHT)));
                col.querySelectorAll('.tl-wheel-item').forEach((item, i) => item.classList.toggle('active', i === idx));
                const clamped = setFormWheelValue(kind, isHour, isHour ? WHEEL_HOURS[idx] : WHEEL_MINUTES[idx]);
                updateWheelSummary(scopeEl);
                if (clamped) syncWheelPositions(scopeEl, true);
            };

            let ticking = false;
            col.addEventListener('scroll', () => {
                if (ticking) return;
                ticking = true;
                requestAnimationFrame(() => { ticking = false; applyScroll(); });
            }, { passive: true });

            col.querySelectorAll('.tl-wheel-item').forEach(item => {
                item.addEventListener('click', () => {
                    const val = Number(item.getAttribute('data-wheel-val'));
                    const idx = isHour ? val : Math.round(val / 5);
                    col.scrollTo({ top: idx * WHEEL_ITEM_HEIGHT, behavior: 'smooth' });
                    col.querySelectorAll('.tl-wheel-item').forEach((el, i) => el.classList.toggle('active', i === idx));
                    const clamped = setFormWheelValue(kind, isHour, val);
                    updateWheelSummary(scopeEl);
                    if (clamped) syncWheelPositions(scopeEl, true);
                });
            });
        });
    }

    /* ==================== رندر هوشمند و تفکیک‌شده (بدون لگ و بدون پرش اسکرول) ==================== */

    function renderDrawerOnly() {
        const slot = document.getElementById('tl-drawer-slot');
        if (!slot) return;
        slot.innerHTML = ui.drawerOpen ? renderDrawerHtml() : '';
    }

    function renderSheetOnly() {
        const slot = document.getElementById('tl-sheet-slot');
        if (!slot) return;
        if (!ui.sheet) {
            slot.innerHTML = '';
            return;
        }
        const map = {
            edit: renderEditSheetHtml,
            habits: renderHabitsSheetHtml,
            paste: renderPasteSheetHtml,
            copy: renderCopySheetHtml,
            shift: renderShiftSheetHtml,
            energy: renderEnergySheetHtml,
            review: renderReviewSheetHtml,
            share: renderShareSheetHtml,
            backup: renderBackupSheetHtml
        };
        const fn = map[ui.sheet];
        slot.innerHTML = fn ? `<div class="tl-sheetwrap"><div class="tl-backdrop" data-act="close-sheet"></div>${fn()}</div>` : '';
        if (ui.sheet === 'edit' && ui.form && ui.form.hasTime !== false) {
            syncWheelPositions(slot, false);
            bindWheelColumns(slot);
        }
    }

    function patchBlockDoneInDom(blockId, isDone) {
        const root = document.getElementById('tltb-root');
        if (!root) return false;
        const safeId = String(blockId).replace(/"/g, '\"');
        const card = root.querySelector(`.tl-card[data-id="${safeId}"]`);
        const hrEv = root.querySelector(`.tl-hr-event[data-id="${safeId}"]`);
        let patched = false;

        if (card) {
            card.classList.toggle('is-done', Boolean(isDone));
            const chk = card.querySelector('.tl-check');
            if (chk) {
                chk.classList.remove('is-just-done');
                if (isDone) {
                    void chk.offsetWidth;
                    chk.classList.add('is-just-done');
                    setTimeout(() => chk.classList.remove('is-just-done'), 320);
                }
            }
            patched = true;
        }
        if (hrEv) {
            hrEv.classList.toggle('is-done', Boolean(isDone));
            const box = hrEv.querySelector('.tl-hr-checkbox');
            if (box) {
                box.classList.toggle('on', Boolean(isDone));
                const icon = box.querySelector('i');
                if (icon) icon.textContent = isDone ? '✓' : '';
                box.classList.remove('is-just-done');
                if (isDone) {
                    void box.offsetWidth;
                    box.classList.add('is-just-done');
                    setTimeout(() => box.classList.remove('is-just-done'), 320);
                }
            }
            patched = true;
        }
        if (patched) {
            const sumSlot = root.querySelector('#tl-summary-slot');
            if (sumSlot && ui.viewMode !== 'month') {
                sumSlot.innerHTML = renderSummaryHtml(getBlocksForDate(ui.selectedDate));
            }
        }
        return patched;
    }

    function renderMainContent(animateSwap) {
        const root = getRootEl();
        const headSlot = root.querySelector('#tl-head-slot');
        const viewSlot = root.querySelector('#tl-viewbar-slot');
        const topSlot = root.querySelector('#tl-top-slot');
        const sumSlot = root.querySelector('#tl-summary-slot');
        const bodyEl = root.querySelector('#tl-body');
        if (!bodyEl) return;

        applyGlowStateToRoot();

        const prevScrollTop = bodyEl.scrollTop;
        const sameCtx = ui._lastView === ui.viewMode && ui._lastDate === ui.selectedDate;
        const todayISO = getTehranTodayISO();
        const planStamp = Number(ui.store && ui.store.updatedAt) || 0;

        const headSig = `${ui.selectedDate}|${todayISO}|${hasNotifyBridge() ? 1 : 0}`;
        if (ui._sigHead !== headSig || !headSlot.innerHTML) {
            headSlot.innerHTML = renderHeaderHtml();
            ui._sigHead = headSig;
        }

        const viewSig = ui.viewMode;
        if (ui._sigView !== viewSig || !viewSlot.innerHTML) {
            viewSlot.innerHTML = renderViewbarHtml();
            ui._sigView = viewSig;
        }

        if (ui.viewMode === 'month') {
            const monthInfo = buildMonthInfo(ui.monthAnchor);
            const topSig = `m|${ui.monthAnchor}`;
            if (ui._sigTop !== topSig || !topSlot.innerHTML) {
                topSlot.innerHTML = renderMonthNavHtml() + renderMonthDowHtml();
                ui._sigTop = topSig;
            }
            sumSlot.innerHTML = renderMonthSummaryHtml(monthInfo);
            bodyEl.innerHTML = renderMonthBodyHtml(monthInfo);
        } else {
            const dayBlocks = getBlocksForDate(ui.selectedDate);
            const topSig = `w|${ui.weekStartISO}|${ui.selectedDate}|${todayISO}|${planStamp}`;
            if (ui._sigTop !== topSig || !topSlot.innerHTML) {
                topSlot.innerHTML = renderWeekStripHtml();
                ui._sigTop = topSig;
            }
            sumSlot.innerHTML = renderSummaryHtml(dayBlocks);
            bodyEl.innerHTML = ui.viewMode === 'hour' ? renderHourBodyHtml(dayBlocks) : renderListBodyHtml(dayBlocks);
        }

        if (animateSwap && !sameCtx) {
            bodyEl.classList.remove('is-swap');
            void bodyEl.offsetWidth;
            bodyEl.classList.add('is-swap');
        }

        ui._lastView = ui.viewMode;
        ui._lastDate = ui.selectedDate;

        if (ui.viewMode === 'hour' && ui.needsAutoScroll) {
            ui.needsAutoScroll = false;
            const day = bodyEl.querySelector('.tl-hr-day');
            if (day) {
                const dayRect = day.getBoundingClientRect();
                const bodyRect = bodyEl.getBoundingClientRect();
                const dayTop = dayRect.top - bodyRect.top + bodyEl.scrollTop;
                const rangeStart = Number(day.getAttribute('data-range-start')) || DEFAULT_START_MIN;
                const isToday = ui.selectedDate === getTehranTodayISO();
                const focusMin = isToday ? getTehranNowMinutes() : rangeStart + 120;
                const target = dayTop + ((focusMin - rangeStart) / 60 * HOUR_HEIGHT_PX) - 130;
                bodyEl.scrollTop = Math.max(0, target);
            }
        } else if (sameCtx) {
            bodyEl.scrollTop = prevScrollTop;
        } else {
            bodyEl.scrollTop = 0;
        }
    }

    function updateNowLineOnly() {
        const nowEl = document.getElementById('tl-hr-now');
        const dayEl = document.querySelector('#tl-body .tl-hr-day');
        if (!nowEl || !dayEl) return;
        const rangeStart = Number(dayEl.getAttribute('data-range-start')) || DEFAULT_START_MIN;
        const nowMins = getTehranNowMinutes();
        nowEl.style.top = `${Math.round((nowMins - rangeStart) * (HOUR_HEIGHT_PX / 60))}px`;
        const pill = nowEl.querySelector('.tl-hr-now-pill');
        if (pill) pill.textContent = minutesToHHMM(nowMins);
    }

    function render(scope) {
        const root = getRootEl();
        getToastEl();

        if (!ui.open) {
            root.classList.remove('is-open');
            root.innerHTML = '';
            ui.shellMounted = false;
            return;
        }
        root.classList.add('is-open');
        const justMounted = ensureShell(root);

        if (justMounted || !scope || scope === 'all') {
            renderMainContent(false);
            renderDrawerOnly();
            renderSheetOnly();
            return;
        }
        if (scope === 'main') { renderMainContent(false); return; }
        if (scope === 'main-swap') { renderMainContent(true); return; }
        if (scope === 'drawer') { renderDrawerOnly(); return; }
        if (scope === 'sheet') { renderSheetOnly(); return; }
        if (scope === 'overlays') { renderDrawerOnly(); renderSheetOnly(); return; }
    }

    /* ==================== کنش‌ها و رویدادها ==================== */

    function openAddSheet(presetStartMin) {
        const isToday = ui.selectedDate === getTehranTodayISO();
        let start;
        if (presetStartMin !== undefined && presetStartMin !== null) {
            start = Math.max(0, Math.min(1435, Math.round(Number(presetStartMin) / 5) * 5));
        } else if (isToday) {
            const now = getTehranNowMinutes();
            start = (now >= 5 * 60 && now <= 23 * 60) ? Math.round(now / 5) * 5 : DEFAULT_START_MIN;
        } else {
            start = DEFAULT_START_MIN;
        }
        ui.form = {
            date: ui.selectedDate,
            title: '',
            note: '',
            category: 'deep',
            color: CATEGORIES.deep.defaultColor,
            hasTime: true,
            startMin: Math.min(start, 1435),
            endMin: Math.min(1440, start + DEFAULT_DURATION_MIN),
            done: false,
            domino: false
        };
        ui.sheet = 'edit';
        ui.sheetBlockId = null;
        render('sheet');
    }

    function openEditSheet(blockId) {
        const b = ui.store.blocks.find(x => x.id === blockId);
        if (!b) return;
        const hasTime = b.start !== null && b.end !== null;
        ui.form = {
            date: b.date,
            title: b.title,
            note: b.note || '',
            category: b.category,
            color: b.color,
            hasTime,
            startMin: hasTime ? b.start : 16 * 60,
            endMin: hasTime ? b.end : 17 * 60,
            done: Boolean(b.done),
            domino: Boolean(b.domino || b.isDomino)
        };
        ui.sheet = 'edit';
        ui.sheetBlockId = b.id;
        render('sheet');
    }

    function closeTopLayer() {
        if (ui.sheet) {
            if (ui.sheet === 'paste') ui.paste.preview = null;
            ui.sheet = null;
            ui.sheetBlockId = null;
            ui.form = null;
            render('sheet');
            return true;
        }
        if (ui.drawerOpen) {
            ui.drawerOpen = false;
            render('drawer');
            return true;
        }
        return false;
    }

    function handleAction(act, el) {
        const day = el.getAttribute('data-day');
        const id = el.getAttribute('data-id');
        const tool = el.getAttribute('data-tool');

        switch (act) {
            /* ---------- ناوبری ---------- */
            case 'close': closePlanner(); break;
            case 'go-today':
                ui.selectedDate = getTehranTodayISO();
                ui.weekStartISO = getSaturdayOfWeekISO(ui.selectedDate);
                ui.monthAnchor = ui.selectedDate;
                ui.openCardMenuId = null;
                ui.needsAutoScroll = ui.viewMode === 'hour';
                render('main-swap');
                break;
            case 'week-prev':
                ui.weekStartISO = addDaysISO(ui.weekStartISO, -7);
                ui.selectedDate = addDaysISO(ui.selectedDate, -7);
                ui.monthAnchor = ui.selectedDate;
                ui.openCardMenuId = null;
                render('main-swap');
                break;
            case 'week-next':
                ui.weekStartISO = addDaysISO(ui.weekStartISO, 7);
                ui.selectedDate = addDaysISO(ui.selectedDate, 7);
                ui.monthAnchor = ui.selectedDate;
                ui.openCardMenuId = null;
                render('main-swap');
                break;
            case 'pick-day':
                ui.selectedDate = day;
                ui.weekStartISO = getSaturdayOfWeekISO(day);
                ui.monthAnchor = day;
                ui.openCardMenuId = null;
                if (ui.viewMode === 'month') ui.viewMode = 'list';
                ui.needsAutoScroll = ui.viewMode === 'hour';
                render('main-swap');
                break;
            case 'view-list': ui.viewMode = 'list'; ui.needsAutoScroll = false; render('main-swap'); break;
            case 'view-hour': ui.viewMode = 'hour'; ui.needsAutoScroll = true; render('main-swap'); break;
            case 'view-month': ui.viewMode = 'month'; ui.monthAnchor = ui.selectedDate; render('main-swap'); break;
            case 'month-prev': {
                const bounds = getJalaliMonthBounds(ui.monthAnchor);
                if (bounds) ui.monthAnchor = addDaysISO(bounds.first, -1);
                render('main');
                break;
            }
            case 'month-next': {
                const bounds = getJalaliMonthBounds(ui.monthAnchor);
                if (bounds) ui.monthAnchor = addDaysISO(bounds.last, 1);
                render('main');
                break;
            }

            /* ---------- نوتیف / یادآور و عادت‌ها ---------- */
            case 'open-notify':
                openNotifyBridge();
                break;
            case 'open-habits':
                openHabitsPanel();
                break;
            case 'hb-tab':
                ui.habitsTab = el.getAttribute('data-tab') === 'todos' ? 'todos' : 'habits';
                render('sheet');
                break;
            case 'hb-add': {
                const inp = document.getElementById('tl-hb-input');
                const val = inp ? inp.value : ui.habitsDraft;
                if (addFallbackHabitOrTodo(val, ui.habitsTab === 'todos' ? 'todo' : 'habit')) {
                    ui.habitsDraft = '';
                    render('sheet');
                }
                break;
            }
            case 'hb-toggle-habit':
                toggleFallbackHabit(id);
                render('sheet');
                break;
            case 'hb-toggle-todo':
                toggleFallbackTodo(id);
                render('sheet');
                break;
            case 'hb-del-habit':
                deleteFallbackHabitItem('habit', id);
                render('sheet');
                break;
            case 'hb-del-todo':
                deleteFallbackHabitItem('todo', id);
                render('sheet');
                break;

            /* ---------- بلاک‌ها و اکشن کارت ---------- */
            case 'add': openAddSheet(); break;
            case 'add-slot': openAddSheet(Number(el.getAttribute('data-min'))); break;
            case 'edit': openEditSheet(id); break;
            case 'toggle-done': {
                const nextDone = toggleBlockDone(id);
                if (nextDone !== null && !patchBlockDoneInDom(id, nextDone)) render('main');
                break;
            }
            case 'toggle-domino': toggleBlockDomino(id); render('main'); break;
            case 'toggle-all': toggleAllDayDone(ui.selectedDate); render('main'); break;
            case 'card-menu':
                ui.openCardMenuId = ui.openCardMenuId === id ? null : id;
                render('main');
                break;
            case 'toggle-note':
                ui.expandedNotes[id] = !ui.expandedNotes[id];
                render('main');
                break;
            case 'move-block':
                moveBlockOrder(id, Number(el.getAttribute('data-dir')));
                render('main');
                break;
            case 'nudge-block':
                nudgeBlockTime(id, Number(el.getAttribute('data-delta')));
                render('main');
                break;
            case 'send-single-timer':
                if (id) sendBlocksToStudyTimer([id]);
                break;
            case 'quick-delete':
                if (id) { deleteBlockToTrash(id); render('main'); }
                break;
            case 'delete-block':
                if (ui.sheetBlockId) { deleteBlockToTrash(ui.sheetBlockId); render('all'); }
                break;

            /* ---------- کشو و شیت‌ها ---------- */
            case 'open-drawer': ui.drawerOpen = true; render('drawer'); break;
            case 'close-drawer': ui.drawerOpen = false; render('drawer'); break;
            case 'close-sheet':
                if (ui.sheet === 'paste') ui.paste.preview = null;
                ui.sheet = null;
                ui.sheetBlockId = null;
                ui.form = null;
                render('sheet');
                break;
            case 'tool': {
                ui.drawerOpen = false;
                if (tool === 'habits') {
                    openHabitsPanel();
                    break;
                }
                if (tool === 'notify') {
                    render('drawer');
                    openNotifyBridge();
                    break;
                }
                ui.sheet = tool;
                if (tool === 'share') {
                    ui.shareTheme = isLightTheme() ? 'light' : 'dark';
                    ui.shareDataUrl = '';
                    generateSharePreview();
                }
                if (tool === 'energy') { ui.energyChecked = {}; }
                render('overlays');
                break;
            }

            /* ---------- فرم ویرایش ---------- */
            case 'form-cat':
                if (ui.form) {
                    const cat = el.getAttribute('data-cat');
                    ui.form.category = cat;
                    if (CATEGORIES[cat]) ui.form.color = CATEGORIES[cat].defaultColor;
                    render('sheet');
                }
                break;
            case 'form-color':
                if (ui.form) { ui.form.color = normalizeHex6(el.getAttribute('data-color')); render('sheet'); }
                break;
            case 'form-dur': {
                if (!ui.form) break;
                const dur = Number(el.getAttribute('data-min')) || 60;
                ui.form.endMin = Math.min(1440, ui.form.startMin + dur);
                if (ui.form.endMin <= ui.form.startMin) ui.form.startMin = Math.max(0, ui.form.endMin - dur);
                render('sheet');
                break;
            }
            case 'form-nudge': {
                if (!ui.form || ui.form.hasTime === false) break;
                const d = Number(el.getAttribute('data-delta')) || 0;
                const dur = Math.max(5, ui.form.endMin - ui.form.startMin);
                const nextS = Math.max(0, Math.min(1440 - dur, ui.form.startMin + d));
                ui.form.startMin = nextS;
                ui.form.endMin = nextS + dur;
                render('sheet');
                break;
            }
            case 'fix-overlap': {
                if (!ui.form) break;
                const ov = findOverlap(ui.form.date, ui.form.startMin, ui.form.endMin, ui.sheetBlockId);
                if (ov && ov.end !== null) {
                    const dur = Math.max(5, ui.form.endMin - ui.form.startMin);
                    ui.form.startMin = Math.min(1435, ov.end);
                    ui.form.endMin = Math.min(1440, ui.form.startMin + dur);
                    if (ui.form.endMin <= ui.form.startMin) ui.form.endMin = Math.min(1440, ui.form.startMin + 30);
                }
                render('sheet');
                break;
            }
            case 'save-block': {
                if (!ui.form) break;
                const hasTime = ui.form.hasTime !== false;
                upsertBlock({
                    id: ui.sheetBlockId || undefined,
                    date: ui.form.date,
                    title: ui.form.title.trim() || 'بدون عنوان',
                    note: ui.form.note,
                    category: ui.form.category,
                    color: ui.form.color,
                    start: hasTime ? ui.form.startMin : null,
                    end: hasTime ? ui.form.endMin : null,
                    done: ui.form.done,
                    domino: ui.form.domino
                });
                ui.sheet = null;
                ui.sheetBlockId = null;
                ui.form = null;
                render('all');
                break;
            }

            /* ---------- پیست متن ---------- */
            case 'parse-paste': {
                const ta = document.getElementById('tl-paste-ta');
                ui.paste.raw = ta ? ta.value : ui.paste.raw;
                const parsed = parseScheduleText(ui.paste.raw);
                if (!parsed || !parsed.blocks.length) { showToast('متنی با فرمت معتبر پیدا نشد'); break; }
                if (parsed.detectedTarget && (ui.paste.target === 'selected' || !ui.paste.target)) ui.paste.target = parsed.detectedTarget;
                if (parsed.detectedApplyMode) ui.paste.apply = parsed.detectedApplyMode;
                ui.paste.preview = { blocks: parsed.blocks, apply: ui.paste.apply, target: ui.paste.target };
                render('sheet');
                break;
            }
            case 'apply-paste':
                if (ui.paste.preview) {
                    ui.paste.preview.apply = ui.paste.apply;
                    ui.paste.preview.target = ui.paste.target;
                }
                applyPastePreview();
                render('all');
                break;
            case 'paste-all': {
                if (!ui.paste.preview) break;
                const on = el.getAttribute('data-on') === '1';
                ui.paste.preview.blocks.forEach(b => { b.selected = on; });
                render('sheet');
                break;
            }

            /* ---------- کپی روز ---------- */
            case 'exec-copy': {
                const targetDate = resolveTargetDateFromMode(ui.copy.target);
                copyDay(ui.selectedDate, targetDate, ui.copy.apply);
                ui.sheet = null;
                render('all');
                break;
            }

            /* ---------- تأخیر / جلو انداختن ---------- */
            case 'shift-chip':
                ui.shift.delta = Number(el.getAttribute('data-delta')) || 30;
                render('sheet');
                break;
            case 'shift-custom-apply': {
                const sign = Number(el.getAttribute('data-sign')) || 1;
                const customEl = document.getElementById('tl-shift-custom');
                const rawVal = customEl ? customEl.value : ui.shift.customMins;
                const mins = Math.abs(Math.round(Number(toEnDigits(rawVal)) || 0));
                if (!mins) { showToast('مقدار دقیقه را وارد کنید'); break; }
                ui.shift.customMins = String(mins);
                ui.shift.delta = sign * mins;
                const moved = applyBatchShift(ui.selectedDate, sign * mins, ui.shift.includeDone);
                if (moved > 0) ui.sheet = null;
                render('all');
                break;
            }
            case 'exec-shift': {
                const delta = Number(ui.shift.delta) || 0;
                const moved = applyBatchShift(ui.selectedDate, delta, ui.shift.includeDone);
                if (moved > 0) ui.sheet = null;
                render('all');
                break;
            }

            /* ---------- تعادل انرژی و تایمر ---------- */
            case 'send-timer': {
                const ids = Object.keys(ui.energyChecked);
                if (sendBlocksToStudyTimer(ids)) ui.sheet = null;
                render('sheet');
                break;
            }

            /* ---------- بازبینی شب ---------- */
            case 'save-review': {
                const ta = document.getElementById('tl-review-ta');
                const note = ta ? ta.value : '';
                const dayBlocks = getBlocksForDate(ui.selectedDate);
                ui.store.finalized[ui.selectedDate] = { note: String(note).trim(), completedAt: Date.now() };
                ui.store = saveStore(ui.store);
                saveNightReviewToNotes(ui.selectedDate, note, dayBlocks.filter(b => b.done).length, dayBlocks.length);
                showToast('بازبینی شب ذخیره شد 🌙');
                ui.sheet = null;
                render('sheet');
                break;
            }
            case 'carry-tomorrow':
                carryUndoneToTomorrow(ui.selectedDate);
                ui.sheet = null;
                render('all');
                break;

            /* ---------- اشتراک‌گذاری ---------- */
            case 'share-scope':
                ui.shareScope = el.getAttribute('data-scope') === 'week' ? 'week' : 'day';
                generateSharePreview();
                render('sheet');
                break;
            case 'share-theme':
                ui.shareTheme = el.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
                generateSharePreview();
                render('sheet');
                break;
            case 'share-send': shareOrDownloadColorfulImage(false); break;
            case 'share-download': shareOrDownloadColorfulImage(true); break;
            case 'share-copytext': copyPlainTextSchedule(); break;

            /* ---------- پشتیبان و سطل ---------- */
            case 'restore-trash': restoreFromTrash(id); render('all'); break;
            case 'restore-autobackup': {
                const backup = localStorage.getItem(BACKUP_KEY);
                if (backup) {
                    try {
                        ui.store = saveStore(normalizeStore(JSON.parse(backup)), { backup: false });
                        showToast('بکاپ خودکار بازگردانی شد ✓');
                    } catch (_) {
                        showToast('بازیابی بکاپ خودکار ناموفق بود');
                    }
                    render('all');
                }
                break;
            }
            case 'export-json': {
                const blob = new Blob([JSON.stringify(ui.store, null, 2)], { type: 'application/json' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = `tilo-timeblock-${getTehranTodayISO()}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(a.href), 1500);
                showToast('پشتیبان دانلود شد ✓');
                break;
            }
        }
    }

    function bindRootEvents(root) {
        root.addEventListener('click', e => {
            const target = e.target.closest('[data-act]');
            if (!target || !root.contains(target)) return;
            const act = target.getAttribute('data-act');
            const clickActs = new Set([
                'close', 'go-today', 'week-prev', 'week-next', 'pick-day', 'view-list', 'view-hour', 'view-month',
                'month-prev', 'month-next', 'open-notify', 'open-habits',
                'hb-tab', 'hb-add', 'hb-toggle-habit', 'hb-toggle-todo', 'hb-del-habit', 'hb-del-todo',
                'add', 'add-slot', 'edit', 'toggle-done', 'toggle-domino', 'toggle-all',
                'card-menu', 'toggle-note', 'move-block', 'nudge-block', 'send-single-timer',
                'quick-delete', 'delete-block',
                'open-drawer', 'close-drawer', 'close-sheet', 'tool',
                'form-cat', 'form-color', 'form-dur', 'form-nudge', 'fix-overlap', 'save-block',
                'parse-paste', 'apply-paste', 'paste-all', 'exec-copy',
                'shift-chip', 'shift-custom-apply', 'exec-shift',
                'send-timer', 'save-review', 'carry-tomorrow',
                'share-scope', 'share-theme', 'share-send', 'share-download', 'share-copytext',
                'restore-trash', 'restore-autobackup', 'export-json'
            ]);
            if (clickActs.has(act)) {
                e.preventDefault();
                e.stopPropagation();
                handleAction(act, target);
            }
        });

        root.addEventListener('input', e => {
            const target = e.target.closest('[data-act]');
            if (!target) return;
            const act = target.getAttribute('data-act');
            if (act === 'form-title' && ui.form) ui.form.title = target.value;
            else if (act === 'form-note' && ui.form) ui.form.note = target.value;
            else if (act === 'form-color-input' && ui.form) ui.form.color = normalizeHex6(target.value);
            else if (act === 'paste-raw') ui.paste.raw = target.value;
            else if (act === 'shift-custom') ui.shift.customMins = target.value;
            else if (act === 'hb-draft') ui.habitsDraft = target.value;
        });

        root.addEventListener('change', e => {
            const target = e.target.closest('[data-act]');
            if (!target) return;
            const act = target.getAttribute('data-act');
            switch (act) {
                case 'form-hastime':
                    if (ui.form) { ui.form.hasTime = target.checked; render('sheet'); }
                    break;
                case 'form-done': if (ui.form) ui.form.done = target.checked; break;
                case 'form-domino': if (ui.form) ui.form.domino = target.checked; break;
                case 'toggle-glow':
                    ui.prefs.blockGlow = Boolean(target.checked);
                    saveUiPrefs(ui.prefs);
                    applyGlowStateToRoot();
                    showToast(ui.prefs.blockGlow ? 'هاله رنگی ملایم فعال شد' : 'هاله رنگی خاموش شد');
                    break;
                case 'paste-target': ui.paste.target = target.value; break;
                case 'paste-mode': ui.paste.apply = target.value; break;
                case 'paste-chk': {
                    const idx = Number(target.getAttribute('data-idx'));
                    if (ui.paste.preview && ui.paste.preview.blocks[idx]) {
                        ui.paste.preview.blocks[idx].selected = target.checked;
                        render('sheet');
                    }
                    break;
                }
                case 'copy-target': ui.copy.target = target.value; break;
                case 'copy-mode': ui.copy.apply = target.value; break;
                case 'shift-include-done':
                    ui.shift.includeDone = target.checked;
                    render('sheet');
                    break;
                case 'timer-chk':
                    if (target.checked) ui.energyChecked[target.getAttribute('data-id')] = true;
                    else delete ui.energyChecked[target.getAttribute('data-id')];
                    break;
                case 'form-color-input':
                    if (ui.form) {
                        ui.form.color = normalizeHex6(target.value);
                        rememberCustomColor(ui.form.color);
                        render('sheet');
                    }
                    break;
                case 'import-json': {
                    const file = target.files && target.files[0];
                    if (!file) break;
                    const reader = new FileReader();
                    reader.onload = () => {
                        try {
                            ui.store = saveStore(normalizeStore(JSON.parse(String(reader.result))), { backup: true });
                            showToast('پشتیبان بازیابی شد ✓');
                            render('all');
                        } catch (_) {
                            showToast('فایل پشتیبان نامعتبر است');
                        }
                    };
                    reader.readAsText(file);
                    target.value = '';
                    break;
                }
            }
        });
    }

    /* ==================== باز/بسته کردن برنامه ==================== */

    function openPlanner(dateISO) {
        ui.store = loadStore();
        ui.customColors = loadCustomColors();
        if (dateISO && /^\d{4}-\d{2}-\d{2}$/.test(String(dateISO))) {
            ui.selectedDate = dateISO;
            ui.weekStartISO = getSaturdayOfWeekISO(dateISO);
            ui.monthAnchor = dateISO;
        }
        if (!ui.open) {
            lockPageScroll();
            ui.open = true;
            ui.shellMounted = false;
            ui.needsAutoScroll = ui.viewMode === 'hour';
            ui._lastView = null;
            ui._lastDate = null;
            ui._sigHead = '';
            ui._sigView = '';
            ui._sigTop = '';
            try { document.body.classList.add('tltb-planner-open'); } catch (_) {}
        }
        render('all');
    }

    function closePlanner() {
        if (!ui.open) return;
        ui.open = false;
        ui.shellMounted = false;
        ui.drawerOpen = false;
        ui.sheet = null;
        ui.sheetBlockId = null;
        ui.openCardMenuId = null;
        ui.form = null;
        render('all');
        unlockPageScroll();
        try { document.body.classList.remove('tltb-planner-open'); } catch (_) {}
    }

    function togglePlanner() {
        if (ui.open) closePlanner();
        else openPlanner();
    }

    /* ==================== لانچر و راه‌اندازی ==================== */

    function mountLauncher() {
        injectStyles();

        const existingLauncher = document.getElementById('tilo-martell-launcher');
        if (existingLauncher) {
            const oldFloat = document.getElementById('tltb-floating-launcher');
            if (oldFloat) oldFloat.remove();
            if (!existingLauncher.dataset.tiloBound) {
                existingLauncher.dataset.tiloBound = '1';
                existingLauncher.addEventListener('click', e => {
                    e.preventDefault();
                    e.stopPropagation();
                    openPlanner();
                });
            }
            return;
        }

        const martellContainer = document.getElementById('tilo-martell');
        if (martellContainer) {
            if (!martellContainer.querySelector('#tltb-launcher-btn')) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.id = 'tltb-launcher-btn';
                btn.innerHTML = '<span>📅</span><span>برنامه و تایم‌بلاک</span>';
                btn.addEventListener('click', () => openPlanner());
                martellContainer.appendChild(btn);
            }
            const floating = document.getElementById('tltb-floating-launcher');
            if (floating) floating.remove();
            return;
        }

        if (!document.getElementById('tltb-floating-launcher')) {
            const wrap = document.createElement('aside');
            wrap.id = 'tltb-floating-launcher';
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'tltb-launcher-btn';
            btn.innerHTML = '<span>📅</span><span>برنامه و تایم‌بلاک</span>';
            btn.addEventListener('click', () => openPlanner());
            wrap.appendChild(btn);
            document.body.appendChild(wrap);
        }
    }

    const publicApi = {
        open: openPlanner,
        close: closePlanner,
        toggle: togglePlanner,
        toggleBlockDomino: id => {
            const res = toggleBlockDomino(id);
            if (ui.open) render('main');
            return res;
        },
        sendBlocksToStudyTimer,
        parseScheduleText,
        getStore: () => loadStore(),
        getTodayBlocks: () => getBlocksForDate(getTehranTodayISO()),
        refresh: () => {
            ui.store = loadStore();
            if (ui.open) render('main');
        }
    };

    window.tiloMartellPlanner = publicApi;
    window.tiloMartell = publicApi;

    window.addEventListener('tilo:planner-updated', () => {
        if (isSavingSelf) return;
        ui.store = loadStore();
        plannedDatesCache.stamp = -1;
        if (ui.open && !ui.sheet && !ui.drawerOpen) render('main');
    });

    setInterval(() => {
        if (ui.open && ui.selectedDate === getTehranTodayISO() && ui.viewMode === 'hour') {
            updateNowLineOnly();
        }
    }, 60000);

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && ui.open) {
            if (!closeTopLayer()) closePlanner();
        }
    });

    function boot() {
        const root = getRootEl();
        if (!root.dataset.tiloBound) {
            root.dataset.tiloBound = '1';
            bindRootEvents(root);
        }
        getToastEl();
        mountLauncher();
        setInterval(() => {
            if (ui.open || document.visibilityState !== 'visible') return;
            if (!document.getElementById('tilo-martell-launcher')
                && !document.getElementById('tltb-floating-launcher')
                && !document.getElementById('tltb-launcher-btn')) {
                mountLauncher();
            }
        }, 4000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
