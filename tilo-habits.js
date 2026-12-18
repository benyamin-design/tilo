/**
 * tilo-habits.js (v3 — Calendar-Only Right FAB + Habitica Edition + Calm Smooth Motion)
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
    const TAB_ORDER = ['habits', 'dailies', 'todos'];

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

    /* ==================== محاسبه Streak و نرمال‌سازی داده (سازگار با v1 و v2) ==================== */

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
        clearPendingRemoves();
        const entry = undoStack.pop();
        uiState.store = saveStore(entry.snapshot);
        try { if (navigator.vibrate) navigator.vibrate(10); } catch (_) {}
        showToast(`برگردانده شد: ${entry.label}`, false);
        updateHeaderAndNav();
        renderActiveList({ animate: false, preserveScroll: true });
        return true;
    }

    /* ==================== قفل هوشمند اسکرول بدنه (بدون تداخل با قفل تقویم) ==================== */

    const scrollLock = { lockedByUs: false, y: 0, mainTop: 0, prev: null };

    function lockBodyScroll() {
        if (scrollLock.lockedByUs) return;
        const alreadyLocked = document.body.classList.contains('tltb-planner-open') || document.body.style.position === 'fixed';
        if (alreadyLocked) return;

        scrollLock.lockedByUs = true;
        scrollLock.y = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
        const mainEl = document.querySelector('main');
        scrollLock.mainTop = mainEl ? mainEl.scrollTop : 0;
        const bs = document.body.style;
        scrollLock.prev = { position: bs.position, top: bs.top, left: bs.left, right: bs.right, width: bs.width, overflow: bs.overflow };
        bs.position = 'fixed'; bs.top = `-${scrollLock.y}px`; bs.left = '0'; bs.right = '0'; bs.width = '100%'; bs.overflow = 'hidden';
    }

    function unlockBodyScroll() {
        if (!scrollLock.lockedByUs) return;
        scrollLock.lockedByUs = false;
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
        scrollByTab: { habits: 0, dailies: 0, todos: 0 },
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

    let overlayCloseTimer = null;
    const pendingRemoveTimers = new Map();

    function clearPendingRemoves() {
        pendingRemoveTimers.forEach(t => clearTimeout(t));
        pendingRemoveTimers.clear();
    }

    function showToast(msg, canUndo = true) {
        uiState.toastMsg = msg;
        uiState.toastCanUndo = Boolean(canUndo && undoStack.length > 0);
        clearTimeout(uiState.toastTimer);
        renderToast();
        uiState.toastTimer = setTimeout(() => {
            uiState.toastMsg = '';
            uiState.toastCanUndo = false;
            const el = document.getElementById('thb-toast');
            if (el) el.classList.remove('is-show');
        }, canUndo ? 4000 : 2100);
    }

    function renderToast() {
        injectStyles();
        let el = document.getElementById('thb-toast');
        if (!el) {
            el = document.createElement('aside');
            el.id = 'thb-toast';
            el.setAttribute('role', 'status');
            el.addEventListener('click', e => {
                if (e.target.closest('[data-thb-undo]')) {
                    e.preventDefault();
                    e.stopPropagation();
                    performUndo();
                }
            });
            document.body.appendChild(el);
        }
        if (!uiState.toastMsg) { el.classList.remove('is-show'); return; }
        el.innerHTML = `<span class="thb-toast-txt">${escapeHtml(uiState.toastMsg)}</span>` +
            (uiState.toastCanUndo ? `<button type="button" class="thb-toast-undo" data-thb-undo="1">${ICONS.undo}<span>برگرداندن</span></button>` : '');
        requestAnimationFrame(() => el.classList.add('is-show'));
    }

    /* ==================== استایل‌های CSS (Habitica + Motion Design tilo — Corporate-Calm) ==================== */

    function injectStyles() {
        if (document.getElementById('thb-css')) return;
        const style = document.createElement('style');
        style.id = 'thb-css';
        style.textContent = `
            /* حذف کامل دکمه شناور از داشبورد اصلی */
            #thb-fab { display: none !important; pointer-events: none !important; }

            /* مخفی‌سازی عناصر صفحه اصلی هنگام باز بودن عادت‌ها */
            body.thb-open #tilo-martell-launcher, body.thb-open #tltb-floating-launcher,
            body.thb-open #tltb-launcher-btn, body.thb-open #tn2-fab, body.thb-open .tn2-fab,
            body.thb-open nav.soft-card {
                display: none !important; pointer-events: none !important;
            }

            /* دکمه «عادت‌ها» فقط داخل خود تقویم (#tltb-overlay) سمت راست */
            #tltb-overlay #thb-cal-fab {
                position: absolute !important;
                right: 14px;
                bottom: calc(18px + env(safe-area-inset-bottom, 0px));
                z-index: 2147483015 !important;
                height: 44px;
                padding: 0 13px;
                border-radius: 13px;
                border: 1px solid rgba(154, 79, 233, 0.56);
                background: #27242e;
                color: #efe9fa;
                font-family: Vazirmatn, Tahoma, system-ui, sans-serif;
                font-size: 12.5px;
                font-weight: 800;
                display: inline-flex !important;
                align-items: center;
                justify-content: center;
                gap: 7px;
                cursor: pointer;
                direction: rtl;
                box-shadow: 0 4px 14px rgba(0, 0, 0, 0.34);
                touch-action: manipulation;
                transition: transform 150ms cubic-bezier(0.2, 0, 0, 1), opacity 160ms cubic-bezier(0.3, 0, 1, 1);
            }
            #tltb-overlay #thb-cal-fab:active { transform: scale(0.97); }
            #tltb-overlay #thb-cal-fab.is-hidden,
            #tltb-overlay.is-sheet-open #thb-cal-fab {
                opacity: 0 !important;
                pointer-events: none !important;
                transform: translateY(10px) scale(0.96);
            }
            #tltb-overlay #thb-cal-fab .thb-fab-diamond {
                width: 11px; height: 11px; border-radius: 3px;
                background: #9a4fe9; transform: rotate(45deg); flex-shrink: 0;
            }
            #tltb-overlay #thb-cal-fab .thb-fab-cnt {
                min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px;
                background: rgba(154, 79, 233, 0.28); color: #e4ceff;
                font-size: 10.5px; font-weight: 800; display: inline-flex;
                align-items: center; justify-content: center; font-variant-numeric: tabular-nums;
            }
            body.tilo-theme-day #tltb-overlay #thb-cal-fab {
                background: #ffffff; color: #4c2382;
                border-color: rgba(154, 79, 233, 0.45);
                box-shadow: 0 4px 14px rgba(32, 24, 48, 0.14);
            }
            body.tilo-theme-day #tltb-overlay #thb-cal-fab .thb-fab-cnt {
                background: rgba(154, 79, 233, 0.14); color: #6b21a8;
            }

            /* نوار فشرده روزانه‌های امروز داخل تقویم (با باز و بسته شدن نرم) */
            #thb-cal-strip {
                background: #1d1a24; border-bottom: 1px solid rgba(255,255,255,.08);
                color: #f1eff6; padding: 6px 12px 0; display: flex; flex-direction: column;
                flex-shrink: 0; direction: rtl; font-family: Vazirmatn, Tahoma, sans-serif;
                position: relative;
            }
            body.tilo-theme-day #thb-cal-strip { background: #f5f3fa; border-bottom-color: #dfd9eb; color: #201c28; }
            .thb-cs-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 6px; }
            .thb-cs-toggle { border: none; background: transparent; color: inherit; font-family: inherit; font-size: 11.5px; font-weight: 800; display: inline-flex; align-items: center; gap: 7px; cursor: pointer; padding: 2px 0; touch-action: manipulation; }
            .thb-cs-chev { display: inline-flex; font-size: 11px; opacity: .78; transition: transform 180ms cubic-bezier(0.2, 0, 0, 1); }
            #thb-cal-strip.is-exp .thb-cs-chev { transform: rotate(180deg); }
            .thb-cs-badge { font-size: 10.5px; padding: 1px 7px; border-radius: 999px; background: rgba(154,79,233,.24); color: #dcc2ff; font-weight: 800; }
            body.tilo-theme-day .thb-cs-badge { background: rgba(154,79,233,.14); color: #6b21a8; }
            .thb-cs-open { border: 1px solid rgba(154,79,233,.42); background: rgba(154,79,233,.14); color: #dcc2ff; border-radius: 8px; padding: 3px 9px; font-family: inherit; font-size: 10.5px; font-weight: 800; cursor: pointer; white-space: nowrap; transition: transform 120ms cubic-bezier(0.2,0,0,1); }
            body.tilo-theme-day .thb-cs-open { color: #6b21a8; }
            .thb-cs-open:active { transform: scale(0.97); }
            .thb-cs-collapse { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 220ms cubic-bezier(0.2, 0, 0, 1), opacity 180ms ease; }
            #thb-cal-strip.is-exp .thb-cs-collapse { grid-template-rows: 1fr; opacity: 1; }
            .thb-cs-collapse-in { overflow: hidden; }
            .thb-cs-row { display: flex; gap: 6px; overflow-x: auto; padding: 0 0 8px; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
            .thb-cs-row::-webkit-scrollbar { display: none; }
            .thb-cs-chip {
                flex: 0 0 auto; max-width: 195px; display: inline-flex; align-items: center; gap: 6px;
                padding: 5px 9px 5px 10px; border-radius: 8px; border: none; background: #2b2733; color: #f1eff6;
                font-family: inherit; font-size: 11px; font-weight: 700; cursor: pointer; white-space: nowrap;
                overflow: hidden; text-overflow: ellipsis; transition: background-color 180ms ease, color 180ms ease, transform 120ms ease;
            }
            .thb-cs-chip:active { transform: scale(0.97); }
            body.tilo-theme-day .thb-cs-chip { background: #fff; color: #201c28; border: 1px solid #ded8eb; }
            .thb-cs-box { width: 15px; height: 15px; border-radius: 4px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 900; transition: background-color 180ms ease; }
            .thb-cs-chip.done { background: #33303a !important; color: #93909c !important; text-decoration: line-through; border-color: transparent !important; }
            body.tilo-theme-day .thb-cs-chip.done { background: #e5e3ec !important; color: #7c7885 !important; }
            .thb-cs-chip.done .thb-cs-box { background: #6f6c78 !important; color: #dcdbe2 !important; }
            .thb-cs-prog { height: 2px; background: rgba(154,79,233,.14); overflow: hidden; margin: 0 -12px; width: calc(100% + 24px); }
            .thb-cs-prog-bar { height: 100%; background: #9a4fe9; transition: width 280ms cubic-bezier(0.2, 0, 0, 1); }

            /* ==================== صفحه اصلی عادت‌ها (رنگ‌بندی Habitica + انتقال نرم) ==================== */
            html body > #thb-overlay {
                --hb-bg: #1a1820; --hb-header: #1a1820; --hb-nav: #1d1a24;
                --hb-card: #27242e; --hb-card-done: #24222b; --hb-strip-off: #34313c;
                --hb-chk-done-bg: #706d78; --hb-chk-done-fg: #e6e4ec;
                --hb-text: #f2f0f7; --hb-text-done: #8e8a98; --hb-muted: #9a96a6;
                --hb-divider: rgba(255,255,255,.06); --hb-field: #1e1b26; --hb-field-border: #3d384a;
                --hb-purple: #9a4fe9; --hb-purple-hi: #b270f7;
                --hb-danger: #ff6b6e; --hb-danger-soft: rgba(255,107,110,.14);
                --hb-ease: cubic-bezier(0.2, 0, 0, 1);
                --hb-ease-exit: cubic-bezier(0.3, 0, 1, 1);

                position: fixed !important; inset: 0 !important; z-index: 2147483060 !important;
                background: var(--hb-bg); color: var(--hb-text);
                font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                direction: rtl; display: none !important; flex-direction: column; overflow: hidden; overscroll-behavior: contain;
                opacity: 0; transform: translateY(14px);
                transition: opacity 190ms var(--hb-ease-exit), transform 200ms var(--hb-ease-exit);
            }
            html body > #thb-overlay.is-mounted { display: flex !important; }
            html body > #thb-overlay.is-visible {
                opacity: 1; transform: translateY(0);
                transition: opacity 240ms var(--hb-ease), transform 280ms var(--hb-ease);
            }

            body.tilo-theme-day #thb-overlay {
                --hb-bg: #f4f3f7; --hb-header: #fff; --hb-nav: #fff; --hb-card: #fff; --hb-card-done: #edecef;
                --hb-strip-off: #dcd9e3; --hb-chk-done-bg: #9b97a6; --hb-chk-done-fg: #fff;
                --hb-text: #221f2a; --hb-text-done: #7c7887; --hb-muted: #656072;
                --hb-divider: #e4e1eb; --hb-field: #f2f1f6; --hb-field-border: #cbc6d8;
            }
            #thb-overlay *, #thb-overlay *::before, #thb-overlay *::after { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
            #thb-overlay button, #thb-overlay input, #thb-overlay textarea, #thb-overlay select { font-family: inherit; }

            /* انیمیشن‌های ظریف مطابق Corporate-Calm */
            @keyframes thbSuccessPulse {
                0% { transform: scale(1); }
                45% { transform: scale(1.02); }
                100% { transform: scale(1); }
            }
            @keyframes thbCheckSettle {
                0% { transform: scale(0.88); }
                60% { transform: scale(1.05); }
                100% { transform: scale(1); }
            }
            @keyframes thbShake {
                0%, 100% { transform: translateX(0); }
                22% { transform: translateX(-8px); }
                48% { transform: translateX(8px); }
                72% { transform: translateX(-5px); }
                90% { transform: translateX(4px); }
            }
            @keyframes thbSwapRight {
                from { opacity: 0; transform: translateX(12px); }
                to { opacity: 1; transform: translateX(0); }
            }
            @keyframes thbSwapLeft {
                from { opacity: 0; transform: translateX(-12px); }
                to { opacity: 1; transform: translateX(0); }
            }
            @keyframes thbCardIn {
                from { opacity: 0; transform: translateY(10px); }
                to { opacity: 1; transform: translateY(0); }
            }
            .thb-pop { animation: thbCheckSettle 240ms var(--hb-ease); }
            .thb-pulse-card { animation: thbSuccessPulse 260ms var(--hb-ease); }
            .thb-shake { animation: thbShake 320ms var(--hb-ease); border-color: var(--hb-danger) !important; }
            .thb-swap-r { animation: thbSwapRight 220ms var(--hb-ease) both; }
            .thb-swap-l { animation: thbSwapLeft 220ms var(--hb-ease) both; }

            .thb-header { background: var(--hb-header); padding: calc(10px + env(safe-area-inset-top, 0px)) 14px 8px; display: flex; flex-direction: column; flex-shrink: 0; border-bottom: 1px solid var(--hb-divider); }
            .thb-header-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; max-width: 720px; width: 100%; margin: 0 auto; min-height: 40px; }
            .thb-h-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
            .thb-h-right { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }
            .thb-title { margin: 0; font-size: 17px; font-weight: 800; color: var(--hb-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .thb-subtitle { margin: 1px 0 0; font-size: 11px; color: var(--hb-muted); }
            .thb-icon-btn { width: 40px; height: 40px; border-radius: 10px; border: none; background: transparent; color: var(--hb-text); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; touch-action: manipulation; transition: background-color 140ms, transform 120ms var(--hb-ease), opacity 140ms; }
            .thb-icon-btn:active { background: var(--hb-card); transform: scale(0.97); }
            .thb-icon-btn:disabled { opacity: .28; cursor: default; }
            .thb-icon-btn.is-active { background: rgba(154,79,233,.22); color: var(--hb-purple-hi); }

            /* کشوهای نرم جستجو و فیلتر */
            .thb-slide-panel {
                display: grid; grid-template-rows: 0fr; opacity: 0; max-width: 720px; width: 100%; margin: 0 auto;
                transition: grid-template-rows 220ms var(--hb-ease), opacity 180ms ease;
            }
            .thb-slide-panel.is-open { grid-template-rows: 1fr; opacity: 1; }
            .thb-slide-inner { overflow: hidden; }
            .thb-search-pad { padding-top: 8px; position: relative; }
            .thb-search-in { width: 100%; min-height: 40px; padding: 8px 12px 8px 38px; border-radius: 10px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-text); font-size: 15px; outline: none; transition: border-color 150ms; }
            .thb-search-in:focus { border-color: var(--hb-purple); }
            .thb-search-clear { position: absolute; left: 6px; top: 13px; width: 30px; height: 30px; border: none; border-radius: 8px; background: transparent; color: var(--hb-muted); font-size: 17px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
            .thb-filter-row { display: flex; gap: 6px; overflow-x: auto; padding: 8px 0 2px; scrollbar-width: none; }
            .thb-filter-row::-webkit-scrollbar { display: none; }
            .thb-fchip { flex: 0 0 auto; min-height: 32px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--hb-field-border); background: var(--hb-card); color: var(--hb-muted); font-size: 11.5px; font-weight: 700; cursor: pointer; white-space: nowrap; transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease, transform 110ms var(--hb-ease); }
            .thb-fchip:active { transform: scale(0.97); }
            .thb-fchip.active { background: var(--hb-purple); border-color: var(--hb-purple); color: #fff; }

            /* بدنه اسکرول‌پذیر */
            .thb-body { flex: 1 1 0; min-height: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 10px 12px 44px; scrollbar-gutter: stable; }
            .thb-container { max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 9px; will-change: transform, opacity; }

            /* غلاف جمع‌شونده کارت (حذف و فیلتر بدون پرش ناگهانی) */
            .thb-card-slot {
                display: grid; grid-template-rows: 1fr; opacity: 1;
                transition: grid-template-rows 220ms var(--hb-ease), opacity 180ms ease, margin 220ms var(--hb-ease);
            }
            .thb-card-slot.is-leaving { grid-template-rows: 0fr; opacity: 0; margin-top: -9px; pointer-events: none; }
            .thb-card-slot-in { overflow: hidden; min-height: 0; }

            .thb-card {
                display: flex; align-items: stretch; min-height: 68px; border-radius: 9px;
                background: var(--hb-card); overflow: hidden; box-shadow: 0 1px 2px rgba(0,0,0,.18);
                transition: background-color 220ms ease, border-radius 180ms ease, opacity 200ms ease;
            }
            body.tilo-theme-day .thb-card { box-shadow: 0 1px 3px rgba(32,24,48,.07); border: 1px solid var(--hb-divider); }
            .thb-card.is-gray { background: var(--hb-card-done); }
            .thb-card.is-gray .thb-item-title { color: var(--hb-text-done); }
            .thb-card.is-gray.is-strike .thb-item-title { text-decoration: line-through; text-decoration-color: rgba(142,138,152,.55); }

            .thb-hab-btn { width: 48px; min-height: 68px; border: none; background: var(--hb-strip-off); color: rgba(255,255,255,.36); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; padding: 0; transition: background-color 220ms ease, color 200ms ease, filter 120ms; touch-action: manipulation; }
            body.tilo-theme-day .thb-hab-btn.is-off { color: rgba(80,74,96,.4); }
            .thb-hab-btn.is-off { cursor: default; }
            .thb-hab-btn:not(.is-off):active { filter: brightness(.92); }
            .thb-hab-ring { width: 28px; height: 28px; border-radius: 50%; border: 1.5px solid currentColor; display: inline-flex; align-items: center; justify-content: center; transition: transform 140ms var(--hb-ease), background-color 180ms ease; }
            .thb-hab-btn.is-on .thb-hab-ring { border: none; background: rgba(255,255,255,.24); color: inherit; }

            .thb-chk-strip { width: 50px; min-height: 68px; border: none; background: var(--strip-color, #4fc3f7); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; padding: 0; transition: background-color 220ms ease, filter 120ms; touch-action: manipulation; }
            .thb-chk-strip:active { filter: brightness(.92); }
            .thb-card.is-gray .thb-chk-strip { background: var(--hb-strip-off) !important; }
            .thb-chk-square { width: 25px; height: 25px; border-radius: 5px; background: rgba(255,255,255,.28); color: transparent; display: inline-flex; align-items: center; justify-content: center; transition: background-color 200ms ease, color 180ms ease; }
            .thb-card.is-gray .thb-chk-square { background: var(--hb-chk-done-bg); color: var(--hb-chk-done-fg); }

            .thb-card-main { flex: 1; min-width: 0; padding: 12px 13px 10px; display: flex; flex-direction: column; justify-content: space-between; gap: 6px; text-align: right; cursor: pointer; outline: none; transition: background-color 140ms; }
            .thb-card-main:active { background: rgba(255,255,255,.03); }
            .thb-item-title { display: block; font-size: 14.5px; font-weight: 600; line-height: 1.48; color: var(--hb-text); overflow-wrap: anywhere; transition: color 200ms ease; }
            .thb-item-note { display: block; margin-top: 2px; font-size: 12px; line-height: 1.45; color: var(--hb-muted); }
            .thb-card-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 2px; }
            .thb-foot-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; font-size: 11px; color: var(--hb-muted); }
            .thb-tag-pill { display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 5px; background: rgba(255,255,255,.06); color: var(--hb-muted); font-size: 10.5px; font-weight: 600; border: none; transition: background-color 140ms; }
            body.tilo-theme-day .thb-tag-pill { background: #f0edf6; }
            button.thb-tag-pill { cursor: pointer; touch-action: manipulation; }
            button.thb-tag-pill:active { background: rgba(154,79,233,.22); color: var(--hb-text); }
            .thb-counter { display: inline-flex; align-items: center; gap: 3px; font-size: 11.5px; font-weight: 700; color: var(--hb-muted); font-variant-numeric: tabular-nums; direction: ltr; margin-right: auto; }
            .thb-mini-undo { border: 1px solid var(--hb-field-border); background: transparent; color: var(--hb-muted); border-radius: 6px; padding: 2px 8px; font-size: 10.5px; font-weight: 700; display: inline-flex; align-items: center; gap: 3px; cursor: pointer; touch-action: manipulation; transition: background-color 140ms, color 140ms; }
            .thb-mini-undo:active { background: var(--hb-strip-off); color: var(--hb-text); }

            /* زیرلیست بازشونده نرم */
            .thb-ck-collapse { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 220ms var(--hb-ease), opacity 180ms ease; }
            .thb-ck-collapse.is-open { grid-template-rows: 1fr; opacity: 1; }
            .thb-ck-collapse-in { overflow: hidden; }
            .thb-ck-preview { display: flex; flex-direction: column; gap: 4px; padding: 8px 13px 10px; border-top: 1px solid var(--hb-divider); background: rgba(0,0,0,.14); border-radius: 0 0 9px 9px; }
            body.tilo-theme-day .thb-ck-preview { background: #f7f5fb; }
            .thb-ck-row { display: flex; align-items: center; gap: 8px; border: none; background: transparent; color: var(--hb-text); text-align: right; padding: 5px 0; font-size: 12.5px; cursor: pointer; transition: color 180ms ease; }
            .thb-ck-row.done { color: var(--hb-text-done); text-decoration: line-through; }
            .thb-ck-dot { width: 17px; height: 17px; border-radius: 4px; border: 1.5px solid var(--hb-muted); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; transition: background-color 160ms ease, border-color 160ms ease; }
            .thb-ck-row.done .thb-ck-dot { background: var(--hb-chk-done-bg); border-color: var(--hb-chk-done-bg); color: var(--hb-chk-done-fg); }

            .thb-section-toggle { width: 100%; min-height: 40px; padding: 6px 12px; border-radius: 9px; border: 1px dashed var(--hb-field-border); background: transparent; color: var(--hb-muted); font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: space-between; cursor: pointer; margin-top: 4px; }
            .thb-empty { text-align: center; padding: 36px 18px; border-radius: 12px; background: var(--hb-card); color: var(--hb-muted); display: flex; flex-direction: column; align-items: center; gap: 8px; margin-top: 10px; animation: thbCardIn 220ms var(--hb-ease) both; }
            .thb-empty strong { font-size: 14.5px; color: var(--hb-text); }
            .thb-empty p { margin: 0; font-size: 12.5px; line-height: 1.6; max-width: 290px; }

            /* نوار پایین و دکمه لوزی بنفش پایدار */
            .thb-bottom-nav { position: relative; background: var(--hb-nav); border-top: 1px solid var(--hb-divider); padding: 6px 6px calc(6px + env(safe-area-inset-bottom, 0px)); display: grid; grid-template-columns: 1fr 1fr 68px 1fr 1fr; align-items: center; flex-shrink: 0; }
            .thb-nav-item { min-height: 50px; border: none; background: transparent; color: var(--hb-muted); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font-size: 11px; font-weight: 700; cursor: pointer; position: relative; touch-action: manipulation; transition: color 180ms ease, transform 120ms var(--hb-ease); }
            .thb-nav-item:active { transform: scale(0.95); }
            .thb-nav-item.active { color: #fff; }
            body.tilo-theme-day .thb-nav-item.active { color: var(--hb-purple); }
            .thb-nav-item::after { content: ''; position: absolute; bottom: 2px; width: 16px; height: 2.5px; border-radius: 99px; background: var(--hb-purple); transform: scaleX(0); opacity: 0; transition: transform 200ms var(--hb-ease), opacity 160ms ease; }
            .thb-nav-item.active::after { transform: scaleX(1); opacity: 1; }
            .thb-nav-badge { position: absolute; top: 4px; left: calc(50% - 22px); min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px; background: var(--hb-purple); color: #fff; font-size: 10px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; font-variant-numeric: tabular-nums; transition: transform 180ms var(--hb-ease), opacity 160ms ease; }
            .thb-nav-badge.is-zero { transform: scale(0); opacity: 0; pointer-events: none; }
            .thb-diamond-slot { display: flex; align-items: center; justify-content: center; position: relative; height: 50px; }
            .thb-diamond-fab { position: absolute; top: -22px; width: 50px; height: 50px; border-radius: 12px; border: none; background: var(--hb-purple); color: #fff; transform: rotate(45deg); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 6px 18px rgba(154,79,233,.45); touch-action: manipulation; transition: transform 140ms var(--hb-ease), background-color 140ms; }
            .thb-diamond-fab:active { transform: rotate(45deg) scale(0.95); background: var(--hb-purple-hi); }
            .thb-diamond-fab > svg { transform: rotate(-45deg); width: 24px; height: 24px; }

            /* Bottom Sheet پایدار با انتقال نرم (هرگز در حین ویرایش بازساخته نمی‌شود) */
            .thb-sheet-backdrop {
                position: fixed; inset: 0; z-index: 2147483180; background: rgba(10,8,16,.72);
                display: flex; align-items: flex-end; justify-content: center;
                opacity: 0; pointer-events: none; visibility: hidden;
                transition: opacity 195ms var(--hb-ease-exit), visibility 195ms ease;
            }
            .thb-sheet-backdrop.is-open { opacity: 1; pointer-events: auto; visibility: visible; transition: opacity 220ms var(--hb-ease), visibility 220ms ease; }
            @media (min-width: 640px) { .thb-sheet-backdrop { align-items: center; padding: 16px; } }
            .thb-sheet {
                width: 100%; max-width: 500px; max-height: 92dvh; background: var(--hb-card);
                border: 1px solid var(--hb-field-border); border-radius: 20px 20px 0 0;
                display: flex; flex-direction: column; overflow: hidden;
                transform: translateY(100%);
                transition: transform 200ms var(--hb-ease-exit);
                will-change: transform;
            }
            .thb-sheet-backdrop.is-open .thb-sheet { transform: translateY(0); transition: transform 290ms var(--hb-ease); }
            .thb-sheet.is-dragging { transition: none !important; }
            @media (min-width: 640px) {
                .thb-sheet { border-radius: 18px; transform: translateY(16px) scale(0.96); transition: transform 195ms var(--hb-ease-exit); }
                .thb-sheet-backdrop.is-open .thb-sheet { transform: translateY(0) scale(1); transition: transform 280ms var(--hb-ease); }
            }
            .thb-sheet-accent { height: 3px; width: 100%; background: #4fc3f7; transition: background-color 180ms ease; flex-shrink: 0; }
            .thb-sheet-drag-zone { cursor: grab; touch-action: none; padding-top: 8px; }
            .thb-sheet-handle { width: 38px; height: 4px; border-radius: 99px; background: var(--hb-field-border); margin: 0 auto 2px; }
            .thb-sheet-head { display: flex; align-items: center; justify-content: space-between; padding: 6px 16px 10px; border-bottom: 1px solid var(--hb-divider); flex-shrink: 0; }
            .thb-sheet-body { flex: 1 1 auto; overflow-y: auto; overscroll-behavior: contain; padding: 14px 16px 18px; display: flex; flex-direction: column; gap: 13px; }
            .thb-sheet-foot { padding: 10px 16px calc(10px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--hb-divider); background: var(--hb-card); display: flex; gap: 8px; flex-shrink: 0; }
            .thb-dyn-block { display: flex; flex-direction: column; gap: 13px; transition: opacity 150ms ease; }
            .thb-dyn-block.is-swapping { opacity: 0; }

            .thb-label { display: block; font-size: 12px; font-weight: 700; color: var(--hb-muted); margin-bottom: 6px; }
            .thb-input, .thb-textarea { width: 100%; min-height: 44px; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-text); font-size: 16px; outline: none; transition: border-color 150ms ease; }
            .thb-textarea { min-height: 70px; resize: vertical; line-height: 1.6; }
            .thb-input:focus, .thb-textarea:focus { border-color: var(--hb-purple); }
            .thb-seg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; padding: 4px; border-radius: 10px; background: var(--hb-field); border: 1px solid var(--hb-divider); }
            .thb-seg.cols4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
            .thb-seg-btn { min-height: 36px; border: none; border-radius: 7px; background: transparent; color: var(--hb-muted); font-size: 12px; font-weight: 700; cursor: pointer; touch-action: manipulation; transition: background-color 160ms var(--hb-ease), color 140ms ease, transform 100ms; }
            .thb-seg-btn:active { transform: scale(0.97); }
            .thb-seg-btn.active { background: var(--hb-purple); color: #fff; }
            .thb-color-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
            .thb-c-dot { width: 30px; height: 30px; border-radius: 8px; border: 2px solid transparent; cursor: pointer; padding: 0; transition: transform 150ms var(--hb-ease), box-shadow 150ms ease, border-color 150ms ease; touch-action: manipulation; }
            .thb-c-dot:active { transform: scale(0.92); }
            .thb-c-dot.active { border-color: var(--hb-text); transform: scale(1.08); box-shadow: 0 0 0 2px var(--hb-card), 0 0 0 4px var(--hb-purple); }
            .thb-c-custom { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 4px; border-radius: 8px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-text); font-size: 11.5px; font-weight: 700; cursor: pointer; }
            .thb-c-custom input { width: 24px; height: 24px; border: none; background: transparent; padding: 0; cursor: pointer; }
            .thb-days-row { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
            .thb-day-btn { min-height: 40px; border-radius: 9px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-muted); font-size: 12px; font-weight: 800; cursor: pointer; touch-action: manipulation; transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease, transform 100ms; }
            .thb-day-btn:active { transform: scale(0.95); }
            .thb-day-btn.active { background: var(--hb-purple); border-color: var(--hb-purple); color: #fff; }
            .thb-ck-edit-list { display: flex; flex-direction: column; gap: 6px; }
            .thb-ck-edit-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 10px; border-radius: 8px; background: var(--hb-field); font-size: 12.5px; animation: thbCardIn 180ms var(--hb-ease) both; }
            .thb-primary-btn { flex: 1; min-height: 46px; border-radius: 11px; border: none; background: var(--hb-purple); color: #fff; font-size: 14px; font-weight: 800; cursor: pointer; touch-action: manipulation; transition: transform 120ms var(--hb-ease), background-color 150ms ease; }
            .thb-primary-btn:active { transform: scale(0.97); background: var(--hb-purple-hi); }
            .thb-danger-btn { min-height: 46px; padding: 0 14px; border-radius: 11px; border: 1px solid var(--hb-danger); background: var(--hb-danger-soft); color: var(--hb-danger); font-size: 13px; font-weight: 800; display: inline-flex; align-items: center; gap: 5px; cursor: pointer; touch-action: manipulation; }
            .thb-ghost-btn { min-height: 34px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-text); font-size: 11.5px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px; cursor: pointer; touch-action: manipulation; }
            .thb-ghost-btn:disabled { opacity: .35; cursor: default; }

            /* توست با ورود و خروج نرم */
            html body > #thb-toast {
                position: fixed !important; bottom: calc(78px + env(safe-area-inset-bottom, 0px));
                left: 50%; z-index: 2147483640 !important;
                background: #2f2b3a; color: #f4f2f9; border: 1px solid #4a435c;
                padding: 8px 10px 8px 12px; border-radius: 12px; font-family: Vazirmatn, Tahoma, sans-serif;
                font-size: 12.5px; font-weight: 700; display: flex !important; align-items: center;
                justify-content: space-between; gap: 10px; box-shadow: 0 8px 24px rgba(0,0,0,.44);
                max-width: min(92vw, 420px); direction: rtl;
                opacity: 0; transform: translate(-50%, 12px); pointer-events: none;
                transition: opacity 180ms var(--hb-ease-exit), transform 200ms var(--hb-ease-exit);
            }
            html body > #thb-toast.is-show {
                opacity: 1; transform: translate(-50%, 0); pointer-events: auto;
                transition: opacity 220ms var(--hb-ease), transform 240ms var(--hb-ease);
            }
            .thb-toast-undo { border: none; background: rgba(154,79,233,.28); color: #e4ccff; border-radius: 8px; padding: 5px 10px; font-family: inherit; font-size: 11.5px; font-weight: 800; display: inline-flex; align-items: center; gap: 4px; cursor: pointer; white-space: nowrap; }

            @media (prefers-reduced-motion: reduce) {
                #thb-overlay, #thb-overlay *, #thb-toast, #thb-cal-fab, #thb-cal-strip, #thb-cal-strip * {
                    animation: none !important; transition-duration: 0.01ms !important;
                }
            }
            @media print { #thb-overlay, #thb-toast, #thb-cal-fab, #thb-cal-strip { display: none !important; } }
        `;
        document.head.appendChild(style);
    }

    /* ==================== کمکی‌های انیمیشن و به‌روزرسانی درجا ==================== */

    function pulseEl(el, cls = 'thb-pop') {
        if (!el) return;
        el.classList.remove(cls);
        void el.offsetWidth;
        el.classList.add(cls);
    }

    function animateLeaveAndRemove(slotEl, onDone) {
        if (!slotEl) { if (onDone) onDone(); return; }
        slotEl.classList.add('is-leaving');
        const id = slotEl.getAttribute('data-slot-id') || Math.random().toString(36);
        const timer = setTimeout(() => {
            pendingRemoveTimers.delete(id);
            if (slotEl.parentNode) slotEl.remove();
            if (onDone) onDone();
        }, 230);
        pendingRemoveTimers.set(id, timer);
    }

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

    function isHabitGray(h) {
        return Boolean(h.manualGrayToday || (h.targetToday > 0 && h.countToday >= h.targetToday));
    }

    function getHabitCardInnerHtml(h) {
        const gray = isHabitGray(h);
        const hasPos = h.mode === 'positive' || h.mode === 'both';
        const hasNeg = h.mode === 'negative' || h.mode === 'both';
        const iconFg = getContrastIconColor(h.color);
        const net = (h.countTotal || 0) - (h.negTotal || 0);
        const netDisplay = h.mode === 'negative' ? `-${toFaDigits(h.negTotal || 0)}` : (net > 0 ? `+${toFaDigits(net)}` : toFaDigits(net));
        const canRevert = h.manualGrayToday || h.countToday > 0 || h.negToday > 0;
        return `
            <button type="button" class="thb-hab-btn ${hasPos && !gray ? 'is-on' : 'is-off'}" ${hasPos ? `data-act="habit-pos" data-id="${h.id}"` : 'disabled'} style="${hasPos && !gray ? `background:${h.color};color:${iconFg};` : ''}" aria-label="ثبت مثبت"><span class="thb-hab-ring">${ICONS.plus}</span></button>
            <div role="button" tabindex="0" class="thb-card-main" data-act="edit-item" data-type="habits" data-id="${h.id}">
                <div><span class="thb-item-title">${escapeHtml(h.title)}</span>${h.note ? `<span class="thb-item-note">${escapeHtml(h.note)}</span>` : ''}</div>
                <div class="thb-card-foot">
                    <span class="thb-foot-tags">
                        ${h.targetToday > 0 ? `<span class="thb-tag-pill">امروز ${toFaDigits(h.countToday)}/${toFaDigits(h.targetToday)}</span>` : (h.countToday > 0 ? `<span class="thb-tag-pill">امروز ${toFaDigits(h.countToday)}</span>` : '')}
                        ${h.negToday > 0 ? `<span class="thb-tag-pill" style="color:var(--hb-danger);">−${toFaDigits(h.negToday)}</span>` : ''}
                        ${canRevert ? `<button type="button" class="thb-mini-undo" data-act="habit-revert" data-id="${h.id}">برگردان</button>` : ''}
                    </span>
                    <span class="thb-counter">${ICONS.chevrons}<span class="thb-cnt-val">${netDisplay}</span></span>
                </div>
            </div>
            <button type="button" class="thb-hab-btn ${hasNeg && !gray ? 'is-on' : 'is-off'}" ${hasNeg ? `data-act="habit-neg" data-id="${h.id}"` : 'disabled'} style="${hasNeg && !gray ? `background:${h.color};color:${iconFg};` : ''}" aria-label="ثبت لغزش"><span class="thb-hab-ring">${ICONS.minus}</span></button>
        `;
    }

    function renderChecklistInner(type, item) {
        const list = Array.isArray(item.checklist) ? item.checklist : [];
        if (!list.length) return '';
        const isExp = Boolean(uiState.expandedChecklists[item.id]);
        return `<div class="thb-ck-collapse ${isExp ? 'is-open' : ''}" data-ck-wrap="${item.id}"><div class="thb-ck-collapse-in"><div class="thb-ck-preview">${list.map(ck => `<button type="button" class="thb-ck-row ${ck.done ? 'done' : ''}" data-act="toggle-ck" data-type="${type}" data-id="${item.id}" data-ckid="${ck.id}"><span class="thb-ck-dot">${ck.done ? ICONS.check : ''}</span><span>${escapeHtml(ck.text)}</span></button>`).join('')}</div></div></div>`;
    }

    function getDailyCardSlotHtml(d, todayISO) {
        const done = Boolean(d.doneDates[todayISO]);
        const ckTotal = (d.checklist || []).length;
        const ckDone = (d.checklist || []).filter(c => c.done).length;
        const isExp = Boolean(ckTotal && uiState.expandedChecklists[d.id]);
        return `<div class="thb-card-slot" data-slot-id="${d.id}"><div class="thb-card-slot-in"><div class="thb-card-wrap">
            <article class="thb-card ${done ? 'is-gray' : ''}" data-card-id="${d.id}" style="border-radius:${isExp ? '9px 9px 0 0' : '9px'};">
                <button type="button" class="thb-chk-strip" data-act="toggle-daily" data-id="${d.id}" style="--strip-color:${d.color};" aria-label="${done ? 'برگرداندن' : 'تکمیل'}"><span class="thb-chk-square">${done ? ICONS.check : ''}</span></button>
                <div role="button" tabindex="0" class="thb-card-main" data-act="edit-item" data-type="dailies" data-id="${d.id}">
                    <div><span class="thb-item-title">${escapeHtml(d.title)}</span>${d.note ? `<span class="thb-item-note">${escapeHtml(d.note)}</span>` : ''}</div>
                    <div class="thb-card-foot">
                        <span class="thb-foot-tags">
                            <span class="thb-tag-pill">${formatDaysLabel(d.days)}</span>
                            ${ckTotal > 0 ? `<button type="button" class="thb-tag-pill" data-act="toggle-ck-panel" data-id="${d.id}" data-ck-badge="${d.id}">${toFaDigits(ckDone)}/${toFaDigits(ckTotal)} زیرکار</button>` : ''}
                            ${done ? `<button type="button" class="thb-mini-undo" data-act="toggle-daily" data-id="${d.id}">برگردان</button>` : ''}
                        </span>
                        <span class="thb-counter">${ICONS.chevrons}<span class="thb-cnt-val">${toFaDigits(d.streak || 0)}</span></span>
                    </div>
                </div>
            </article>${renderChecklistInner('dailies', d)}
        </div></div></div>`;
    }

    function getTodoCardSlotHtml(t) {
        const p = PRIORITIES[t.priority] || PRIORITIES.medium;
        const ckTotal = (t.checklist || []).length;
        const ckDone = (t.checklist || []).filter(c => c.done).length;
        const isExp = Boolean(ckTotal && uiState.expandedChecklists[t.id]);
        return `<div class="thb-card-slot" data-slot-id="${t.id}"><div class="thb-card-slot-in"><div class="thb-card-wrap">
            <article class="thb-card ${t.done ? 'is-gray is-strike' : ''}" data-card-id="${t.id}" style="border-radius:${isExp ? '9px 9px 0 0' : '9px'};">
                <button type="button" class="thb-chk-strip" data-act="toggle-todo" data-id="${t.id}" style="--strip-color:${t.color};" aria-label="${t.done ? 'برگرداندن' : 'انجام'}"><span class="thb-chk-square">${t.done ? ICONS.check : ''}</span></button>
                <div role="button" tabindex="0" class="thb-card-main" data-act="edit-item" data-type="todos" data-id="${t.id}">
                    <div><span class="thb-item-title">${escapeHtml(t.title)}</span>${t.note ? `<span class="thb-item-note">${escapeHtml(t.note)}</span>` : ''}</div>
                    <div class="thb-card-foot"><span class="thb-foot-tags">
                        <span class="thb-tag-pill">اولویت ${p.label}</span>
                        ${t.dueDate ? `<span class="thb-tag-pill">${escapeHtml(t.dueDate)}</span>` : ''}
                        ${ckTotal > 0 ? `<button type="button" class="thb-tag-pill" data-act="toggle-ck-panel" data-id="${t.id}" data-ck-badge="${t.id}">${toFaDigits(ckDone)}/${toFaDigits(ckTotal)} زیرکار</button>` : ''}
                        ${t.done ? `<button type="button" class="thb-mini-undo" data-act="toggle-todo" data-id="${t.id}">برگردان</button>` : ''}
                    </span></div>
                </div>
            </article>${renderChecklistInner('todos', t)}
        </div></div></div>`;
    }

    function renderHabitsListHtml() {
        let list = uiState.store.habits.filter(matchesSearch);
        const f = uiState.filterHabits;
        if (f === 'positive') list = list.filter(h => h.mode === 'positive');
        else if (f === 'both') list = list.filter(h => h.mode === 'both');
        else if (f === 'negative') list = list.filter(h => h.mode === 'negative');
        else if (f === 'done') list = list.filter(isHabitGray);
        if (!list.length) return `<div class="thb-empty"><strong>عادتی در این نما پیدا نشد</strong><p>با دکمه لوزی بنفش (+) پایین، عادت مثبت، منفی یا دوطرفه بساز.</p></div>`;
        return list.map(h => `<div class="thb-card-slot" data-slot-id="${h.id}"><div class="thb-card-slot-in"><article class="thb-card ${isHabitGray(h) ? 'is-gray' : ''}" data-card-id="${h.id}">${getHabitCardInnerHtml(h)}</article></div></div>`).join('');
    }

    function renderDailiesListHtml(todayISO) {
        const todayIdx = getTehranDayIndex(todayISO);
        if (!uiState.store.dailies.length) return `<div class="thb-empty"><strong>کار روزانه‌ای تعریف نشده</strong><p>کارهای تکراری را با دکمه لوزی بنفش (+) بساز.</p></div>`;
        const all = uiState.store.dailies.filter(matchesSearch);
        const f = uiState.filterDailies;
        let list = all;
        if (f === 'due') list = all.filter(d => d.days.includes(todayIdx));
        else if (f === 'left') list = all.filter(d => d.days.includes(todayIdx) && !d.doneDates[todayISO]);
        else if (f === 'done') list = all.filter(d => Boolean(d.doneDates[todayISO]));
        if (!list.length) return `<div class="thb-empty"><strong>موردی برای نمایش نیست</strong><p>فیلتر بالا را تغییر بده یا کار روزانه جدید اضافه کن.</p></div>`;
        return list.map(d => getDailyCardSlotHtml(d, todayISO)).join('');
    }

    function renderTodosListHtml() {
        if (!uiState.store.todos.length) return `<div class="thb-empty"><strong>لیست کارها خالی است</strong><p>کارهای یک‌باره را با دکمه لوزی بنفش (+) ثبت کن تا بعد از انجام، خاکستری شوند.</p></div>`;
        const all = uiState.store.todos.filter(matchesSearch);
        const f = uiState.filterTodos;
        let list = all;
        if (f === 'active') list = all.filter(t => !t.done);
        else if (f === 'done') list = all.filter(t => t.done);
        else if (f === 'high') list = all.filter(t => !t.done && t.priority === 'high');
        list = list.slice().sort((a, b) => (a.done !== b.done ? (a.done ? 1 : -1) : ((PRIORITIES[a.priority]?.rank ?? 1) - (PRIORITIES[b.priority]?.rank ?? 1) || (b.createdAt - a.createdAt))));

        const doneCount = uiState.store.todos.filter(t => t.done).length;
        const html = list.length ? list.map(getTodoCardSlotHtml).join('') : `<div class="thb-empty"><strong>موردی برای نمایش نیست</strong><p>می‌توانی فیلتر بالا را تغییر دهی.</p></div>`;
        return html + (f === 'done' && doneCount > 0 ? `<button type="button" class="thb-section-toggle" data-act="clear-done-todos" style="color:var(--hb-danger);border-color:var(--hb-danger);"><span>پاک کردن همه انجام‌شده‌ها (${toFaDigits(doneCount)})</span>${ICONS.trash}</button>` : '');
    }

    /* ==================== اسکلت پایدار Overlay (بدون تخریب DOM در حین کار) ==================== */

    function ensureOverlay() {
        let overlay = document.getElementById('thb-overlay');
        if (overlay) return overlay;

        overlay = document.createElement('section');
        overlay.id = 'thb-overlay';
        overlay.setAttribute('aria-label', 'عادت‌ها و روزانه‌های tilo');
        overlay.innerHTML = `
            <header class="thb-header">
                <div class="thb-header-row">
                    <div class="thb-h-left">
                        <button type="button" class="thb-icon-btn" data-act="close" aria-label="بستن">${ICONS.close}</button>
                        <div>
                            <h2 class="thb-title" id="thb-hdr-title">کارهای روزانه</h2>
                            <p class="thb-subtitle" id="thb-hdr-sub"></p>
                        </div>
                    </div>
                    <div class="thb-h-right">
                        <button type="button" class="thb-icon-btn" id="thb-undo-btn" data-act="undo" disabled title="برگرداندن" aria-label="برگرداندن">${ICONS.undo}</button>
                        <button type="button" class="thb-icon-btn" id="thb-search-btn" data-act="toggle-search" aria-label="جستجو">${ICONS.search}</button>
                        <button type="button" class="thb-icon-btn" id="thb-filter-btn" data-act="toggle-filter" aria-label="فیلتر">${ICONS.filter}</button>
                    </div>
                </div>
                <div class="thb-slide-panel" id="thb-search-panel"><div class="thb-slide-inner"><div class="thb-search-pad">
                    <input type="search" id="thb-search-in" class="thb-search-in" placeholder="جستجو در عنوان و یادداشت..." />
                    <button type="button" class="thb-search-clear" id="thb-search-clear" data-act="clear-search" aria-label="پاک کردن" style="display:none;">×</button>
                </div></div></div>
                <div class="thb-slide-panel" id="thb-filter-panel"><div class="thb-slide-inner"><div class="thb-filter-row" id="thb-filter-row"></div></div></div>
            </header>

            <div class="thb-body" id="thb-body"><div class="thb-container" id="thb-list-slot"></div></div>

            <nav class="thb-bottom-nav" aria-label="ناوبری عادت‌ها">
                <button type="button" class="thb-nav-item" data-act="set-tab" data-tab="habits">${ICONS.habitsNav}<span>عادت‌ها</span></button>
                <button type="button" class="thb-nav-item" data-act="set-tab" data-tab="dailies"><span class="thb-nav-badge is-zero" id="thb-badge-dailies">۰</span>${ICONS.dailiesNav}<span>روزانه</span></button>
                <div class="thb-diamond-slot"><button type="button" class="thb-diamond-fab" data-act="open-add" aria-label="افزودن مورد جدید">${ICONS.plus}</button></div>
                <button type="button" class="thb-nav-item" data-act="set-tab" data-tab="todos"><span class="thb-nav-badge is-zero" id="thb-badge-todos">۰</span>${ICONS.todosNav}<span>کارها</span></button>
                <button type="button" class="thb-nav-item" data-act="go-calendar">${ICONS.calNav}<span>تقویم</span></button>
            </nav>

            <div class="thb-sheet-backdrop" id="thb-sheet-backdrop" aria-hidden="true">
                <div class="thb-sheet" id="thb-sheet" role="dialog" aria-label="افزودن یا ویرایش">
                    <div class="thb-sheet-accent" id="thb-sheet-accent"></div>
                    <div class="thb-sheet-drag-zone" id="thb-sheet-drag"><div class="thb-sheet-handle"></div></div>
                    <div class="thb-sheet-head">
                        <strong id="thb-sheet-title" style="font-size:15px;">افزودن</strong>
                        <button type="button" class="thb-icon-btn" data-act="close-sheet" aria-label="بستن">${ICONS.close}</button>
                    </div>
                    <div class="thb-sheet-body" id="thb-sheet-body">
                        <div id="thb-f-type-slot">
                            <span class="thb-label">نوع آیتم</span>
                            <div class="thb-seg">
                                <button type="button" class="thb-seg-btn" data-act="set-form-type" data-val="habits">عادت</button>
                                <button type="button" class="thb-seg-btn" data-act="set-form-type" data-val="dailies">روزانه</button>
                                <button type="button" class="thb-seg-btn" data-act="set-form-type" data-val="todos">کار</button>
                            </div>
                        </div>
                        <div>
                            <label class="thb-label" for="thb-f-title">عنوان</label>
                            <input type="text" id="thb-f-title" class="thb-input" />
                        </div>
                        <div>
                            <span class="thb-label">رنگ کارت (بعد از انجام خاکستری می‌شود)</span>
                            <div class="thb-color-row">
                                <span id="thb-preset-dots" style="display:contents;"></span>
                                <span id="thb-custom-dots" style="display:contents;"></span>
                                <label class="thb-c-custom"><input type="color" id="thb-f-color-in" /><span>دلخواه</span></label>
                            </div>
                        </div>
                        <div class="thb-dyn-block" id="thb-f-extra-slot"></div>
                        <div>
                            <span class="thb-label">سختی (اختیاری)</span>
                            <div class="thb-seg cols4" id="thb-diff-seg">${Object.values(DIFFICULTIES).map(df => `<button type="button" class="thb-seg-btn" data-act="set-diff" data-val="${df.id}">${df.label}</button>`).join('')}</div>
                        </div>
                        <div id="thb-f-ck-slot">
                            <span class="thb-label">زیرکارها (چک‌لیست)</span>
                            <div style="display:flex;gap:6px;margin-bottom:7px;">
                                <input type="text" id="thb-f-ck-in" class="thb-input" placeholder="مورد زیرلیست..." style="min-height:40px;" />
                                <button type="button" class="thb-ghost-btn" data-act="add-form-ck" style="min-height:40px;padding:0 12px;">افزودن</button>
                            </div>
                            <div class="thb-ck-edit-list" id="thb-ck-edit-list"></div>
                        </div>
                        <div>
                            <label class="thb-label" for="thb-f-note">یادداشت (اختیاری)</label>
                            <textarea id="thb-f-note" class="thb-textarea" rows="2" placeholder="توضیح کوتاه..."></textarea>
                        </div>
                        <div id="thb-f-edit-actions" style="display:none;gap:6px;flex-wrap:wrap;">
                            <button type="button" class="thb-ghost-btn" id="thb-mv-up" data-act="move-item" data-dir="-1">${ICONS.arrowUp} بالا</button>
                            <button type="button" class="thb-ghost-btn" id="thb-mv-down" data-act="move-item" data-dir="1">${ICONS.arrowDown} پایین</button>
                            <button type="button" class="thb-ghost-btn" id="thb-reset-hab" data-act="reset-habit-today">${ICONS.reset} صفر کردن امروز</button>
                        </div>
                    </div>
                    <div class="thb-sheet-foot">
                        <button type="button" class="thb-primary-btn" id="thb-submit-btn" data-act="submit-form">افزودن</button>
                        <button type="button" class="thb-danger-btn" id="thb-del-btn" data-act="delete-item" style="display:none;">${ICONS.trash} حذف</button>
                    </div>
                </div>
            </div>
        `;
        bindEvents(overlay);
        bindSheetDrag(overlay);
        document.body.appendChild(overlay);
        return overlay;
    }

    function updateHeaderAndNav() {
        const overlay = document.getElementById('thb-overlay');
        if (!overlay) return;
        const todayISO = getTehranTodayISO();
        const todayIdx = getTehranDayIndex(todayISO);
        const dailiesLeft = uiState.store.dailies.filter(d => d.days.includes(todayIdx) && !d.doneDates[todayISO]).length;
        const todosLeft = uiState.store.todos.filter(t => !t.done).length;

        const titleEl = overlay.querySelector('#thb-hdr-title');
        const subEl = overlay.querySelector('#thb-hdr-sub');
        if (titleEl) titleEl.textContent = uiState.activeTab === 'habits' ? 'عادت‌ها' : (uiState.activeTab === 'dailies' ? 'کارهای روزانه' : 'لیست کارها');
        if (subEl) subEl.textContent = getTehranHeaderDate(todayISO);

        const undoBtn = overlay.querySelector('#thb-undo-btn');
        if (undoBtn) undoBtn.disabled = !undoStack.length;

        const searchBtn = overlay.querySelector('#thb-search-btn');
        const filterBtn = overlay.querySelector('#thb-filter-btn');
        if (searchBtn) searchBtn.classList.toggle('is-active', uiState.searchOpen);
        if (filterBtn) filterBtn.classList.toggle('is-active', uiState.filterOpen);

        const searchPanel = overlay.querySelector('#thb-search-panel');
        const filterPanel = overlay.querySelector('#thb-filter-panel');
        if (searchPanel) searchPanel.classList.toggle('is-open', uiState.searchOpen);
        if (filterPanel) filterPanel.classList.toggle('is-open', uiState.filterOpen);

        const sClear = overlay.querySelector('#thb-search-clear');
        if (sClear) sClear.style.display = uiState.searchQuery ? 'inline-flex' : 'none';

        overlay.querySelectorAll('.thb-nav-item[data-tab]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-tab') === uiState.activeTab);
        });

        const bd = overlay.querySelector('#thb-badge-dailies');
        const bt = overlay.querySelector('#thb-badge-todos');
        if (bd) { bd.textContent = toFaDigits(dailiesLeft); bd.classList.toggle('is-zero', dailiesLeft === 0); }
        if (bt) { bt.textContent = toFaDigits(todosLeft); bt.classList.toggle('is-zero', todosLeft === 0); }

        updateFilterRow();
    }

    function updateFilterRow() {
        const row = document.getElementById('thb-filter-row');
        if (!row) return;
        let chips = [], cur = '', act = '';
        if (uiState.activeTab === 'habits') { cur = uiState.filterHabits; act = 'set-filter-habits'; chips = [['all', 'همه'], ['positive', 'فقط مثبت'], ['both', 'مثبت و منفی'], ['negative', 'فقط منفی'], ['done', 'تکمیل‌شده']]; }
        else if (uiState.activeTab === 'dailies') { cur = uiState.filterDailies; act = 'set-filter-dailies'; chips = [['due', 'امروز'], ['left', 'باقی‌مانده'], ['done', 'انجام‌شده'], ['all', 'همه روزانه‌ها']]; }
        else { cur = uiState.filterTodos; act = 'set-filter-todos'; chips = [['active', 'فعال'], ['high', 'اولویت زیاد'], ['done', 'انجام‌شده'], ['all', 'همه']]; }

        const sig = `${uiState.activeTab}:${cur}`;
        if (row.dataset.sig === sig) return;
        row.dataset.sig = sig;
        row.innerHTML = chips.map(([id, lbl]) => `<button type="button" class="thb-fchip ${cur === id ? 'active' : ''}" data-act="${act}" data-val="${id}">${lbl}</button>`).join('');
    }

    function renderActiveList({ animate = false, preserveScroll = true, dir = 1 } = {}) {
        const slot = document.getElementById('thb-list-slot');
        const body = document.getElementById('thb-body');
        if (!slot || !body) return;

        const savedScroll = preserveScroll ? body.scrollTop : (uiState.scrollByTab[uiState.activeTab] || 0);
        const todayISO = getTehranTodayISO();
        slot.innerHTML = uiState.activeTab === 'habits'
            ? renderHabitsListHtml()
            : (uiState.activeTab === 'dailies' ? renderDailiesListHtml(todayISO) : renderTodosListHtml());

        if (animate) {
            slot.classList.remove('thb-swap-r', 'thb-swap-l');
            void slot.offsetWidth;
            slot.classList.add(dir >= 0 ? 'thb-swap-l' : 'thb-swap-r');
        }
        body.scrollTop = savedScroll;
    }

    /* ==================== کنترل بدون پرش Bottom Sheet (آپدیت موضعی) ==================== */

    function updateSheetColorDots() {
        const safe = normalizeHex6(uiState.form.color, '#4fc3f7');
        const accent = document.getElementById('thb-sheet-accent');
        const cIn = document.getElementById('thb-f-color-in');
        if (accent) accent.style.backgroundColor = safe;
        if (cIn && cIn.value.toLowerCase() !== safe) cIn.value = safe;
        document.querySelectorAll('#thb-sheet .thb-c-dot').forEach(dot => {
            dot.classList.toggle('active', dot.getAttribute('data-color').toLowerCase() === safe);
        });
    }

    function renderSheetColorDots() {
        const pSlot = document.getElementById('thb-preset-dots');
        const cSlot = document.getElementById('thb-custom-dots');
        if (pSlot) pSlot.innerHTML = HABITICA_COLORS.map(c => `<button type="button" class="thb-c-dot" style="background:${c.hex};" data-act="pick-color" data-color="${c.hex}" title="${c.name}" aria-label="${c.name}"></button>`).join('');
        if (cSlot) cSlot.innerHTML = uiState.customColors.map(hex => `<button type="button" class="thb-c-dot" style="background:${hex};" data-act="pick-color" data-color="${hex}" title="رنگ سفارشی" aria-label="رنگ سفارشی"></button>`).join('');
        updateSheetColorDots();
    }

    function renderSheetExtraFields() {
        const extra = document.getElementById('thb-f-extra-slot');
        const ckSlot = document.getElementById('thb-f-ck-slot');
        const titleEl = document.getElementById('thb-sheet-title');
        const titleIn = document.getElementById('thb-f-title');
        const resetBtn = document.getElementById('thb-reset-hab');
        if (!extra) return;

        const isEdit = Boolean(uiState.editingId);
        const type = uiState.editingType;
        const f = uiState.form;
        const typeLabel = type === 'habits' ? 'عادت' : (type === 'dailies' ? 'کار روزانه' : 'کار');
        if (titleEl) titleEl.textContent = isEdit ? `ویرایش ${typeLabel}` : `افزودن ${typeLabel}`;
        if (titleIn) titleIn.placeholder = type === 'habits' ? 'مثلاً: مطالعه کتاب' : (type === 'dailies' ? 'مثلاً: تمام کردن پارت‌های امروز' : 'مثلاً: خرید جزوه');
        if (resetBtn) resetBtn.style.display = (isEdit && type === 'habits') ? 'inline-flex' : 'none';

        if (type === 'habits') {
            extra.innerHTML = `
                <div><span class="thb-label">نوع عادت</span><div class="thb-seg" id="thb-mode-seg">
                    <button type="button" class="thb-seg-btn ${f.mode === 'positive' ? 'active' : ''}" data-act="set-mode" data-val="positive">فقط +</button>
                    <button type="button" class="thb-seg-btn ${f.mode === 'both' ? 'active' : ''}" data-act="set-mode" data-val="both">+ و −</button>
                    <button type="button" class="thb-seg-btn ${f.mode === 'negative' ? 'active' : ''}" data-act="set-mode" data-val="negative">فقط − (ترک)</button>
                </div></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                    <div><label class="thb-label" for="thb-f-target">هدف روزانه (۰ = نامحدود)</label><input type="number" id="thb-f-target" class="thb-input" min="0" max="99" value="${f.targetToday}" /></div>
                    <div style="display:flex;align-items:flex-end;padding-bottom:10px;"><label style="display:inline-flex;align-items:center;gap:7px;font-size:12px;font-weight:700;cursor:pointer;"><input type="checkbox" id="thb-f-manual-gray" ${f.manualGrayToday ? 'checked' : ''} /><span>امروز خاکستری شود</span></label></div>
                </div>`;
        } else if (type === 'dailies') {
            extra.innerHTML = `<div>
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;gap:6px;">
                    <span class="thb-label" style="margin:0;">روزهای تکرار</span>
                    <div style="display:flex;gap:5px;"><button type="button" class="thb-ghost-btn" data-act="preset-days" data-preset="all">هر روز</button><button type="button" class="thb-ghost-btn" data-act="preset-days" data-preset="work">ش تا چ</button></div>
                </div>
                <div class="thb-days-row" id="thb-days-row">${WEEKDAYS_SHORT.map((lbl, idx) => `<button type="button" class="thb-day-btn ${f.days.includes(idx) ? 'active' : ''}" data-act="toggle-day" data-day="${idx}" title="${WEEKDAYS_FULL[idx]}">${lbl}</button>`).join('')}</div>
            </div>`;
        } else {
            extra.innerHTML = `
                <div><span class="thb-label">اولویت</span><div class="thb-seg" id="thb-prio-seg">
                    <button type="button" class="thb-seg-btn ${f.priority === 'low' ? 'active' : ''}" data-act="set-prio" data-val="low">کم</button>
                    <button type="button" class="thb-seg-btn ${f.priority === 'medium' ? 'active' : ''}" data-act="set-prio" data-val="medium">متوسط</button>
                    <button type="button" class="thb-seg-btn ${f.priority === 'high' ? 'active' : ''}" data-act="set-prio" data-val="high">زیاد</button>
                </div></div>
                <div><label class="thb-label" for="thb-f-due">تاریخ انجام (اختیاری)</label><input type="date" id="thb-f-due" class="thb-input" value="${escapeHtml(f.dueDate)}" dir="ltr" /></div>`;
        }

        if (ckSlot) ckSlot.style.display = (type === 'dailies' || type === 'todos') ? 'block' : 'none';
        renderSheetChecklistList();
    }

    function renderSheetChecklistList() {
        const listEl = document.getElementById('thb-ck-edit-list');
        if (!listEl) return;
        listEl.innerHTML = uiState.form.checklist.map((ck, idx) => `<div class="thb-ck-edit-item" data-ck-idx="${idx}"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(ck.text)}</span><button type="button" class="thb-ghost-btn" data-act="del-form-ck" data-idx="${idx}" style="min-height:28px;color:var(--hb-danger);">×</button></div>`).join('');
    }

    function syncSheetMoveButtons() {
        const arr = uiState.store[uiState.editingType] || [];
        const idx = arr.findIndex(x => x.id === uiState.editingId);
        const up = document.getElementById('thb-mv-up');
        const down = document.getElementById('thb-mv-down');
        if (up) up.disabled = idx <= 0;
        if (down) down.disabled = idx === -1 || idx >= arr.length - 1;
    }

    function openSheet(type, item = null) {
        ensureOverlay();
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

        const backdrop = document.getElementById('thb-sheet-backdrop');
        const typeSlot = document.getElementById('thb-f-type-slot');
        const titleIn = document.getElementById('thb-f-title');
        const noteIn = document.getElementById('thb-f-note');
        const ckIn = document.getElementById('thb-f-ck-in');
        const editActs = document.getElementById('thb-f-edit-actions');
        const submitBtn = document.getElementById('thb-submit-btn');
        const delBtn = document.getElementById('thb-del-btn');
        const sheetBody = document.getElementById('thb-sheet-body');
        const sheet = document.getElementById('thb-sheet');

        if (sheet) { sheet.style.transform = ''; sheet.classList.remove('is-dragging'); }
        if (typeSlot) {
            typeSlot.style.display = item ? 'none' : 'block';
            typeSlot.querySelectorAll('.thb-seg-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-val') === uiState.editingType));
        }
        if (titleIn) { titleIn.value = uiState.form.title; titleIn.classList.remove('thb-shake'); }
        if (noteIn) noteIn.value = uiState.form.note;
        if (ckIn) ckIn.value = '';
        if (editActs) editActs.style.display = item ? 'flex' : 'none';
        if (submitBtn) submitBtn.textContent = item ? 'ذخیره تغییرات' : 'افزودن';
        if (delBtn) delBtn.style.display = item ? 'inline-flex' : 'none';

        document.querySelectorAll('#thb-diff-seg .thb-seg-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-val') === uiState.form.difficulty));
        renderSheetColorDots();
        renderSheetExtraFields();
        if (item) syncSheetMoveButtons();
        if (sheetBody) sheetBody.scrollTop = 0;

        uiState.sheetOpen = true;
        if (backdrop) {
            backdrop.setAttribute('aria-hidden', 'false');
            requestAnimationFrame(() => backdrop.classList.add('is-open'));
        }
    }

    function closeSheet() {
        uiState.sheetOpen = false;
        const backdrop = document.getElementById('thb-sheet-backdrop');
        const sheet = document.getElementById('thb-sheet');
        if (sheet) { sheet.style.transform = ''; sheet.classList.remove('is-dragging'); }
        if (backdrop) {
            backdrop.classList.remove('is-open');
            backdrop.setAttribute('aria-hidden', 'true');
        }
        const active = document.activeElement;
        if (active && backdrop && backdrop.contains(active)) active.blur();
    }

    function bindSheetDrag(overlay) {
        const handle = overlay.querySelector('#thb-sheet-drag');
        const sheet = overlay.querySelector('#thb-sheet');
        if (!handle || !sheet) return;
        let startY = 0, dy = 0, dragging = false;

        handle.addEventListener('touchstart', e => {
            if (!uiState.sheetOpen || e.touches.length !== 1) return;
            dragging = true; startY = e.touches[0].clientY; dy = 0;
            sheet.classList.add('is-dragging');
        }, { passive: true });
        handle.addEventListener('touchmove', e => {
            if (!dragging) return;
            dy = Math.max(0, e.touches[0].clientY - startY);
            sheet.style.transform = `translateY(${dy}px)`;
        }, { passive: true });
        const endDrag = () => {
            if (!dragging) return;
            dragging = false;
            sheet.classList.remove('is-dragging');
            if (dy > 90) closeSheet();
            else sheet.style.transform = '';
        };
        handle.addEventListener('touchend', endDrag);
        handle.addEventListener('touchcancel', endDrag);
    }

    /* ==================== عملیات روی آیتم‌ها (آپدیت درجا، بدون پرش) ==================== */

    function refreshHabitCardDOM(h) {
        const card = document.querySelector(`#thb-list-slot article[data-card-id="${h.id}"]`);
        if (!card) return;
        card.classList.toggle('is-gray', isHabitGray(h));
        card.innerHTML = getHabitCardInnerHtml(h);
        pulseEl(card.querySelector('.thb-cnt-val'), 'thb-pop');
        pulseEl(card, 'thb-pulse-card');
    }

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
        updateHeaderAndNav();
        if (uiState.filterHabits === 'done' && !isHabitGray(item)) {
            const slot = document.querySelector(`#thb-list-slot .thb-card-slot[data-slot-id="${id}"]`);
            animateLeaveAndRemove(slot, () => { if (!document.querySelector('#thb-list-slot .thb-card-slot')) renderActiveList({ preserveScroll: true }); });
        } else {
            refreshHabitCardDOM(item);
        }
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
        updateHeaderAndNav();
        if (uiState.filterHabits === 'done' && !isHabitGray(item)) {
            animateLeaveAndRemove(document.querySelector(`#thb-list-slot .thb-card-slot[data-slot-id="${id}"]`));
        } else {
            refreshHabitCardDOM(item);
        }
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
        updateHeaderAndNav();

        const slot = document.querySelector(`#thb-list-slot .thb-card-slot[data-slot-id="${id}"]`);
        if (slot) {
            const temp = document.createElement('div');
            temp.innerHTML = getDailyCardSlotHtml(item, todayISO);
            const freshCard = temp.querySelector('.thb-card');
            const curCard = slot.querySelector('.thb-card');
            if (curCard && freshCard) {
                curCard.className = freshCard.className;
                curCard.innerHTML = freshCard.innerHTML;
                pulseEl(curCard.querySelector('.thb-chk-square'), 'thb-pop');
                if (willBeDone) pulseEl(curCard, 'thb-pulse-card');
            }
            const shouldLeave = (uiState.filterDailies === 'left' && willBeDone) || (uiState.filterDailies === 'done' && !willBeDone);
            if (shouldLeave) {
                setTimeout(() => animateLeaveAndRemove(slot, () => {
                    if (!document.querySelector('#thb-list-slot .thb-card-slot')) renderActiveList({ preserveScroll: true });
                }), 210);
            }
        }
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
        updateHeaderAndNav();

        const slot = document.querySelector(`#thb-list-slot .thb-card-slot[data-slot-id="${id}"]`);
        if (slot) {
            const temp = document.createElement('div');
            temp.innerHTML = getTodoCardSlotHtml(item);
            const freshCard = temp.querySelector('.thb-card');
            const curCard = slot.querySelector('.thb-card');
            if (curCard && freshCard) {
                curCard.className = freshCard.className;
                curCard.innerHTML = freshCard.innerHTML;
                pulseEl(curCard.querySelector('.thb-chk-square'), 'thb-pop');
                if (item.done) pulseEl(curCard, 'thb-pulse-card');
            }
            const shouldLeave = (uiState.filterTodos === 'active' && item.done) || (uiState.filterTodos === 'high' && item.done) || (uiState.filterTodos === 'done' && !item.done);
            if (shouldLeave) {
                setTimeout(() => animateLeaveAndRemove(slot, () => {
                    if (!document.querySelector('#thb-list-slot .thb-card-slot')) renderActiveList({ preserveScroll: true });
                }), 220);
            }
        }
    }

    function toggleChecklistItem(type, itemId, checkId) {
        const item = (uiState.store[type] || []).find(x => x.id === itemId);
        if (!item || !Array.isArray(item.checklist)) return;
        const ck = item.checklist.find(c => c.id === checkId);
        if (!ck) return;
        pushUndoSnapshot('تغییر زیرکار');
        ck.done = !ck.done;
        uiState.store = saveStore(uiState.store);

        const row = document.querySelector(`.thb-ck-row[data-id="${itemId}"][data-ckid="${checkId}"]`);
        if (row) {
            row.classList.toggle('done', ck.done);
            const dot = row.querySelector('.thb-ck-dot');
            if (dot) { dot.innerHTML = ck.done ? ICONS.check : ''; pulseEl(dot, 'thb-pop'); }
        }
        const badge = document.querySelector(`[data-ck-badge="${itemId}"]`);
        if (badge) {
            badge.textContent = `${toFaDigits(item.checklist.filter(c => c.done).length)}/${toFaDigits(item.checklist.length)} زیرکار`;
        }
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
        syncSheetMoveButtons();
        renderActiveList({ preserveScroll: true });
    }

    function clearCompletedTodos() {
        const count = uiState.store.todos.filter(t => t.done).length;
        if (!count || !window.confirm(`${toFaDigits(count)} کار انجام‌شده پاک شود؟`)) return;
        pushUndoSnapshot('پاک کردن انجام‌شده‌ها');
        uiState.store.todos = uiState.store.todos.filter(t => !t.done);
        uiState.store = saveStore(uiState.store);
        showToast('کارهای انجام‌شده پاک شدند', true);
        updateHeaderAndNav();
        renderActiveList({ animate: true, preserveScroll: true });
    }

    function submitForm() {
        const title = uiState.form.title.trim();
        if (!title) {
            const inp = document.getElementById('thb-f-title');
            if (inp) { pulseEl(inp, 'thb-shake'); inp.focus(); }
            showToast('عنوان را وارد کن', false);
            return;
        }
        const note = uiState.form.note.trim();
        const color = normalizeHex6(uiState.form.color, '#4fc3f7');
        const difficulty = DIFFICULTIES[uiState.form.difficulty] ? uiState.form.difficulty : 'easy';
        const type = uiState.editingType;
        const todayISO = getTehranTodayISO();
        const isEdit = Boolean(uiState.editingId);
        rememberCustomColor(color);
        pushUndoSnapshot(isEdit ? 'ویرایش مورد' : 'افزودن مورد');

        if (type === 'habits') {
            const mode = ['positive', 'both', 'negative'].includes(uiState.form.mode) ? uiState.form.mode : 'both';
            const targetToday = Math.max(0, Math.floor(Number(uiState.form.targetToday) || 0));
            if (isEdit) {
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
            if (isEdit) {
                const target = uiState.store.dailies.find(d => d.id === uiState.editingId);
                if (target) { Object.assign(target, { title, note, color, difficulty, days, checklist, checklistDate: todayISO }); target.streak = computeDailyStreak(target, todayISO); }
            } else {
                uiState.store.dailies.unshift({ id: generateId('dl'), title, note, color, difficulty, days, doneDates: {}, checklist, checklistDate: todayISO, streak: 0, createdAt: Date.now() });
            }
        } else {
            const priority = PRIORITIES[uiState.form.priority] ? uiState.form.priority : 'medium';
            const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(uiState.form.dueDate || '')) ? uiState.form.dueDate : '';
            const checklist = normalizeChecklist(uiState.form.checklist);
            if (isEdit) {
                const target = uiState.store.todos.find(t => t.id === uiState.editingId);
                if (target) Object.assign(target, { title, note, color, difficulty, priority, dueDate, checklist });
            } else {
                uiState.store.todos.unshift({ id: generateId('td'), title, note, color, difficulty, priority, dueDate, checklist, done: false, doneAt: null, createdAt: Date.now() });
            }
        }

        const switchedTab = uiState.activeTab !== type;
        uiState.activeTab = type;
        uiState.store = saveStore(uiState.store);
        closeSheet();
        updateHeaderAndNav();
        renderActiveList({ animate: switchedTab, preserveScroll: !switchedTab });
        showToast(isEdit ? 'تغییرات ذخیره شد' : 'اضافه شد', true);
    }

    function deleteEditingItem() {
        const id = uiState.editingId;
        if (!id || !window.confirm('این مورد حذف شود؟ (با دکمه برگرداندن قابل بازیابی است)')) return;
        pushUndoSnapshot('حذف مورد');
        const type = uiState.editingType;
        uiState.store[type] = (uiState.store[type] || []).filter(x => x.id !== id);
        uiState.store = saveStore(uiState.store);
        uiState.editingId = null;
        closeSheet();
        updateHeaderAndNav();
        const slot = document.querySelector(`#thb-list-slot .thb-card-slot[data-slot-id="${id}"]`);
        if (slot) animateLeaveAndRemove(slot, () => { if (!document.querySelector('#thb-list-slot .thb-card-slot')) renderActiveList({ preserveScroll: true }); });
        else renderActiveList({ preserveScroll: true });
        showToast('حذف شد', true);
    }

    /* ==================== اتصال یک‌باره رویدادها ==================== */

    function addChecklistFromInput(overlay) {
        const ci = overlay.querySelector('#thb-f-ck-in');
        const txt = (ci ? ci.value : uiState.form.newCheckText).trim();
        if (!txt) return;
        uiState.form.checklist.push({ id: generateId('ck'), text: txt.slice(0, 120), done: false });
        uiState.form.newCheckText = '';
        if (ci) ci.value = '';
        renderSheetChecklistList();
        if (ci) ci.focus();
    }

    function switchTab(nextTab) {
        if (!TAB_ORDER.includes(nextTab) || nextTab === uiState.activeTab) return;
        const body = document.getElementById('thb-body');
        if (body) uiState.scrollByTab[uiState.activeTab] = body.scrollTop;
        const dir = TAB_ORDER.indexOf(nextTab) >= TAB_ORDER.indexOf(uiState.activeTab) ? 1 : -1;
        uiState.activeTab = nextTab;
        updateHeaderAndNav();
        renderActiveList({ animate: true, preserveScroll: false, dir });
    }

    function bindEvents(overlay) {
        overlay.addEventListener('click', e => {
            e.stopPropagation();
            if (e.target.id === 'thb-sheet-backdrop') { closeSheet(); return; }
            const target = e.target.closest('[data-act]');
            if (!target || !overlay.contains(target)) return;
            e.preventDefault(); e.stopPropagation();
            const act = target.getAttribute('data-act');

            switch (act) {
                case 'close': close(); break;
                case 'go-calendar':
                    close();
                    if (!document.getElementById('tltb-overlay')?.classList.contains('open')) {
                        if (window.tiloMartellPlanner && typeof window.tiloMartellPlanner.open === 'function') window.tiloMartellPlanner.open();
                        else if (window.tiloMartell && typeof window.tiloMartell.open === 'function') window.tiloMartell.open();
                    }
                    break;
                case 'undo': performUndo(); break;
                case 'toggle-search':
                    uiState.searchOpen = !uiState.searchOpen;
                    if (!uiState.searchOpen) {
                        uiState.searchQuery = '';
                        const si = overlay.querySelector('#thb-search-in');
                        if (si) si.value = '';
                        renderActiveList({ preserveScroll: true });
                    }
                    updateHeaderAndNav();
                    if (uiState.searchOpen) setTimeout(() => { overlay.querySelector('#thb-search-in')?.focus(); }, 180);
                    break;
                case 'clear-search': {
                    uiState.searchQuery = '';
                    const si = overlay.querySelector('#thb-search-in');
                    if (si) { si.value = ''; si.focus(); }
                    updateHeaderAndNav();
                    renderActiveList({ preserveScroll: true });
                    break;
                }
                case 'toggle-filter':
                    uiState.filterOpen = !uiState.filterOpen;
                    updateHeaderAndNav();
                    break;
                case 'set-filter-habits': uiState.filterHabits = target.getAttribute('data-val'); updateFilterRow(); renderActiveList({ animate: true, preserveScroll: false, dir: 1 }); break;
                case 'set-filter-dailies': uiState.filterDailies = target.getAttribute('data-val'); updateFilterRow(); renderActiveList({ animate: true, preserveScroll: false, dir: 1 }); break;
                case 'set-filter-todos': uiState.filterTodos = target.getAttribute('data-val'); updateFilterRow(); renderActiveList({ animate: true, preserveScroll: false, dir: 1 }); break;
                case 'set-tab': switchTab(target.getAttribute('data-tab')); break;
                case 'open-add': openSheet(uiState.activeTab, null); break;
                case 'close-sheet': closeSheet(); break;
                case 'habit-pos': recordHabitHit(target.getAttribute('data-id'), false); break;
                case 'habit-neg': recordHabitHit(target.getAttribute('data-id'), true); break;
                case 'habit-revert': revertHabitOneStep(target.getAttribute('data-id')); break;
                case 'toggle-daily': toggleDailyDone(target.getAttribute('data-id')); break;
                case 'toggle-todo': toggleTodoDone(target.getAttribute('data-id')); break;
                case 'toggle-ck-panel': {
                    const id = target.getAttribute('data-id');
                    uiState.expandedChecklists[id] = !uiState.expandedChecklists[id];
                    const wrap = overlay.querySelector(`[data-ck-wrap="${id}"]`);
                    const card = overlay.querySelector(`article[data-card-id="${id}"]`);
                    if (wrap) wrap.classList.toggle('is-open', uiState.expandedChecklists[id]);
                    if (card) card.style.borderRadius = uiState.expandedChecklists[id] ? '9px 9px 0 0' : '9px';
                    break;
                }
                case 'toggle-ck': toggleChecklistItem(target.getAttribute('data-type'), target.getAttribute('data-id'), target.getAttribute('data-ckid')); break;
                case 'clear-done-todos': clearCompletedTodos(); break;
                case 'edit-item': {
                    const type = target.getAttribute('data-type');
                    const found = (uiState.store[type] || []).find(x => x.id === target.getAttribute('data-id'));
                    if (found) openSheet(type, found);
                    break;
                }
                case 'set-form-type': {
                    const nextType = target.getAttribute('data-val') || 'habits';
                    if (nextType === uiState.editingType) break;
                    uiState.editingType = nextType;
                    overlay.querySelectorAll('#thb-f-type-slot .thb-seg-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-val') === nextType));
                    const extra = overlay.querySelector('#thb-f-extra-slot');
                    if (extra) {
                        extra.classList.add('is-swapping');
                        setTimeout(() => { renderSheetExtraFields(); extra.classList.remove('is-swapping'); }, 90);
                    } else renderSheetExtraFields();
                    break;
                }
                case 'set-mode':
                    uiState.form.mode = target.getAttribute('data-val') || 'both';
                    overlay.querySelectorAll('#thb-mode-seg .thb-seg-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-val') === uiState.form.mode));
                    break;
                case 'set-diff':
                    uiState.form.difficulty = target.getAttribute('data-val') || 'easy';
                    overlay.querySelectorAll('#thb-diff-seg .thb-seg-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-val') === uiState.form.difficulty));
                    break;
                case 'pick-color':
                    uiState.form.color = normalizeHex6(target.getAttribute('data-color'));
                    updateSheetColorDots();
                    break;
                case 'toggle-day': {
                    const d = Number(target.getAttribute('data-day'));
                    const idx = uiState.form.days.indexOf(d);
                    if (idx !== -1) { if (uiState.form.days.length > 1) uiState.form.days.splice(idx, 1); }
                    else { uiState.form.days.push(d); uiState.form.days.sort((a, b) => a - b); }
                    overlay.querySelectorAll('#thb-days-row .thb-day-btn').forEach(b => b.classList.toggle('active', uiState.form.days.includes(Number(b.getAttribute('data-day')))));
                    break;
                }
                case 'preset-days':
                    uiState.form.days = target.getAttribute('data-preset') === 'work' ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5, 6];
                    overlay.querySelectorAll('#thb-days-row .thb-day-btn').forEach(b => b.classList.toggle('active', uiState.form.days.includes(Number(b.getAttribute('data-day')))));
                    break;
                case 'set-prio':
                    uiState.form.priority = target.getAttribute('data-val') || 'medium';
                    overlay.querySelectorAll('#thb-prio-seg .thb-seg-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-val') === uiState.form.priority));
                    break;
                case 'add-form-ck': addChecklistFromInput(overlay); break;
                case 'del-form-ck':
                    uiState.form.checklist.splice(Number(target.getAttribute('data-idx')), 1);
                    renderSheetChecklistList();
                    break;
                case 'move-item': moveItem(uiState.editingType, uiState.editingId, Number(target.getAttribute('data-dir')) || 1); break;
                case 'reset-habit-today': {
                    const item = uiState.store.habits.find(h => h.id === uiState.editingId); if (!item) break;
                    pushUndoSnapshot('صفر کردن امروز');
                    item.countToday = 0; item.negToday = 0; item.manualGrayToday = false; uiState.form.manualGrayToday = false;
                    const mg = overlay.querySelector('#thb-f-manual-gray'); if (mg) mg.checked = false;
                    uiState.store = saveStore(uiState.store);
                    refreshHabitCardDOM(item);
                    showToast('شمارنده امروز صفر شد', true);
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
                const sClear = overlay.querySelector('#thb-search-clear');
                if (sClear) sClear.style.display = uiState.searchQuery ? 'inline-flex' : 'none';
                renderActiveList({ preserveScroll: true });
            } else if (id === 'thb-f-title') {
                uiState.form.title = e.target.value;
                e.target.classList.remove('thb-shake');
            } else if (id === 'thb-f-note') uiState.form.note = e.target.value;
            else if (id === 'thb-f-target') uiState.form.targetToday = e.target.value;
            else if (id === 'thb-f-due') uiState.form.dueDate = e.target.value;
            else if (id === 'thb-f-ck-in') uiState.form.newCheckText = e.target.value;
            else if (id === 'thb-f-color-in') { uiState.form.color = normalizeHex6(e.target.value); updateSheetColorDots(); }
        });

        overlay.addEventListener('change', e => {
            e.stopPropagation();
            if (e.target.id === 'thb-f-manual-gray') uiState.form.manualGrayToday = e.target.checked;
            else if (e.target.id === 'thb-f-color-in') {
                const hex = normalizeHex6(e.target.value);
                uiState.form.color = hex;
                rememberCustomColor(hex);
                renderSheetColorDots();
            }
        });

        overlay.addEventListener('keydown', e => {
            if (e.key === 'Enter' && e.target.id === 'thb-f-title') { e.preventDefault(); submitForm(); }
            else if (e.key === 'Enter' && e.target.id === 'thb-f-ck-in') { e.preventDefault(); addChecklistFromInput(overlay); }
            else if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute('role') === 'button' && e.target.getAttribute('data-act') === 'edit-item') {
                e.preventDefault(); e.target.click();
            }
        });
    }

    /* ==================== ادغام اختصاصی داخل تقویم (#tltb-overlay سمت راست) ==================== */

    function positionCalendarFab(calOverlay, fab) {
        if (!calOverlay || !fab) return;
        const overlayRect = calOverlay.getBoundingClientRect();
        const bottomBar = calOverlay.querySelector('.tltb-bottom-bar, .tltb-bottom-dock');
        const leftAddFab = calOverlay.querySelector('.tltb-fab-add');
        let bottomPx = 18;

        if (bottomBar && bottomBar.offsetHeight > 0) {
            bottomPx = Math.max(18, Math.round(overlayRect.bottom - bottomBar.getBoundingClientRect().top) + 12);
        } else if (leftAddFab && leftAddFab.offsetHeight > 0) {
            bottomPx = Math.max(18, Math.round(overlayRect.bottom - leftAddFab.getBoundingClientRect().bottom));
        }

        fab.style.right = '14px';
        fab.style.left = 'auto';
        fab.style.bottom = `${bottomPx}px`;

        const hasModalOpen = calOverlay.classList.contains('is-sheet-open') ||
            Boolean(calOverlay.querySelector('#tltb-sheet-backdrop, #tltb-tools-backdrop, #tltb-share-backdrop, #tltb-dp-backdrop'));
        fab.classList.toggle('is-hidden', hasModalOpen);
    }

    function syncCalendarIntegration() {
        const strayFab = document.getElementById('thb-fab');
        if (strayFab) strayFab.remove();
        const strayTopBtn = document.getElementById('thb-cal-btn');
        if (strayTopBtn) strayTopBtn.remove();

        const calOverlay = document.getElementById('tltb-overlay');
        if (!calOverlay || !calOverlay.classList.contains('open')) return;

        const todayISO = getTehranTodayISO();
        const todayIdx = getTehranDayIndex(todayISO);
        const dueDailies = uiState.store.dailies.filter(d => d.days.includes(todayIdx));
        const activeTodos = uiState.store.todos.filter(t => !t.done);
        const doneCount = dueDailies.filter(d => Boolean(d.doneDates[todayISO])).length;
        const leftDailies = Math.max(0, dueDailies.length - doneCount);
        const pct = dueDailies.length ? Math.round((doneCount / dueDailies.length) * 100) : 0;

        // ۱) دکمه «عادت‌ها» فقط داخل خود تقویم و در سمت راست
        let calFab = document.getElementById('thb-cal-fab');
        if (!calFab || calFab.parentElement !== calOverlay) {
            if (calFab) calFab.remove();
            calFab = document.createElement('button');
            calFab.type = 'button';
            calFab.id = 'thb-cal-fab';
            calFab.setAttribute('aria-label', 'باز کردن عادت‌ها و روزانه‌ها');
            calFab.innerHTML = `<span class="thb-fab-diamond"></span><span>عادت‌ها</span><span class="thb-fab-cnt" id="thb-cal-fab-cnt" style="display:none;"></span>`;
            calFab.addEventListener('click', e => {
                e.preventDefault(); e.stopPropagation();
                open('dailies');
            });
            calOverlay.appendChild(calFab);
        }
        const fabCnt = calFab.querySelector('#thb-cal-fab-cnt');
        if (fabCnt) {
            if (leftDailies > 0) { fabCnt.textContent = toFaDigits(leftDailies); fabCnt.style.display = 'inline-flex'; }
            else fabCnt.style.display = 'none';
        }
        positionCalendarFab(calOverlay, calFab);

        // ۲) نوار فشرده روزانه‌های امروز داخل تقویم
        const scrollArea = calOverlay.querySelector('.tltb-scroll-area');
        if (!scrollArea) return;

        let strip = document.getElementById('thb-cal-strip');
        if (!strip || strip.parentElement !== calOverlay) {
            if (strip) strip.remove();
            strip = document.createElement('section');
            strip.id = 'thb-cal-strip';
            strip.setAttribute('aria-label', 'روزانه‌های امروز');
            strip.addEventListener('click', e => {
                e.stopPropagation();
                const tBtn = e.target.closest('[data-cs-act]'); if (!tBtn) return;
                e.preventDefault();
                const act = tBtn.getAttribute('data-cs-act');
                if (act === 'toggle-exp') {
                    uiState.calStripExpanded = !uiState.calStripExpanded;
                    strip.classList.toggle('is-exp', uiState.calStripExpanded);
                } else if (act === 'open-full') {
                    open('dailies');
                } else if (act === 'tick-daily') {
                    toggleDailyDone(tBtn.getAttribute('data-id'));
                }
            });
            calOverlay.insertBefore(strip, scrollArea);
        }

        strip.classList.toggle('is-exp', Boolean(uiState.calStripExpanded && dueDailies.length));

        const summaryLabel = dueDailies.length
            ? `روزانه‌های امروز <span class="thb-cs-badge">${toFaDigits(doneCount)}/${toFaDigits(dueDailies.length)}</span>`
            : `عادت‌ها و کارها <span class="thb-cs-badge">${toFaDigits(activeTodos.length)} کار</span>`;

        const chipsSig = dueDailies.map(d => `${d.id}:${d.doneDates[todayISO] ? 1 : 0}:${d.color}:${d.title}`).join('|');
        const nextSig = `${summaryLabel}||${pct}||${chipsSig}`;
        if (strip.dataset.sig === nextSig) return;
        strip.dataset.sig = nextSig;

        const savedRowScroll = strip.querySelector('.thb-cs-row')?.scrollLeft || 0;
        const rowHtml = dueDailies.length
            ? `<div class="thb-cs-collapse"><div class="thb-cs-collapse-in"><div class="thb-cs-row">${dueDailies.map(d => {
                const done = Boolean(d.doneDates[todayISO]);
                return `<button type="button" class="thb-cs-chip ${done ? 'done' : ''}" data-cs-act="tick-daily" data-id="${d.id}"><span class="thb-cs-box" style="background:${done ? '#6f6c78' : d.color};color:${done ? '#dcdbe2' : getContrastIconColor(d.color)};">${done ? '✓' : ''}</span><span>${escapeHtml(d.title)}</span></button>`;
            }).join('')}</div></div></div>`
            : '';

        strip.innerHTML = `<div class="thb-cs-head">
            <button type="button" class="thb-cs-toggle" data-cs-act="toggle-exp">
                <span>${summaryLabel}</span>
                ${dueDailies.length ? `<span class="thb-cs-chev">▾</span>` : ''}
            </button>
            <button type="button" class="thb-cs-open" data-cs-act="open-full">باز کردن عادت‌ها</button>
        </div>${rowHtml}<div class="thb-cs-prog"><div class="thb-cs-prog-bar" style="width:${pct}%"></div></div>`;

        const newRow = strip.querySelector('.thb-cs-row');
        if (newRow && savedRowScroll) newRow.scrollLeft = savedRowScroll;
    }

    /* ==================== API عمومی و راه‌اندازی ==================== */

    function open(initialTab) {
        injectStyles();
        clearTimeout(overlayCloseTimer);
        clearPendingRemoves();
        uiState.store = loadStore();
        if (TAB_ORDER.includes(initialTab)) uiState.activeTab = initialTab;

        const overlay = ensureOverlay();
        if (!uiState.isOpen) {
            lockBodyScroll();
            uiState.isOpen = true;
            uiState.sheetOpen = false;
            try { document.body.classList.add('thb-open'); } catch (_) {}
            overlay.classList.add('is-mounted');
            updateHeaderAndNav();
            renderActiveList({ animate: false, preserveScroll: false });
            requestAnimationFrame(() => overlay.classList.add('is-visible'));
        } else {
            updateHeaderAndNav();
            renderActiveList({ animate: false, preserveScroll: true });
        }
    }

    function close() {
        if (!uiState.isOpen) return;
        uiState.isOpen = false;
        closeSheet();
        const overlay = document.getElementById('thb-overlay');
        if (overlay) {
            overlay.classList.remove('is-visible');
            clearTimeout(overlayCloseTimer);
            overlayCloseTimer = setTimeout(() => {
                if (!uiState.isOpen) overlay.classList.remove('is-mounted');
            }, 220);
        }
        try { document.body.classList.remove('thb-open'); } catch (_) {}
        unlockBodyScroll();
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
        injectStyles();
        const stray = document.getElementById('thb-fab');
        if (stray) stray.remove();
        syncCalendarIntegration();

        const obs = new MutationObserver(muts => {
            for (const m of muts) {
                const t = m.target;
                if (!t) continue;
                if (t.id === 'thb-cal-strip' || t.id === 'thb-cal-fab' || t.id === 'thb-overlay' || t.id === 'thb-toast') continue;
                if (t.closest && (t.closest('#thb-cal-strip') || t.closest('#thb-overlay') || t.closest('#thb-cal-fab'))) continue;
                if (m.addedNodes && m.addedNodes.length === 1 && (m.addedNodes[0].id === 'thb-cal-fab' || m.addedNodes[0].id === 'thb-cal-strip')) continue;
                if (t.id === 'tltb-overlay' || (t.closest && t.closest('#tltb-overlay')) || (m.addedNodes && Array.from(m.addedNodes).some(n => n.id === 'tltb-overlay'))) {
                    scheduleCalendarSync();
                    break;
                }
            }
        });
        if (document.body) obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

        window.addEventListener('resize', scheduleCalendarSync);
        window.addEventListener('tilo:planner-updated', scheduleCalendarSync);
    }

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && uiState.isOpen) {
            e.preventDefault();
            if (uiState.sheetOpen) closeSheet();
            else close();
        }
    });

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            uiState.store = loadStore();
            if (uiState.isOpen) { updateHeaderAndNav(); renderActiveList({ preserveScroll: true }); }
            syncCalendarIntegration();
        }
    });

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
