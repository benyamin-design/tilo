/**
 * tilo-habits.js (v1)
 * ماژول مستقل عادت‌ها، کارهای روزانه و لیست کارها برای وب‌اپ tilo
 * کلید ذخیره‌سازی اختصاصی: tilo_habits_v1 (کاملاً جدا از tilo_martell_planner و سایر کلیدها)
 * منطقه زمانی: Asia/Tehran | شروع هفته: شنبه (۰ = شنبه ... ۶ = جمعه)
 */
(function () {
    'use strict';

    if (window.__TILO_HABITS_LOADED__) return;
    window.__TILO_HABITS_LOADED__ = true;

    const STORAGE_KEY = 'tilo_habits_v1';
    const SCHEMA_VERSION = 1;
    const WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
    const WEEKDAYS_FULL = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];

    const PRIORITIES = {
        high: { id: 'high', label: 'زیاد', rank: 0 },
        medium: { id: 'medium', label: 'متوسط', rank: 1 },
        low: { id: 'low', label: 'کم', rank: 2 }
    };

    const ICONS = {
        check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
        plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
        minus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg>',
        close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
        flame: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c.5 3.5-2 5.5-2 8.5a4 4 0 0 0 8 0c0-2.5-1.5-4.5-3-6.5.2 2-.8 3-1.8 3.5C13.5 5 13 3.2 12 2z"/><path d="M12 22a7 7 0 0 1-7-7c0-3.2 2.2-5.8 4-7.5"/></svg>',
        trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>'
    };

    /* ==================== ابزارهای تاریخ و زمان تهران ==================== */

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

    function parseISOToUTCNoon(iso) {
        const [y, m, d] = String(iso || getTehranTodayISO()).split('-').map(Number);
        return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0));
    }

    function addDaysISO(iso, deltaDays) {
        const dt = parseISOToUTCNoon(iso);
        dt.setUTCDate(dt.getUTCDate() + deltaDays);
        return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
    }

    // شنبه = ۰، یکشنبه = ۱، ... جمعه = ۶
    function getTehranDayIndex(iso) {
        return (parseISOToUTCNoon(iso).getUTCDay() + 1) % 7;
    }

    function getTehranHeaderDate(iso) {
        try {
            return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
                timeZone: 'Asia/Tehran', weekday: 'long', day: 'numeric', month: 'long'
            }).format(parseISOToUTCNoon(iso));
        } catch (_) {
            return iso;
        }
    }

    /* ==================== محاسبه Streak و نرمال‌سازی امن داده ==================== */

    function computeDailyStreak(daily, todayISO) {
        const days = Array.isArray(daily.days) && daily.days.length ? daily.days : [0, 1, 2, 3, 4, 5, 6];
        const doneDates = daily.doneDates && typeof daily.doneDates === 'object' ? daily.doneDates : {};
        const todayIdx = getTehranDayIndex(todayISO);
        let streak = (days.includes(todayIdx) && doneDates[todayISO]) ? 1 : 0;
        let cursor = addDaysISO(todayISO, -1);

        for (let i = 0; i < 365; i++) {
            const idx = getTehranDayIndex(cursor);
            if (days.includes(idx)) {
                if (doneDates[cursor]) streak++;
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
        return {
            id: String(h.id || generateId('hb')),
            title: String(h.title || '').trim() || 'عادت بدون عنوان',
            note: String(h.note || '').trim(),
            positiveOnly: h.positiveOnly !== false,
            countToday: sameDay ? Math.max(0, Math.floor(Number(h.countToday) || 0)) : 0,
            negToday: sameDay ? Math.max(0, Math.floor(Number(h.negToday) || 0)) : 0,
            countTotal: Math.max(0, Math.floor(Number(h.countTotal) || 0)),
            negTotal: Math.max(0, Math.floor(Number(h.negTotal) || 0)),
            lastDate: sameDay ? todayISO : lastDate,
            createdAt: Number(h.createdAt) || Date.now()
        };
    }

    function normalizeDaily(raw, todayISO) {
        const d = raw && typeof raw === 'object' ? raw : {};
        let days = Array.isArray(d.days)
            ? d.days.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6)
            : [0, 1, 2, 3, 4, 5, 6];
        days = Array.from(new Set(days)).sort((a, b) => a - b);
        if (!days.length) days = [0, 1, 2, 3, 4, 5, 6];

        const cleanDone = {};
        if (d.doneDates && typeof d.doneDates === 'object' && !Array.isArray(d.doneDates)) {
            Object.keys(d.doneDates).forEach(k => {
                if (/^\d{4}-\d{2}-\d{2}$/.test(k) && d.doneDates[k]) cleanDone[k] = true;
            });
        }

        const item = {
            id: String(d.id || generateId('dl')),
            title: String(d.title || '').trim() || 'کار روزانه بدون عنوان',
            note: String(d.note || '').trim(),
            days,
            doneDates: cleanDone,
            streak: 0,
            createdAt: Number(d.createdAt) || Date.now()
        };
        item.streak = computeDailyStreak(item, todayISO);
        return item;
    }

    function normalizeTodo(raw) {
        const t = raw && typeof raw === 'object' ? raw : {};
        const done = Boolean(t.done);
        return {
            id: String(t.id || generateId('td')),
            title: String(t.title || '').trim() || 'کار بدون عنوان',
            note: String(t.note || '').trim(),
            priority: PRIORITIES[t.priority] ? t.priority : 'medium',
            done,
            doneAt: done ? (Number(t.doneAt) || Date.now()) : null,
            createdAt: Number(t.createdAt) || Date.now()
        };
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
        try { return normalizeStore(window.localStorage.getItem(STORAGE_KEY)); }
        catch (_) { return normalizeStore(null); }
    }

    function saveStore(store) {
        const normalized = normalizeStore(store);
        normalized.updatedAt = Date.now();
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        } catch (err) {
            console.warn('[tilo-habits] save failed:', err);
            showToast('فضای ذخیره مرورگر پر شده یا در دسترس نیست');
        }
        return normalized;
    }

    /* ==================== قفل اسکرول بدنه (بدون پرش روی موبایل) ==================== */

    const scrollLock = { locked: false, y: 0, mainTop: 0, prev: null };

    function lockBodyScroll() {
        if (scrollLock.locked) return;
        scrollLock.locked = true;
        scrollLock.y = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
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

    function unlockBodyScroll() {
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

        const y = scrollLock.y;
        try { window.scrollTo({ top: y, left: 0, behavior: 'instant' }); }
        catch (_) { window.scrollTo(0, y); }
        const mainEl = document.querySelector('main');
        if (mainEl) mainEl.scrollTop = scrollLock.mainTop;
    }

    /* ==================== وضعیت داخلی UI ==================== */

    const uiState = {
        isOpen: false,
        activeTab: 'habits',
        store: loadStore(),
        showCompletedTodos: false,
        showOtherDailies: false,
        sheetOpen: false,
        editingType: 'habits',
        editingId: null,
        form: { title: '', note: '', positiveOnly: true, days: [0, 1, 2, 3, 4, 5, 6], priority: 'medium' },
        toastMsg: '',
        toastTimer: null
    };

    function showToast(msg) {
        uiState.toastMsg = msg;
        clearTimeout(uiState.toastTimer);
        renderToast();
        uiState.toastTimer = setTimeout(() => { uiState.toastMsg = ''; renderToast(); }, 2300);
    }

    function renderToast() {
        let el = document.getElementById('thb-toast');
        if (!uiState.toastMsg) { if (el) el.remove(); return; }
        if (!el) {
            el = document.createElement('aside');
            el.id = 'thb-toast';
            el.setAttribute('role', 'status');
            document.body.appendChild(el);
        }
        el.textContent = uiState.toastMsg;
    }

    /* ==================== استایل‌های CSS (هماهنگ با تم tilo و بدون تداخل) ==================== */

    function injectStyles() {
        if (document.getElementById('thb-css')) return;
        const style = document.createElement('style');
        style.id = 'thb-css';
        style.textContent = `
            html body > #thb-fab {
                position: fixed !important; left: 14px;
                bottom: calc(var(--t-nav-height, 4.75rem) + 14px + env(safe-area-inset-bottom, 0px)) !important;
                z-index: 99982 !important; min-height: 46px; padding: 0 14px; border-radius: 14px;
                border: 1px solid var(--t-border, #304137); background: var(--t-card, #1b2520);
                color: var(--t-accent, #a1cfb6); font-family: Vazirmatn, Tahoma, system-ui, sans-serif;
                font-size: 12.5px; font-weight: 800; display: inline-flex !important;
                align-items: center; justify-content: center; gap: 6px; cursor: pointer; direction: rtl;
                box-shadow: 0 4px 14px rgba(0,0,0,.24); touch-action: manipulation;
                transition: transform 150ms cubic-bezier(.2,0,0,1), border-color 150ms;
            }
            html body > #thb-fab:active { transform: scale(.96); }
            @media (min-width: 768px) { html body > #thb-fab { bottom: 22px !important; left: 22px; } }

            body.thb-open #tilo-martell-launcher, body.thb-open #tltb-floating-launcher,
            body.thb-open #tltb-launcher-btn, body.thb-open #tn2-fab, body.thb-open .tn2-fab,
            body.thb-open #thb-fab, body.thb-open nav.soft-card,
            body.tltb-planner-open #thb-fab, body:has(#tn2-root.tn2-on) #thb-fab {
                display: none !important; pointer-events: none !important;
            }

            html body > #thb-overlay {
                --h-bg: var(--t-bg, #111916); --h-card: var(--t-card, #1b2520);
                --h-inset: var(--t-inset, #15201b); --h-text: var(--t-text, #e9efeb);
                --h-muted: var(--t-muted, #9eb0a5); --h-accent: var(--t-accent, #a1cfb6);
                --h-solid: var(--t-accent-solid, #35634e); --h-soft: var(--t-accent-soft, #24382d);
                --h-border: var(--t-border, #304137); --h-field: var(--t-field-border, #55685d);
                --h-danger: var(--t-danger, #ffb4aa); --h-danger-soft: var(--t-danger-soft, #3c2522);
                --h-warn: var(--t-warning, #e5c58c); --h-warn-soft: var(--t-warning-soft, #362f22);
                --h-ease: cubic-bezier(.2,0,0,1);
                position: fixed !important; inset: 0 !important; z-index: 2147483050 !important;
                background: var(--h-bg); color: var(--h-text); direction: rtl;
                font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                display: none !important; flex-direction: column; overflow: hidden; overscroll-behavior: contain;
            }
            html body > #thb-overlay.open { display: flex !important; animation: thbFade 170ms var(--h-ease) both; }
            body.tilo-theme-day #thb-overlay {
                --h-bg: var(--t-bg, #f4f4ef); --h-card: var(--t-card, #fffefb);
                --h-inset: var(--t-inset, #eceee8); --h-text: var(--t-text, #223027);
                --h-muted: var(--t-muted, #5a6c60); --h-accent: var(--t-accent, #35634e);
                --h-solid: var(--t-accent-solid, #35634e); --h-soft: var(--t-accent-soft, #e2ede5);
                --h-border: var(--t-border, #d4ddd5); --h-field: var(--t-field-border, #99a89d);
                --h-danger: var(--t-danger, #a43830); --h-danger-soft: var(--t-danger-soft, #f8e9e5);
                --h-warn: var(--t-warning, #7b591e); --h-warn-soft: var(--t-warning-soft, #f4ecda);
            }
            #thb-overlay *, #thb-overlay *::before, #thb-overlay *::after { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
            #thb-overlay button, #thb-overlay input, #thb-overlay textarea { font-family: inherit; }
            @keyframes thbFade { from { opacity: 0; } to { opacity: 1; } }
            @keyframes thbUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }

            .thb-header {
                background: var(--h-card); border-bottom: 1px solid var(--h-border);
                padding: calc(10px + env(safe-area-inset-top, 0px)) 14px 10px;
                display: flex; flex-direction: column; gap: 10px; flex-shrink: 0;
            }
            .thb-header-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; max-width: 720px; width: 100%; margin: 0 auto; }
            .thb-title { margin: 0; font-size: 16px; font-weight: 800; color: var(--h-text); }
            .thb-subtitle { margin: 2px 0 0; font-size: 11.5px; color: var(--h-muted); }
            .thb-icon-btn {
                width: 40px; height: 40px; border-radius: 11px; border: 1px solid var(--h-border);
                background: var(--h-inset); color: var(--h-text); display: inline-flex;
                align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; touch-action: manipulation;
            }
            .thb-icon-btn:active { transform: scale(.95); }

            .thb-tabs {
                display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; padding: 4px;
                border-radius: 12px; background: var(--h-inset); border: 1px solid var(--h-border);
                max-width: 720px; width: 100%; margin: 0 auto;
            }
            .thb-tab {
                min-height: 38px; border: none; border-radius: 9px; background: transparent;
                color: var(--h-muted); font-size: 12.5px; font-weight: 800; display: inline-flex;
                align-items: center; justify-content: center; gap: 5px; cursor: pointer; touch-action: manipulation;
            }
            .thb-tab.active { background: var(--h-solid); color: #fff; }
            .thb-tab-badge { font-size: 10.5px; padding: 1px 6px; border-radius: 999px; background: rgba(128,128,128,.18); font-variant-numeric: tabular-nums; }
            .thb-tab.active .thb-tab-badge { background: rgba(255,255,255,.22); color: #fff; }

            .thb-body { flex: 1 1 0; min-height: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 12px 14px 24px; }
            .thb-container { max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
            .thb-summary {
                display: flex; align-items: center; justify-content: space-between; gap: 8px;
                padding: 8px 12px; border-radius: 11px; background: var(--h-card);
                border: 1px solid var(--h-border); font-size: 12px; color: var(--h-muted);
            }
            .thb-summary strong { color: var(--h-text); font-weight: 800; }

            .thb-list { display: flex; flex-direction: column; gap: 8px; }
            .thb-card {
                display: flex; align-items: stretch; border-radius: 13px; background: var(--h-card);
                border: 1px solid var(--h-border); overflow: hidden; transition: opacity 150ms var(--h-ease);
            }
            .thb-card.is-done { opacity: .56; }
            .thb-card.is-done .thb-item-title { text-decoration: line-through; }
            .thb-card.is-dim { opacity: .65; }

            .thb-action-btn {
                width: 52px; min-height: 56px; border: none; background: var(--h-soft); color: var(--h-accent);
                display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
                flex-shrink: 0; touch-action: manipulation; transition: transform 120ms var(--h-ease);
            }
            .thb-action-btn:active { transform: scale(.94); }
            .thb-action-btn.is-pos { border-left: 1px solid var(--h-border); }
            .thb-action-btn.is-neg { background: var(--h-danger-soft); color: var(--h-danger); border-right: 1px solid var(--h-border); }

            .thb-chk-hit {
                width: 52px; min-height: 54px; border: none; background: transparent;
                display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
                flex-shrink: 0; padding: 0; touch-action: manipulation;
            }
            .thb-chk-box {
                width: 24px; height: 24px; border-radius: 7px; border: 2px solid var(--h-field);
                background: var(--h-inset); color: transparent; display: inline-flex;
                align-items: center; justify-content: center; transition: background-color 140ms, border-color 140ms;
            }
            .thb-chk-box.on { background: var(--h-solid); border-color: var(--h-solid); color: #fff; }

            .thb-item-body {
                flex: 1; min-width: 0; padding: 10px 12px; display: flex; flex-direction: column;
                justify-content: center; gap: 4px; cursor: pointer; text-align: right;
                background: transparent; border: none; color: inherit;
            }
            .thb-item-title { font-size: 13.5px; font-weight: 800; color: var(--h-text); line-height: 1.4; overflow-wrap: anywhere; }
            .thb-item-note { font-size: 11.5px; color: var(--h-muted); line-height: 1.45; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .thb-meta-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 2px; }
            .thb-chip {
                display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 7px;
                font-size: 10.5px; font-weight: 700; background: var(--h-inset); color: var(--h-muted);
                border: 1px solid var(--h-border); font-variant-numeric: tabular-nums;
            }
            .thb-chip.is-accent { background: var(--h-soft); color: var(--h-accent); border-color: transparent; }
            .thb-chip.is-warn { background: var(--h-warn-soft); color: var(--h-warn); border-color: transparent; }
            .thb-chip.is-danger { background: var(--h-danger-soft); color: var(--h-danger); border-color: transparent; }

            .thb-collapse-btn {
                width: 100%; min-height: 40px; padding: 6px 12px; border-radius: 10px;
                border: 1px dashed var(--h-border); background: transparent; color: var(--h-muted);
                font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: space-between; cursor: pointer;
            }
            .thb-empty {
                text-align: center; padding: 30px 16px; border-radius: 14px; background: var(--h-card);
                border: 1px dashed var(--h-border); display: flex; flex-direction: column; align-items: center; gap: 8px;
            }
            .thb-empty strong { font-size: 14px; color: var(--h-text); }
            .thb-empty p { margin: 0; font-size: 12px; color: var(--h-muted); max-width: 300px; line-height: 1.6; }

            .thb-footer {
                background: var(--h-card); border-top: 1px solid var(--h-border);
                padding: 10px 14px calc(10px + env(safe-area-inset-bottom, 0px));
                display: flex; justify-content: center; flex-shrink: 0;
            }
            .thb-primary-btn {
                width: 100%; max-width: 520px; min-height: 46px; border-radius: 12px; border: none;
                background: var(--h-solid); color: #fff; font-size: 13.5px; font-weight: 800;
                display: inline-flex; align-items: center; justify-content: center; gap: 7px;
                cursor: pointer; touch-action: manipulation;
            }
            .thb-primary-btn:active { transform: scale(.98); }

            .thb-sheet-backdrop {
                position: fixed; inset: 0; z-index: 2147483150; background: rgba(6,12,9,.72);
                display: flex; align-items: flex-end; justify-content: center; animation: thbFade 150ms var(--h-ease) both;
            }
            @media (min-width: 640px) { .thb-sheet-backdrop { align-items: center; padding: 16px; } }
            .thb-sheet {
                width: 100%; max-width: 480px; max-height: 90dvh; background: var(--h-card);
                border: 1px solid var(--h-border); border-radius: 20px 20px 0 0;
                display: flex; flex-direction: column; overflow: hidden; animation: thbUp 210ms var(--h-ease) both;
            }
            @media (min-width: 640px) { .thb-sheet { border-radius: 18px; } }
            .thb-sheet-handle { width: 36px; height: 4px; border-radius: 99px; background: var(--h-field); margin: 8px auto 0; flex-shrink: 0; }
            .thb-sheet-head { display: flex; align-items: center; justify-content: space-between; padding: 10px 16px; border-bottom: 1px solid var(--h-border); flex-shrink: 0; }
            .thb-sheet-body { flex: 1 1 auto; overflow-y: auto; overscroll-behavior: contain; padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 12px; }
            .thb-sheet-foot { padding: 10px 16px calc(10px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--h-border); display: flex; gap: 8px; flex-shrink: 0; }
            .thb-label { display: block; font-size: 12px; font-weight: 700; color: var(--h-muted); margin-bottom: 6px; }
            .thb-input, .thb-textarea {
                width: 100%; min-height: 44px; padding: 10px 12px; border-radius: 11px;
                border: 1px solid var(--h-field); background: var(--h-inset); color: var(--h-text); font-size: 16px; outline: none;
            }
            .thb-textarea { min-height: 76px; resize: vertical; line-height: 1.65; }
            .thb-input:focus, .thb-textarea:focus { border-color: var(--h-accent); }

            .thb-seg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; padding: 4px; border-radius: 11px; background: var(--h-inset); border: 1px solid var(--h-border); }
            .thb-seg.cols2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .thb-seg-btn { min-height: 36px; border: none; border-radius: 8px; background: transparent; color: var(--h-muted); font-size: 12px; font-weight: 700; cursor: pointer; }
            .thb-seg-btn.active { background: var(--h-solid); color: #fff; }

            .thb-days-row { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
            .thb-day-btn { min-height: 40px; border-radius: 10px; border: 1px solid var(--h-border); background: var(--h-inset); color: var(--h-muted); font-size: 12px; font-weight: 800; cursor: pointer; }
            .thb-day-btn.active { background: var(--h-solid); border-color: var(--h-solid); color: #fff; }
            .thb-ghost-btn { min-height: 34px; padding: 0 10px; border-radius: 9px; border: 1px solid var(--h-border); background: var(--h-inset); color: var(--h-text); font-size: 11.5px; font-weight: 700; cursor: pointer; }
            .thb-danger-btn {
                min-height: 46px; padding: 0 14px; border-radius: 12px; border: 1px solid var(--h-danger);
                background: var(--h-danger-soft); color: var(--h-danger); font-size: 13px; font-weight: 800;
                display: inline-flex; align-items: center; justify-content: center; gap: 5px; cursor: pointer;
            }

            html body > #thb-toast {
                position: fixed !important; top: calc(14px + env(safe-area-inset-top, 0px)); left: 50%;
                transform: translateX(-50%); z-index: 2147483640 !important;
                background: var(--t-card, #1b2520); color: var(--t-accent, #a1cfb6);
                border: 1px solid var(--t-accent, #a1cfb6); padding: 8px 16px; border-radius: 999px;
                font-family: Vazirmatn, Tahoma, sans-serif; font-size: 12px; font-weight: 800;
                box-shadow: 0 6px 20px rgba(0,0,0,.35); pointer-events: none; max-width: 92vw; text-align: center; display: block !important;
            }
            @media (prefers-reduced-motion: reduce) { #thb-overlay, #thb-overlay *, #thb-fab { animation: none !important; transition-duration: .01ms !important; } }
            @media print { #thb-overlay, #thb-fab, #thb-toast { display: none !important; } }
        `;
        document.head.appendChild(style);
    }

    /* ==================== عملیات روی آیتم‌ها ==================== */

    function recordHabitHit(id, isNegative) {
        const todayISO = getTehranTodayISO();
        const item = uiState.store.habits.find(h => h.id === id);
        if (!item) return;

        if (item.lastDate !== todayISO) {
            item.countToday = 0;
            item.negToday = 0;
            item.lastDate = todayISO;
        }
        if (isNegative) {
            item.negToday = (item.negToday || 0) + 1;
            item.negTotal = (item.negTotal || 0) + 1;
            showToast(`لغزش ثبت شد (${toFaDigits(item.negToday)} بار امروز)`);
        } else {
            item.countToday = (item.countToday || 0) + 1;
            item.countTotal = (item.countTotal || 0) + 1;
            try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {}
            showToast(`ثبت شد · امروز ${toFaDigits(item.countToday)} بار`);
        }
        uiState.store = saveStore(uiState.store);
        renderOverlay();
    }

    function toggleDailyDone(id) {
        const todayISO = getTehranTodayISO();
        const item = uiState.store.dailies.find(d => d.id === id);
        if (!item) return;

        if (!item.doneDates || typeof item.doneDates !== 'object') item.doneDates = {};
        const willBeDone = !item.doneDates[todayISO];
        if (willBeDone) {
            item.doneDates[todayISO] = true;
            try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {}
        } else {
            delete item.doneDates[todayISO];
        }
        item.streak = computeDailyStreak(item, todayISO);
        uiState.store = saveStore(uiState.store);
        showToast(willBeDone
            ? (item.streak > 1 ? `انجام شد · ${toFaDigits(item.streak)} روز پیاپی` : 'انجام شد')
            : 'تیک امروز برداشته شد');
        renderOverlay();
    }

    function toggleTodoDone(id) {
        const item = uiState.store.todos.find(t => t.id === id);
        if (!item) return;
        item.done = !item.done;
        item.doneAt = item.done ? Date.now() : null;
        if (item.done) {
            try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {}
        }
        uiState.store = saveStore(uiState.store);
        showToast(item.done ? 'کار انجام شد' : 'به لیست کارها برگشت');
        renderOverlay();
    }

    function clearCompletedTodos() {
        const count = uiState.store.todos.filter(t => t.done).length;
        if (!count || !window.confirm(`${toFaDigits(count)} کار انجام‌شده برای همیشه پاک شود؟`)) return;
        uiState.store.todos = uiState.store.todos.filter(t => !t.done);
        uiState.store = saveStore(uiState.store);
        showToast('کارهای انجام‌شده پاک شدند');
        renderOverlay();
    }

    function openSheet(type, item = null) {
        uiState.editingType = type || uiState.activeTab;
        if (item) {
            uiState.editingId = item.id;
            uiState.form = {
                title: item.title || '',
                note: item.note || '',
                positiveOnly: item.positiveOnly !== false,
                days: Array.isArray(item.days) && item.days.length ? item.days.slice() : [0, 1, 2, 3, 4, 5, 6],
                priority: PRIORITIES[item.priority] ? item.priority : 'medium'
            };
        } else {
            uiState.editingId = null;
            uiState.form = { title: '', note: '', positiveOnly: true, days: [0, 1, 2, 3, 4, 5, 6], priority: 'medium' };
        }
        uiState.sheetOpen = true;
        renderOverlay();
        setTimeout(() => {
            const inp = document.getElementById('thb-f-title');
            if (inp && !item) {
                try { inp.focus({ preventScroll: true }); } catch (_) { inp.focus(); }
            }
        }, 40);
    }

    function submitForm() {
        const title = uiState.form.title.trim();
        if (!title) { showToast('عنوان را وارد کن'); return; }
        const note = uiState.form.note.trim();
        const type = uiState.editingType;
        const todayISO = getTehranTodayISO();

        if (type === 'habits') {
            if (uiState.editingId) {
                const target = uiState.store.habits.find(h => h.id === uiState.editingId);
                if (target) { target.title = title; target.note = note; target.positiveOnly = Boolean(uiState.form.positiveOnly); }
            } else {
                uiState.store.habits.unshift({
                    id: generateId('hb'), title, note, positiveOnly: Boolean(uiState.form.positiveOnly),
                    countToday: 0, negToday: 0, countTotal: 0, negTotal: 0, lastDate: todayISO, createdAt: Date.now()
                });
            }
        } else if (type === 'dailies') {
            const days = Array.isArray(uiState.form.days) && uiState.form.days.length
                ? Array.from(new Set(uiState.form.days)).sort((a, b) => a - b)
                : [0, 1, 2, 3, 4, 5, 6];
            if (uiState.editingId) {
                const target = uiState.store.dailies.find(d => d.id === uiState.editingId);
                if (target) { target.title = title; target.note = note; target.days = days; target.streak = computeDailyStreak(target, todayISO); }
            } else {
                uiState.store.dailies.unshift({ id: generateId('dl'), title, note, days, doneDates: {}, streak: 0, createdAt: Date.now() });
            }
        } else {
            const priority = PRIORITIES[uiState.form.priority] ? uiState.form.priority : 'medium';
            if (uiState.editingId) {
                const target = uiState.store.todos.find(t => t.id === uiState.editingId);
                if (target) { target.title = title; target.note = note; target.priority = priority; }
            } else {
                uiState.store.todos.unshift({ id: generateId('td'), title, note, priority, done: false, doneAt: null, createdAt: Date.now() });
            }
        }

        uiState.activeTab = type;
        uiState.store = saveStore(uiState.store);
        uiState.sheetOpen = false;
        showToast(uiState.editingId ? 'تغییرات ذخیره شد' : 'اضافه شد');
        renderOverlay();
    }

    function deleteEditingItem() {
        if (!uiState.editingId || !window.confirm('این مورد حذف شود؟')) return;
        const type = uiState.editingType;
        uiState.store[type] = (uiState.store[type] || []).filter(x => x.id !== uiState.editingId);
        uiState.store = saveStore(uiState.store);
        uiState.sheetOpen = false;
        uiState.editingId = null;
        showToast('حذف شد');
        renderOverlay();
    }

    /* ==================== رندر تب‌ها و فرم ==================== */

    function formatDaysLabel(days) {
        if (!Array.isArray(days) || days.length === 7) return 'هر روز';
        const s = days.slice().sort((a, b) => a - b);
        if (s.join(',') === '0,1,2,3,4') return 'شنبه تا چهارشنبه';
        if (s.join(',') === '5,6') return 'آخر هفته';
        return s.map(i => WEEKDAYS_SHORT[i]).join('، ');
    }

    function renderHabitsTab() {
        const list = uiState.store.habits;
        if (!list.length) {
            return `<div class="thb-empty"><strong>هنوز عادتی ثبت نشده</strong><p>کارهایی مثل کتاب خواندن، آب خوردن یا ورزش کوتاه که ساعت ثابت ندارند را اینجا ثبت کن.</p></div>`;
        }
        const todayTotal = list.reduce((sum, h) => sum + (h.countToday || 0), 0);
        return `
            <div class="thb-summary"><span>ثبت‌های مثبت امروز</span><strong>${toFaDigits(todayTotal)} بار</strong></div>
            <div class="thb-list">${list.map(h => `
                <article class="thb-card">
                    <button type="button" class="thb-action-btn is-pos" data-act="habit-pos" data-id="${h.id}" aria-label="ثبت انجام عادت" title="انجام شد">${ICONS.plus}</button>
                    <button type="button" class="thb-item-body" data-act="edit-item" data-type="habits" data-id="${h.id}">
                        <span class="thb-item-title">${escapeHtml(h.title)}</span>
                        ${h.note ? `<span class="thb-item-note">${escapeHtml(h.note)}</span>` : ''}
                        <span class="thb-meta-row">
                            <span class="thb-chip is-accent">امروز: ${toFaDigits(h.countToday)}</span>
                            <span class="thb-chip">کل: ${toFaDigits(h.countTotal)}</span>
                            ${!h.positiveOnly && (h.negToday > 0 || h.negTotal > 0) ? `<span class="thb-chip is-danger">لغزش: ${toFaDigits(h.negToday)} / ${toFaDigits(h.negTotal)}</span>` : ''}
                        </span>
                    </button>
                    ${!h.positiveOnly ? `<button type="button" class="thb-action-btn is-neg" data-act="habit-neg" data-id="${h.id}" aria-label="ثبت لغزش" title="لغزش">${ICONS.minus}</button>` : ''}
                </article>
            `).join('')}</div>
        `;
    }

    function renderDailiesTab(todayISO) {
        const todayIdx = getTehranDayIndex(todayISO);
        const all = uiState.store.dailies;
        if (!all.length) {
            return `<div class="thb-empty"><strong>کار روزانه‌ای تعریف نشده</strong><p>کارهای تکراری مثل «مرور لغت شنبه تا چهارشنبه» یا «۳۰ صفحه کتاب هر روز» را اینجا بساز.</p></div>`;
        }
        const dueToday = all.filter(d => d.days.includes(todayIdx));
        const otherDays = all.filter(d => !d.days.includes(todayIdx));
        const doneCount = dueToday.filter(d => Boolean(d.doneDates[todayISO])).length;

        const renderCard = (d, isDue) => {
            const done = Boolean(d.doneDates[todayISO]);
            return `
                <article class="thb-card ${done ? 'is-done' : ''} ${!isDue ? 'is-dim' : ''}">
                    <button type="button" class="thb-chk-hit" data-act="toggle-daily" data-id="${d.id}" aria-label="تیک انجام روزانه">
                        <span class="thb-chk-box ${done ? 'on' : ''}">${done ? ICONS.check : ''}</span>
                    </button>
                    <button type="button" class="thb-item-body" data-act="edit-item" data-type="dailies" data-id="${d.id}">
                        <span class="thb-item-title">${escapeHtml(d.title)}</span>
                        ${d.note ? `<span class="thb-item-note">${escapeHtml(d.note)}</span>` : ''}
                        <span class="thb-meta-row">
                            <span class="thb-chip">${formatDaysLabel(d.days)}</span>
                            ${d.streak > 0 ? `<span class="thb-chip is-accent">${ICONS.flame} ${toFaDigits(d.streak)} روز پیاپی</span>` : ''}
                        </span>
                    </button>
                </article>
            `;
        };

        return `
            <div class="thb-summary"><span>روزانه‌های ${WEEKDAYS_FULL[todayIdx]}</span><strong>${toFaDigits(doneCount)} از ${toFaDigits(dueToday.length)} انجام شد</strong></div>
            ${dueToday.length
                ? `<div class="thb-list">${dueToday.map(d => renderCard(d, true)).join('')}</div>`
                : `<div class="thb-empty"><strong>برای ${WEEKDAYS_FULL[todayIdx]} کار تکراری نداری</strong><p>کارهای روزهای دیگر را از پایین ببین.</p></div>`}
            ${otherDays.length ? `
                <button type="button" class="thb-collapse-btn" data-act="toggle-other-dailies">
                    <span>روزهای دیگر (${toFaDigits(otherDays.length)})</span><span>${uiState.showOtherDailies ? '▴' : '▾'}</span>
                </button>
                ${uiState.showOtherDailies ? `<div class="thb-list">${otherDays.map(d => renderCard(d, false)).join('')}</div>` : ''}
            ` : ''}
        `;
    }

    function renderTodosTab() {
        const all = uiState.store.todos;
        if (!all.length) {
            return `<div class="thb-empty"><strong>لیست کارها خالی است</strong><p>کارهای یک‌باره و فرعی جدا از برنامه ساعتی را اینجا نگه دار.</p></div>`;
        }
        const pending = all.filter(t => !t.done).sort((a, b) => (PRIORITIES[a.priority]?.rank ?? 1) - (PRIORITIES[b.priority]?.rank ?? 1) || (b.createdAt - a.createdAt));
        const completed = all.filter(t => t.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));

        const renderCard = t => {
            const p = PRIORITIES[t.priority] || PRIORITIES.medium;
            const pCls = t.priority === 'high' ? 'is-danger' : (t.priority === 'medium' ? 'is-warn' : '');
            return `
                <article class="thb-card ${t.done ? 'is-done' : ''}">
                    <button type="button" class="thb-chk-hit" data-act="toggle-todo" data-id="${t.id}" aria-label="تیک انجام کار">
                        <span class="thb-chk-box ${t.done ? 'on' : ''}">${t.done ? ICONS.check : ''}</span>
                    </button>
                    <button type="button" class="thb-item-body" data-act="edit-item" data-type="todos" data-id="${t.id}">
                        <span class="thb-item-title">${escapeHtml(t.title)}</span>
                        ${t.note ? `<span class="thb-item-note">${escapeHtml(t.note)}</span>` : ''}
                        <span class="thb-meta-row"><span class="thb-chip ${pCls}">اولویت ${p.label}</span></span>
                    </button>
                </article>
            `;
        };

        return `
            <div class="thb-summary"><span>کارهای باقی‌مانده</span><strong>${toFaDigits(pending.length)} مورد</strong></div>
            ${pending.length
                ? `<div class="thb-list">${pending.map(renderCard).join('')}</div>`
                : `<div class="thb-empty"><strong>همه کارها انجام شده</strong><p>کار جدیدی باقی نمانده است.</p></div>`}
            ${completed.length ? `
                <button type="button" class="thb-collapse-btn" data-act="toggle-done-todos">
                    <span>انجام‌شده‌ها (${toFaDigits(completed.length)})</span><span>${uiState.showCompletedTodos ? '▴' : '▾'}</span>
                </button>
                ${uiState.showCompletedTodos ? `
                    <div class="thb-list">${completed.map(renderCard).join('')}</div>
                    <div style="display:flex;justify-content:flex-end;"><button type="button" class="thb-ghost-btn" data-act="clear-done-todos" style="color:var(--h-danger);">پاک کردن انجام‌شده‌ها</button></div>
                ` : ''}
            ` : ''}
        `;
    }

    function renderFormSheet() {
        if (!uiState.sheetOpen) return '';
        const isEdit = Boolean(uiState.editingId);
        const type = uiState.editingType;
        const f = uiState.form;
        const typeLabel = type === 'habits' ? 'عادت' : (type === 'dailies' ? 'کار روزانه' : 'کار');

        let extraFields = '';
        if (type === 'habits') {
            extraFields = `
                <div>
                    <span class="thb-label">نوع ثبت عادت</span>
                    <div class="thb-seg cols2">
                        <button type="button" class="thb-seg-btn ${f.positiveOnly ? 'active' : ''}" data-act="set-pos-only" data-val="1">فقط مثبت (+)</button>
                        <button type="button" class="thb-seg-btn ${!f.positiveOnly ? 'active' : ''}" data-act="set-pos-only" data-val="0">مثبت و لغزش (+ / −)</button>
                    </div>
                </div>
            `;
        } else if (type === 'dailies') {
            extraFields = `
                <div>
                    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;gap:6px;">
                        <span class="thb-label" style="margin:0;">روزهای تکرار</span>
                        <div style="display:flex;gap:4px;">
                            <button type="button" class="thb-ghost-btn" data-act="preset-days" data-preset="all">هر روز</button>
                            <button type="button" class="thb-ghost-btn" data-act="preset-days" data-preset="work">ش تا چ</button>
                        </div>
                    </div>
                    <div class="thb-days-row">${WEEKDAYS_SHORT.map((lbl, idx) => `<button type="button" class="thb-day-btn ${f.days.includes(idx) ? 'active' : ''}" data-act="toggle-day" data-day="${idx}" title="${WEEKDAYS_FULL[idx]}">${lbl}</button>`).join('')}</div>
                </div>
            `;
        } else {
            extraFields = `
                <div>
                    <span class="thb-label">اولویت</span>
                    <div class="thb-seg">
                        <button type="button" class="thb-seg-btn ${f.priority === 'low' ? 'active' : ''}" data-act="set-prio" data-val="low">کم</button>
                        <button type="button" class="thb-seg-btn ${f.priority === 'medium' ? 'active' : ''}" data-act="set-prio" data-val="medium">متوسط</button>
                        <button type="button" class="thb-seg-btn ${f.priority === 'high' ? 'active' : ''}" data-act="set-prio" data-val="high">زیاد</button>
                    </div>
                </div>
            `;
        }

        return `
            <div class="thb-sheet-backdrop" id="thb-sheet-backdrop">
                <div class="thb-sheet" role="dialog" aria-label="${isEdit ? 'ویرایش' : 'افزودن'} ${typeLabel}">
                    <div class="thb-sheet-handle"></div>
                    <div class="thb-sheet-head">
                        <strong style="font-size:15px;">${isEdit ? `ویرایش ${typeLabel}` : `افزودن ${typeLabel} جدید`}</strong>
                        <button type="button" class="thb-icon-btn" data-act="close-sheet" aria-label="بستن">${ICONS.close}</button>
                    </div>
                    <div class="thb-sheet-body">
                        ${!isEdit ? `
                            <div>
                                <span class="thb-label">بخش</span>
                                <div class="thb-seg">
                                    <button type="button" class="thb-seg-btn ${type === 'habits' ? 'active' : ''}" data-act="set-form-type" data-val="habits">عادت</button>
                                    <button type="button" class="thb-seg-btn ${type === 'dailies' ? 'active' : ''}" data-act="set-form-type" data-val="dailies">روزانه</button>
                                    <button type="button" class="thb-seg-btn ${type === 'todos' ? 'active' : ''}" data-act="set-form-type" data-val="todos">کار</button>
                                </div>
                            </div>
                        ` : ''}
                        <div>
                            <label class="thb-label" for="thb-f-title">عنوان</label>
                            <input type="text" id="thb-f-title" class="thb-input" placeholder="${type === 'habits' ? 'مثلاً: آب خوردن یا ۱۵ دقیقه کتاب' : (type === 'dailies' ? 'مثلاً: مرور لغت زبان' : 'مثلاً: خرید دفترچه تست')}" value="${escapeHtml(f.title)}" />
                        </div>
                        ${extraFields}
                        <div>
                            <label class="thb-label" for="thb-f-note">یادداشت (اختیاری)</label>
                            <textarea id="thb-f-note" class="thb-textarea" rows="2" placeholder="توضیح کوتاه...">${escapeHtml(f.note)}</textarea>
                        </div>
                    </div>
                    <div class="thb-sheet-foot">
                        <button type="button" class="thb-primary-btn" style="flex:1;" data-act="submit-form">${isEdit ? 'ذخیره تغییرات' : 'افزودن'}</button>
                        ${isEdit ? `<button type="button" class="thb-danger-btn" data-act="delete-item">${ICONS.trash} حذف</button>` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    /* ==================== رندر Overlay و رویدادها ==================== */

    function ensureOverlay() {
        let overlay = document.getElementById('thb-overlay');
        if (!overlay) {
            overlay = document.createElement('section');
            overlay.id = 'thb-overlay';
            overlay.setAttribute('aria-label', 'عادت‌ها و کارهای روزانه tilo');
            bindEvents(overlay);
            document.body.appendChild(overlay);
        }
        return overlay;
    }

    function renderOverlay() {
        const overlay = ensureOverlay();
        const prevBody = overlay.querySelector('.thb-body');
        const savedScroll = prevBody ? prevBody.scrollTop : 0;

        overlay.classList.toggle('open', uiState.isOpen);
        if (!uiState.isOpen) return;

        const todayISO = getTehranTodayISO();
        const todayIdx = getTehranDayIndex(todayISO);
        const dailiesDueLeft = uiState.store.dailies.filter(d => d.days.includes(todayIdx) && !d.doneDates[todayISO]).length;
        const todosLeft = uiState.store.todos.filter(t => !t.done).length;
        const addLabel = uiState.activeTab === 'habits' ? 'افزودن عادت' : (uiState.activeTab === 'dailies' ? 'افزودن کار روزانه' : 'افزودن کار');

        const tabBodyHtml = uiState.activeTab === 'habits'
            ? renderHabitsTab()
            : (uiState.activeTab === 'dailies' ? renderDailiesTab(todayISO) : renderTodosTab());

        overlay.innerHTML = `
            <header class="thb-header">
                <div class="thb-header-top">
                    <div>
                        <h2 class="thb-title">عادت‌ها و کارها</h2>
                        <p class="thb-subtitle">${getTehranHeaderDate(todayISO)}</p>
                    </div>
                    <button type="button" class="thb-icon-btn" data-act="close" aria-label="بستن">${ICONS.close}</button>
                </div>
                <div class="thb-tabs" role="tablist">
                    <button type="button" role="tab" class="thb-tab ${uiState.activeTab === 'habits' ? 'active' : ''}" data-act="set-tab" data-tab="habits" aria-selected="${uiState.activeTab === 'habits'}">
                        <span>عادت‌ها</span><span class="thb-tab-badge">${toFaDigits(uiState.store.habits.length)}</span>
                    </button>
                    <button type="button" role="tab" class="thb-tab ${uiState.activeTab === 'dailies' ? 'active' : ''}" data-act="set-tab" data-tab="dailies" aria-selected="${uiState.activeTab === 'dailies'}">
                        <span>روزانه</span><span class="thb-tab-badge">${toFaDigits(dailiesDueLeft)}</span>
                    </button>
                    <button type="button" role="tab" class="thb-tab ${uiState.activeTab === 'todos' ? 'active' : ''}" data-act="set-tab" data-tab="todos" aria-selected="${uiState.activeTab === 'todos'}">
                        <span>کارها</span><span class="thb-tab-badge">${toFaDigits(todosLeft)}</span>
                    </button>
                </div>
            </header>
            <div class="thb-body"><div class="thb-container">${tabBodyHtml}</div></div>
            <footer class="thb-footer">
                <button type="button" class="thb-primary-btn" data-act="open-add">${ICONS.plus}<span>${addLabel}</span></button>
            </footer>
            ${renderFormSheet()}
        `;

        const newBody = overlay.querySelector('.thb-body');
        if (newBody && savedScroll > 0) newBody.scrollTop = savedScroll;
    }

    function bindEvents(overlay) {
        overlay.addEventListener('click', e => {
            e.stopPropagation();
            if (e.target.id === 'thb-sheet-backdrop') { uiState.sheetOpen = false; renderOverlay(); return; }
            const btn = e.target.closest('[data-act]');
            if (!btn || !overlay.contains(btn)) return;
            e.preventDefault();

            const act = btn.getAttribute('data-act');
            switch (act) {
                case 'close': close(); break;
                case 'set-tab': {
                    const tab = btn.getAttribute('data-tab');
                    if (['habits', 'dailies', 'todos'].includes(tab)) {
                        uiState.activeTab = tab;
                        renderOverlay();
                        const b = overlay.querySelector('.thb-body');
                        if (b) b.scrollTop = 0;
                    }
                    break;
                }
                case 'open-add': openSheet(uiState.activeTab, null); break;
                case 'close-sheet': uiState.sheetOpen = false; renderOverlay(); break;
                case 'habit-pos': recordHabitHit(btn.getAttribute('data-id'), false); break;
                case 'habit-neg': recordHabitHit(btn.getAttribute('data-id'), true); break;
                case 'toggle-daily': toggleDailyDone(btn.getAttribute('data-id')); break;
                case 'toggle-todo': toggleTodoDone(btn.getAttribute('data-id')); break;
                case 'toggle-other-dailies': uiState.showOtherDailies = !uiState.showOtherDailies; renderOverlay(); break;
                case 'toggle-done-todos': uiState.showCompletedTodos = !uiState.showCompletedTodos; renderOverlay(); break;
                case 'clear-done-todos': clearCompletedTodos(); break;
                case 'edit-item': {
                    const type = btn.getAttribute('data-type');
                    const found = (uiState.store[type] || []).find(x => x.id === btn.getAttribute('data-id'));
                    if (found) openSheet(type, found);
                    break;
                }
                case 'set-form-type': uiState.editingType = btn.getAttribute('data-val') || 'habits'; renderOverlay(); break;
                case 'set-pos-only': uiState.form.positiveOnly = btn.getAttribute('data-val') === '1'; renderOverlay(); break;
                case 'toggle-day': {
                    const d = Number(btn.getAttribute('data-day'));
                    const idx = uiState.form.days.indexOf(d);
                    if (idx !== -1) { if (uiState.form.days.length > 1) uiState.form.days.splice(idx, 1); }
                    else { uiState.form.days.push(d); uiState.form.days.sort((a, b) => a - b); }
                    renderOverlay();
                    break;
                }
                case 'preset-days':
                    uiState.form.days = btn.getAttribute('data-preset') === 'work' ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5, 6];
                    renderOverlay();
                    break;
                case 'set-prio': uiState.form.priority = btn.getAttribute('data-val') || 'medium'; renderOverlay(); break;
                case 'submit-form': submitForm(); break;
                case 'delete-item': deleteEditingItem(); break;
            }
        });

        overlay.addEventListener('input', e => {
            e.stopPropagation();
            if (e.target.id === 'thb-f-title') uiState.form.title = e.target.value;
            else if (e.target.id === 'thb-f-note') uiState.form.note = e.target.value;
        });

        overlay.addEventListener('keydown', e => {
            if (e.key === 'Enter' && e.target && e.target.id === 'thb-f-title') {
                e.preventDefault();
                submitForm();
            }
        });
    }

    /* ==================== باز و بسته کردن، FAB و API عمومی ==================== */

    function open(initialTab) {
        injectStyles();
        uiState.store = loadStore();
        if (['habits', 'dailies', 'todos'].includes(initialTab)) uiState.activeTab = initialTab;
        if (!uiState.isOpen) {
            lockBodyScroll();
            uiState.isOpen = true;
            uiState.sheetOpen = false;
            try { document.body.classList.add('thb-open'); } catch (_) {}
        }
        renderOverlay();
    }

    function close() {
        if (!uiState.isOpen) return;
        uiState.isOpen = false;
        uiState.sheetOpen = false;
        renderOverlay();
        unlockBodyScroll();
        try { document.body.classList.remove('thb-open'); } catch (_) {}
    }

    function toggle() {
        if (uiState.isOpen) close();
        else open();
    }

    function mountFab() {
        if (!document.body) return;
        injectStyles();
        if (document.getElementById('thb-fab')) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'thb-fab';
        btn.setAttribute('aria-label', 'عادت‌ها و کارهای روزانه');
        btn.innerHTML = `${ICONS.check}<span>عادت‌ها</span>`;
        btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); open(); });
        document.body.appendChild(btn);
    }

    window.tiloHabits = { open, close, toggle };

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && uiState.isOpen) {
            e.preventDefault();
            if (uiState.sheetOpen) { uiState.sheetOpen = false; renderOverlay(); }
            else close();
        }
    });

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && uiState.isOpen) {
            uiState.store = loadStore();
            renderOverlay();
        }
    });

    function boot() {
        mountFab();
        setInterval(() => { if (!document.getElementById('thb-fab')) mountFab(); }, 2500);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
