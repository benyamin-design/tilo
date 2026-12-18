/**
 * tilo-habits.js (v2 — Habitica Edition + Calendar Integration)
 * ماژول مستقل عادت‌ها، کارهای روزانه و کارها برای وب‌اپ tilo
 * کلید ذخیره‌سازی اختصاصی: tilo_habits_v1 (کاملاً جدا از tilo_martell_planner)
 * منطقه زمانی: Asia/Tehran | شروع هفته: شنبه (۰ = شنبه ... ۶ = جمعه)
 */
(function () {
    'use strict';

    if (window.__TILO_HABITS_LOADED__) return;
    window.__TILO_HABITS_LOADED__ = true;

    const STORAGE_KEY = 'tilo_habits_v1';
    const CUSTOM_COLORS_KEY = 'tilo_habits_colors_v1';
    const SCHEMA_VERSION = 2;
    const MAX_UNDO = 30;
    const WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
    const WEEKDAYS_FULL = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];

    const HABITICA_COLORS = [
        { hex: '#4fc3f7', name: 'آبی' },
        { hex: '#ffab40', name: 'نارنجی' },
        { hex: '#24cc8f', name: 'سبز' },
        { hex: '#ff6165', name: 'مرجانی' },
        { hex: '#9a4fe9', name: 'بنفش' },
        { hex: '#26c6da', name: 'فیروزه‌ای' },
        { hex: '#ec6496', name: 'صورتی' },
        { hex: '#7986cb', name: 'نیلی' }
    ];

    const PRIORITIES = {
        high: { id: 'high', label: 'زیاد', rank: 0 },
        medium: { id: 'medium', label: 'متوسط', rank: 1 },
        low: { id: 'low', label: 'کم', rank: 2 }
    };

    const DIFFICULTIES = {
        trivial: { id: 'trivial', label: 'خیلی آسان' },
        easy: { id: 'easy', label: 'آسان' },
        medium: { id: 'medium', label: 'متوسط' },
        hard: { id: 'hard', label: 'سخت' }
    };

    const ICONS = {
        check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
        plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
        minus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14"/></svg>',
        close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
        search: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>',
        filter: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 6h18M6 12h12M10 18h4"/></svg>',
        undo: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
        chevrons: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 17l5-5-5-5v10zm7-10v10l5-5-5-5z"/></svg>',
        habitsNav: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="3"/><line x1="12" y1="4" x2="12" y2="20"/><path d="M6.5 12h3M8 10.5v3M14.5 12h3"/></svg>',
        dailiesNav: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M8 14h2M14 14h2M8 17.5h2M14 17.5h2"/></svg>',
        todosNav: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.2l2.4 2.4 4.8-5.1"/></svg>',
        calNav: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 9h18"/><path d="M7.5 13h9M7.5 16.5h5"/></svg>',
        trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
        arrowUp: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
        arrowDown: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>',
        reset: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>'
    };

    /* ==================== ابزارهای تاریخ، رنگ و زمان تهران ==================== */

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
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function generateId(prefix) {
        return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    }
    function isValidHex(color) {
        return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(String(color || '').trim());
    }
    function normalizeHex6(color, fallback) {
        const c = String(color || '').trim();
        if (/^#[0-9a-fA-F]{6}$/.test(c)) return c.toLowerCase();
        if (/^#[0-9a-fA-F]{3}$/.test(c)) return `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`.toLowerCase();
        return (fallback || '#4fc3f7').toLowerCase();
    }
    function getContrastIconColor(hex) {
        const safe = normalizeHex6(hex);
        const r = parseInt(safe.slice(1, 3), 16);
        const g = parseInt(safe.slice(3, 5), 16);
        const b = parseInt(safe.slice(5, 7), 16);
        return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.72 ? '#1a1820' : '#ffffff';
    }
    function cloneDeep(obj) {
        try { return JSON.parse(JSON.stringify(obj)); } catch (_) { return obj; }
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
    function getTehranDayIndex(iso) {
        return (parseISOToUTCNoon(iso).getUTCDay() + 1) % 7;
    }
    function getTehranHeaderDate(iso) {
        try {
            return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
                timeZone: 'Asia/Tehran', weekday: 'long', day: 'numeric', month: 'long'
            }).format(parseISOToUTCNoon(iso));
        } catch (_) { return iso; }
    }

    /* ==================== رنگ‌های سفارشی اخیر ==================== */

    function loadCustomColors() {
        try {
            const raw = window.localStorage.getItem(CUSTOM_COLORS_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(arr)) return [];
            const presets = new Set(HABITICA_COLORS.map(c => c.hex.toLowerCase()));
            return arr.filter(isValidHex).map(c => normalizeHex6(c)).filter((c, i, a) => !presets.has(c) && a.indexOf(c) === i).slice(0, 8);
        } catch (_) { return []; }
    }
    function rememberCustomColor(hex) {
        if (!isValidHex(hex)) return;
        const norm = normalizeHex6(hex);
        if (HABITICA_COLORS.some(c => c.hex.toLowerCase() === norm)) return;
        const next = [norm, ...uiState.customColors.filter(c => c !== norm)].slice(0, 8);
        uiState.customColors = next;
        try { window.localStorage.setItem(CUSTOM_COLORS_KEY, JSON.stringify(next)); } catch (_) {}
    }

    /* ==================== محاسبه Streak و نرمال‌سازی داده ==================== */

    function computeDailyStreak(daily, todayISO) {
        const days = Array.isArray(daily.days) && daily.days.length ? daily.days : [0, 1, 2, 3, 4, 5, 6];
        const doneDates = daily.doneDates && typeof daily.doneDates === 'object' ? daily.doneDates : {};
        let streak = (days.includes(getTehranDayIndex(todayISO)) && doneDates[todayISO]) ? 1 : 0;
        let cursor = addDaysISO(todayISO, -1);
        for (let i = 0; i < 365; i++) {
            if (days.includes(getTehranDayIndex(cursor))) {
                if (doneDates[cursor]) streak++;
                else break;
            }
            cursor = addDaysISO(cursor, -1);
        }
        return streak;
    }

    function normalizeChecklist(rawList) {
        if (!Array.isArray(rawList)) return [];
        return rawList
            .filter(c => c && typeof c === 'object' && String(c.text || '').trim())
            .map(c => ({ id: String(c.id || generateId('ck')), text: String(c.text).trim().slice(0, 120), done: Boolean(c.done) }));
    }

    function normalizeHabit(raw, todayISO) {
        const h = raw && typeof raw === 'object' ? raw : {};
        const lastDate = /^\d{4}-\d{2}-\d{2}$/.test(String(h.lastDate || '')) ? h.lastDate : '';
        const sameDay = lastDate === todayISO;
        let mode = ['positive', 'both', 'negative'].includes(h.mode) ? h.mode : null;
        if (!mode) mode = h.positiveOnly === false ? 'both' : 'positive';
        return {
            id: String(h.id || generateId('hb')),
            title: String(h.title || '').trim() || 'عادت بدون عنوان',
            note: String(h.note || '').trim(),
            mode,
            positiveOnly: mode === 'positive',
            color: normalizeHex6(h.color, mode === 'negative' ? '#ffab40' : '#4fc3f7'),
            difficulty: DIFFICULTIES[h.difficulty] ? h.difficulty : 'easy',
            targetToday: Math.max(0, Math.floor(Number(h.targetToday) || 0)),
            manualGrayToday: sameDay ? Boolean(h.manualGrayToday) : false,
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
        let days = Array.isArray(d.days) ? d.days.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6) : [0, 1, 2, 3, 4, 5, 6];
        days = Array.from(new Set(days)).sort((a, b) => a - b);
        if (!days.length) days = [0, 1, 2, 3, 4, 5, 6];
        const cleanDone = {};
        if (d.doneDates && typeof d.doneDates === 'object' && !Array.isArray(d.doneDates)) {
            Object.keys(d.doneDates).forEach(k => { if (/^\d{4}-\d{2}-\d{2}$/.test(k) && d.doneDates[k]) cleanDone[k] = true; });
        }
        const item = {
            id: String(d.id || generateId('dl')),
            title: String(d.title || '').trim() || 'کار روزانه بدون عنوان',
            note: String(d.note || '').trim(),
            color: normalizeHex6(d.color, '#4fc3f7'),
            difficulty: DIFFICULTIES[d.difficulty] ? d.difficulty : 'easy',
            days,
            doneDates: cleanDone,
            checklist: normalizeChecklist(d.checklist),
            checklistDate: /^\d{4}-\d{2}-\d{2}$/.test(String(d.checklistDate || '')) ? d.checklistDate : todayISO,
            streak: 0,
            createdAt: Number(d.createdAt) || Date.now()
        };
        if (item.checklistDate !== todayISO) {
            item.checklist.forEach(ck => { ck.done = false; });
            item.checklistDate = todayISO;
        }
        item.streak = computeDailyStreak(item, todayISO);
        return item;
    }

    function normalizeTodo(raw) {
        const t = raw && typeof raw === 'object' ? raw : {};
        const done = Boolean(t.done);
        const prio = PRIORITIES[t.priority] ? t.priority : 'medium';
        return {
            id: String(t.id || generateId('td')),
            title: String(t.title || '').trim() || 'کار بدون عنوان',
            note: String(t.note || '').trim(),
            color: normalizeHex6(t.color, prio === 'high' ? '#ff6165' : (prio === 'low' ? '#24cc8f' : '#ffab40')),
            priority: prio,
            difficulty: DIFFICULTIES[t.difficulty] ? t.difficulty : 'easy',
            dueDate: /^\d{4}-\d{2}-\d{2}$/.test(String(t.dueDate || '')) ? t.dueDate : '',
            checklist: normalizeChecklist(t.checklist),
            done,
            doneAt: done ? (Number(t.doneAt) || Date.now()) : null,
            createdAt: Number(t.createdAt) || Date.now()
        };
    }

    function normalizeStore(raw) {
        const todayISO = getTehranTodayISO();
        let parsed = raw;
        if (typeof raw === 'string') { try { parsed = JSON.parse(raw); } catch (_) { parsed = null; } }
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
        try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized)); }
        catch (err) { console.warn('[tilo-habits] save failed:', err); showToast('فضای ذخیره مرورگر پر شده یا در دسترس نیست', false); }
        syncCalendarIntegration();
        return normalized;
    }

    /* ==================== پشته Undo (برگرداندن با یک دکمه) ==================== */

    const undoStack = [];
    function pushUndoSnapshot(label) {
        undoStack.push({ label: label || 'آخرین تغییر', snapshot: cloneDeep(uiState.store) });
        if (undoStack.length > MAX_UNDO) undoStack.shift();
    }
    function performUndo() {
        if (!undoStack.length) { showToast('تغییری برای برگرداندن نیست', false); return false; }
        const entry = undoStack.pop();
        uiState.store = saveStore(entry.snapshot);
        try { if (navigator.vibrate) navigator.vibrate(10); } catch (_) {}
        showToast(`برگردانده شد: ${entry.label}`, false);
        renderOverlay();
        return true;
    }

    /* ==================== قفل اسکرول بدنه ==================== */

    const scrollLock = { locked: false, y: 0, mainTop: 0, prev: null };
    function lockBodyScroll() {
        if (scrollLock.locked) return;
        scrollLock.locked = true;
        scrollLock.y = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
        const mainEl = document.querySelector('main');
        scrollLock.mainTop = mainEl ? mainEl.scrollTop : 0;
        const bs = document.body.style;
        scrollLock.prev = { position: bs.position, top: bs.top, left: bs.left, right: bs.right, width: bs.width, overflow: bs.overflow };
        bs.position = 'fixed'; bs.top = `-${scrollLock.y}px`; bs.left = '0'; bs.right = '0'; bs.width = '100%'; bs.overflow = 'hidden';
    }
    function unlockBodyScroll() {
        if (!scrollLock.locked) return;
        scrollLock.locked = false;
        const bs = document.body.style;
        const p = scrollLock.prev || {};
        bs.position = p.position || ''; bs.top = p.top || ''; bs.left = p.left || ''; bs.right = p.right || ''; bs.width = p.width || ''; bs.overflow = p.overflow || '';
        const y = scrollLock.y;
        try { window.scrollTo({ top: y, left: 0, behavior: 'instant' }); } catch (_) { window.scrollTo(0, y); }
        const mainEl = document.querySelector('main');
        if (mainEl) mainEl.scrollTop = scrollLock.mainTop;
    }

    /* ==================== وضعیت UI ==================== */

    const uiState = {
        isOpen: false,
        activeTab: 'dailies',
        store: loadStore(),
        customColors: loadCustomColors(),
        searchOpen: false,
        searchQuery: '',
        filterOpen: false,
        filterHabits: 'all',
        filterDailies: 'due',
        filterTodos: 'active',
        expandedChecklists: {},
        calStripExpanded: false,
        sheetOpen: false,
        editingType: 'dailies',
        editingId: null,
        form: {
            title: '', note: '', mode: 'both', color: '#4fc3f7', difficulty: 'easy',
            targetToday: 0, manualGrayToday: false, days: [0, 1, 2, 3, 4, 5, 6],
            priority: 'medium', dueDate: '', checklist: [], newCheckText: ''
        },
        toastMsg: '',
        toastCanUndo: false,
        toastTimer: null
    };

    function showToast(msg, canUndo = true) {
        uiState.toastMsg = msg;
        uiState.toastCanUndo = Boolean(canUndo && undoStack.length > 0);
        clearTimeout(uiState.toastTimer);
        renderToast();
        uiState.toastTimer = setTimeout(() => { uiState.toastMsg = ''; uiState.toastCanUndo = false; renderToast(); }, canUndo ? 4200 : 2200);
    }

    function renderToast() {
        let el = document.getElementById('thb-toast');
        if (!uiState.toastMsg) { if (el) el.remove(); return; }
        if (!el) {
            el = document.createElement('aside');
            el.id = 'thb-toast';
            el.setAttribute('role', 'status');
            el.addEventListener('click', e => {
                if (e.target.closest('[data-thb-undo]')) { e.preventDefault(); e.stopPropagation(); performUndo(); }
            });
            document.body.appendChild(el);
        }
        el.innerHTML = `<span>${escapeHtml(uiState.toastMsg)}</span>` +
            (uiState.toastCanUndo ? `<button type="button" class="thb-toast-undo" data-thb-undo="1">${ICONS.undo}<span>برگرداندن</span></button>` : '');
    }

    /* ==================== استایل‌های CSS ==================== */

    function injectStyles() {
        if (document.getElementById('thb-css')) return;
        const style = document.createElement('style');
        style.id = 'thb-css';
        style.textContent = `
            html body > #thb-fab {
                position: fixed !important; right: 14px;
                bottom: calc(var(--t-nav-height, 4.75rem) + 74px + env(safe-area-inset-bottom, 0px));
                z-index: 99984 !important; height: 44px; padding: 0 13px; border-radius: 13px;
                border: 1px solid rgba(154,79,233,.5); background: #27242e; color: #e6dff5;
                font-family: Vazirmatn, Tahoma, system-ui, sans-serif; font-size: 12px; font-weight: 800;
                display: inline-flex !important; align-items: center; justify-content: center; gap: 6px;
                cursor: pointer; direction: rtl; box-shadow: 0 4px 14px rgba(0,0,0,.34);
                touch-action: manipulation; transition: transform 140ms cubic-bezier(.2,0,0,1);
            }
            html body > #thb-fab:active { transform: scale(.95); }
            html body > #thb-fab .thb-fab-diamond { width: 11px; height: 11px; border-radius: 3px; background: #9a4fe9; transform: rotate(45deg); flex-shrink: 0; }
            body.tilo-theme-day #thb-fab { background: #fff; color: #4f2885; border-color: rgba(154,79,233,.45); }

            body.thb-open #tilo-martell-launcher, body.thb-open #tltb-floating-launcher,
            body.thb-open #tltb-launcher-btn, body.thb-open #tn2-fab, body.thb-open .tn2-fab,
            body.thb-open #thb-fab, body.thb-open nav.soft-card,
            body.tltb-planner-open #thb-fab, body:has(#tn2-root.tn2-on) #thb-fab {
                display: none !important; pointer-events: none !important;
            }

            #thb-cal-btn {
                background: rgba(154,79,233,.18) !important; color: #d9bdff !important;
                border: 1px solid rgba(154,79,233,.46) !important; border-radius: 9px;
                min-height: 32px; padding: 0 9px; font-family: Vazirmatn, Tahoma, sans-serif;
                font-size: 11px; font-weight: 800; display: inline-flex; align-items: center;
                gap: 5px; cursor: pointer; white-space: nowrap; flex-shrink: 0; touch-action: manipulation;
            }
            body.tilo-theme-day #thb-cal-btn { background: rgba(154,79,233,.12) !important; color: #6b21a8 !important; border-color: rgba(154,79,233,.35) !important; }
            #thb-cal-btn .thb-mini-d { width: 8px; height: 8px; border-radius: 2px; background: #9a4fe9; transform: rotate(45deg); flex-shrink: 0; }

            #thb-cal-strip {
                background: #1d1a24; border-bottom: 1px solid rgba(255,255,255,.08);
                color: #f1eff6; padding: 6px 12px; display: flex; flex-direction: column;
                gap: 6px; flex-shrink: 0; direction: rtl; font-family: Vazirmatn, Tahoma, sans-serif;
            }
            body.tilo-theme-day #thb-cal-strip { background: #f5f3fa; border-bottom-color: #dfd9eb; color: #201c28; }
            .thb-cs-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
            .thb-cs-toggle { border: none; background: transparent; color: inherit; font-family: inherit; font-size: 11.5px; font-weight: 800; display: inline-flex; align-items: center; gap: 7px; cursor: pointer; padding: 2px 0; }
            .thb-cs-badge { font-size: 10.5px; padding: 1px 7px; border-radius: 999px; background: rgba(154,79,233,.24); color: #dcc2ff; font-weight: 800; }
            body.tilo-theme-day .thb-cs-badge { background: rgba(154,79,233,.14); color: #6b21a8; }
            .thb-cs-open { border: 1px solid rgba(154,79,233,.42); background: rgba(154,79,233,.14); color: #dcc2ff; border-radius: 8px; padding: 3px 9px; font-family: inherit; font-size: 10.5px; font-weight: 800; cursor: pointer; white-space: nowrap; }
            body.tilo-theme-day .thb-cs-open { color: #6b21a8; }
            .thb-cs-row { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; scrollbar-width: none; }
            .thb-cs-row::-webkit-scrollbar { display: none; }
            .thb-cs-chip { flex: 0 0 auto; max-width: 195px; display: inline-flex; align-items: center; gap: 6px; padding: 5px 9px 5px 10px; border-radius: 8px; border: none; background: #2b2733; color: #f1eff6; font-family: inherit; font-size: 11px; font-weight: 700; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            body.tilo-theme-day .thb-cs-chip { background: #fff; color: #201c28; border: 1px solid #ded8eb; }
            .thb-cs-box { width: 15px; height: 15px; border-radius: 4px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 900; }
            .thb-cs-chip.done { background: #33303a !important; color: #93909c !important; text-decoration: line-through; }
            body.tilo-theme-day .thb-cs-chip.done { background: #e5e3ec !important; color: #7c7885 !important; }
            .thb-cs-chip.done .thb-cs-box { background: #6f6c78 !important; color: #dcdbe2 !important; }

            html body > #thb-overlay {
                --hb-bg: #1a1820; --hb-header: #1a1820; --hb-nav: #1d1a24;
                --hb-card: #27242e; --hb-card-done: #24222b; --hb-strip-off: #34313c;
                --hb-chk-done-bg: #706d78; --hb-chk-done-fg: #e6e4ec;
                --hb-text: #f2f0f7; --hb-text-done: #8e8a98; --hb-muted: #9a96a6;
                --hb-divider: rgba(255,255,255,.06); --hb-field: #1e1b26; --hb-field-border: #3d384a;
                --hb-purple: #9a4fe9; --hb-purple-hi: #b270f7;
                --hb-danger: #ff6b6e; --hb-danger-soft: rgba(255,107,110,.14);
                position: fixed !important; inset: 0 !important; z-index: 2147483060 !important;
                background: var(--hb-bg); color: var(--hb-text);
                font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                direction: rtl; display: none !important; flex-direction: column; overflow: hidden; overscroll-behavior: contain;
            }
            html body > #thb-overlay.open { display: flex !important; animation: thbFade 170ms cubic-bezier(.2,0,0,1) both; }
            body.tilo-theme-day #thb-overlay {
                --hb-bg: #f4f3f7; --hb-header: #fff; --hb-nav: #fff; --hb-card: #fff; --hb-card-done: #edecef;
                --hb-strip-off: #dcd9e3; --hb-chk-done-bg: #9b97a6; --hb-chk-done-fg: #fff;
                --hb-text: #221f2a; --hb-text-done: #7c7887; --hb-muted: #656072;
                --hb-divider: #e4e1eb; --hb-field: #f2f1f6; --hb-field-border: #cbc6d8;
            }
            #thb-overlay *, #thb-overlay *::before, #thb-overlay *::after { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
            #thb-overlay button, #thb-overlay input, #thb-overlay textarea, #thb-overlay select { font-family: inherit; }
            @keyframes thbFade { from { opacity: 0; } to { opacity: 1; } }
            @keyframes thbUp { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }

            .thb-header { background: var(--hb-header); padding: calc(10px + env(safe-area-inset-top, 0px)) 14px 10px; display: flex; flex-direction: column; gap: 8px; flex-shrink: 0; }
            .thb-header-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; max-width: 720px; width: 100%; margin: 0 auto; min-height: 40px; }
            .thb-h-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
            .thb-h-right { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }
            .thb-title { margin: 0; font-size: 17px; font-weight: 800; color: var(--hb-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .thb-subtitle { margin: 1px 0 0; font-size: 11px; color: var(--hb-muted); }
            .thb-icon-btn { width: 40px; height: 40px; border-radius: 10px; border: none; background: transparent; color: var(--hb-text); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; touch-action: manipulation; }
            .thb-icon-btn:active { background: var(--hb-card); transform: scale(.94); }
            .thb-icon-btn:disabled { opacity: .3; cursor: default; }
            .thb-icon-btn.is-active { background: rgba(154,79,233,.22); color: var(--hb-purple-hi); }

            .thb-search-wrap, .thb-filter-wrap { max-width: 720px; width: 100%; margin: 0 auto; }
            .thb-search-in { width: 100%; min-height: 40px; padding: 8px 12px; border-radius: 10px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-text); font-size: 15px; outline: none; }
            .thb-search-in:focus { border-color: var(--hb-purple); }
            .thb-filter-row { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; scrollbar-width: none; }
            .thb-filter-row::-webkit-scrollbar { display: none; }
            .thb-fchip { flex: 0 0 auto; min-height: 32px; padding: 0 11px; border-radius: 999px; border: 1px solid var(--hb-field-border); background: var(--hb-card); color: var(--hb-muted); font-size: 11.5px; font-weight: 700; cursor: pointer; white-space: nowrap; }
            .thb-fchip.active { background: var(--hb-purple); border-color: var(--hb-purple); color: #fff; }

            .thb-body { flex: 1 1 0; min-height: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 6px 12px 44px; }
            .thb-container { max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 9px; }

            .thb-card { display: flex; align-items: stretch; min-height: 68px; border-radius: 9px; background: var(--hb-card); overflow: hidden; box-shadow: 0 1px 2px rgba(0,0,0,.18); transition: background-color 180ms ease; }
            body.tilo-theme-day .thb-card { box-shadow: 0 1px 3px rgba(32,24,48,.07); border: 1px solid var(--hb-divider); }
            .thb-card.is-gray { background: var(--hb-card-done); }
            .thb-card.is-gray .thb-item-title { color: var(--hb-text-done); }
            .thb-card.is-gray.is-strike .thb-item-title { text-decoration: line-through; text-decoration-color: rgba(142,138,152,.55); }

            .thb-hab-btn { width: 48px; min-height: 68px; border: none; background: var(--hb-strip-off); color: rgba(255,255,255,.36); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; padding: 0; transition: background-color 180ms ease; }
            body.tilo-theme-day .thb-hab-btn.is-off { color: rgba(80,74,96,.4); }
            .thb-hab-btn.is-off { cursor: default; }
            .thb-hab-ring { width: 28px; height: 28px; border-radius: 50%; border: 1.5px solid currentColor; display: inline-flex; align-items: center; justify-content: center; }
            .thb-hab-btn.is-on .thb-hab-ring { border: none; background: rgba(255,255,255,.24); color: inherit; }

            .thb-chk-strip { width: 50px; min-height: 68px; border: none; background: var(--strip-color, #4fc3f7); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; padding: 0; transition: background-color 180ms ease; }
            .thb-card.is-gray .thb-chk-strip { background: var(--hb-strip-off) !important; }
            .thb-chk-square { width: 25px; height: 25px; border-radius: 5px; background: rgba(255,255,255,.28); color: transparent; display: inline-flex; align-items: center; justify-content: center; transition: background-color 160ms ease, color 160ms ease; }
            .thb-card.is-gray .thb-chk-square { background: var(--hb-chk-done-bg); color: var(--hb-chk-done-fg); }

            .thb-card-main { flex: 1; min-width: 0; padding: 12px 13px 10px; display: flex; flex-direction: column; justify-content: space-between; gap: 6px; text-align: right; cursor: pointer; outline: none; }
            .thb-item-title { display: block; font-size: 14.5px; font-weight: 600; line-height: 1.48; color: var(--hb-text); overflow-wrap: anywhere; }
            .thb-item-note { display: block; margin-top: 2px; font-size: 12px; line-height: 1.45; color: var(--hb-muted); }
            .thb-card-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 2px; }
            .thb-foot-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; font-size: 11px; color: var(--hb-muted); }
            .thb-tag-pill { display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 5px; background: rgba(255,255,255,.06); color: var(--hb-muted); font-size: 10.5px; font-weight: 600; border: none; }
            body.tilo-theme-day .thb-tag-pill { background: #f0edf6; }
            button.thb-tag-pill { cursor: pointer; }
            .thb-counter { display: inline-flex; align-items: center; gap: 3px; font-size: 11.5px; font-weight: 700; color: var(--hb-muted); font-variant-numeric: tabular-nums; direction: ltr; margin-right: auto; }
            .thb-mini-undo { border: 1px solid var(--hb-field-border); background: transparent; color: var(--hb-muted); border-radius: 6px; padding: 2px 8px; font-size: 10.5px; font-weight: 700; display: inline-flex; align-items: center; gap: 3px; cursor: pointer; }

            .thb-ck-preview { display: flex; flex-direction: column; gap: 5px; padding: 8px 13px 10px; border-top: 1px solid var(--hb-divider); background: rgba(0,0,0,.12); border-radius: 0 0 9px 9px; }
            body.tilo-theme-day .thb-ck-preview { background: #f7f5fb; }
            .thb-ck-row { display: flex; align-items: center; gap: 8px; border: none; background: transparent; color: var(--hb-text); text-align: right; padding: 4px 0; font-size: 12.5px; cursor: pointer; }
            .thb-ck-row.done { color: var(--hb-text-done); text-decoration: line-through; }
            .thb-ck-dot { width: 17px; height: 17px; border-radius: 4px; border: 1.5px solid var(--hb-muted); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
            .thb-ck-row.done .thb-ck-dot { background: var(--hb-chk-done-bg); border-color: var(--hb-chk-done-bg); color: var(--hb-chk-done-fg); }

            .thb-section-toggle { width: 100%; min-height: 38px; padding: 6px 12px; border-radius: 9px; border: 1px dashed var(--hb-field-border); background: transparent; color: var(--hb-muted); font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: space-between; cursor: pointer; margin-top: 4px; }
            .thb-empty { text-align: center; padding: 36px 18px; border-radius: 12px; background: var(--hb-card); color: var(--hb-muted); display: flex; flex-direction: column; align-items: center; gap: 8px; margin-top: 12px; }
            .thb-empty strong { font-size: 14.5px; color: var(--hb-text); }
            .thb-empty p { margin: 0; font-size: 12.5px; line-height: 1.6; max-width: 290px; }

            .thb-bottom-nav { position: relative; background: var(--hb-nav); border-top: 1px solid var(--hb-divider); padding: 6px 6px calc(6px + env(safe-area-inset-bottom, 0px)); display: grid; grid-template-columns: 1fr 1fr 68px 1fr 1fr; align-items: center; flex-shrink: 0; }
            .thb-nav-item { min-height: 50px; border: none; background: transparent; color: var(--hb-muted); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font-size: 11px; font-weight: 700; cursor: pointer; position: relative; }
            .thb-nav-item.active { color: #fff; }
            body.tilo-theme-day .thb-nav-item.active { color: var(--hb-purple); }
            .thb-nav-badge { position: absolute; top: 4px; left: calc(50% - 22px); min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px; background: var(--hb-purple); color: #fff; font-size: 10px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; }
            .thb-diamond-slot { display: flex; align-items: center; justify-content: center; position: relative; height: 50px; }
            .thb-diamond-fab { position: absolute; top: -22px; width: 50px; height: 50px; border-radius: 12px; border: none; background: var(--hb-purple); color: #fff; transform: rotate(45deg); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 6px 18px rgba(154,79,233,.45); }
            .thb-diamond-fab:active { transform: rotate(45deg) scale(.92); background: var(--hb-purple-hi); }
            .thb-diamond-fab > svg { transform: rotate(-45deg); width: 24px; height: 24px; }

            .thb-sheet-backdrop { position: fixed; inset: 0; z-index: 2147483180; background: rgba(10,8,16,.72); display: flex; align-items: flex-end; justify-content: center; animation: thbFade 140ms ease both; }
            @media (min-width: 640px) { .thb-sheet-backdrop { align-items: center; padding: 16px; } }
            .thb-sheet { width: 100%; max-width: 500px; max-height: 92dvh; background: var(--hb-card); border: 1px solid var(--hb-field-border); border-radius: 20px 20px 0 0; display: flex; flex-direction: column; overflow: hidden; animation: thbUp 200ms cubic-bezier(.2,0,0,1) both; }
            @media (min-width: 640px) { .thb-sheet { border-radius: 18px; } }
            .thb-sheet-handle { width: 38px; height: 4px; border-radius: 99px; background: var(--hb-field-border); margin: 8px auto 0; flex-shrink: 0; }
            .thb-sheet-head { display: flex; align-items: center; justify-content: space-between; padding: 10px 16px; border-bottom: 1px solid var(--hb-divider); flex-shrink: 0; }
            .thb-sheet-body { flex: 1 1 auto; overflow-y: auto; overscroll-behavior: contain; padding: 14px 16px 18px; display: flex; flex-direction: column; gap: 13px; }
            .thb-sheet-foot { padding: 10px 16px calc(10px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--hb-divider); background: var(--hb-card); display: flex; gap: 8px; flex-shrink: 0; }
            .thb-label { display: block; font-size: 12px; font-weight: 700; color: var(--hb-muted); margin-bottom: 6px; }
            .thb-input, .thb-textarea { width: 100%; min-height: 44px; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-text); font-size: 16px; outline: none; }
            .thb-textarea { min-height: 70px; resize: vertical; line-height: 1.6; }
            .thb-input:focus, .thb-textarea:focus { border-color: var(--hb-purple); }
            .thb-seg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; padding: 4px; border-radius: 10px; background: var(--hb-field); border: 1px solid var(--hb-divider); }
            .thb-seg.cols4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
            .thb-seg-btn { min-height: 36px; border: none; border-radius: 7px; background: transparent; color: var(--hb-muted); font-size: 12px; font-weight: 700; cursor: pointer; }
            .thb-seg-btn.active { background: var(--hb-purple); color: #fff; }
            .thb-color-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
            .thb-c-dot { width: 30px; height: 30px; border-radius: 8px; border: 2px solid transparent; cursor: pointer; padding: 0; }
            .thb-c-dot.active { border-color: var(--hb-text); transform: scale(1.1); box-shadow: 0 0 0 2px var(--hb-card), 0 0 0 4px var(--hb-purple); }
            .thb-c-custom { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 4px; border-radius: 8px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-text); font-size: 11.5px; font-weight: 700; cursor: pointer; }
            .thb-c-custom input { width: 24px; height: 24px; border: none; background: transparent; padding: 0; cursor: pointer; }
            .thb-days-row { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
            .thb-day-btn { min-height: 40px; border-radius: 9px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-muted); font-size: 12px; font-weight: 800; cursor: pointer; }
            .thb-day-btn.active { background: var(--hb-purple); border-color: var(--hb-purple); color: #fff; }
            .thb-ck-edit-list { display: flex; flex-direction: column; gap: 6px; }
            .thb-ck-edit-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 10px; border-radius: 8px; background: var(--hb-field); font-size: 12.5px; }
            .thb-primary-btn { flex: 1; min-height: 46px; border-radius: 11px; border: none; background: var(--hb-purple); color: #fff; font-size: 14px; font-weight: 800; cursor: pointer; }
            .thb-danger-btn { min-height: 46px; padding: 0 14px; border-radius: 11px; border: 1px solid var(--hb-danger); background: var(--hb-danger-soft); color: var(--hb-danger); font-size: 13px; font-weight: 800; display: inline-flex; align-items: center; gap: 5px; cursor: pointer; }
            .thb-ghost-btn { min-height: 34px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-text); font-size: 11.5px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }

            html body > #thb-toast {
                position: fixed !important; bottom: calc(78px + env(safe-area-inset-bottom, 0px));
                left: 50%; transform: translateX(-50%); z-index: 2147483640 !important;
                background: #2f2b3a; color: #f4f2f9; border: 1px solid #4a435c;
                padding: 8px 10px 8px 12px; border-radius: 12px; font-family: Vazirmatn, Tahoma, sans-serif;
                font-size: 12.5px; font-weight: 700; display: flex !important; align-items: center;
                justify-content: space-between; gap: 10px; box-shadow: 0 8px 24px rgba(0,0,0,.44);
                max-width: min(92vw, 420px); direction: rtl;
            }
            .thb-toast-undo { border: none; background: rgba(154,79,233,.28); color: #e4ccff; border-radius: 8px; padding: 5px 10px; font-family: inherit; font-size: 11.5px; font-weight: 800; display: inline-flex; align-items: center; gap: 4px; cursor: pointer; white-space: nowrap; }
            @media (prefers-reduced-motion: reduce) { #thb-overlay, #thb-overlay *, #thb-fab { animation: none !important; transition-duration: .01ms !important; } }
            @media print { #thb-overlay, #thb-fab, #thb-toast, #thb-cal-btn, #thb-cal-strip { display: none !important; } }
        `;
        document.head.appendChild(style);
    }

    /* ==================== عملیات روی آیتم‌ها ==================== */

    function recordHabitHit(id, isNegative) {
        const todayISO = getTehranTodayISO();
        const item = uiState.store.habits.find(h => h.id === id);
        if (!item) return;
        pushUndoSnapshot(isNegative ? 'ثبت لغزش' : 'ثبت عادت');
        if (item.lastDate !== todayISO) { item.countToday = 0; item.negToday = 0; item.lastDate = todayISO; }
        if (isNegative) {
            item.negToday = (item.negToday || 0) + 1; item.negTotal = (item.negTotal || 0) + 1;
            try { if (navigator.vibrate) navigator.vibrate(22); } catch (_) {}
            showToast(`لغزش «${item.title}» ثبت شد`, true);
        } else {
            item.countToday = (item.countToday || 0) + 1; item.countTotal = (item.countTotal || 0) + 1;
            try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {}
            const hitGoal = item.targetToday > 0 && item.countToday === item.targetToday;
            showToast(hitGoal ? `هدف امروز «${item.title}» تکمیل شد` : `ثبت شد (+${toFaDigits(item.countToday)} امروز)`, true);
        }
        uiState.store = saveStore(uiState.store);
        renderOverlay();
    }

    function revertHabitOneStep(id) {
        const item = uiState.store.habits.find(h => h.id === id);
        if (!item) return;
        const todayISO = getTehranTodayISO();
        if (item.lastDate !== todayISO) { item.countToday = 0; item.negToday = 0; item.lastDate = todayISO; }
        pushUndoSnapshot('کاهش شمارنده عادت');
        if (item.manualGrayToday) item.manualGrayToday = false;
        else if (item.countToday > 0) { item.countToday--; if (item.countTotal > 0) item.countTotal--; }
        else if (item.negToday > 0) { item.negToday--; if (item.negTotal > 0) item.negTotal--; }
        else { undoStack.pop(); showToast('شمارنده امروز صفر است', false); return; }
        uiState.store = saveStore(uiState.store);
        showToast('یک مرحله برگردانده شد', false);
        renderOverlay();
    }

    function toggleDailyDone(id) {
        const todayISO = getTehranTodayISO();
        const item = uiState.store.dailies.find(d => d.id === id);
        if (!item) return;
        pushUndoSnapshot(item.doneDates[todayISO] ? 'برگرداندن روزانه' : 'تکمیل روزانه');
        if (!item.doneDates || typeof item.doneDates !== 'object') item.doneDates = {};
        const willBeDone = !item.doneDates[todayISO];
        if (willBeDone) { item.doneDates[todayISO] = true; try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {} }
        else delete item.doneDates[todayISO];
        item.streak = computeDailyStreak(item, todayISO);
        uiState.store = saveStore(uiState.store);
        showToast(willBeDone ? `انجام شد · ${toFaDigits(item.streak)} پیاپی` : 'به حالت انجام‌نشده برگشت', true);
        renderOverlay();
    }

    function toggleTodoDone(id) {
        const item = uiState.store.todos.find(t => t.id === id);
        if (!item) return;
        pushUndoSnapshot(item.done ? 'برگرداندن کار' : 'تکمیل کار');
        item.done = !item.done;
        item.doneAt = item.done ? Date.now() : null;
        if (item.done) { try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {} }
        uiState.store = saveStore(uiState.store);
        showToast(item.done ? 'کار انجام شد و خاکستری شد' : 'به حالت فعال برگشت', true);
        renderOverlay();
    }

    function toggleChecklistItem(type, itemId, checkId) {
        const item = (uiState.store[type] || []).find(x => x.id === itemId);
        if (!item || !Array.isArray(item.checklist)) return;
        const ck = item.checklist.find(c => c.id === checkId);
        if (!ck) return;
        pushUndoSnapshot('تغییر زیرکار');
        ck.done = !ck.done;
        uiState.store = saveStore(uiState.store);
        renderOverlay();
    }

    function moveItem(type, id, dir) {
        const arr = uiState.store[type];
        if (!Array.isArray(arr)) return;
        const idx = arr.findIndex(x => x.id === id);
        const nextIdx = idx + dir;
        if (idx === -1 || nextIdx < 0 || nextIdx >= arr.length) return;
        pushUndoSnapshot('تغییر ترتیب');
        const tmp = arr[idx]; arr[idx] = arr[nextIdx]; arr[nextIdx] = tmp;
        uiState.store = saveStore(uiState.store);
        renderOverlay();
    }

    function clearCompletedTodos() {
        const count = uiState.store.todos.filter(t => t.done).length;
        if (!count || !window.confirm(`${toFaDigits(count)} کار انجام‌شده پاک شود؟`)) return;
        pushUndoSnapshot('پاک کردن انجام‌شده‌ها');
        uiState.store.todos = uiState.store.todos.filter(t => !t.done);
        uiState.store = saveStore(uiState.store);
        showToast('کارهای انجام‌شده پاک شدند', true);
        renderOverlay();
    }

    function openSheet(type, item = null) {
        uiState.editingType = type || uiState.activeTab;
        uiState.customColors = loadCustomColors();
        if (item) {
            uiState.editingId = item.id;
            uiState.form = {
                title: item.title || '', note: item.note || '',
                mode: item.mode || (item.positiveOnly === false ? 'both' : 'positive'),
                color: normalizeHex6(item.color, '#4fc3f7'),
                difficulty: DIFFICULTIES[item.difficulty] ? item.difficulty : 'easy',
                targetToday: Math.max(0, Number(item.targetToday) || 0),
                manualGrayToday: Boolean(item.manualGrayToday),
                days: Array.isArray(item.days) && item.days.length ? item.days.slice() : [0, 1, 2, 3, 4, 5, 6],
                priority: PRIORITIES[item.priority] ? item.priority : 'medium',
                dueDate: item.dueDate || '',
                checklist: cloneDeep(item.checklist || []),
                newCheckText: ''
            };
        } else {
            uiState.editingId = null;
            uiState.form = {
                title: '', note: '', mode: 'both',
                color: uiState.editingType === 'todos' ? '#9a4fe9' : '#4fc3f7',
                difficulty: 'easy', targetToday: 0, manualGrayToday: false,
                days: [0, 1, 2, 3, 4, 5, 6], priority: 'medium', dueDate: '',
                checklist: [], newCheckText: ''
            };
        }
        uiState.sheetOpen = true;
        renderOverlay();
        setTimeout(() => {
            const inp = document.getElementById('thb-f-title');
            if (inp && !item) { try { inp.focus({ preventScroll: true }); } catch (_) { inp.focus(); } }
        }, 45);
    }

    function submitForm() {
        const title = uiState.form.title.trim();
        if (!title) { showToast('عنوان را وارد کن', false); return; }
        const note = uiState.form.note.trim();
        const color = normalizeHex6(uiState.form.color, '#4fc3f7');
        const difficulty = DIFFICULTIES[uiState.form.difficulty] ? uiState.form.difficulty : 'easy';
        const type = uiState.editingType;
        const todayISO = getTehranTodayISO();
        rememberCustomColor(color);
        pushUndoSnapshot(uiState.editingId ? 'ویرایش مورد' : 'افزودن مورد');

        if (type === 'habits') {
            const mode = ['positive', 'both', 'negative'].includes(uiState.form.mode) ? uiState.form.mode : 'both';
            const targetToday = Math.max(0, Math.floor(Number(uiState.form.targetToday) || 0));
            if (uiState.editingId) {
                const target = uiState.store.habits.find(h => h.id === uiState.editingId);
                if (target) Object.assign(target, { title, note, mode, positiveOnly: mode === 'positive', color, difficulty, targetToday, manualGrayToday: Boolean(uiState.form.manualGrayToday), lastDate: todayISO });
            } else {
                uiState.store.habits.unshift({
                    id: generateId('hb'), title, note, mode, positiveOnly: mode === 'positive',
                    color, difficulty, targetToday, manualGrayToday: false,
                    countToday: 0, negToday: 0, countTotal: 0, negTotal: 0, lastDate: todayISO, createdAt: Date.now()
                });
            }
        } else if (type === 'dailies') {
            const days = Array.isArray(uiState.form.days) && uiState.form.days.length ? Array.from(new Set(uiState.form.days)).sort((a, b) => a - b) : [0, 1, 2, 3, 4, 5, 6];
            const checklist = normalizeChecklist(uiState.form.checklist);
            if (uiState.editingId) {
                const target = uiState.store.dailies.find(d => d.id === uiState.editingId);
                if (target) { Object.assign(target, { title, note, color, difficulty, days, checklist, checklistDate: todayISO }); target.streak = computeDailyStreak(target, todayISO); }
            } else {
                uiState.store.dailies.unshift({ id: generateId('dl'), title, note, color, difficulty, days, doneDates: {}, checklist, checklistDate: todayISO, streak: 0, createdAt: Date.now() });
            }
        } else {
            const priority = PRIORITIES[uiState.form.priority] ? uiState.form.priority : 'medium';
            const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(uiState.form.dueDate || '')) ? uiState.form.dueDate : '';
            const checklist = normalizeChecklist(uiState.form.checklist);
            if (uiState.editingId) {
                const target = uiState.store.todos.find(t => t.id === uiState.editingId);
                if (target) Object.assign(target, { title, note, color, difficulty, priority, dueDate, checklist });
            } else {
                uiState.store.todos.unshift({ id: generateId('td'), title, note, color, difficulty, priority, dueDate, checklist, done: false, doneAt: null, createdAt: Date.now() });
            }
        }

        uiState.activeTab = type;
        uiState.store = saveStore(uiState.store);
        uiState.sheetOpen = false;
        showToast(uiState.editingId ? 'تغییرات ذخیره شد' : 'اضافه شد', true);
        renderOverlay();
    }

    function deleteEditingItem() {
        if (!uiState.editingId || !window.confirm('این مورد حذف شود؟ (با دکمه برگرداندن قابل بازیابی است)')) return;
        pushUndoSnapshot('حذف مورد');
        const type = uiState.editingType;
        uiState.store[type] = (uiState.store[type] || []).filter(x => x.id !== uiState.editingId);
        uiState.store = saveStore(uiState.store);
        uiState.sheetOpen = false;
        uiState.editingId = null;
        showToast('حذف شد', true);
        renderOverlay();
    }

    /* ==================== رندر تب‌ها و فرم ==================== */

    function matchesSearch(item) {
        const q = uiState.searchQuery.trim().toLowerCase();
        if (!q) return true;
        return ((item.title || '') + ' ' + (item.note || '')).toLowerCase().includes(q);
    }
    function formatDaysLabel(days) {
        if (!Array.isArray(days) || days.length === 7) return 'هر روز';
        const s = days.slice().sort((a, b) => a - b);
        if (s.join(',') === '0,1,2,3,4') return 'شنبه تا چهارشنبه';
        if (s.join(',') === '5,6') return 'آخر هفته';
        return s.map(i => WEEKDAYS_SHORT[i]).join('، ');
    }
    function renderChecklistBlock(type, item) {
        if (!Array.isArray(item.checklist) || !item.checklist.length || !uiState.expandedChecklists[item.id]) return '';
        return `<div class="thb-ck-preview">${item.checklist.map(ck => `<button type="button" class="thb-ck-row ${ck.done ? 'done' : ''}" data-act="toggle-ck" data-type="${type}" data-id="${item.id}" data-ckid="${ck.id}"><span class="thb-ck-dot">${ck.done ? ICONS.check : ''}</span><span>${escapeHtml(ck.text)}</span></button>`).join('')}</div>`;
    }

    function renderHabitsTab() {
        let list = uiState.store.habits.filter(matchesSearch);
        const f = uiState.filterHabits;
        const isGray = h => Boolean(h.manualGrayToday || (h.targetToday > 0 && h.countToday >= h.targetToday));
        if (f === 'positive') list = list.filter(h => h.mode === 'positive');
        else if (f === 'both') list = list.filter(h => h.mode === 'both');
        else if (f === 'negative') list = list.filter(h => h.mode === 'negative');
        else if (f === 'done') list = list.filter(isGray);
        if (!list.length) return `<div class="thb-empty"><strong>عادتی در این نما پیدا نشد</strong><p>با دکمه لوزی بنفش (+) پایین، عادت مثبت، منفی یا دوطرفه بساز.</p></div>`;

        return list.map(h => {
            const gray = isGray(h);
            const hasPos = h.mode === 'positive' || h.mode === 'both';
            const hasNeg = h.mode === 'negative' || h.mode === 'both';
            const iconFg = getContrastIconColor(h.color);
            const net = (h.countTotal || 0) - (h.negTotal || 0);
            const netDisplay = h.mode === 'negative' ? `-${toFaDigits(h.negTotal || 0)}` : (net > 0 ? `+${toFaDigits(net)}` : toFaDigits(net));
            const canRevert = h.manualGrayToday || h.countToday > 0 || h.negToday > 0;
            return `<article class="thb-card ${gray ? 'is-gray' : ''}">
                <button type="button" class="thb-hab-btn ${hasPos && !gray ? 'is-on' : 'is-off'}" ${hasPos ? `data-act="habit-pos" data-id="${h.id}"` : 'disabled'} style="${hasPos && !gray ? `background:${h.color};color:${iconFg};` : ''}" aria-label="ثبت مثبت"><span class="thb-hab-ring">${ICONS.plus}</span></button>
                <div role="button" tabindex="0" class="thb-card-main" data-act="edit-item" data-type="habits" data-id="${h.id}">
                    <div><span class="thb-item-title">${escapeHtml(h.title)}</span>${h.note ? `<span class="thb-item-note">${escapeHtml(h.note)}</span>` : ''}</div>
                    <div class="thb-card-foot">
                        <span class="thb-foot-tags">
                            ${h.targetToday > 0 ? `<span class="thb-tag-pill">امروز ${toFaDigits(h.countToday)}/${toFaDigits(h.targetToday)}</span>` : (h.countToday > 0 ? `<span class="thb-tag-pill">امروز ${toFaDigits(h.countToday)}</span>` : '')}
                            ${h.negToday > 0 ? `<span class="thb-tag-pill" style="color:var(--hb-danger);">−${toFaDigits(h.negToday)}</span>` : ''}
                            ${canRevert ? `<button type="button" class="thb-mini-undo" data-act="habit-revert" data-id="${h.id}">برگردان</button>` : ''}
                        </span>
                        <span class="thb-counter">${ICONS.chevrons}<span>${netDisplay}</span></span>
                    </div>
                </div>
                <button type="button" class="thb-hab-btn ${hasNeg && !gray ? 'is-on' : 'is-off'}" ${hasNeg ? `data-act="habit-neg" data-id="${h.id}"` : 'disabled'} style="${hasNeg && !gray ? `background:${h.color};color:${iconFg};` : ''}" aria-label="ثبت لغزش"><span class="thb-hab-ring">${ICONS.minus}</span></button>
            </article>`;
        }).join('');
    }

    function renderDailiesTab(todayISO) {
        const todayIdx = getTehranDayIndex(todayISO);
        const all = uiState.store.dailies.filter(matchesSearch);
        if (!uiState.store.dailies.length) return `<div class="thb-empty"><strong>کار روزانه‌ای تعریف نشده</strong><p>کارهای تکراری را با دکمه لوزی بنفش (+) بساز.</p></div>`;
        const f = uiState.filterDailies;
        let list = all;
        if (f === 'due') list = all.filter(d => d.days.includes(todayIdx));
        else if (f === 'left') list = all.filter(d => d.days.includes(todayIdx) && !d.doneDates[todayISO]);
        else if (f === 'done') list = all.filter(d => Boolean(d.doneDates[todayISO]));
        if (!list.length) return `<div class="thb-empty"><strong>موردی برای نمایش نیست</strong><p>فیلتر بالا را تغییر بده یا کار روزانه جدید اضافه کن.</p></div>`;

        return list.map(d => {
            const done = Boolean(d.doneDates[todayISO]);
            const ckTotal = (d.checklist || []).length;
            const ckDone = (d.checklist || []).filter(c => c.done).length;
            const isExp = Boolean(ckTotal && uiState.expandedChecklists[d.id]);
            return `<div class="thb-card-wrap">
                <article class="thb-card ${done ? 'is-gray' : ''}" style="border-radius:${isExp ? '9px 9px 0 0' : '9px'};">
                    <button type="button" class="thb-chk-strip" data-act="toggle-daily" data-id="${d.id}" style="--strip-color:${d.color};" aria-label="${done ? 'برگرداندن' : 'تکمیل'}"><span class="thb-chk-square">${done ? ICONS.check : ''}</span></button>
                    <div role="button" tabindex="0" class="thb-card-main" data-act="edit-item" data-type="dailies" data-id="${d.id}">
                        <div><span class="thb-item-title">${escapeHtml(d.title)}</span>${d.note ? `<span class="thb-item-note">${escapeHtml(d.note)}</span>` : ''}</div>
                        <div class="thb-card-foot">
                            <span class="thb-foot-tags">
                                <span class="thb-tag-pill">${formatDaysLabel(d.days)}</span>
                                ${ckTotal > 0 ? `<button type="button" class="thb-tag-pill" data-act="toggle-ck-panel" data-id="${d.id}">${toFaDigits(ckDone)}/${toFaDigits(ckTotal)} زیرکار</button>` : ''}
                                ${done ? `<button type="button" class="thb-mini-undo" data-act="toggle-daily" data-id="${d.id}">برگردان</button>` : ''}
                            </span>
                            <span class="thb-counter">${ICONS.chevrons}<span>${toFaDigits(d.streak || 0)}</span></span>
                        </div>
                    </div>
                </article>${renderChecklistBlock('dailies', d)}
            </div>`;
        }).join('');
    }

    function renderTodosTab() {
        const all = uiState.store.todos.filter(matchesSearch);
        if (!uiState.store.todos.length) return `<div class="thb-empty"><strong>لیست کارها خالی است</strong><p>کارهای یک‌باره را با دکمه لوزی بنفش (+) ثبت کن تا بعد از انجام، خاکستری شوند.</p></div>`;
        const f = uiState.filterTodos;
        let list = all;
        if (f === 'active') list = all.filter(t => !t.done);
        else if (f === 'done') list = all.filter(t => t.done);
        else if (f === 'high') list = all.filter(t => !t.done && t.priority === 'high');
        list = list.slice().sort((a, b) => (a.done !== b.done ? (a.done ? 1 : -1) : ((PRIORITIES[a.priority]?.rank ?? 1) - (PRIORITIES[b.priority]?.rank ?? 1) || (b.createdAt - a.createdAt))));

        const doneCount = uiState.store.todos.filter(t => t.done).length;
        const html = list.length ? list.map(t => {
            const p = PRIORITIES[t.priority] || PRIORITIES.medium;
            const ckTotal = (t.checklist || []).length;
            const ckDone = (t.checklist || []).filter(c => c.done).length;
            const isExp = Boolean(ckTotal && uiState.expandedChecklists[t.id]);
            return `<div class="thb-card-wrap">
                <article class="thb-card ${t.done ? 'is-gray is-strike' : ''}" style="border-radius:${isExp ? '9px 9px 0 0' : '9px'};">
                    <button type="button" class="thb-chk-strip" data-act="toggle-todo" data-id="${t.id}" style="--strip-color:${t.color};" aria-label="${t.done ? 'برگرداندن' : 'انجام'}"><span class="thb-chk-square">${t.done ? ICONS.check : ''}</span></button>
                    <div role="button" tabindex="0" class="thb-card-main" data-act="edit-item" data-type="todos" data-id="${t.id}">
                        <div><span class="thb-item-title">${escapeHtml(t.title)}</span>${t.note ? `<span class="thb-item-note">${escapeHtml(t.note)}</span>` : ''}</div>
                        <div class="thb-card-foot"><span class="thb-foot-tags">
                            <span class="thb-tag-pill">اولویت ${p.label}</span>
                            ${t.dueDate ? `<span class="thb-tag-pill">${escapeHtml(t.dueDate)}</span>` : ''}
                            ${ckTotal > 0 ? `<button type="button" class="thb-tag-pill" data-act="toggle-ck-panel" data-id="${t.id}">${toFaDigits(ckDone)}/${toFaDigits(ckTotal)} زیرکار</button>` : ''}
                            ${t.done ? `<button type="button" class="thb-mini-undo" data-act="toggle-todo" data-id="${t.id}">برگردان</button>` : ''}
                        </span></div>
                    </div>
                </article>${renderChecklistBlock('todos', t)}
            </div>`;
        }).join('') : `<div class="thb-empty"><strong>موردی برای نمایش نیست</strong><p>می‌توانی فیلتر بالا را تغییر دهی.</p></div>`;

        return html + (f === 'done' && doneCount > 0 ? `<button type="button" class="thb-section-toggle" data-act="clear-done-todos" style="color:var(--hb-danger);border-color:var(--hb-danger);"><span>پاک کردن همه انجام‌شده‌ها (${toFaDigits(doneCount)})</span>${ICONS.trash}</button>` : '');
    }

    function renderFilterBar() {
        if (!uiState.filterOpen) return '';
        let chips = [], cur = '', act = '';
        if (uiState.activeTab === 'habits') { cur = uiState.filterHabits; act = 'set-filter-habits'; chips = [['all', 'همه'], ['positive', 'فقط مثبت'], ['both', 'مثبت و منفی'], ['negative', 'فقط منفی'], ['done', 'تکمیل‌شده']]; }
        else if (uiState.activeTab === 'dailies') { cur = uiState.filterDailies; act = 'set-filter-dailies'; chips = [['due', 'امروز'], ['left', 'باقی‌مانده'], ['done', 'انجام‌شده'], ['all', 'همه روزانه‌ها']]; }
        else { cur = uiState.filterTodos; act = 'set-filter-todos'; chips = [['active', 'فعال'], ['high', 'اولویت زیاد'], ['done', 'انجام‌شده'], ['all', 'همه']]; }
        return `<div class="thb-filter-wrap"><div class="thb-filter-row">${chips.map(([id, lbl]) => `<button type="button" class="thb-fchip ${cur === id ? 'active' : ''}" data-act="${act}" data-val="${id}">${lbl}</button>`).join('')}</div></div>`;
    }

    function renderFormSheet() {
        if (!uiState.sheetOpen) return '';
        const isEdit = Boolean(uiState.editingId);
        const type = uiState.editingType;
        const f = uiState.form;
        const typeLabel = type === 'habits' ? 'عادت' : (type === 'dailies' ? 'کار روزانه' : 'کار');
        const safeColor = normalizeHex6(f.color, '#4fc3f7');

        let extraFields = '';
        if (type === 'habits') {
            extraFields = `<div><span class="thb-label">نوع عادت</span><div class="thb-seg">
                <button type="button" class="thb-seg-btn ${f.mode === 'positive' ? 'active' : ''}" data-act="set-mode" data-val="positive">فقط +</button>
                <button type="button" class="thb-seg-btn ${f.mode === 'both' ? 'active' : ''}" data-act="set-mode" data-val="both">+ و −</button>
                <button type="button" class="thb-seg-btn ${f.mode === 'negative' ? 'active' : ''}" data-act="set-mode" data-val="negative">فقط − (ترک)</button>
            </div></div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <div><label class="thb-label" for="thb-f-target">هدف روزانه (۰ = نامحدود)</label><input type="number" id="thb-f-target" class="thb-input" min="0" max="99" value="${f.targetToday}" /></div>
                <div style="display:flex;align-items:flex-end;padding-bottom:10px;"><label style="display:inline-flex;align-items:center;gap:7px;font-size:12px;font-weight:700;cursor:pointer;"><input type="checkbox" id="thb-f-manual-gray" ${f.manualGrayToday ? 'checked' : ''} /><span>امروز خاکستری شود</span></label></div>
            </div>`;
        } else if (type === 'dailies') {
            extraFields = `<div><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;gap:6px;"><span class="thb-label" style="margin:0;">روزهای تکرار</span><div style="display:flex;gap:5px;"><button type="button" class="thb-ghost-btn" data-act="preset-days" data-preset="all">هر روز</button><button type="button" class="thb-ghost-btn" data-act="preset-days" data-preset="work">ش تا چ</button></div></div>
            <div class="thb-days-row">${WEEKDAYS_SHORT.map((lbl, idx) => `<button type="button" class="thb-day-btn ${f.days.includes(idx) ? 'active' : ''}" data-act="toggle-day" data-day="${idx}" title="${WEEKDAYS_FULL[idx]}">${lbl}</button>`).join('')}</div></div>`;
        } else {
            extraFields = `<div><span class="thb-label">اولویت</span><div class="thb-seg">
                <button type="button" class="thb-seg-btn ${f.priority === 'low' ? 'active' : ''}" data-act="set-prio" data-val="low">کم</button>
                <button type="button" class="thb-seg-btn ${f.priority === 'medium' ? 'active' : ''}" data-act="set-prio" data-val="medium">متوسط</button>
                <button type="button" class="thb-seg-btn ${f.priority === 'high' ? 'active' : ''}" data-act="set-prio" data-val="high">زیاد</button>
            </div></div><div><label class="thb-label" for="thb-f-due">تاریخ انجام (اختیاری)</label><input type="date" id="thb-f-due" class="thb-input" value="${escapeHtml(f.dueDate)}" dir="ltr" /></div>`;
        }

        const checklistSection = (type === 'dailies' || type === 'todos') ? `<div><span class="thb-label">زیرکارها (چک‌لیست)</span><div style="display:flex;gap:6px;margin-bottom:7px;"><input type="text" id="thb-f-ck-in" class="thb-input" placeholder="مورد زیرلیست..." value="${escapeHtml(f.newCheckText)}" style="min-height:40px;" /><button type="button" class="thb-ghost-btn" data-act="add-form-ck" style="min-height:40px;padding:0 12px;">افزودن</button></div>${f.checklist.length ? `<div class="thb-ck-edit-list">${f.checklist.map((ck, idx) => `<div class="thb-ck-edit-item"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(ck.text)}</span><button type="button" class="thb-ghost-btn" data-act="del-form-ck" data-idx="${idx}" style="min-height:28px;color:var(--hb-danger);">×</button></div>`).join('')}</div>` : ''}</div>` : '';

        return `<div class="thb-sheet-backdrop" id="thb-sheet-backdrop"><div class="thb-sheet" role="dialog" aria-label="${isEdit ? 'ویرایش' : 'افزودن'} ${typeLabel}">
            <div class="thb-sheet-handle"></div>
            <div class="thb-sheet-head"><strong style="font-size:15px;">${isEdit ? `ویرایش ${typeLabel}` : `افزودن ${typeLabel}`}</strong><button type="button" class="thb-icon-btn" data-act="close-sheet" aria-label="بستن">${ICONS.close}</button></div>
            <div class="thb-sheet-body">
                ${!isEdit ? `<div><span class="thb-label">نوع آیتم</span><div class="thb-seg"><button type="button" class="thb-seg-btn ${type === 'habits' ? 'active' : ''}" data-act="set-form-type" data-val="habits">عادت</button><button type="button" class="thb-seg-btn ${type === 'dailies' ? 'active' : ''}" data-act="set-form-type" data-val="dailies">روزانه</button><button type="button" class="thb-seg-btn ${type === 'todos' ? 'active' : ''}" data-act="set-form-type" data-val="todos">کار</button></div></div>` : ''}
                <div><label class="thb-label" for="thb-f-title">عنوان</label><input type="text" id="thb-f-title" class="thb-input" placeholder="${type === 'habits' ? 'مثلاً: مطالعه کتاب' : (type === 'dailies' ? 'مثلاً: تمام کردن پارت‌های امروز' : 'مثلاً: خرید جزوه')}" value="${escapeHtml(f.title)}" /></div>
                <div><span class="thb-label">رنگ کارت (بعد از انجام خاکستری می‌شود)</span><div class="thb-color-row">
                    ${HABITICA_COLORS.map(c => `<button type="button" class="thb-c-dot ${safeColor === c.hex.toLowerCase() ? 'active' : ''}" style="background:${c.hex};" data-act="pick-color" data-color="${c.hex}" title="${c.name}"></button>`).join('')}
                    ${uiState.customColors.map(hex => `<button type="button" class="thb-c-dot ${safeColor === hex ? 'active' : ''}" style="background:${hex};" data-act="pick-color" data-color="${hex}" title="رنگ سفارشی"></button>`).join('')}
                    <label class="thb-c-custom"><input type="color" id="thb-f-color-in" value="${safeColor}" /><span>دلخواه</span></label>
                </div></div>
                ${extraFields}
                <div><span class="thb-label">سختی (اختیاری)</span><div class="thb-seg cols4">${Object.values(DIFFICULTIES).map(df => `<button type="button" class="thb-seg-btn ${f.difficulty === df.id ? 'active' : ''}" data-act="set-diff" data-val="${df.id}">${df.label}</button>`).join('')}</div></div>
                ${checklistSection}
                <div><label class="thb-label" for="thb-f-note">یادداشت (اختیاری)</label><textarea id="thb-f-note" class="thb-textarea" rows="2" placeholder="توضیح کوتاه...">${escapeHtml(f.note)}</textarea></div>
                ${isEdit ? `<div style="display:flex;gap:6px;flex-wrap:wrap;"><button type="button" class="thb-ghost-btn" data-act="move-item" data-dir="-1">${ICONS.arrowUp} بالا</button><button type="button" class="thb-ghost-btn" data-act="move-item" data-dir="1">${ICONS.arrowDown} پایین</button>${type === 'habits' ? `<button type="button" class="thb-ghost-btn" data-act="reset-habit-today">${ICONS.reset} صفر کردن امروز</button>` : ''}</div>` : ''}
            </div>
            <div class="thb-sheet-foot"><button type="button" class="thb-primary-btn" data-act="submit-form">${isEdit ? 'ذخیره تغییرات' : 'افزودن'}</button>${isEdit ? `<button type="button" class="thb-danger-btn" data-act="delete-item">${ICONS.trash} حذف</button>` : ''}</div>
        </div></div>`;
    }

    function ensureOverlay() {
        let overlay = document.getElementById('thb-overlay');
        if (!overlay) {
            overlay = document.createElement('section');
            overlay.id = 'thb-overlay';
            overlay.setAttribute('aria-label', 'عادت‌ها و روزانه‌های tilo');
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
        const dailiesLeft = uiState.store.dailies.filter(d => d.days.includes(todayIdx) && !d.doneDates[todayISO]).length;
        const todosLeft = uiState.store.todos.filter(t => !t.done).length;
        const titleByTab = uiState.activeTab === 'habits' ? 'عادت‌ها' : (uiState.activeTab === 'dailies' ? 'کارهای روزانه' : 'لیست کارها');
        const bodyHtml = uiState.activeTab === 'habits' ? renderHabitsTab() : (uiState.activeTab === 'dailies' ? renderDailiesTab(todayISO) : renderTodosTab());

        overlay.innerHTML = `<header class="thb-header">
            <div class="thb-header-row">
                <div class="thb-h-left"><button type="button" class="thb-icon-btn" data-act="close" aria-label="بستن">${ICONS.close}</button><div><h2 class="thb-title">${titleByTab}</h2><p class="thb-subtitle">${getTehranHeaderDate(todayISO)}</p></div></div>
                <div class="thb-h-right">
                    <button type="button" class="thb-icon-btn" data-act="undo" ${undoStack.length ? '' : 'disabled'} title="برگرداندن" aria-label="برگرداندن">${ICONS.undo}</button>
                    <button type="button" class="thb-icon-btn ${uiState.searchOpen ? 'is-active' : ''}" data-act="toggle-search" aria-label="جستجو">${ICONS.search}</button>
                    <button type="button" class="thb-icon-btn ${uiState.filterOpen ? 'is-active' : ''}" data-act="toggle-filter" aria-label="فیلتر">${ICONS.filter}</button>
                </div>
            </div>
            ${uiState.searchOpen ? `<div class="thb-search-wrap"><input type="search" id="thb-search-in" class="thb-search-in" placeholder="جستجو در عنوان و یادداشت..." value="${escapeHtml(uiState.searchQuery)}" /></div>` : ''}
            ${renderFilterBar()}
        </header>
        <div class="thb-body"><div class="thb-container">${bodyHtml}</div></div>
        <nav class="thb-bottom-nav" aria-label="ناوبری عادت‌ها">
            <button type="button" class="thb-nav-item ${uiState.activeTab === 'habits' ? 'active' : ''}" data-act="set-tab" data-tab="habits">${ICONS.habitsNav}<span>عادت‌ها</span></button>
            <button type="button" class="thb-nav-item ${uiState.activeTab === 'dailies' ? 'active' : ''}" data-act="set-tab" data-tab="dailies">${dailiesLeft > 0 ? `<span class="thb-nav-badge">${toFaDigits(dailiesLeft)}</span>` : ''}${ICONS.dailiesNav}<span>روزانه</span></button>
            <div class="thb-diamond-slot"><button type="button" class="thb-diamond-fab" data-act="open-add" aria-label="افزودن مورد جدید">${ICONS.plus}</button></div>
            <button type="button" class="thb-nav-item ${uiState.activeTab === 'todos' ? 'active' : ''}" data-act="set-tab" data-tab="todos">${todosLeft > 0 ? `<span class="thb-nav-badge">${toFaDigits(todosLeft)}</span>` : ''}${ICONS.todosNav}<span>کارها</span></button>
            <button type="button" class="thb-nav-item" data-act="go-calendar">${ICONS.calNav}<span>تقویم</span></button>
        </nav>${renderFormSheet()}`;

        const newBody = overlay.querySelector('.thb-body');
        if (newBody && savedScroll > 0) newBody.scrollTop = savedScroll;
    }

    function bindEvents(overlay) {
        overlay.addEventListener('click', e => {
            e.stopPropagation();
            if (e.target.id === 'thb-sheet-backdrop') { uiState.sheetOpen = false; renderOverlay(); return; }
            const target = e.target.closest('[data-act]');
            if (!target || !overlay.contains(target)) return;
            e.preventDefault(); e.stopPropagation();
            const act = target.getAttribute('data-act');
            switch (act) {
                case 'close': close(); break;
                case 'go-calendar':
                    close();
                    if (window.tiloMartellPlanner && typeof window.tiloMartellPlanner.open === 'function') window.tiloMartellPlanner.open();
                    else if (window.tiloMartell && typeof window.tiloMartell.open === 'function') window.tiloMartell.open();
                    else showToast('ماژول تقویم در این صفحه یافت نشد', false);
                    break;
                case 'undo': performUndo(); break;
                case 'toggle-search':
                    uiState.searchOpen = !uiState.searchOpen;
                    if (!uiState.searchOpen) uiState.searchQuery = '';
                    renderOverlay();
                    if (uiState.searchOpen) { const s = overlay.querySelector('#thb-search-in'); if (s) s.focus(); }
                    break;
                case 'toggle-filter': uiState.filterOpen = !uiState.filterOpen; renderOverlay(); break;
                case 'set-filter-habits': uiState.filterHabits = target.getAttribute('data-val'); renderOverlay(); break;
                case 'set-filter-dailies': uiState.filterDailies = target.getAttribute('data-val'); renderOverlay(); break;
                case 'set-filter-todos': uiState.filterTodos = target.getAttribute('data-val'); renderOverlay(); break;
                case 'set-tab': {
                    const tab = target.getAttribute('data-tab');
                    if (['habits', 'dailies', 'todos'].includes(tab)) { uiState.activeTab = tab; renderOverlay(); const b = overlay.querySelector('.thb-body'); if (b) b.scrollTop = 0; }
                    break;
                }
                case 'open-add': openSheet(uiState.activeTab, null); break;
                case 'close-sheet': uiState.sheetOpen = false; renderOverlay(); break;
                case 'habit-pos': recordHabitHit(target.getAttribute('data-id'), false); break;
                case 'habit-neg': recordHabitHit(target.getAttribute('data-id'), true); break;
                case 'habit-revert': revertHabitOneStep(target.getAttribute('data-id')); break;
                case 'toggle-daily': toggleDailyDone(target.getAttribute('data-id')); break;
                case 'toggle-todo': toggleTodoDone(target.getAttribute('data-id')); break;
                case 'toggle-ck-panel': { const id = target.getAttribute('data-id'); uiState.expandedChecklists[id] = !uiState.expandedChecklists[id]; renderOverlay(); break; }
                case 'toggle-ck': toggleChecklistItem(target.getAttribute('data-type'), target.getAttribute('data-id'), target.getAttribute('data-ckid')); break;
                case 'clear-done-todos': clearCompletedTodos(); break;
                case 'edit-item': { const type = target.getAttribute('data-type'); const found = (uiState.store[type] || []).find(x => x.id === target.getAttribute('data-id')); if (found) openSheet(type, found); break; }
                case 'set-form-type': uiState.editingType = target.getAttribute('data-val') || 'habits'; renderOverlay(); break;
                case 'set-mode': uiState.form.mode = target.getAttribute('data-val') || 'both'; renderOverlay(); break;
                case 'set-diff': uiState.form.difficulty = target.getAttribute('data-val') || 'easy'; renderOverlay(); break;
                case 'pick-color': uiState.form.color = normalizeHex6(target.getAttribute('data-color')); renderOverlay(); break;
                case 'toggle-day': {
                    const d = Number(target.getAttribute('data-day')); const idx = uiState.form.days.indexOf(d);
                    if (idx !== -1) { if (uiState.form.days.length > 1) uiState.form.days.splice(idx, 1); } else { uiState.form.days.push(d); uiState.form.days.sort((a, b) => a - b); }
                    renderOverlay(); break;
                }
                case 'preset-days': uiState.form.days = target.getAttribute('data-preset') === 'work' ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5, 6]; renderOverlay(); break;
                case 'set-prio': uiState.form.priority = target.getAttribute('data-val') || 'medium'; renderOverlay(); break;
                case 'add-form-ck': {
                    const txt = uiState.form.newCheckText.trim(); if (!txt) break;
                    uiState.form.checklist.push({ id: generateId('ck'), text: txt.slice(0, 120), done: false });
                    uiState.form.newCheckText = ''; renderOverlay();
                    const ci = overlay.querySelector('#thb-f-ck-in'); if (ci) ci.focus();
                    break;
                }
                case 'del-form-ck': uiState.form.checklist.splice(Number(target.getAttribute('data-idx')), 1); renderOverlay(); break;
                case 'move-item': moveItem(uiState.editingType, uiState.editingId, Number(target.getAttribute('data-dir')) || 1); break;
                case 'reset-habit-today': {
                    const item = uiState.store.habits.find(h => h.id === uiState.editingId); if (!item) break;
                    pushUndoSnapshot('صفر کردن امروز');
                    item.countToday = 0; item.negToday = 0; item.manualGrayToday = false; uiState.form.manualGrayToday = false;
                    uiState.store = saveStore(uiState.store); showToast('شمارنده امروز صفر شد', true); renderOverlay();
                    break;
                }
                case 'submit-form': submitForm(); break;
                case 'delete-item': deleteEditingItem(); break;
            }
        });

        overlay.addEventListener('input', e => {
            e.stopPropagation();
            const id = e.target.id;
            if (id === 'thb-search-in') {
                uiState.searchQuery = e.target.value;
                const c = overlay.querySelector('.thb-container');
                if (c) { const todayISO = getTehranTodayISO(); c.innerHTML = uiState.activeTab === 'habits' ? renderHabitsTab() : (uiState.activeTab === 'dailies' ? renderDailiesTab(todayISO) : renderTodosTab()); }
            } else if (id === 'thb-f-title') uiState.form.title = e.target.value;
            else if (id === 'thb-f-note') uiState.form.note = e.target.value;
            else if (id === 'thb-f-target') uiState.form.targetToday = e.target.value;
            else if (id === 'thb-f-due') uiState.form.dueDate = e.target.value;
            else if (id === 'thb-f-ck-in') uiState.form.newCheckText = e.target.value;
            else if (id === 'thb-f-color-in') uiState.form.color = normalizeHex6(e.target.value);
        });

        overlay.addEventListener('change', e => {
            e.stopPropagation();
            if (e.target.id === 'thb-f-manual-gray') uiState.form.manualGrayToday = e.target.checked;
            else if (e.target.id === 'thb-f-color-in') { const hex = normalizeHex6(e.target.value); uiState.form.color = hex; rememberCustomColor(hex); renderOverlay(); }
        });

        overlay.addEventListener('keydown', e => {
            if (e.key === 'Enter' && e.target.id === 'thb-f-title') { e.preventDefault(); submitForm(); }
            else if (e.key === 'Enter' && e.target.id === 'thb-f-ck-in') {
                e.preventDefault();
                const txt = uiState.form.newCheckText.trim(); if (!txt) return;
                uiState.form.checklist.push({ id: generateId('ck'), text: txt.slice(0, 120), done: false });
                uiState.form.newCheckText = ''; renderOverlay();
                const ci = overlay.querySelector('#thb-f-ck-in'); if (ci) ci.focus();
            }
            else if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute('role') === 'button' && e.target.getAttribute('data-act') === 'edit-item') {
                e.preventDefault(); e.target.click();
            }
        });
    }

    /* ==================== ادغام مستقیم با تقویم (#tltb-overlay) ==================== */

    function syncCalendarIntegration() {
        const calOverlay = document.getElementById('tltb-overlay');
        if (!calOverlay || !calOverlay.classList.contains('open')) return;

        const topActions = calOverlay.querySelector('.tltb-top-actions');
        if (topActions && !document.getElementById('thb-cal-btn')) {
            const btn = document.createElement('button');
            btn.type = 'button'; btn.id = 'thb-cal-btn'; btn.title = 'عادت‌ها و روزانه‌ها';
            btn.innerHTML = '<span class="thb-mini-d"></span><span>عادت‌ها</span>';
            btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); open('dailies'); });
            topActions.insertBefore(btn, topActions.firstChild);
        }

        const scrollArea = calOverlay.querySelector('.tltb-scroll-area');
        if (!scrollArea) return;

        const todayISO = getTehranTodayISO();
        const todayIdx = getTehranDayIndex(todayISO);
        const dueDailies = uiState.store.dailies.filter(d => d.days.includes(todayIdx));
        const activeTodos = uiState.store.todos.filter(t => !t.done);
        const doneCount = dueDailies.filter(d => Boolean(d.doneDates[todayISO])).length;

        let strip = document.getElementById('thb-cal-strip');
        if (!strip) {
            strip = document.createElement('section');
            strip.id = 'thb-cal-strip';
            strip.setAttribute('aria-label', 'روزانه‌های امروز');
            strip.addEventListener('click', e => {
                e.stopPropagation();
                const tBtn = e.target.closest('[data-cs-act]'); if (!tBtn) return;
                e.preventDefault();
                const act = tBtn.getAttribute('data-cs-act');
                if (act === 'toggle-exp') { uiState.calStripExpanded = !uiState.calStripExpanded; syncCalendarIntegration(); }
                else if (act === 'open-full') open('dailies');
                else if (act === 'tick-daily') toggleDailyDone(tBtn.getAttribute('data-id'));
            });
            calOverlay.insertBefore(strip, scrollArea);
        }

        const rowHtml = (uiState.calStripExpanded && dueDailies.length)
            ? `<div class="thb-cs-row">${dueDailies.map(d => {
                const done = Boolean(d.doneDates[todayISO]);
                return `<button type="button" class="thb-cs-chip ${done ? 'done' : ''}" data-cs-act="tick-daily" data-id="${d.id}"><span class="thb-cs-box" style="background:${done ? '#6f6c78' : d.color};color:${done ? '#dcdbe2' : getContrastIconColor(d.color)};">${done ? '✓' : ''}</span><span>${escapeHtml(d.title)}</span></button>`;
            }).join('')}</div>`
            : '';

        const summaryLabel = dueDailies.length
            ? `روزانه‌های امروز <span class="thb-cs-badge">${toFaDigits(doneCount)}/${toFaDigits(dueDailies.length)}</span>`
            : `عادت‌ها و کارها <span class="thb-cs-badge">${toFaDigits(activeTodos.length)} کار</span>`;

        const nextHtml = `<div class="thb-cs-head"><button type="button" class="thb-cs-toggle" data-cs-act="toggle-exp"><span>${summaryLabel}</span>${dueDailies.length ? `<span style="font-size:10px;opacity:.75;">${uiState.calStripExpanded ? '▴' : '▾'}</span>` : ''}</button><button type="button" class="thb-cs-open" data-cs-act="open-full">باز کردن عادت‌ها</button></div>${rowHtml}`;

        if (strip.dataset.sig !== nextHtml) { strip.dataset.sig = nextHtml; strip.innerHTML = nextHtml; }
    }

    /* ==================== موقعیت‌یابی ضدتداخل دکمه شناور ==================== */

    function positionFabSafely(btn) {
        if (!btn) return;
        const winH = window.innerHeight || 700;
        const winW = window.innerWidth || 390;
        const martellEl = document.getElementById('tilo-martell-launcher') || document.getElementById('tltb-floating-launcher');
        const notesEl = document.getElementById('tn2-fab');
        const navEl = document.querySelector('nav.soft-card');

        const navRect = navEl && winW < 768 ? navEl.getBoundingClientRect() : null;
        const baseBottom = navRect && navRect.height > 0 ? Math.max(76, Math.round(winH - navRect.top) + 14) : 22;

        let targetBottom = baseBottom;
        let targetRight = 14;

        if (martellEl && martellEl.offsetParent !== null) {
            const mr = martellEl.getBoundingClientRect();
            const martellBottom = Math.round(winH - mr.top) + 10;
            if (mr.left > winW / 2) {
                targetRight = Math.max(14, Math.round(winW - mr.right));
                targetBottom = Math.max(baseBottom, martellBottom);
            }
        }
        if (notesEl && notesEl.offsetParent !== null) {
            const nr = notesEl.getBoundingClientRect();
            if ((winW - nr.right) < 120) {
                const notesTopBottom = Math.round(winH - nr.top) + 10;
                if (targetBottom < notesTopBottom && targetBottom + 44 > (winH - nr.bottom)) {
                    targetBottom = Math.max(targetBottom, notesTopBottom);
                }
            }
        }

        btn.style.left = 'auto';
        btn.style.right = `${targetRight}px`;
        btn.style.bottom = `calc(${targetBottom}px + env(safe-area-inset-bottom, 0px))`;
    }

    function mountFab() {
        if (!document.body) return;
        injectStyles();
        let btn = document.getElementById('thb-fab');
        if (!btn) {
            btn = document.createElement('button');
            btn.type = 'button'; btn.id = 'thb-fab'; btn.setAttribute('aria-label', 'عادت‌ها و روزانه‌ها');
            btn.innerHTML = `<span class="thb-fab-diamond"></span><span>عادت‌ها</span>`;
            btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); open('dailies'); });
            document.body.appendChild(btn);
        }
        positionFabSafely(btn);
    }

    /* ==================== API عمومی و راه‌اندازی ==================== */

    function open(initialTab) {
        injectStyles();
        uiState.store = loadStore();
        if (['habits', 'dailies', 'todos'].includes(initialTab)) uiState.activeTab = initialTab;
        if (!uiState.isOpen) {
            lockBodyScroll(); uiState.isOpen = true; uiState.sheetOpen = false;
            try { document.body.classList.add('thb-open'); } catch (_) {}
        }
        renderOverlay();
    }

    function close() {
        if (!uiState.isOpen) return;
        uiState.isOpen = false; uiState.sheetOpen = false;
        renderOverlay(); unlockBodyScroll();
        try { document.body.classList.remove('thb-open'); } catch (_) {}
        syncCalendarIntegration();
    }

    function toggle() { if (uiState.isOpen) close(); else open('dailies'); }

    window.tiloHabits = { open, close, toggle, undo: performUndo };

    let calSyncQueued = false;
    function scheduleCalendarSync() {
        if (calSyncQueued) return;
        calSyncQueued = true;
        requestAnimationFrame(() => { calSyncQueued = false; syncCalendarIntegration(); });
    }

    function boot() {
        mountFab();
        syncCalendarIntegration();
        const obs = new MutationObserver(muts => {
            let needsFab = false, needsCal = false;
            for (const m of muts) {
                const t = m.target;
                if (t && (t.id === 'thb-cal-strip' || t.id === 'thb-cal-btn' || t.id === 'thb-overlay' || t.id === 'thb-toast' || (t.closest && (t.closest('#thb-cal-strip') || t.closest('#thb-overlay'))))) continue;
                const addedOwn = m.addedNodes && m.addedNodes.length === 1 && (m.addedNodes[0].id === 'thb-cal-btn' || m.addedNodes[0].id === 'thb-cal-strip');
                if (addedOwn) continue;
                if (t && (t.id === 'tltb-overlay' || (t.closest && t.closest('#tltb-overlay')))) needsCal = true;
                else needsFab = true;
            }
            if (needsCal) scheduleCalendarSync();
            if (needsFab) { const fab = document.getElementById('thb-fab'); if (!fab) mountFab(); else positionFabSafely(fab); }
        });
        if (document.body) obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
        window.addEventListener('resize', () => positionFabSafely(document.getElementById('thb-fab')));
        setInterval(() => { const fab = document.getElementById('thb-fab'); if (!fab) mountFab(); else positionFabSafely(fab); }, 2500);
    }

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && uiState.isOpen) {
            e.preventDefault();
            if (uiState.sheetOpen) { uiState.sheetOpen = false; renderOverlay(); } else close();
        }
    });

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            uiState.store = loadStore();
            if (uiState.isOpen) renderOverlay();
            syncCalendarIntegration();
        }
    });

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
