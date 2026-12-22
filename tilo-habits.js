/**
 * tilo-habits.js v6-stable — fix invisible overlay lock
 * ماژول مستقل عادت‌ها، کارهای روزانه و کارها برای وب‌اپ فارسی tilo
 * کلید ذخیره‌سازی اختصاصی: tilo_habits_v1 | منطقه زمانی: Asia/Tehran | شروع هفته: شنبه
 */
(function () {
    'use strict';

    if (window.__TILO_HABITS_LOADED__) return;
    window.__TILO_HABITS_LOADED__ = true;

    /* ==================== Constants ==================== */

    const STORAGE_KEY = 'tilo_habits_v1';
    const SCHEMA_VERSION = 6;
    const WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
    const WEEKDAYS_FULL = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
    const TAB_ORDER = ['habits', 'dailies', 'todos'];

    const COLOR_PALETTE = [
        { hex: '#5F987C', name: 'سبز مریم‌گلی' },
        { hex: '#6489B8', name: 'آبی آرام' },
        { hex: '#9276B8', name: 'بنفش ملایم' },
        { hex: '#D99158', name: 'نارنجی گرم' },
        { hex: '#C6A64B', name: 'طلایی' },
        { hex: '#C7839A', name: 'صورتی ملایم' },
        { hex: '#55A6A0', name: 'فیروزه‌ای' },
        { hex: '#C87575', name: 'قرمز ملایم' }
    ];

    const PRIORITIES = {
        high: { id: 'high', label: 'زیاد', rank: 0 },
        medium: { id: 'medium', label: 'متوسط', rank: 1 },
        low: { id: 'low', label: 'کم', rank: 2 }
    };

    const ICONS = {
        check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
        plus: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
        close: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>',
        trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
        edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
        undo: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>'
    };

    /* ==================== Tehran Date & Utility Helpers ==================== */

    function toEnDigits(str) {
        return String(str ?? '')
            .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
            .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    }

    function toFaDigits(str) {
        return String(str ?? '').replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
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

    function generateId(prefix) {
        return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    }

    function normalizeHex(color, fallback) {
        const c = String(color || '').trim();
        if (/^#[0-9a-fA-F]{6}$/.test(c)) return c.toUpperCase();
        if (/^#[0-9a-fA-F]{3}$/.test(c)) {
            return `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`.toUpperCase();
        }
        return (fallback || '#5F987C').toUpperCase();
    }

    function getTehranTodayISO() {
        try {
            return toEnDigits(new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Asia/Tehran',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            }).format(new Date()));
        } catch (_) {
            const d = new Date();
            return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
        }
    }

    function parseISOToUTCNoon(iso) {
        const parts = String(iso || getTehranTodayISO()).split('-').map(Number);
        return new Date(Date.UTC(parts[0] || 2026, (parts[1] || 1) - 1, parts[2] || 1, 12, 0, 0));
    }

    function addDaysISO(iso, deltaDays) {
        const dt = parseISOToUTCNoon(iso);
        dt.setUTCDate(dt.getUTCDate() + deltaDays);
        return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
    }

    // شنبه = 0 ... جمعه = 6
    function getTehranDayIndex(iso) {
        return (parseISOToUTCNoon(iso).getUTCDay() + 1) % 7;
    }

    function getTehranHeaderDate(iso) {
        try {
            return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
                timeZone: 'Asia/Tehran',
                weekday: 'long',
                day: 'numeric',
                month: 'long'
            }).format(parseISOToUTCNoon(iso));
        } catch (_) {
            return iso;
        }
    }

    function formatDaysLabel(days) {
        if (!Array.isArray(days) || days.length === 7) return 'هر روز';
        const sorted = days.slice().sort((a, b) => a - b);
        if (sorted.join(',') === '0,1,2,3,4') return 'شنبه تا چهارشنبه';
        if (sorted.join(',') === '5,6') return 'آخر هفته';
        return sorted.map(i => WEEKDAYS_SHORT[i]).join('، ');
    }

    /* ==================== Storage Load / Save / Normalize ==================== */

    function computeDateStreak(doneDates, days, todayISO) {
        const activeDays = Array.isArray(days) && days.length ? days : [0, 1, 2, 3, 4, 5, 6];
        const map = doneDates && typeof doneDates === 'object' ? doneDates : {};
        const todayIdx = getTehranDayIndex(todayISO);
        let streak = (activeDays.includes(todayIdx) && map[todayISO]) ? 1 : 0;
        let cursor = addDaysISO(todayISO, -1);

        for (let i = 0; i < 365; i++) {
            const idx = getTehranDayIndex(cursor);
            if (activeDays.includes(idx)) {
                if (map[cursor]) streak++;
                else break;
            }
            cursor = addDaysISO(cursor, -1);
        }
        return streak;
    }

    function normalizeHabit(raw, todayISO) {
        const h = raw && typeof raw === 'object' ? raw : {};
        const lastDate = /^\d{4}-\d{2}-\d{2}$/.test(String(h.lastDate || '')) ? h.lastDate : '';
        const sameDay = lastDate === todayISO;
        const doneDates = {};

        if (h.doneDates && typeof h.doneDates === 'object' && !Array.isArray(h.doneDates)) {
            Object.keys(h.doneDates).forEach(k => {
                if (/^\d{4}-\d{2}-\d{2}$/.test(k) && h.doneDates[k]) doneDates[k] = true;
            });
        }
        if (h.logs && typeof h.logs === 'object' && !Array.isArray(h.logs)) {
            Object.keys(h.logs).forEach(k => {
                if (/^\d{4}-\d{2}-\d{2}$/.test(k)) {
                    const st = h.logs[k] && h.logs[k].status;
                    if (st === 'full' || st === 'min') doneDates[k] = true;
                }
            });
        }

        const countToday = sameDay ? Math.max(0, Math.floor(Number(h.countToday) || 0)) : (doneDates[todayISO] ? 1 : 0);
        if (countToday > 0) doneDates[todayISO] = true;

        const countTotal = Math.max(countToday, Math.floor(Number(h.countTotal) || Object.keys(doneDates).length));
        const streak = computeDateStreak(doneDates, [0, 1, 2, 3, 4, 5, 6], todayISO);

        return Object.assign({}, h, {
            id: String(h.id || generateId('hb')),
            title: String(h.title || '').trim() || 'عادت بدون عنوان',
            note: String(h.note || '').trim(),
            color: normalizeHex(h.color, '#5F987C'),
            countToday,
            countTotal,
            doneDates,
            streak,
            lastDate: countToday > 0 ? todayISO : lastDate,
            createdAt: Number(h.createdAt) || Date.now()
        });
    }

    function normalizeDaily(raw, todayISO) {
        const d = raw && typeof raw === 'object' ? raw : {};
        let days = Array.isArray(d.days)
            ? d.days.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6)
            : [0, 1, 2, 3, 4, 5, 6];
        days = Array.from(new Set(days)).sort((a, b) => a - b);
        if (!days.length) days = [0, 1, 2, 3, 4, 5, 6];

        const doneDates = {};
        if (d.doneDates && typeof d.doneDates === 'object' && !Array.isArray(d.doneDates)) {
            Object.keys(d.doneDates).forEach(k => {
                if (/^\d{4}-\d{2}-\d{2}$/.test(k) && d.doneDates[k]) doneDates[k] = true;
            });
        }

        const streak = computeDateStreak(doneDates, days, todayISO);
        return Object.assign({}, d, {
            id: String(d.id || generateId('dl')),
            title: String(d.title || '').trim() || 'کار روزانه بدون عنوان',
            note: String(d.note || '').trim(),
            color: normalizeHex(d.color, '#6489B8'),
            days,
            doneDates,
            streak,
            createdAt: Number(d.createdAt) || Date.now()
        });
    }

    function normalizeTodo(raw) {
        const t = raw && typeof raw === 'object' ? raw : {};
        const done = Boolean(t.done);
        const priority = PRIORITIES[t.priority] ? t.priority : 'medium';
        return Object.assign({}, t, {
            id: String(t.id || generateId('td')),
            title: String(t.title || '').trim() || 'کار بدون عنوان',
            note: String(t.note || '').trim(),
            color: normalizeHex(t.color, '#9276B8'),
            priority,
            done,
            doneAt: done ? (Number(t.doneAt) || Date.now()) : null,
            createdAt: Number(t.createdAt) || Date.now()
        });
    }

    function normalizeStore(raw) {
        const todayISO = getTehranTodayISO();
        let parsed = raw;
        if (typeof raw === 'string') {
            try { parsed = JSON.parse(raw); } catch (_) { parsed = null; }
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) parsed = {};
        return {
            version: SCHEMA_VERSION,
            updatedAt: Number(parsed.updatedAt) || Date.now(),
            habits: Array.isArray(parsed.habits) ? parsed.habits.map(h => normalizeHabit(h, todayISO)) : [],
            dailies: Array.isArray(parsed.dailies) ? parsed.dailies.map(d => normalizeDaily(d, todayISO)) : [],
            todos: Array.isArray(parsed.todos) ? parsed.todos.map(normalizeTodo) : []
        };
    }

    function loadStore() {
        try {
            return normalizeStore(window.localStorage.getItem(STORAGE_KEY));
        } catch (_) {
            return normalizeStore(null);
        }
    }

    function saveStore(store) {
        const normalized = normalizeStore(store);
        normalized.updatedAt = Date.now();
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        } catch (err) {
            console.warn('[tilo-habits] localStorage save failed:', err);
        }
        return normalized;
    }

    /* ==================== State & Safe Body Scroll Lock ==================== */

    const uiState = {
        isOpen: false,
        activeTab: 'habits', // 'habits' | 'dailies' | 'todos'
        store: loadStore(),
        formOpen: false,
        editingType: 'habits',
        editingId: null,
        form: {
            title: '',
            note: '',
            color: '#5F987C',
            days: [0, 1, 2, 3, 4, 5, 6],
            priority: 'medium'
        }
    };

    const scrollLock = {
        lockedByUs: false,
        y: 0,
        prev: null
    };

    function lockBodyScroll() {
        if (scrollLock.lockedByUs) return;
        const body = document.body;
        if (!body) return;
        if (body.style.position === 'fixed' && body.dataset.thbScrollLocked !== '1') return;

        scrollLock.y = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
        const bs = body.style;
        scrollLock.prev = {
            position: bs.position,
            top: bs.top,
            left: bs.left,
            right: bs.right,
            width: bs.width,
            overflow: bs.overflow
        };
        scrollLock.lockedByUs = true;
        body.dataset.thbScrollLocked = '1';

        bs.position = 'fixed';
        bs.top = `-${scrollLock.y}px`;
        bs.left = '0';
        bs.right = '0';
        bs.width = '100%';
        bs.overflow = 'hidden';
    }

    function unlockBodyScroll() {
        const body = document.body;
        if (!body) return;
        const wasLockedByUs = scrollLock.lockedByUs || body.dataset.thbScrollLocked === '1';
        if (!wasLockedByUs) return;

        const bs = body.style;
        const p = scrollLock.prev;
        const savedY = scrollLock.lockedByUs
            ? scrollLock.y
            : Math.abs(parseInt(bs.top || '0', 10) || 0);

        scrollLock.lockedByUs = false;
        scrollLock.prev = null;
        delete body.dataset.thbScrollLocked;

        bs.position = p ? (p.position || '') : '';
        bs.top = p ? (p.top || '') : '';
        bs.left = p ? (p.left || '') : '';
        bs.right = p ? (p.right || '') : '';
        bs.width = p ? (p.width || '') : '';
        bs.overflow = p ? (p.overflow || '') : '';

        if (savedY > 0) {
            try { window.scrollTo({ top: savedY, left: 0, behavior: 'instant' }); }
            catch (_) { window.scrollTo(0, savedY); }
        }
    }

    function forceCleanup() {
        uiState.isOpen = false;
        uiState.formOpen = false;
        uiState.editingId = null;

        const overlay = document.getElementById('thb-overlay');
        if (overlay) {
            overlay.classList.remove('is-open', 'is-mounted', 'is-visible', 'open');
        }
        if (document.body) {
            document.body.classList.remove('thb-open');
        }
        unlockBodyScroll();
    }

    /* ==================== Inject Styles ==================== */

    function injectStyles() {
        if (document.getElementById('thb-styles')) return;
        const style = document.createElement('style');
        style.id = 'thb-styles';
        style.textContent = `
            #thb-fab {
                position: fixed;
                right: 14px;
                bottom: calc(var(--t-nav-height, 4.75rem) + 14px + env(safe-area-inset-bottom, 0px));
                z-index: 99982;
                height: 44px;
                padding: 0 14px;
                border-radius: 999px;
                border: 1px solid var(--t-border, #304137);
                background: var(--t-card, #1B2520);
                color: var(--t-text, #E9EFEB);
                font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                font-size: 13px;
                font-weight: 800;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 7px;
                cursor: pointer;
                direction: rtl;
                box-shadow: var(--t-shadow, 0 4px 14px rgba(0, 0, 0, 0.24));
                touch-action: manipulation;
                transition: transform 140ms ease, opacity 140ms ease;
            }
            #thb-fab:active { transform: scale(0.96); }
            #thb-fab .thb-fab-dot {
                width: 9px;
                height: 9px;
                border-radius: 50%;
                background: var(--t-accent-solid, #5F987C);
                flex-shrink: 0;
            }
            #thb-fab .thb-fab-badge {
                min-width: 19px;
                height: 19px;
                padding: 0 5px;
                border-radius: 999px;
                background: var(--t-accent-soft, #24382D);
                color: var(--t-accent, #A1CFB6);
                font-size: 11px;
                font-weight: 800;
                display: inline-flex;
                align-items: center;
                justify-content: center;
            }
            body.tilo-theme-day #thb-fab {
                background: var(--t-card, #FFFEFB);
                color: var(--t-text, #223027);
                border-color: var(--t-border, #D4DDD5);
            }
            body.thb-open #thb-fab {
                display: none !important;
                pointer-events: none !important;
            }
            @media (min-width: 768px) {
                #thb-fab {
                    right: 22px;
                    bottom: 22px;
                }
            }

            /* قانون ضدباگ لایه نامرئی: فقط یک کلاس is-open */
            #thb-overlay {
                --hb-bg: var(--t-bg, #111916);
                --hb-card: var(--t-card, #1B2520);
                --hb-inset: var(--t-inset, #15201B);
                --hb-text: var(--t-text, #E9EFEB);
                --hb-muted: var(--t-muted, #9EB0A5);
                --hb-border: var(--t-border, #304137);
                --hb-field-border: var(--t-field-border, #55685D);
                --hb-accent: var(--t-accent, #A1CFB6);
                --hb-solid: var(--t-accent-solid, #35634E);
                --hb-soft: var(--t-accent-soft, #24382D);
                --hb-on-accent: var(--t-on-accent, #FFFFFF);
                --hb-danger: var(--t-danger, #FFB4AA);
                --hb-danger-soft: var(--t-danger-soft, #3C2522);
                --hb-scrim: var(--t-overlay, rgba(8, 14, 11, 0.72));

                position: fixed;
                inset: 0;
                z-index: 2147483060;
                display: none !important;
                pointer-events: none !important;
                opacity: 0;
                background: var(--hb-scrim);
                align-items: flex-end;
                justify-content: center;
                direction: rtl;
                font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                color: var(--hb-text);
            }
            #thb-overlay.is-open {
                display: flex !important;
                pointer-events: auto !important;
                opacity: 1;
            }
            @media (min-width: 640px) {
                #thb-overlay {
                    align-items: center;
                    padding: 18px;
                }
            }
            body.tilo-theme-day #thb-overlay {
                --hb-bg: var(--t-bg, #F4F4EF);
                --hb-card: var(--t-card, #FFFEFB);
                --hb-inset: var(--t-inset, #ECEEE8);
                --hb-text: var(--t-text, #223027);
                --hb-muted: var(--t-muted, #5A6C60);
                --hb-border: var(--t-border, #D4DDD5);
                --hb-field-border: var(--t-field-border, #99A89D);
                --hb-accent: var(--t-accent, #35634E);
                --hb-solid: var(--t-accent-solid, #35634E);
                --hb-soft: var(--t-accent-soft, #E2EDE5);
                --hb-on-accent: var(--t-on-accent, #FFFFFF);
                --hb-danger: var(--t-danger, #A43830);
                --hb-danger-soft: var(--t-danger-soft, #F8E9E5);
                --hb-scrim: var(--t-overlay, rgba(24, 34, 28, 0.45));
            }
            #thb-overlay *, #thb-overlay *::before, #thb-overlay *::after {
                box-sizing: border-box;
                -webkit-tap-highlight-color: transparent;
            }
            #thb-overlay button, #thb-overlay input, #thb-overlay textarea {
                font-family: inherit;
            }

            @keyframes thbPanelEnter {
                from { opacity: 0; transform: translateY(14px); }
                to { opacity: 1; transform: translateY(0); }
            }

            .thb-panel {
                width: 100%;
                max-width: 560px;
                height: 90dvh;
                max-height: 90dvh;
                background: var(--hb-bg);
                border: 1px solid var(--hb-border);
                border-radius: 20px 20px 0 0;
                display: flex;
                flex-direction: column;
                overflow: hidden;
                box-shadow: 0 14px 40px rgba(0, 0, 0, 0.35);
                animation: thbPanelEnter 180ms cubic-bezier(0.2, 0, 0, 1) both;
            }
            @media (min-width: 640px) {
                .thb-panel {
                    height: min(86dvh, 720px);
                    border-radius: 18px;
                }
            }

            .thb-head {
                background: var(--hb-card);
                padding: 13px 16px 10px;
                border-bottom: 1px solid var(--hb-border);
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                flex-shrink: 0;
            }
            .thb-head-title {
                margin: 0;
                font-size: 16px;
                font-weight: 800;
                color: var(--hb-text);
            }
            .thb-head-sub {
                margin: 2px 0 0;
                font-size: 11.5px;
                color: var(--hb-muted);
            }
            .thb-icon-btn {
                width: 36px;
                height: 36px;
                border-radius: 10px;
                border: 1px solid var(--hb-border);
                background: var(--hb-inset);
                color: var(--hb-text);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                flex-shrink: 0;
                touch-action: manipulation;
            }
            .thb-icon-btn:active { transform: scale(0.94); }

            .thb-tabs {
                background: var(--hb-card);
                padding: 8px 14px 10px;
                border-bottom: 1px solid var(--hb-border);
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 6px;
                flex-shrink: 0;
            }
            .thb-tab {
                min-height: 38px;
                padding: 0 8px;
                border-radius: 10px;
                border: 1px solid var(--hb-border);
                background: var(--hb-inset);
                color: var(--hb-muted);
                font-size: 12.5px;
                font-weight: 800;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                cursor: pointer;
                touch-action: manipulation;
            }
            .thb-tab.is-active {
                background: var(--hb-solid);
                border-color: var(--hb-solid);
                color: var(--hb-on-accent);
            }
            .thb-tab-cnt {
                font-size: 11px;
                opacity: 0.88;
                font-variant-numeric: tabular-nums;
            }

            .thb-body {
                flex: 1 1 0;
                min-height: 0;
                overflow-y: auto;
                overscroll-behavior: contain;
                -webkit-overflow-scrolling: touch;
                padding: 12px 14px 20px;
                display: flex;
                flex-direction: column;
                gap: 9px;
            }

            .thb-card {
                background: var(--hb-card);
                border: 1px solid var(--hb-border);
                border-right: 4px solid var(--item-color, #5F987C);
                border-radius: 12px;
                padding: 11px 12px;
                display: flex;
                align-items: center;
                gap: 10px;
            }
            .thb-card.is-done {
                opacity: 0.68;
            }
            .thb-card.is-done .thb-card-title {
                text-decoration: line-through;
                color: var(--hb-muted);
            }

            .thb-action-btn {
                width: 38px;
                height: 38px;
                border-radius: 10px;
                border: 1.5px solid var(--item-color, #5F987C);
                background: transparent;
                color: var(--item-color, #5F987C);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                flex-shrink: 0;
                touch-action: manipulation;
            }
            .thb-action-btn:active { transform: scale(0.93); }
            .thb-action-btn.is-checked {
                background: var(--item-color, #5F987C);
                color: #FFFFFF;
            }

            .thb-card-info {
                flex: 1;
                min-width: 0;
                display: flex;
                flex-direction: column;
                gap: 4px;
            }
            .thb-card-title {
                font-size: 14px;
                font-weight: 800;
                color: var(--hb-text);
                line-height: 1.45;
                overflow-wrap: anywhere;
            }
            .thb-card-note {
                font-size: 12px;
                color: var(--hb-muted);
                line-height: 1.45;
                overflow-wrap: anywhere;
            }
            .thb-meta-row {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 6px;
                margin-top: 2px;
            }
            .thb-pill {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                padding: 2px 8px;
                border-radius: 999px;
                background: var(--hb-inset);
                border: 1px solid var(--hb-border);
                color: var(--hb-muted);
                font-size: 11px;
                font-weight: 700;
                font-variant-numeric: tabular-nums;
            }
            .thb-pill.is-prio-high { color: var(--hb-danger); border-color: var(--hb-danger); }
            .thb-card-tools {
                display: flex;
                align-items: center;
                gap: 5px;
                flex-shrink: 0;
            }
            .thb-mini-btn {
                width: 32px;
                height: 32px;
                border-radius: 8px;
                border: 1px solid var(--hb-border);
                background: var(--hb-inset);
                color: var(--hb-muted);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                touch-action: manipulation;
            }
            .thb-mini-btn:active { transform: scale(0.93); color: var(--hb-text); }

            .thb-empty {
                text-align: center;
                padding: 34px 16px;
                border-radius: 14px;
                background: var(--hb-card);
                border: 1px dashed var(--hb-border);
                color: var(--hb-muted);
            }
            .thb-empty strong {
                display: block;
                font-size: 14.5px;
                color: var(--hb-text);
                margin-bottom: 6px;
            }
            .thb-empty p {
                margin: 0;
                font-size: 12.5px;
                line-height: 1.65;
            }

            .thb-foot {
                background: var(--hb-card);
                border-top: 1px solid var(--hb-border);
                padding: 10px 14px calc(10px + env(safe-area-inset-bottom, 0px));
                display: flex;
                align-items: center;
                gap: 8px;
                flex-shrink: 0;
            }
            .thb-primary-btn {
                flex: 1;
                min-height: 44px;
                padding: 0 14px;
                border-radius: 11px;
                border: none;
                background: var(--hb-solid);
                color: var(--hb-on-accent);
                font-size: 13.5px;
                font-weight: 800;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                cursor: pointer;
                touch-action: manipulation;
            }
            .thb-primary-btn:active { transform: scale(0.98); }
            .thb-ghost-btn {
                min-height: 44px;
                padding: 0 14px;
                border-radius: 11px;
                border: 1px solid var(--hb-border);
                background: var(--hb-inset);
                color: var(--hb-text);
                font-size: 13px;
                font-weight: 700;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                cursor: pointer;
                touch-action: manipulation;
            }
            .thb-danger-btn {
                min-height: 44px;
                padding: 0 13px;
                border-radius: 11px;
                border: 1px solid var(--hb-danger);
                background: var(--hb-danger-soft);
                color: var(--hb-danger);
                font-size: 13px;
                font-weight: 800;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                cursor: pointer;
                touch-action: manipulation;
            }

            /* فرم داخل پنل */
            .thb-form-card {
                background: var(--hb-card);
                border: 1px solid var(--hb-border);
                border-radius: 14px;
                padding: 14px;
                display: flex;
                flex-direction: column;
                gap: 12px;
                animation: thbPanelEnter 160ms cubic-bezier(0.2, 0, 0, 1) both;
            }
            .thb-label {
                display: block;
                font-size: 12px;
                font-weight: 700;
                color: var(--hb-muted);
                margin-bottom: 5px;
            }
            .thb-input, .thb-textarea {
                width: 100%;
                min-height: 42px;
                padding: 9px 11px;
                border-radius: 10px;
                border: 1px solid var(--hb-field-border);
                background: var(--hb-inset);
                color: var(--hb-text);
                font-size: 15px;
                outline: none;
            }
            .thb-textarea {
                min-height: 68px;
                resize: vertical;
                line-height: 1.55;
            }
            .thb-input:focus, .thb-textarea:focus {
                border-color: var(--hb-accent);
            }
            .thb-seg {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 5px;
            }
            .thb-seg-btn {
                min-height: 36px;
                border-radius: 9px;
                border: 1px solid var(--hb-border);
                background: var(--hb-inset);
                color: var(--hb-muted);
                font-size: 12px;
                font-weight: 800;
                cursor: pointer;
                touch-action: manipulation;
            }
            .thb-seg-btn.is-active {
                background: var(--hb-solid);
                border-color: var(--hb-solid);
                color: var(--hb-on-accent);
            }
            .thb-days-row {
                display: grid;
                grid-template-columns: repeat(7, 1fr);
                gap: 4px;
            }
            .thb-day-btn {
                min-height: 38px;
                border-radius: 9px;
                border: 1px solid var(--hb-border);
                background: var(--hb-inset);
                color: var(--hb-muted);
                font-size: 12px;
                font-weight: 800;
                cursor: pointer;
                touch-action: manipulation;
            }
            .thb-day-btn.is-active {
                background: var(--hb-solid);
                border-color: var(--hb-solid);
                color: var(--hb-on-accent);
            }
            .thb-colors-row {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 8px;
            }
            .thb-color-dot {
                width: 28px;
                height: 28px;
                border-radius: 8px;
                border: 2px solid transparent;
                cursor: pointer;
                padding: 0;
            }
            .thb-color-dot.is-active {
                border-color: var(--hb-text);
                box-shadow: 0 0 0 2px var(--hb-card), 0 0 0 4px var(--hb-accent);
            }
            .thb-color-picker {
                width: 34px;
                height: 28px;
                padding: 1px;
                border-radius: 8px;
                border: 1px solid var(--hb-field-border);
                background: var(--hb-inset);
                cursor: pointer;
            }

            @media (prefers-reduced-motion: reduce) {
                #thb-fab, .thb-panel, .thb-form-card {
                    animation: none !important;
                    transition: none !important;
                }
            }
            @media print {
                #thb-fab, #thb-overlay { display: none !important; }
            }
        `;
        document.head.appendChild(style);
    }

    /* ==================== DOM Creation & Rendering ==================== */

    function updateFabBadge() {
        const fab = document.getElementById('thb-fab');
        if (!fab) return;
        const todayISO = getTehranTodayISO();
        const todayIdx = getTehranDayIndex(todayISO);
        const leftDailies = uiState.store.dailies.filter(d => d.days.includes(todayIdx) && !d.doneDates[todayISO]).length;
        const leftTodos = uiState.store.todos.filter(t => !t.done).length;
        const totalLeft = leftDailies + leftTodos;
        const badge = fab.querySelector('.thb-fab-badge');
        if (badge) {
            badge.textContent = toFaDigits(totalLeft);
            badge.style.display = totalLeft > 0 ? 'inline-flex' : 'none';
        }
    }

    function ensureFab() {
        if (!document.body) return null;
        let fab = document.getElementById('thb-fab');
        if (!fab) {
            fab = document.createElement('button');
            fab.type = 'button';
            fab.id = 'thb-fab';
            fab.setAttribute('aria-label', 'باز کردن عادت‌ها و کارها');
            fab.innerHTML = `<span class="thb-fab-dot"></span><span>عادت‌ها</span><span class="thb-fab-badge" style="display:none;">۰</span>`;
            fab.addEventListener('click', e => {
                e.preventDefault();
                e.stopPropagation();
                open();
            });
            document.body.appendChild(fab);
        }
        updateFabBadge();
        return fab;
    }

    function ensureOverlay() {
        let overlay = document.getElementById('thb-overlay');
        if (overlay) return overlay;
        overlay = document.createElement('section');
        overlay.id = 'thb-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', 'عادت‌ها، روزانه و کارهای tilo');
        bindOverlayEvents(overlay);
        document.body.appendChild(overlay);
        return overlay;
    }

    function renderHabitsList(todayISO) {
        const list = uiState.store.habits;
        if (!list.length) {
            return `<div class="thb-empty"><strong>هنوز عادتی ثبت نشده</strong><p>از دکمه پایین اولین عادتت را بساز و هر بار انجامش دادی روی دکمه + بزن.</p></div>`;
        }
        return list.map(h => {
            const doneToday = h.countToday > 0;
            return `<article class="thb-card" style="--item-color:${h.color};">
                <button type="button" class="thb-action-btn ${doneToday ? 'is-checked' : ''}" data-act="habit-plus" data-id="${h.id}" aria-label="ثبت انجام عادت">${ICONS.plus}</button>
                <div class="thb-card-info">
                    <span class="thb-card-title">${escapeHtml(h.title)}</span>
                    ${h.note ? `<span class="thb-card-note">${escapeHtml(h.note)}</span>` : ''}
                    <div class="thb-meta-row">
                        <span class="thb-pill">امروز: ${toFaDigits(h.countToday)}</span>
                        <span class="thb-pill">کل: ${toFaDigits(h.countTotal)}</span>
                        <span class="thb-pill">زنجیره: ${toFaDigits(h.streak)} روز</span>
                    </div>
                </div>
                <div class="thb-card-tools">
                    ${doneToday ? `<button type="button" class="thb-mini-btn" data-act="habit-undo" data-id="${h.id}" title="کم کردن یک بار امروز" aria-label="کم کردن شمارنده">${ICONS.undo}</button>` : ''}
                    <button type="button" class="thb-mini-btn" data-act="open-edit" data-type="habits" data-id="${h.id}" title="ویرایش" aria-label="ویرایش">${ICONS.edit}</button>
                </div>
            </article>`;
        }).join('');
    }

    function renderDailiesList(todayISO) {
        const list = uiState.store.dailies;
        if (!list.length) {
            return `<div class="thb-empty"><strong>کار روزانه‌ای تعریف نشده</strong><p>کارهای تکراری روزانه یا روزهای خاص هفته را اینجا اضافه کن.</p></div>`;
        }
        const todayIdx = getTehranDayIndex(todayISO);
        const sorted = list.slice().sort((a, b) => {
            const aDue = a.days.includes(todayIdx) ? 0 : 1;
            const bDue = b.days.includes(todayIdx) ? 0 : 1;
            if (aDue !== bDue) return aDue - bDue;
            const aDone = a.doneDates[todayISO] ? 1 : 0;
            const bDone = b.doneDates[todayISO] ? 1 : 0;
            return aDone - bDone;
        });

        return sorted.map(d => {
            const done = Boolean(d.doneDates[todayISO]);
            const dueToday = d.days.includes(todayIdx);
            return `<article class="thb-card ${done ? 'is-done' : ''}" style="--item-color:${d.color};">
                <button type="button" class="thb-action-btn ${done ? 'is-checked' : ''}" data-act="daily-toggle" data-id="${d.id}" aria-label="${done ? 'لغو تیک' : 'ثبت انجام'}">${done ? ICONS.check : ''}</button>
                <div class="thb-card-info">
                    <span class="thb-card-title">${escapeHtml(d.title)}</span>
                    ${d.note ? `<span class="thb-card-note">${escapeHtml(d.note)}</span>` : ''}
                    <div class="thb-meta-row">
                        <span class="thb-pill">${formatDaysLabel(d.days)}</span>
                        <span class="thb-pill">زنجیره: ${toFaDigits(d.streak)} روز</span>
                        ${!dueToday ? '<span class="thb-pill">غیرفعال امروز</span>' : ''}
                    </div>
                </div>
                <div class="thb-card-tools">
                    <button type="button" class="thb-mini-btn" data-act="open-edit" data-type="dailies" data-id="${d.id}" title="ویرایش" aria-label="ویرایش">${ICONS.edit}</button>
                </div>
            </article>`;
        }).join('');
    }

    function renderTodosList() {
        const list = uiState.store.todos;
        if (!list.length) {
            return `<div class="thb-empty"><strong>لیست کارها خالی است</strong><p>کارهای یک‌باره را با اولویت مشخص اینجا ثبت کن.</p></div>`;
        }
        const sorted = list.slice().sort((a, b) => {
            if (a.done !== b.done) return a.done ? 1 : -1;
            const ra = PRIORITIES[a.priority]?.rank ?? 1;
            const rb = PRIORITIES[b.priority]?.rank ?? 1;
            return ra - rb || (b.createdAt - a.createdAt);
        });

        return sorted.map(t => {
            const p = PRIORITIES[t.priority] || PRIORITIES.medium;
            return `<article class="thb-card ${t.done ? 'is-done' : ''}" style="--item-color:${t.color};">
                <button type="button" class="thb-action-btn ${t.done ? 'is-checked' : ''}" data-act="todo-toggle" data-id="${t.id}" aria-label="${t.done ? 'برگرداندن کار' : 'انجام شد'}">${t.done ? ICONS.check : ''}</button>
                <div class="thb-card-info">
                    <span class="thb-card-title">${escapeHtml(t.title)}</span>
                    ${t.note ? `<span class="thb-card-note">${escapeHtml(t.note)}</span>` : ''}
                    <div class="thb-meta-row">
                        <span class="thb-pill ${t.priority === 'high' && !t.done ? 'is-prio-high' : ''}">اولویت: ${p.label}</span>
                    </div>
                </div>
                <div class="thb-card-tools">
                    <button type="button" class="thb-mini-btn" data-act="open-edit" data-type="todos" data-id="${t.id}" title="ویرایش" aria-label="ویرایش">${ICONS.edit}</button>
                </div>
            </article>`;
        }).join('');
    }

    function renderFormHtml() {
        const isEdit = Boolean(uiState.editingId);
        const type = uiState.editingType;
        const f = uiState.form;
        const safeColor = normalizeHex(f.color, '#5F987C');
        const typeTitle = type === 'habits' ? 'عادت' : (type === 'dailies' ? 'کار روزانه' : 'کار');

        let extraHtml = '';
        if (type === 'dailies') {
            extraHtml = `
                <div>
                    <span class="thb-label">روزهای تکرار</span>
                    <div class="thb-days-row">
                        ${WEEKDAYS_SHORT.map((lbl, idx) => `<button type="button" class="thb-day-btn ${f.days.includes(idx) ? 'is-active' : ''}" data-act="form-toggle-day" data-day="${idx}" title="${WEEKDAYS_FULL[idx]}">${lbl}</button>`).join('')}
                    </div>
                </div>
            `;
        } else if (type === 'todos') {
            extraHtml = `
                <div>
                    <span class="thb-label">اولویت</span>
                    <div class="thb-seg">
                        <button type="button" class="thb-seg-btn ${f.priority === 'low' ? 'is-active' : ''}" data-act="form-set-prio" data-val="low">کم</button>
                        <button type="button" class="thb-seg-btn ${f.priority === 'medium' ? 'is-active' : ''}" data-act="form-set-prio" data-val="medium">متوسط</button>
                        <button type="button" class="thb-seg-btn ${f.priority === 'high' ? 'is-active' : ''}" data-act="form-set-prio" data-val="high">زیاد</button>
                    </div>
                </div>
            `;
        }

        return `
            <div class="thb-form-card">
                <strong style="font-size:14.5px;">${isEdit ? `ویرایش ${typeTitle}` : `افزودن ${typeTitle} جدید`}</strong>
                ${!isEdit ? `
                    <div>
                        <span class="thb-label">نوع</span>
                        <div class="thb-seg">
                            <button type="button" class="thb-seg-btn ${type === 'habits' ? 'is-active' : ''}" data-act="form-set-type" data-val="habits">عادت</button>
                            <button type="button" class="thb-seg-btn ${type === 'dailies' ? 'is-active' : ''}" data-act="form-set-type" data-val="dailies">روزانه</button>
                            <button type="button" class="thb-seg-btn ${type === 'todos' ? 'is-active' : ''}" data-act="form-set-type" data-val="todos">کار</button>
                        </div>
                    </div>
                ` : ''}
                <div>
                    <label class="thb-label" for="thb-f-title">عنوان</label>
                    <input type="text" id="thb-f-title" class="thb-input" value="${escapeHtml(f.title)}" placeholder="مثلاً: مطالعه ۱۵ دقیقه‌ای" />
                </div>
                <div>
                    <span class="thb-label">رنگ</span>
                    <div class="thb-colors-row">
                        ${COLOR_PALETTE.map(c => `<button type="button" class="thb-color-dot ${safeColor === c.hex ? 'is-active' : ''}" style="background:${c.hex};" data-act="form-pick-color" data-color="${c.hex}" title="${c.name}" aria-label="${c.name}"></button>`).join('')}
                        <input type="color" id="thb-f-color" class="thb-color-picker" value="${safeColor}" aria-label="انتخاب رنگ دلخواه" />
                    </div>
                </div>
                ${extraHtml}
                <div>
                    <label class="thb-label" for="thb-f-note">یادداشت (اختیاری)</label>
                    <textarea id="thb-f-note" class="thb-textarea" placeholder="توضیح کوتاه...">${escapeHtml(f.note)}</textarea>
                </div>
            </div>
        `;
    }

    function renderOverlay() {
        const overlay = ensureOverlay();
        if (!uiState.isOpen) return;

        const prevBody = overlay.querySelector('.thb-body');
        const savedScroll = prevBody ? prevBody.scrollTop : 0;

        const todayISO = getTehranTodayISO();
        const todayIdx = getTehranDayIndex(todayISO);
        const habitsCount = uiState.store.habits.length;
        const dailiesLeft = uiState.store.dailies.filter(d => d.days.includes(todayIdx) && !d.doneDates[todayISO]).length;
        const todosLeft = uiState.store.todos.filter(t => !t.done).length;

        let bodyHtml = '';
        if (uiState.formOpen) {
            bodyHtml = renderFormHtml();
        } else if (uiState.activeTab === 'habits') {
            bodyHtml = renderHabitsList(todayISO);
        } else if (uiState.activeTab === 'dailies') {
            bodyHtml = renderDailiesList(todayISO);
        } else {
            bodyHtml = renderTodosList();
        }

        const addLabel = uiState.activeTab === 'habits'
            ? 'افزودن عادت'
            : (uiState.activeTab === 'dailies' ? 'افزودن کار روزانه' : 'افزودن کار');

        const footerHtml = uiState.formOpen
            ? `
                <button type="button" class="thb-primary-btn" data-act="form-submit">${uiState.editingId ? 'ذخیره تغییرات' : 'ثبت'}</button>
                ${uiState.editingId ? `<button type="button" class="thb-danger-btn" data-act="form-delete">${ICONS.trash} حذف</button>` : ''}
                <button type="button" class="thb-ghost-btn" data-act="form-cancel">انصراف</button>
            `
            : `
                <button type="button" class="thb-primary-btn" data-act="open-add">${ICONS.plus}<span>${addLabel}</span></button>
            `;

        overlay.innerHTML = `
            <div class="thb-panel">
                <header class="thb-head">
                    <div>
                        <h2 class="thb-head-title">عادت‌ها و کارها</h2>
                        <p class="thb-head-sub">${getTehranHeaderDate(todayISO)}</p>
                    </div>
                    <button type="button" class="thb-icon-btn" data-act="close" aria-label="بستن">${ICONS.close}</button>
                </header>
                <div class="thb-tabs" role="tablist">
                    <button type="button" role="tab" class="thb-tab ${uiState.activeTab === 'habits' ? 'is-active' : ''}" data-act="set-tab" data-tab="habits" aria-selected="${uiState.activeTab === 'habits'}">عادت‌ها <span class="thb-tab-cnt">(${toFaDigits(habitsCount)})</span></button>
                    <button type="button" role="tab" class="thb-tab ${uiState.activeTab === 'dailies' ? 'is-active' : ''}" data-act="set-tab" data-tab="dailies" aria-selected="${uiState.activeTab === 'dailies'}">روزانه <span class="thb-tab-cnt">(${toFaDigits(dailiesLeft)})</span></button>
                    <button type="button" role="tab" class="thb-tab ${uiState.activeTab === 'todos' ? 'is-active' : ''}" data-act="set-tab" data-tab="todos" aria-selected="${uiState.activeTab === 'todos'}">کارها <span class="thb-tab-cnt">(${toFaDigits(todosLeft)})</span></button>
                </div>
                <div class="thb-body">${bodyHtml}</div>
                <footer class="thb-foot">${footerHtml}</footer>
            </div>
        `;

        const newBody = overlay.querySelector('.thb-body');
        if (newBody && !uiState.formOpen && savedScroll > 0) {
            newBody.scrollTop = savedScroll;
        }
        updateFabBadge();
    }

    /* ==================== Item Actions ==================== */

    function openAddForm(type) {
        const targetType = TAB_ORDER.includes(type) ? type : uiState.activeTab;
        const defaultColor = targetType === 'habits' ? '#5F987C' : (targetType === 'dailies' ? '#6489B8' : '#9276B8');
        uiState.editingType = targetType;
        uiState.editingId = null;
        uiState.form = {
            title: '',
            note: '',
            color: defaultColor,
            days: [0, 1, 2, 3, 4, 5, 6],
            priority: 'medium'
        };
        uiState.formOpen = true;
        renderOverlay();
        const inp = document.getElementById('thb-f-title');
        if (inp) {
            try { inp.focus({ preventScroll: true }); } catch (_) { inp.focus(); }
        }
    }

    function openEditForm(type, id) {
        const list = uiState.store[type];
        if (!Array.isArray(list)) return;
        const item = list.find(x => x.id === id);
        if (!item) return;
        uiState.editingType = type;
        uiState.editingId = item.id;
        uiState.form = {
            title: item.title || '',
            note: item.note || '',
            color: normalizeHex(item.color, '#5F987C'),
            days: Array.isArray(item.days) && item.days.length ? item.days.slice() : [0, 1, 2, 3, 4, 5, 6],
            priority: PRIORITIES[item.priority] ? item.priority : 'medium'
        };
        uiState.formOpen = true;
        renderOverlay();
    }

    function submitForm() {
        const title = String(uiState.form.title || '').trim();
        if (!title) {
            const inp = document.getElementById('thb-f-title');
            if (inp) inp.focus();
            return;
        }

        const note = String(uiState.form.note || '').trim();
        const color = normalizeHex(uiState.form.color, '#5F987C');
        const type = uiState.editingType;
        const todayISO = getTehranTodayISO();

        if (type === 'habits') {
            if (uiState.editingId) {
                const target = uiState.store.habits.find(h => h.id === uiState.editingId);
                if (target) Object.assign(target, { title, note, color });
            } else {
                uiState.store.habits.unshift({
                    id: generateId('hb'),
                    title,
                    note,
                    color,
                    countToday: 0,
                    countTotal: 0,
                    doneDates: {},
                    streak: 0,
                    lastDate: '',
                    createdAt: Date.now()
                });
            }
        } else if (type === 'dailies') {
            const days = Array.isArray(uiState.form.days) && uiState.form.days.length
                ? Array.from(new Set(uiState.form.days)).sort((a, b) => a - b)
                : [0, 1, 2, 3, 4, 5, 6];
            if (uiState.editingId) {
                const target = uiState.store.dailies.find(d => d.id === uiState.editingId);
                if (target) {
                    Object.assign(target, { title, note, color, days });
                    target.streak = computeDateStreak(target.doneDates, target.days, todayISO);
                }
            } else {
                uiState.store.dailies.unshift({
                    id: generateId('dl'),
                    title,
                    note,
                    color,
                    days,
                    doneDates: {},
                    streak: 0,
                    createdAt: Date.now()
                });
            }
        } else {
            const priority = PRIORITIES[uiState.form.priority] ? uiState.form.priority : 'medium';
            if (uiState.editingId) {
                const target = uiState.store.todos.find(t => t.id === uiState.editingId);
                if (target) Object.assign(target, { title, note, color, priority });
            } else {
                uiState.store.todos.unshift({
                    id: generateId('td'),
                    title,
                    note,
                    color,
                    priority,
                    done: false,
                    doneAt: null,
                    createdAt: Date.now()
                });
            }
        }

        uiState.activeTab = type;
        uiState.store = saveStore(uiState.store);
        uiState.formOpen = false;
        uiState.editingId = null;
        renderOverlay();
    }

    function deleteEditingItem() {
        if (!uiState.editingId) return;
        const type = uiState.editingType;
        uiState.store[type] = (uiState.store[type] || []).filter(x => x.id !== uiState.editingId);
        uiState.store = saveStore(uiState.store);
        uiState.formOpen = false;
        uiState.editingId = null;
        renderOverlay();
    }

    function incrementHabit(id) {
        const todayISO = getTehranTodayISO();
        const item = uiState.store.habits.find(h => h.id === id);
        if (!item) return;
        if (item.lastDate !== todayISO) {
            item.countToday = 0;
            item.lastDate = todayISO;
        }
        item.countToday += 1;
        item.countTotal += 1;
        if (!item.doneDates || typeof item.doneDates !== 'object') item.doneDates = {};
        item.doneDates[todayISO] = true;
        item.streak = computeDateStreak(item.doneDates, [0, 1, 2, 3, 4, 5, 6], todayISO);
        uiState.store = saveStore(uiState.store);
        renderOverlay();
    }

    function decrementHabitToday(id) {
        const todayISO = getTehranTodayISO();
        const item = uiState.store.habits.find(h => h.id === id);
        if (!item || item.countToday <= 0) return;
        item.countToday = Math.max(0, item.countToday - 1);
        item.countTotal = Math.max(0, item.countTotal - 1);
        if (item.countToday === 0 && item.doneDates) {
            delete item.doneDates[todayISO];
        }
        item.streak = computeDateStreak(item.doneDates, [0, 1, 2, 3, 4, 5, 6], todayISO);
        uiState.store = saveStore(uiState.store);
        renderOverlay();
    }

    function toggleDaily(id) {
        const todayISO = getTehranTodayISO();
        const item = uiState.store.dailies.find(d => d.id === id);
        if (!item) return;
        if (!item.doneDates || typeof item.doneDates !== 'object') item.doneDates = {};
        if (item.doneDates[todayISO]) delete item.doneDates[todayISO];
        else item.doneDates[todayISO] = true;
        item.streak = computeDateStreak(item.doneDates, item.days, todayISO);
        uiState.store = saveStore(uiState.store);
        renderOverlay();
    }

    function toggleTodo(id) {
        const item = uiState.store.todos.find(t => t.id === id);
        if (!item) return;
        item.done = !item.done;
        item.doneAt = item.done ? Date.now() : null;
        uiState.store = saveStore(uiState.store);
        renderOverlay();
    }

    /* ==================== Open / Close / Toggle ==================== */

    function open(initialTab) {
        try {
            injectStyles();
            uiState.store = loadStore();
            if (TAB_ORDER.includes(initialTab)) {
                uiState.activeTab = initialTab;
            }
            uiState.isOpen = true;
            uiState.formOpen = false;
            uiState.editingId = null;

            const overlay = ensureOverlay();
            lockBodyScroll();
            overlay.classList.add('is-open');
            if (document.body) document.body.classList.add('thb-open');
            renderOverlay();
        } catch (err) {
            console.error('[tilo-habits] open error:', err);
            forceCleanup();
        }
    }

    function close() {
        try {
            uiState.isOpen = false;
            uiState.formOpen = false;
            uiState.editingId = null;

            const overlay = document.getElementById('thb-overlay');
            if (overlay) overlay.classList.remove('is-open');
            if (document.body) document.body.classList.remove('thb-open');
        } finally {
            unlockBodyScroll();
            updateFabBadge();
        }
    }

    function toggle() {
        if (uiState.isOpen) close();
        else open();
    }

    /* ==================== Bind Events ==================== */

    function bindOverlayEvents(overlay) {
        overlay.addEventListener('click', e => {
            if (e.target === overlay) {
                e.preventDefault();
                e.stopPropagation();
                close();
                return;
            }

            const btn = e.target.closest('[data-act]');
            if (!btn || !overlay.contains(btn)) return;
            e.preventDefault();
            e.stopPropagation();

            const act = btn.getAttribute('data-act');
            switch (act) {
                case 'close':
                    close();
                    break;
                case 'set-tab': {
                    const tab = btn.getAttribute('data-tab');
                    if (TAB_ORDER.includes(tab)) {
                        uiState.activeTab = tab;
                        uiState.formOpen = false;
                        uiState.editingId = null;
                        renderOverlay();
                    }
                    break;
                }
                case 'open-add':
                    openAddForm(uiState.activeTab);
                    break;
                case 'open-edit':
                    openEditForm(btn.getAttribute('data-type'), btn.getAttribute('data-id'));
                    break;
                case 'habit-plus':
                    incrementHabit(btn.getAttribute('data-id'));
                    break;
                case 'habit-undo':
                    decrementHabitToday(btn.getAttribute('data-id'));
                    break;
                case 'daily-toggle':
                    toggleDaily(btn.getAttribute('data-id'));
                    break;
                case 'todo-toggle':
                    toggleTodo(btn.getAttribute('data-id'));
                    break;
                case 'form-set-type': {
                    const nextType = btn.getAttribute('data-val');
                    if (TAB_ORDER.includes(nextType)) {
                        uiState.editingType = nextType;
                        renderOverlay();
                    }
                    break;
                }
                case 'form-pick-color':
                    uiState.form.color = normalizeHex(btn.getAttribute('data-color'), '#5F987C');
                    renderOverlay();
                    break;
                case 'form-toggle-day': {
                    const day = Number(btn.getAttribute('data-day'));
                    const idx = uiState.form.days.indexOf(day);
                    if (idx !== -1) {
                        if (uiState.form.days.length > 1) uiState.form.days.splice(idx, 1);
                    } else {
                        uiState.form.days.push(day);
                        uiState.form.days.sort((a, b) => a - b);
                    }
                    renderOverlay();
                    break;
                }
                case 'form-set-prio':
                    uiState.form.priority = PRIORITIES[btn.getAttribute('data-val')] ? btn.getAttribute('data-val') : 'medium';
                    renderOverlay();
                    break;
                case 'form-submit':
                    submitForm();
                    break;
                case 'form-delete':
                    deleteEditingItem();
                    break;
                case 'form-cancel':
                    uiState.formOpen = false;
                    uiState.editingId = null;
                    renderOverlay();
                    break;
            }
        });

        overlay.addEventListener('input', e => {
            const id = e.target.id;
            if (id === 'thb-f-title') uiState.form.title = e.target.value;
            else if (id === 'thb-f-note') uiState.form.note = e.target.value;
            else if (id === 'thb-f-color') uiState.form.color = normalizeHex(e.target.value, '#5F987C');
        });

        overlay.addEventListener('change', e => {
            if (e.target.id === 'thb-f-color') {
                uiState.form.color = normalizeHex(e.target.value, '#5F987C');
                renderOverlay();
            }
        });

        overlay.addEventListener('keydown', e => {
            if (e.key === 'Enter' && e.target.id === 'thb-f-title') {
                e.preventDefault();
                submitForm();
            }
        });
    }

    /* ==================== Boot & Global API ==================== */

    window.tiloHabits = { open, close, toggle };

    function boot() {
        try {
            injectStyles();
            forceCleanup();
            uiState.store = loadStore();
            ensureOverlay();
            ensureFab();
        } catch (err) {
            console.error('[tilo-habits] boot error:', err);
            forceCleanup();
        }

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && uiState.isOpen) {
                e.preventDefault();
                if (uiState.formOpen) {
                    uiState.formOpen = false;
                    uiState.editingId = null;
                    renderOverlay();
                } else {
                    close();
                }
            }
        });

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                uiState.store = loadStore();
                updateFabBadge();
                if (uiState.isOpen) renderOverlay();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
