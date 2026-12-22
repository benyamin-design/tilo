/**
 * tilo-habits.js (v5 — Scroll/Click Lock Fix + Atomic Habits Edition + Calendar-Only Right FAB)
 * ماژول مستقل عادت‌ها (الهام‌گرفته از Atomic Habits)، کارهای روزانه و لیست کارها برای وب‌اپ فارسی tilo
 * کلید ذخیره‌سازی اختصاصی: tilo_habits_v1 (کاملاً جدا از tilo_martell_planner)
 * منطقه زمانی: Asia/Tehran | شروع هفته: شنبه (۰ = شنبه ... ۶ = جمعه)
 */
(function () {
    'use strict';

    if (window.__TILO_HABITS_LOADED__) return;
    window.__TILO_HABITS_LOADED__ = true;

    const STORAGE_KEY = 'tilo_habits_v1';
    const CUSTOM_COLORS_KEY = 'tilo_habits_colors_v1';
    const SCHEMA_VERSION = 3;
    const MAX_UNDO = 30;
    const WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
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

    const HABIT_CATEGORIES = [
        { id: 'study', label: 'مطالعه و یادگیری', icon: '📚' },
        { id: 'health', label: 'سلامت و ورزش', icon: '💪' },
        { id: 'mind', label: 'تمرکز و ذهن', icon: '🧠' },
        { id: 'work', label: 'کار و بهره‌وری', icon: '⚡' },
        { id: 'routine', label: 'روتین روزانه', icon: '🌱' },
        { id: 'other', label: 'سایر', icon: '✨' }
    ];

    const HABIT_ICONS = ['🌱', '📚', '💪', '🧠', '💧', '✍️', '🎯', '⚡', '🧘', '⏰', '🔥', '✨'];

    const HABIT_STATUSES = {
        active: { id: 'active', label: 'فعال' },
        paused: { id: 'paused', label: 'متوقف‌شده' },
        completed: { id: 'completed', label: 'تکمیل‌شده' }
    };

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
        check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
        plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
        close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
        search: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>',
        filter: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 6h18M6 12h12M10 18h4"/></svg>',
        undo: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
        habitsNav: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="3"/><line x1="12" y1="4" x2="12" y2="20"/><path d="M6.5 12h3M8 10.5v3M14.5 12h3"/></svg>',
        dailiesNav: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M8 14h2M14 14h2M8 17.5h2M14 17.5h2"/></svg>',
        todosNav: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.2l2.4 2.4 4.8-5.1"/></svg>',
        calNav: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 9h18"/><path d="M7.5 13h9M7.5 16.5h5"/></svg>',
        trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
        edit: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>'
    };

    /* ==================== ابزارهای تاریخ و زمان تهران ==================== */

    function toEnDigits(str) {
        return String(str ?? '')
            .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
            .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    }
    function toFaDigits(str) { return String(str ?? '').replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]); }
    function pad2(n) { return String(Math.max(0, Math.floor(Number(n) || 0))).padStart(2, '0'); }
    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function generateId(prefix) { return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`; }
    function isValidHex(color) { return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(String(color || '').trim()); }
    function normalizeHex6(color, fallback) {
        const c = String(color || '').trim();
        if (/^#[0-9a-fA-F]{6}$/.test(c)) return c.toLowerCase();
        if (/^#[0-9a-fA-F]{3}$/.test(c)) return `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`.toLowerCase();
        return (fallback || '#24cc8f').toLowerCase();
    }
    function cloneDeep(obj) { try { return JSON.parse(JSON.stringify(obj)); } catch (_) { return obj; } }
    function prefersReducedMotion() {
        try { return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
        catch (_) { return false; }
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
    function diffDaysISO(fromISO, toISO) {
        return Math.round((parseISOToUTCNoon(toISO).getTime() - parseISOToUTCNoon(fromISO).getTime()) / 86400000);
    }
    function getTehranDayIndex(iso) { return (parseISOToUTCNoon(iso).getUTCDay() + 1) % 7; }
    function getTehranHeaderDate(iso) {
        try {
            return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
                timeZone: 'Asia/Tehran', weekday: 'long', day: 'numeric', month: 'long'
            }).format(parseISOToUTCNoon(iso));
        } catch (_) { return iso; }
    }
    function getShortFaDate(iso) {
        try {
            return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
                timeZone: 'Asia/Tehran', day: 'numeric', month: 'short'
            }).format(parseISOToUTCNoon(iso));
        } catch (_) { return iso; }
    }
    function getDayNumFa(iso) {
        try {
            return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
                timeZone: 'Asia/Tehran', day: 'numeric'
            }).format(parseISOToUTCNoon(iso));
        } catch (_) { return toFaDigits(String(iso).slice(-2)); }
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

    /* ==================== محاسبه واقعی آمار Atomic Habits ==================== */

    function isScheduledOnDate(habit, iso) {
        if (!habit || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
        if (habit.startDate && iso < habit.startDate) return false;
        const days = Array.isArray(habit.days) && habit.days.length ? habit.days : [0, 1, 2, 3, 4, 5, 6];
        return days.includes(getTehranDayIndex(iso));
    }

    function computeHabitStats(habit, todayISO) {
        const logs = habit.logs && typeof habit.logs === 'object' ? habit.logs : {};
        const startISO = (habit.startDate && /^\d{4}-\d{2}-\d{2}$/.test(habit.startDate)) ? habit.startDate : todayISO;
        const maxSpan = Math.min(365, Math.max(0, diffDaysISO(startISO, todayISO)));

        let fullCount = 0, minCount = 0, skippedCount = 0, missedCount = 0, scheduledTotal = 0;

        for (let i = maxSpan; i >= 0; i--) {
            const iso = addDaysISO(todayISO, -i);
            const entry = logs[iso];
            const st = entry && typeof entry === 'object' ? entry.status : '';
            if (st === 'full') fullCount++;
            else if (st === 'min') minCount++;
            else if (st === 'skip') skippedCount++;

            if (isScheduledOnDate(habit, iso)) {
                scheduledTotal++;
                if (st !== 'full' && st !== 'min' && (iso < todayISO || st === 'skip')) missedCount++;
            }
        }

        let streak = 0;
        const todayEntry = logs[todayISO];
        const todayDone = Boolean(todayEntry && (todayEntry.status === 'full' || todayEntry.status === 'min'));
        if (todayDone) streak = 1;
        let cursor = addDaysISO(todayISO, -1);

        for (let i = 0; i < 365; i++) {
            if (startISO && cursor < startISO) break;
            if (isScheduledOnDate(habit, cursor)) {
                const e = logs[cursor];
                if (e && (e.status === 'full' || e.status === 'min')) streak++;
                else break;
            }
            cursor = addDaysISO(cursor, -1);
        }

        let denom = scheduledTotal;
        if (isScheduledOnDate(habit, todayISO) && !todayDone && (!todayEntry || todayEntry.status !== 'skip') && denom > 0) {
            denom = Math.max(0, denom - 1);
        }
        const completed = fullCount + minCount;
        const adherence = denom > 0 ? Math.min(100, Math.round((completed / denom) * 100)) : (completed > 0 ? 100 : 0);

        const trialDays = Math.max(0, Math.floor(Number(habit.trialDays) || 0));
        const trialProgress = trialDays > 0 ? Math.min(trialDays, completed) : 0;
        const trialPct = trialDays > 0 ? Math.round((trialProgress / trialDays) * 100) : 0;

        return { fullCount, minCount, skippedCount, missedCount, streak, adherence, scheduledPast: denom, trialDays, trialProgress, trialPct };
    }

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

    /* ==================== نرمال‌سازی داده (سازگار کامل با v1..v4) ==================== */

    function normalizeLogs(rawLogs) {
        const out = {};
        if (!rawLogs || typeof rawLogs !== 'object' || Array.isArray(rawLogs)) return out;
        Object.keys(rawLogs).forEach(k => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) return;
            const v = rawLogs[k];
            if (v && typeof v === 'object') {
                const st = ['full', 'min', 'skip'].includes(v.status) ? v.status : '';
                const note = String(v.note || '').trim().slice(0, 240);
                if (st || note) out[k] = { status: st, note, at: Number(v.at) || Date.now() };
            }
        });
        return out;
    }

    function normalizeHabit(raw, todayISO) {
        const h = raw && typeof raw === 'object' ? raw : {};
        const lastDate = /^\d{4}-\d{2}-\d{2}$/.test(String(h.lastDate || '')) ? h.lastDate : '';
        const sameDay = lastDate === todayISO;
        let mode = ['positive', 'both', 'negative'].includes(h.mode) ? h.mode : null;
        if (!mode) mode = h.positiveOnly === false ? 'both' : 'positive';

        let days = Array.isArray(h.days)
            ? h.days.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6)
            : [0, 1, 2, 3, 4, 5, 6];
        days = Array.from(new Set(days)).sort((a, b) => a - b);
        if (!days.length) days = [0, 1, 2, 3, 4, 5, 6];

        const logs = normalizeLogs(h.logs);
        if (sameDay && Number(h.countToday) > 0 && !logs[todayISO]) {
            logs[todayISO] = { status: 'full', note: '', at: Date.now() };
        }

        const startDate = /^\d{4}-\d{2}-\d{2}$/.test(String(h.startDate || '')) ? h.startDate : (lastDate || todayISO);
        const loop = h.loop && typeof h.loop === 'object' ? h.loop : {};
        const status = HABIT_STATUSES[h.status] ? h.status : 'active';
        const category = HABIT_CATEGORIES.some(c => c.id === h.category) ? h.category : 'routine';

        return {
            id: String(h.id || generateId('hb')),
            title: String(h.title || '').trim() || 'عادت بدون عنوان',
            note: String(h.note || '').trim(),
            identity: String(h.identity || '').trim(),
            category,
            icon: String(h.icon || '🌱').trim().slice(0, 4),
            cueTime: String(h.cueTime || '').trim(),
            days,
            durationMins: Math.max(0, Math.min(600, Math.floor(Number(h.durationMins) || 0))),
            minVersion: String(h.minVersion || '').trim(),
            startDate,
            trialDays: Math.max(0, Math.min(365, Math.floor(Number(h.trialDays) || 0))),
            status,
            loop: {
                cue: String(loop.cue || h.cueTime || '').trim(),
                craving: String(loop.craving || '').trim(),
                response: String(loop.response || '').trim(),
                reward: String(loop.reward || '').trim()
            },
            logs,
            mode,
            positiveOnly: mode === 'positive',
            color: normalizeHex6(h.color, '#24cc8f'),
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

    function normalizeChecklist(rawList) {
        if (!Array.isArray(rawList)) return [];
        return rawList
            .filter(c => c && typeof c === 'object' && String(c.text || '').trim())
            .map(c => ({ id: String(c.id || generateId('ck')), text: String(c.text).trim().slice(0, 120), done: Boolean(c.done) }));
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
        catch (err) {
            console.warn('[tilo-habits] save failed:', err);
            showToast('فضای ذخیره مرورگر پر شده یا در دسترس نیست', false);
        }
        scheduleCalendarSync();
        return normalized;
    }

    /* ==================== Undo ==================== */

    const undoStack = [];
    function pushUndoSnapshot(label) {
        undoStack.push({ label: label || 'آخرین تغییر', snapshot: cloneDeep(uiState.store) });
        if (undoStack.length > MAX_UNDO) undoStack.shift();
    }
    function performUndo() {
        if (!undoStack.length) { showToast('تغییری برای برگرداندن نیست', false); return false; }
        const entry = undoStack.pop();
        uiState.store = saveStore(entry.snapshot);
        showToast(`برگردانده شد: ${entry.label}`, false);
        updateHeaderAndNav();
        renderActiveList();
        return true;
    }

    /* ==================== قفل/آزادسازی ایمن اسکرول بدنه ==================== */

    const scrollLock = { lockedByUs: false, y: 0, mainTop: 0, prev: null };

    function isOtherTiloModalOpen() {
        if (!document.body) return false;
        if (document.body.classList.contains('tltb-planner-open')) return true;
        if (document.body.classList.contains('tgd-open')) return true;
        if (document.querySelector('#tltb-overlay.open')) return true;
        if (document.querySelector('#tgd-overlay.is-visible')) return true;
        if (document.querySelector('#tn2-root.tn2-on, #tn2-root.tn2-open')) return true;
        if (document.querySelector('.tilo-more-sheet')) return true;
        return false;
    }

    function lockBodyScroll() {
        if (!document.body || scrollLock.lockedByUs) return;
        if (isOtherTiloModalOpen() || document.body.style.position === 'fixed') return;

        scrollLock.lockedByUs = true;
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
        if (!document.body || !scrollLock.lockedByUs) return;
        scrollLock.lockedByUs = false;
        if (isOtherTiloModalOpen()) return;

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

    function sanitizeStuckBodyLock() {
        if (!document.body) return;
        const ov = document.getElementById('thb-overlay');
        const ovReallyOpen = Boolean(ov && ov.classList.contains('is-visible') && uiState.isOpen);
        if (ovReallyOpen) return;

        if (ov) ov.classList.remove('is-visible', 'is-mounted', 'open');
        try { document.body.classList.remove('thb-open'); } catch (_) {}

        if (scrollLock.lockedByUs) {
            unlockBodyScroll();
            return;
        }
        if (!isOtherTiloModalOpen()) {
            const bs = document.body.style;
            const savedTop = bs.position === 'fixed' && /^-\d+px$/.test(bs.top) ? Math.abs(parseInt(bs.top, 10)) : null;
            if (bs.position === 'fixed') {
                bs.position = '';
                bs.top = '';
                bs.left = '';
                bs.right = '';
                bs.width = '';
            }
            if (bs.overflow === 'hidden') bs.overflow = '';
            if (savedTop !== null && savedTop > 0) {
                try { window.scrollTo({ top: savedTop, left: 0, behavior: 'instant' }); } catch (_) { window.scrollTo(0, savedTop); }
            }
        }
    }

    /* ==================== وضعیت UI ==================== */

    const uiState = {
        isOpen: false,
        activeTab: 'habits',
        store: loadStore(),
        customColors: loadCustomColors(),
        searchOpen: false,
        searchQuery: '',
        filterOpen: false,
        filterHabits: 'active',
        filterDailies: 'due',
        filterTodos: 'active',
        calStripExpanded: false,
        sheetMode: null,
        editingType: 'habits',
        editingId: null,
        detailHabitId: null,
        detailRange: 'week',
        detailSelectedDate: getTehranTodayISO(),
        formAdvancedOpen: false,
        form: {},
        toastMsg: '',
        toastCanUndo: false,
        toastTimer: null
    };

    let overlayCloseTimer = null;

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
        }, canUndo ? 4000 : 2200);
    }

    function renderToast() {
        injectStyles();
        let el = document.getElementById('thb-toast');
        if (!el) {
            el = document.createElement('aside');
            el.id = 'thb-toast';
            el.setAttribute('role', 'status');
            el.addEventListener('click', e => {
                if (e.target && e.target.closest && e.target.closest('[data-thb-undo]')) {
                    e.preventDefault(); e.stopPropagation(); performUndo();
                }
            });
            document.body.appendChild(el);
        }
        if (!uiState.toastMsg) { el.classList.remove('is-show'); return; }
        el.innerHTML = `<span>${escapeHtml(uiState.toastMsg)}</span>` +
            (uiState.toastCanUndo ? `<button type="button" class="thb-toast-undo" data-thb-undo="1">${ICONS.undo}<span>برگرداندن</span></button>` : '');
        requestAnimationFrame(() => el.classList.add('is-show'));
    }

    /* ==================== استایل‌های CSS ==================== */

    function injectStyles() {
        if (document.getElementById('thb-css')) return;
        const style = document.createElement('style');
        style.id = 'thb-css';
        style.textContent = `
            #thb-fab { display: none !important; pointer-events: none !important; }
            body.thb-open #tilo-martell-launcher, body.thb-open #tltb-floating-launcher,
            body.thb-open #tltb-launcher-btn, body.thb-open #tn2-fab, body.thb-open .tn2-fab,
            body.thb-open nav.soft-card { display: none !important; pointer-events: none !important; }

            /* دکمه «عادت‌ها» فقط در پایین سمت راست داخل تقویم */
            #tltb-overlay #thb-cal-fab {
                position: absolute !important; right: 14px;
                bottom: calc(18px + env(safe-area-inset-bottom, 0px));
                z-index: 2147483015 !important; height: 44px; padding: 0 13px; border-radius: 13px;
                border: 1px solid rgba(154,79,233,.56); background: #27242e; color: #efe9fa;
                font-family: Vazirmatn, Tahoma, system-ui, sans-serif; font-size: 12.5px; font-weight: 800;
                display: inline-flex !important; align-items: center; justify-content: center; gap: 7px;
                cursor: pointer; direction: rtl; box-shadow: 0 4px 14px rgba(0,0,0,.34);
                touch-action: manipulation; transition: transform 150ms cubic-bezier(.2,0,0,1), opacity 160ms ease;
            }
            #tltb-overlay #thb-cal-fab:active { transform: scale(.96); }
            #tltb-overlay #thb-cal-fab.is-hidden, #tltb-overlay.is-sheet-open #thb-cal-fab {
                opacity: 0 !important; pointer-events: none !important; transform: translateY(10px) scale(.95);
            }
            #tltb-overlay #thb-cal-fab .thb-fab-diamond { width: 11px; height: 11px; border-radius: 3px; background: #9a4fe9; transform: rotate(45deg); flex-shrink: 0; }
            #tltb-overlay #thb-cal-fab .thb-fab-cnt { min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: rgba(154,79,233,.28); color: #e4ceff; font-size: 10.5px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; }
            body.tilo-theme-day #tltb-overlay #thb-cal-fab { background: #fff; color: #4c2382; border-color: rgba(154,79,233,.45); }

            /* نوار عادت‌های امروز داخل تقویم */
            #thb-cal-strip {
                background: #1d1a24; border-bottom: 1px solid rgba(255,255,255,.08); color: #f1eff6;
                padding: 6px 12px 0; display: flex; flex-direction: column; flex-shrink: 0;
                direction: rtl; font-family: Vazirmatn, Tahoma, sans-serif;
            }
            body.tilo-theme-day #thb-cal-strip { background: #f5f3fa; border-bottom-color: #dfd9eb; color: #201c28; }
            .thb-cs-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 6px; }
            .thb-cs-toggle { border: none; background: transparent; color: inherit; font-family: inherit; font-size: 11.5px; font-weight: 800; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; padding: 2px 0; }
            .thb-cs-badge { font-size: 10.5px; padding: 1px 7px; border-radius: 999px; background: rgba(154,79,233,.24); color: #dcc2ff; font-weight: 800; }
            body.tilo-theme-day .thb-cs-badge { background: rgba(154,79,233,.14); color: #6b21a8; }
            .thb-cs-open { border: 1px solid rgba(154,79,233,.42); background: rgba(154,79,233,.14); color: #dcc2ff; border-radius: 8px; padding: 3px 9px; font-family: inherit; font-size: 10.5px; font-weight: 800; cursor: pointer; white-space: nowrap; }
            body.tilo-theme-day .thb-cs-open { color: #6b21a8; }
            .thb-cs-collapse { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 220ms cubic-bezier(.2,0,0,1), opacity 180ms ease; }
            #thb-cal-strip.is-exp .thb-cs-collapse { grid-template-rows: 1fr; opacity: 1; }
            .thb-cs-collapse-in { overflow: hidden; }
            .thb-cs-row { display: flex; gap: 6px; overflow-x: auto; padding: 0 0 8px; scrollbar-width: none; }
            .thb-cs-row::-webkit-scrollbar { display: none; }
            .thb-cs-chip { flex: 0 0 auto; max-width: 195px; display: inline-flex; align-items: center; gap: 6px; padding: 5px 9px; border-radius: 8px; border: none; background: #2b2733; color: #f1eff6; font-family: inherit; font-size: 11px; font-weight: 700; cursor: pointer; white-space: nowrap; }
            body.tilo-theme-day .thb-cs-chip { background: #fff; color: #201c28; border: 1px solid #ded8eb; }
            .thb-cs-chip.is-full { opacity: .68; text-decoration: line-through; }
            .thb-cs-chip.is-min { border: 1px solid #ffab40 !important; }
            .thb-cs-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
            .thb-cs-prog { height: 2px; background: rgba(154,79,233,.14); overflow: hidden; margin: 0 -12px; width: calc(100% + 24px); }
            .thb-cs-prog-bar { height: 100%; background: #9a4fe9; transition: width 260ms cubic-bezier(.2,0,0,1); }

            /* صفحه اصلی عادت‌ها — قفل کامل pointer-events برای جلوگیری از بلعیدن کلیک زیرین */
            html body > #thb-overlay {
                --hb-bg: #1a1820; --hb-header: #1a1820; --hb-nav: #1d1a24;
                --hb-card: #27242e; --hb-card-done: #222029; --hb-strip-off: #34313c;
                --hb-text: #f2f0f7; --hb-text-done: #8e8a98; --hb-muted: #9a96a6;
                --hb-divider: rgba(255,255,255,.07); --hb-field: #1e1b26; --hb-field-border: #3d384a;
                --hb-purple: #9a4fe9; --hb-purple-hi: #b270f7;
                --hb-green: #24cc8f; --hb-amber: #ffab40; --hb-danger: #ff6b6e; --hb-danger-soft: rgba(255,107,110,.14);
                --hb-ease: cubic-bezier(0.2, 0, 0, 1);
                position: fixed !important; inset: 0 !important; z-index: 2147483060 !important;
                background: var(--hb-bg); color: var(--hb-text);
                font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                direction: rtl;
                display: none !important;
                visibility: hidden !important;
                pointer-events: none !important;
                flex-direction: column; overflow: hidden;
                opacity: 0; transform: translateY(14px);
                transition: opacity 200ms ease, transform 240ms var(--hb-ease);
            }
            html body > #thb-overlay.is-mounted {
                display: flex !important;
                visibility: hidden !important;
                pointer-events: none !important;
            }
            html body > #thb-overlay.is-mounted.is-visible {
                display: flex !important;
                visibility: visible !important;
                pointer-events: auto !important;
                opacity: 1;
                transform: translateY(0);
            }
            body.tilo-theme-day #thb-overlay {
                --hb-bg: #f4f3f7; --hb-header: #fff; --hb-nav: #fff; --hb-card: #fff; --hb-card-done: #eceaf1;
                --hb-strip-off: #dcd9e3; --hb-text: #221f2a; --hb-text-done: #7c7887; --hb-muted: #656072;
                --hb-divider: #e4e1eb; --hb-field: #f2f1f6; --hb-field-border: #cbc6d8;
            }
            #thb-overlay *, #thb-overlay *::before, #thb-overlay *::after { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
            #thb-overlay button, #thb-overlay input, #thb-overlay textarea, #thb-overlay select { font-family: inherit; }

            .thb-header { background: var(--hb-header); padding: calc(10px + env(safe-area-inset-top, 0px)) 14px 8px; display: flex; flex-direction: column; flex-shrink: 0; border-bottom: 1px solid var(--hb-divider); }
            .thb-header-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; max-width: 720px; width: 100%; margin: 0 auto; min-height: 40px; }
            .thb-h-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
            .thb-h-right { display: flex; align-items: center; gap: 2px; }
            .thb-title { margin: 0; font-size: 17px; font-weight: 800; color: var(--hb-text); }
            .thb-subtitle { margin: 1px 0 0; font-size: 11px; color: var(--hb-muted); }
            .thb-icon-btn { width: 40px; height: 40px; border-radius: 10px; border: none; background: transparent; color: var(--hb-text); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
            .thb-icon-btn:disabled { opacity: .28; cursor: default; }
            .thb-icon-btn.is-active { background: rgba(154,79,233,.22); color: var(--hb-purple-hi); }

            .thb-slide-panel { display: grid; grid-template-rows: 0fr; opacity: 0; max-width: 720px; width: 100%; margin: 0 auto; transition: grid-template-rows 200ms var(--hb-ease), opacity 160ms ease; }
            .thb-slide-panel.is-open { grid-template-rows: 1fr; opacity: 1; }
            .thb-slide-inner { overflow: hidden; }
            .thb-search-in { width: 100%; min-height: 40px; padding: 8px 12px; margin-top: 8px; border-radius: 10px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-text); font-size: 14.5px; outline: none; }
            .thb-filter-row { display: flex; gap: 6px; overflow-x: auto; padding: 8px 0 2px; scrollbar-width: none; }
            .thb-fchip { flex: 0 0 auto; min-height: 32px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--hb-field-border); background: var(--hb-card); color: var(--hb-muted); font-size: 11.5px; font-weight: 700; cursor: pointer; white-space: nowrap; }
            .thb-fchip.active { background: var(--hb-purple); border-color: var(--hb-purple); color: #fff; }

            .thb-body { flex: 1 1 0; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 10px 12px 44px; }
            .thb-container { max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }

            .thb-atomic-card { background: var(--hb-card); border-radius: 14px; overflow: hidden; border: 1px solid var(--hb-divider); border-right: 4px solid var(--c, #24cc8f); display: flex; flex-direction: column; transition: opacity 180ms ease; }
            .thb-atomic-card.is-paused { opacity: .66; }
            .thb-atomic-card.is-completed { opacity: .78; }
            .thb-ac-top { display: flex; align-items: flex-start; gap: 10px; padding: 12px 12px 8px; cursor: pointer; }
            .thb-ac-icon { width: 38px; height: 38px; border-radius: 11px; background: var(--hb-field); display: inline-flex; align-items: center; justify-content: center; font-size: 19px; flex-shrink: 0; }
            .thb-ac-main { flex: 1; min-width: 0; }
            .thb-ac-title { font-size: 14.5px; font-weight: 800; color: var(--hb-text); line-height: 1.4; display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
            .thb-ac-identity { font-size: 11.5px; color: var(--c, #24cc8f); margin-top: 2px; font-weight: 700; }
            .thb-ac-meta { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
            .thb-pill { display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 6px; font-size: 10.5px; font-weight: 700; background: var(--hb-field); color: var(--hb-muted); }
            .thb-pill.is-status-paused { color: var(--hb-amber); }
            .thb-pill.is-status-completed { color: var(--hb-green); }

            .thb-ac-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; padding: 0 12px 8px; }
            .thb-st-box { background: var(--hb-field); border-radius: 8px; padding: 5px 8px; text-align: center; }
            .thb-st-box strong { display: block; font-size: 12.5px; font-weight: 800; color: var(--hb-text); font-variant-numeric: tabular-nums; }
            .thb-st-box span { display: block; font-size: 10px; color: var(--hb-muted); }

            .thb-ac-actions { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; padding: 8px 12px 11px; border-top: 1px solid var(--hb-divider); }
            .thb-log-btn { min-height: 36px; border-radius: 9px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-muted); font-size: 11.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 4px; transition: transform 110ms ease, background-color 140ms ease, color 140ms ease; }
            .thb-log-btn:active { transform: scale(.96); }
            .thb-log-btn.is-full.active { background: rgba(36,204,143,.18); border-color: #24cc8f; color: #24cc8f; }
            .thb-log-btn.is-min.active { background: rgba(255,171,64,.18); border-color: #ffab40; color: #ffab40; }
            .thb-log-btn.is-skip.active { background: rgba(154,150,166,.22); border-color: #9a96a6; color: var(--hb-text); }

            .thb-trial-bar { height: 3px; background: rgba(255,255,255,.06); width: 100%; }
            .thb-trial-fill { height: 100%; background: var(--c, #24cc8f); transition: width 240ms ease; }

            .thb-card { display: flex; align-items: stretch; min-height: 62px; border-radius: 10px; background: var(--hb-card); overflow: hidden; border: 1px solid var(--hb-divider); }
            .thb-card.is-gray { opacity: .62; }
            .thb-card.is-gray .thb-item-title { text-decoration: line-through; color: var(--hb-text-done); }
            .thb-chk-strip { width: 48px; border: none; background: var(--strip-color, #4fc3f7); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }
            .thb-card.is-gray .thb-chk-strip { background: var(--hb-strip-off) !important; }
            .thb-chk-square { width: 24px; height: 24px; border-radius: 6px; background: rgba(255,255,255,.28); color: transparent; display: inline-flex; align-items: center; justify-content: center; }
            .thb-card.is-gray .thb-chk-square { background: #706d78; color: #fff; }
            .thb-card-main { flex: 1; min-width: 0; padding: 10px 12px; display: flex; flex-direction: column; justify-content: center; gap: 4px; cursor: pointer; text-align: right; }
            .thb-item-title { font-size: 14px; font-weight: 700; color: var(--hb-text); }
            .thb-item-note { font-size: 11.5px; color: var(--hb-muted); }

            .thb-empty { text-align: center; padding: 34px 16px; border-radius: 14px; background: var(--hb-card); color: var(--hb-muted); border: 1px dashed var(--hb-field-border); }
            .thb-empty strong { display: block; font-size: 14.5px; color: var(--hb-text); margin-bottom: 6px; }
            .thb-empty p { margin: 0; font-size: 12px; line-height: 1.65; }

            .thb-bottom-nav { position: relative; background: var(--hb-nav); border-top: 1px solid var(--hb-divider); padding: 6px 6px calc(6px + env(safe-area-inset-bottom, 0px)); display: grid; grid-template-columns: 1fr 1fr 68px 1fr 1fr; align-items: center; flex-shrink: 0; }
            .thb-nav-item { min-height: 50px; border: none; background: transparent; color: var(--hb-muted); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font-size: 11px; font-weight: 700; cursor: pointer; position: relative; }
            .thb-nav-item.active { color: #fff; }
            body.tilo-theme-day .thb-nav-item.active { color: var(--hb-purple); }
            .thb-nav-badge { position: absolute; top: 4px; left: calc(50% - 22px); min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px; background: var(--hb-purple); color: #fff; font-size: 10px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; }
            .thb-nav-badge.is-zero { display: none; }
            .thb-diamond-slot { display: flex; align-items: center; justify-content: center; position: relative; height: 50px; }
            .thb-diamond-fab { position: absolute; top: -22px; width: 50px; height: 50px; border-radius: 12px; border: none; background: var(--hb-purple); color: #fff; transform: rotate(45deg); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 6px 18px rgba(154,79,233,.45); }
            .thb-diamond-fab > svg { transform: rotate(-45deg); width: 24px; height: 24px; }

            .thb-sheet-backdrop {
                position: fixed; inset: 0; z-index: 2147483180; background: rgba(10,8,16,.74);
                display: flex; align-items: flex-end; justify-content: center;
                opacity: 0; pointer-events: none !important; visibility: hidden !important;
                transition: opacity 180ms ease;
            }
            #thb-overlay.is-visible .thb-sheet-backdrop.is-open {
                opacity: 1; pointer-events: auto !important; visibility: visible !important;
            }
            @media (min-width: 640px) { .thb-sheet-backdrop { align-items: center; padding: 16px; } }
            .thb-sheet { width: 100%; max-width: 520px; max-height: 92dvh; background: var(--hb-card); border: 1px solid var(--hb-field-border); border-radius: 20px 20px 0 0; display: flex; flex-direction: column; overflow: hidden; transform: translateY(100%); transition: transform 240ms var(--hb-ease); }
            .thb-sheet-backdrop.is-open .thb-sheet { transform: translateY(0); }
            @media (min-width: 640px) { .thb-sheet { border-radius: 18px; transform: translateY(18px); } }
            .thb-sheet-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid var(--hb-divider); flex-shrink: 0; }
            .thb-sheet-body { flex: 1 1 auto; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 14px 16px 18px; display: flex; flex-direction: column; gap: 12px; }
            .thb-sheet-foot { padding: 10px 16px calc(10px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--hb-divider); display: flex; gap: 8px; flex-shrink: 0; }

            .thb-label { display: block; font-size: 11.5px; font-weight: 700; color: var(--hb-muted); margin-bottom: 5px; }
            .thb-input, .thb-textarea, .thb-select { width: 100%; min-height: 42px; padding: 9px 11px; border-radius: 10px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-text); font-size: 14px; outline: none; }
            .thb-textarea { min-height: 62px; resize: vertical; line-height: 1.55; }
            .thb-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
            .thb-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 4px; border-radius: 10px; background: var(--hb-field); border: 1px solid var(--hb-divider); }
            .thb-seg.cols2 { grid-template-columns: 1fr 1fr; }
            .thb-seg-btn { min-height: 34px; border: none; border-radius: 7px; background: transparent; color: var(--hb-muted); font-size: 12px; font-weight: 700; cursor: pointer; }
            .thb-seg-btn.active { background: var(--hb-purple); color: #fff; }
            .thb-days-row { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
            .thb-day-btn { min-height: 38px; border-radius: 9px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-muted); font-size: 12px; font-weight: 800; cursor: pointer; }
            .thb-day-btn.active { background: var(--hb-purple); border-color: var(--hb-purple); color: #fff; }
            .thb-color-row { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; }
            .thb-c-dot { width: 28px; height: 28px; border-radius: 8px; border: 2px solid transparent; cursor: pointer; }
            .thb-c-dot.active { border-color: var(--hb-text); box-shadow: 0 0 0 2px var(--hb-purple); }
            .thb-ic-btn { width: 34px; height: 34px; border-radius: 9px; border: 1px solid var(--hb-field-border); background: var(--hb-field); font-size: 17px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
            .thb-ic-btn.active { border-color: var(--hb-purple); background: rgba(154,79,233,.22); }

            .thb-loop-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
            .thb-loop-card { background: var(--hb-field); border: 1px solid var(--hb-divider); border-radius: 10px; padding: 9px 10px; }
            .thb-loop-card strong { display: block; font-size: 11px; color: var(--hb-purple-hi); margin-bottom: 3px; }
            .thb-loop-card span { display: block; font-size: 12px; color: var(--hb-text); line-height: 1.45; }

            .thb-cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; }
            .thb-cal-cell { min-height: 36px; border-radius: 8px; border: 1px solid var(--hb-divider); background: var(--hb-field); color: var(--hb-muted); font-size: 11px; font-weight: 700; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; }
            .thb-cal-cell.is-full { background: rgba(36,204,143,.22); border-color: #24cc8f; color: #24cc8f; }
            .thb-cal-cell.is-min { background: rgba(255,171,64,.22); border-color: #ffab40; color: #ffab40; }
            .thb-cal-cell.is-skip { background: rgba(154,150,166,.22); border-color: #9a96a6; color: var(--hb-text); }
            .thb-cal-cell.is-missed { background: rgba(255,107,110,.1); border-color: rgba(255,107,110,.35); color: #ff6b6e; }
            .thb-cal-cell.is-selected { box-shadow: 0 0 0 2px var(--hb-purple); }

            .thb-adv-toggle { width: 100%; border: 1px dashed var(--hb-field-border); background: transparent; color: var(--hb-text); border-radius: 10px; padding: 9px 12px; font-size: 12px; font-weight: 800; cursor: pointer; display: flex; justify-content: space-between; align-items: center; }
            .thb-primary-btn { flex: 1; min-height: 44px; border-radius: 11px; border: none; background: var(--hb-purple); color: #fff; font-size: 13.5px; font-weight: 800; cursor: pointer; }
            .thb-danger-btn { min-height: 44px; padding: 0 13px; border-radius: 11px; border: 1px solid var(--hb-danger); background: var(--hb-danger-soft); color: var(--hb-danger); font-size: 12.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; }
            .thb-ghost-btn { min-height: 36px; padding: 0 11px; border-radius: 9px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-text); font-size: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; }

            html body > #thb-toast {
                position: fixed !important; bottom: calc(78px + env(safe-area-inset-bottom, 0px)); left: 50%;
                z-index: 2147483640 !important; background: #2f2b3a; color: #f4f2f9; border: 1px solid #4a435c;
                padding: 8px 12px; border-radius: 12px; font-family: Vazirmatn, Tahoma, sans-serif; font-size: 12.5px;
                font-weight: 700; display: flex !important; align-items: center; gap: 10px; max-width: 92vw;
                direction: rtl; opacity: 0; transform: translate(-50%, 12px); pointer-events: none !important; transition: opacity 180ms ease, transform 200ms ease;
            }
            html body > #thb-toast.is-show { opacity: 1; transform: translate(-50%, 0); pointer-events: auto !important; }
            .thb-toast-undo { border: none; background: rgba(154,79,233,.28); color: #e4ccff; border-radius: 8px; padding: 4px 9px; font-size: 11.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; }

            @media (prefers-reduced-motion: reduce) {
                #thb-overlay, #thb-overlay *, #thb-toast, #thb-cal-fab, #thb-cal-strip, #thb-cal-strip * {
                    animation: none !important; transition-duration: 0.01ms !important;
                }
            }
            @media print { #thb-overlay, #thb-toast, #thb-cal-fab, #thb-cal-strip { display: none !important; } }
        `;
        document.head.appendChild(style);
    }

    /* ==================== رندر کارت‌های عادت، روزانه و کارها ==================== */

    function matchesSearch(item) {
        const q = uiState.searchQuery.trim().toLowerCase();
        if (!q) return true;
        return `${item.title || ''} ${item.note || ''} ${item.identity || ''} ${item.minVersion || ''}`.toLowerCase().includes(q);
    }

    function formatDaysLabel(days) {
        if (!Array.isArray(days) || days.length === 7) return 'هر روز';
        const s = days.slice().sort((a, b) => a - b);
        if (s.join(',') === '0,1,2,3,4') return 'شنبه تا چهارشنبه';
        if (s.join(',') === '5,6') return 'آخر هفته';
        return s.map(i => WEEKDAYS_SHORT[i]).join('، ');
    }

    function renderHabitsListHtml() {
        const todayISO = getTehranTodayISO();
        let list = uiState.store.habits.filter(matchesSearch);
        if (uiState.filterHabits !== 'all') list = list.filter(h => (h.status || 'active') === uiState.filterHabits);
        if (!list.length) {
            return `<div class="thb-empty"><strong>عادتی در این بخش نیست</strong><p>با دکمه لوزی بنفش (+) پایین، یک عادت جدید همراه با هویت، نسخه حداقلی و چرخه چهارمرحله‌ای Atomic Habits بساز.</p></div>`;
        }
        return list.map(h => {
            const st = computeHabitStats(h, todayISO);
            const todayStatus = (h.logs && h.logs[todayISO] && h.logs[todayISO].status) || '';
            const cat = HABIT_CATEGORIES.find(c => c.id === h.category) || HABIT_CATEGORIES[4];
            const statusLabel = HABIT_STATUSES[h.status]?.label || 'فعال';
            return `<article class="thb-atomic-card is-${h.status || 'active'}" style="--c:${h.color};" data-habit-id="${h.id}">
                <div class="thb-ac-top" data-act="open-detail" data-id="${h.id}">
                    <span class="thb-ac-icon">${escapeHtml(h.icon || cat.icon)}</span>
                    <div class="thb-ac-main">
                        <div class="thb-ac-title">
                            <span>${escapeHtml(h.title)}</span>
                            ${h.status !== 'active' ? `<span class="thb-pill is-status-${h.status}">${statusLabel}</span>` : ''}
                        </div>
                        ${h.identity ? `<div class="thb-ac-identity">هویت: ${escapeHtml(h.identity)}</div>` : ''}
                        <div class="thb-ac-meta">
                            <span class="thb-pill">${escapeHtml(cat.label)}</span>
                            <span class="thb-pill">${formatDaysLabel(h.days)}</span>
                            ${h.durationMins > 0 ? `<span class="thb-pill">${toFaDigits(h.durationMins)} دقیقه</span>` : ''}
                            ${h.cueTime ? `<span class="thb-pill">نشانه: ${escapeHtml(h.cueTime)}</span>` : ''}
                            ${h.minVersion ? `<span class="thb-pill">حداقل: ${escapeHtml(h.minVersion)}</span>` : ''}
                        </div>
                    </div>
                </div>
                <div class="thb-ac-stats">
                    <div class="thb-st-box"><strong>${toFaDigits(st.streak)} روز</strong><span>زنجیره</span></div>
                    <div class="thb-st-box"><strong>${toFaDigits(st.adherence)}%</strong><span>پایبندی</span></div>
                    <div class="thb-st-box"><strong>${toFaDigits(st.fullCount)} / ${toFaDigits(st.minCount)}</strong><span>کامل / حداقلی</span></div>
                </div>
                <div class="thb-ac-actions">
                    <button type="button" class="thb-log-btn is-full ${todayStatus === 'full' ? 'active' : ''}" data-act="log-habit" data-id="${h.id}" data-status="full">✓ کامل</button>
                    <button type="button" class="thb-log-btn is-min ${todayStatus === 'min' ? 'active' : ''}" data-act="log-habit" data-id="${h.id}" data-status="min">◐ حداقلی</button>
                    <button type="button" class="thb-log-btn is-skip ${todayStatus === 'skip' ? 'active' : ''}" data-act="log-habit" data-id="${h.id}" data-status="skip">— انجام‌نشد</button>
                </div>
                ${st.trialDays > 0 ? `<div class="thb-trial-bar" title="دوره آزمایشی: ${toFaDigits(st.trialProgress)} از ${toFaDigits(st.trialDays)} روز"><div class="thb-trial-fill" style="width:${st.trialPct}%"></div></div>` : ''}
            </article>`;
        }).join('');
    }

    function renderDailiesListHtml(todayISO) {
        const todayIdx = getTehranDayIndex(todayISO);
        if (!uiState.store.dailies.length) return `<div class="thb-empty"><strong>کار روزانه‌ای تعریف نشده</strong><p>کارهای تکراری را با دکمه لوزی بنفش (+) بساز.</p></div>`;
        let list = uiState.store.dailies.filter(matchesSearch);
        if (uiState.filterDailies === 'due') list = list.filter(d => d.days.includes(todayIdx));
        else if (uiState.filterDailies === 'left') list = list.filter(d => d.days.includes(todayIdx) && !d.doneDates[todayISO]);
        else if (uiState.filterDailies === 'done') list = list.filter(d => Boolean(d.doneDates[todayISO]));
        if (!list.length) return `<div class="thb-empty"><strong>موردی برای نمایش نیست</strong><p>فیلتر بالا را تغییر بده.</p></div>`;

        return list.map(d => {
            const done = Boolean(d.doneDates[todayISO]);
            return `<article class="thb-card ${done ? 'is-gray' : ''}">
                <button type="button" class="thb-chk-strip" data-act="toggle-daily" data-id="${d.id}" style="--strip-color:${d.color};"><span class="thb-chk-square">${done ? ICONS.check : ''}</span></button>
                <div class="thb-card-main" data-act="edit-item" data-type="dailies" data-id="${d.id}">
                    <span class="thb-item-title">${escapeHtml(d.title)}</span>
                    <span class="thb-item-note">${formatDaysLabel(d.days)} · زنجیره ${toFaDigits(d.streak || 0)}</span>
                </div>
            </article>`;
        }).join('');
    }

    function renderTodosListHtml() {
        if (!uiState.store.todos.length) return `<div class="thb-empty"><strong>لیست کارها خالی است</strong><p>کارهای یک‌باره را با دکمه لوزی بنفش (+) ثبت کن.</p></div>`;
        let list = uiState.store.todos.filter(matchesSearch);
        if (uiState.filterTodos === 'active') list = list.filter(t => !t.done);
        else if (uiState.filterTodos === 'done') list = list.filter(t => t.done);
        else if (uiState.filterTodos === 'high') list = list.filter(t => !t.done && t.priority === 'high');
        list = list.slice().sort((a, b) => (a.done !== b.done ? (a.done ? 1 : -1) : ((PRIORITIES[a.priority]?.rank ?? 1) - (PRIORITIES[b.priority]?.rank ?? 1))));
        if (!list.length) return `<div class="thb-empty"><strong>موردی برای نمایش نیست</strong><p>فیلتر بالا را تغییر بده.</p></div>`;

        return list.map(t => {
            const p = PRIORITIES[t.priority] || PRIORITIES.medium;
            return `<article class="thb-card ${t.done ? 'is-gray' : ''}">
                <button type="button" class="thb-chk-strip" data-act="toggle-todo" data-id="${t.id}" style="--strip-color:${t.color};"><span class="thb-chk-square">${t.done ? ICONS.check : ''}</span></button>
                <div class="thb-card-main" data-act="edit-item" data-type="todos" data-id="${t.id}">
                    <span class="thb-item-title">${escapeHtml(t.title)}</span>
                    <span class="thb-item-note">اولویت ${p.label}${t.dueDate ? ` · ${escapeHtml(t.dueDate)}` : ''}</span>
                </div>
            </article>`;
        }).join('');
    }

    /* ==================== عملیات ثبت، ویرایش و جزئیات ==================== */

    function logHabitForDate(habitId, iso, status, note) {
        const h = uiState.store.habits.find(x => x.id === habitId);
        if (!h) return;
        pushUndoSnapshot('ثبت وضعیت عادت');
        if (!h.logs || typeof h.logs !== 'object') h.logs = {};
        const prev = h.logs[iso] || {};
        const nextStatus = status === undefined ? (prev.status || '') : (prev.status === status && note === undefined ? '' : status);
        const nextNote = note === undefined ? (prev.note || '') : String(note || '').trim().slice(0, 240);

        if (!nextStatus && !nextNote) delete h.logs[iso];
        else h.logs[iso] = { status: nextStatus, note: nextNote, at: Date.now() };

        if (iso === getTehranTodayISO()) {
            h.lastDate = iso;
            h.countToday = nextStatus === 'full' || nextStatus === 'min' ? 1 : 0;
        }
        uiState.store = saveStore(uiState.store);

        const label = nextStatus === 'full' ? 'انجام کامل ثبت شد'
            : (nextStatus === 'min' ? 'انجام حداقلی ثبت شد — زنجیره حفظ شد'
                : (nextStatus === 'skip' ? 'ثبت شد: امروز انجام نشد (شروع دوباره فردا)' : 'ثبت امروز برداشته شد'));
        showToast(label, true);
        updateHeaderAndNav();
        renderActiveList();
        if (uiState.sheetMode === 'detail' && uiState.detailHabitId === habitId) renderDetailSheet();
    }

    function openHabitDetail(habitId) {
        const h = uiState.store.habits.find(x => x.id === habitId);
        if (!h) return;
        uiState.sheetMode = 'detail';
        uiState.detailHabitId = habitId;
        uiState.detailSelectedDate = getTehranTodayISO();
        renderDetailSheet();
        const bd = document.getElementById('thb-sheet-backdrop');
        if (bd) { bd.setAttribute('aria-hidden', 'false'); requestAnimationFrame(() => bd.classList.add('is-open')); }
    }

    function renderDetailSheet() {
        const h = uiState.store.habits.find(x => x.id === uiState.detailHabitId);
        const sheet = document.getElementById('thb-sheet');
        if (!h || !sheet) return;

        const todayISO = getTehranTodayISO();
        const st = computeHabitStats(h, todayISO);
        const rangeDays = uiState.detailRange === 'month' ? 28 : 7;
        const calCells = [];
        for (let i = rangeDays - 1; i >= 0; i--) {
            const iso = addDaysISO(todayISO, -i);
            const entry = h.logs && h.logs[iso];
            const sched = isScheduledOnDate(h, iso);
            let cls = '', sym = '';
            if (entry && entry.status === 'full') { cls = 'is-full'; sym = '✓'; }
            else if (entry && entry.status === 'min') { cls = 'is-min'; sym = '◐'; }
            else if (entry && entry.status === 'skip') { cls = 'is-skip'; sym = '—'; }
            else if (sched && iso < todayISO && (!h.startDate || iso >= h.startDate)) { cls = 'is-missed'; sym = '×'; }
            if (iso === uiState.detailSelectedDate) cls += ' is-selected';
            calCells.push(`<button type="button" class="thb-cal-cell ${cls}" data-act="pick-detail-date" data-date="${iso}" title="${getShortFaDate(iso)}"><span>${getDayNumFa(iso)}</span><span style="font-size:9px;">${sym || (entry?.note ? '•' : '')}</span></button>`);
        }

        const selISO = uiState.detailSelectedDate;
        const selEntry = (h.logs && h.logs[selISO]) || { status: '', note: '' };
        const loop = h.loop || {};

        sheet.innerHTML = `
            <div class="thb-sheet-head">
                <strong style="font-size:15px;">${escapeHtml(h.icon || '🌱')} ${escapeHtml(h.title)}</strong>
                <div style="display:flex;gap:4px;">
                    <button type="button" class="thb-ghost-btn" data-act="edit-detail-habit">${ICONS.edit} ویرایش</button>
                    <button type="button" class="thb-icon-btn" data-act="close-sheet" aria-label="بستن">${ICONS.close}</button>
                </div>
            </div>
            <div class="thb-sheet-body">
                ${h.identity ? `<div class="thb-pill" style="align-self:flex-start;color:${h.color};">هویت: ${escapeHtml(h.identity)}</div>` : ''}
                ${h.note ? `<div style="font-size:12.5px;color:var(--hb-muted);line-height:1.55;">${escapeHtml(h.note)}</div>` : ''}
                <div class="thb-ac-stats" style="padding:0;">
                    <div class="thb-st-box"><strong>${toFaDigits(st.streak)} روز</strong><span>زنجیره فعلی</span></div>
                    <div class="thb-st-box"><strong>${toFaDigits(st.adherence)}%</strong><span>درصد پایبندی</span></div>
                    <div class="thb-st-box"><strong>${toFaDigits(st.missedCount)}</strong><span>ازدست‌رفته</span></div>
                </div>
                <div class="thb-ac-stats" style="padding:0;">
                    <div class="thb-st-box"><strong>${toFaDigits(st.fullCount)}</strong><span>انجام کامل</span></div>
                    <div class="thb-st-box"><strong>${toFaDigits(st.minCount)}</strong><span>انجام حداقلی</span></div>
                    <div class="thb-st-box"><strong>${st.trialDays > 0 ? `${toFaDigits(st.trialProgress)}/${toFaDigits(st.trialDays)}` : '—'}</strong><span>دوره آزمایشی</span></div>
                </div>
                <div>
                    <span class="thb-label">چرخه چهارمرحله‌ای Atomic Habits</span>
                    <div class="thb-loop-grid">
                        <div class="thb-loop-card"><strong>۱. نشانه (Cue)</strong><span>${escapeHtml(loop.cue || h.cueTime || 'تعریف نشده')}</span></div>
                        <div class="thb-loop-card"><strong>۲. اشتیاق (Craving)</strong><span>${escapeHtml(loop.craving || 'تعریف نشده')}</span></div>
                        <div class="thb-loop-card"><strong>۳. رفتار (Response)</strong><span>${escapeHtml(loop.response || h.minVersion || h.title)}</span></div>
                        <div class="thb-loop-card"><strong>۴. پاداش (Reward)</strong><span>${escapeHtml(loop.reward || 'تعریف نشده')}</span></div>
                    </div>
                </div>
                <div>
                    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
                        <span class="thb-label" style="margin:0;">تقویم عملکرد واقعی</span>
                        <div class="thb-seg cols2" style="width:140px;padding:2px;">
                            <button type="button" class="thb-seg-btn ${uiState.detailRange === 'week' ? 'active' : ''}" data-act="detail-range" data-val="week" style="min-height:28px;font-size:11px;">۷ روز</button>
                            <button type="button" class="thb-seg-btn ${uiState.detailRange === 'month' ? 'active' : ''}" data-act="detail-range" data-val="month" style="min-height:28px;font-size:11px;">۲۸ روز</button>
                        </div>
                    </div>
                    <div class="thb-cal-grid">${calCells.join('')}</div>
                </div>
                <div style="background:var(--hb-field);border:1px solid var(--hb-divider);border-radius:11px;padding:10px;display:flex;flex-direction:column;gap:8px;">
                    <div style="font-size:12px;font-weight:800;">ثبت و یادداشت روز ${getShortFaDate(selISO)}</div>
                    <div class="thb-ac-actions" style="padding:0;border:none;">
                        <button type="button" class="thb-log-btn is-full ${selEntry.status === 'full' ? 'active' : ''}" data-act="detail-log" data-status="full">✓ کامل</button>
                        <button type="button" class="thb-log-btn is-min ${selEntry.status === 'min' ? 'active' : ''}" data-act="detail-log" data-status="min">◐ حداقلی</button>
                        <button type="button" class="thb-log-btn is-skip ${selEntry.status === 'skip' ? 'active' : ''}" data-act="detail-log" data-status="skip">— انجام‌نشد</button>
                    </div>
                    <div style="display:flex;gap:6px;">
                        <input type="text" id="thb-detail-note-in" class="thb-input" placeholder="یادداشت این روز..." value="${escapeHtml(selEntry.note || '')}" style="min-height:38px;" />
                        <button type="button" class="thb-ghost-btn" data-act="save-detail-note">ذخیره</button>
                    </div>
                </div>
            </div>
        `;
    }

    function openFormSheet(type, item = null) {
        uiState.sheetMode = 'form';
        uiState.editingType = type || uiState.activeTab;
        uiState.editingId = item ? item.id : null;
        uiState.formAdvancedOpen = Boolean(item && (item.loop?.craving || item.loop?.reward || item.loop?.response || item.durationMins || item.trialDays));

        const todayISO = getTehranTodayISO();
        if (item) {
            uiState.form = {
                title: item.title || '', note: item.note || '', identity: item.identity || '',
                category: item.category || 'routine', icon: item.icon || '🌱', color: normalizeHex6(item.color, '#24cc8f'),
                cueTime: item.cueTime || '', days: Array.isArray(item.days) ? item.days.slice() : [0, 1, 2, 3, 4, 5, 6],
                durationMins: Number(item.durationMins) || 0, minVersion: item.minVersion || '',
                startDate: item.startDate || todayISO, trialDays: Number(item.trialDays) || 0, status: item.status || 'active',
                cue: item.loop?.cue || '', craving: item.loop?.craving || '', response: item.loop?.response || '', reward: item.loop?.reward || '',
                priority: item.priority || 'medium', dueDate: item.dueDate || ''
            };
        } else {
            uiState.form = {
                title: '', note: '', identity: '', category: 'routine', icon: '🌱',
                color: uiState.editingType === 'todos' ? '#9a4fe9' : '#24cc8f',
                cueTime: '', days: [0, 1, 2, 3, 4, 5, 6], durationMins: 10, minVersion: '',
                startDate: todayISO, trialDays: 21, status: 'active',
                cue: '', craving: '', response: '', reward: '', priority: 'medium', dueDate: ''
            };
        }
        renderFormSheet();
        const bd = document.getElementById('thb-sheet-backdrop');
        if (bd) { bd.setAttribute('aria-hidden', 'false'); requestAnimationFrame(() => bd.classList.add('is-open')); }
    }

    function renderFormSheet() {
        const sheet = document.getElementById('thb-sheet');
        if (!sheet) return;
        const isEdit = Boolean(uiState.editingId);
        const type = uiState.editingType;
        const f = uiState.form;
        const safeCol = normalizeHex6(f.color, '#24cc8f');

        let fieldsHtml = '';
        if (type === 'habits') {
            fieldsHtml = `
                <div>
                    <label class="thb-label" for="thb-f-identity">هویت موردنظر (مثال: من فردی منظم هستم)</label>
                    <input type="text" id="thb-f-identity" class="thb-input" value="${escapeHtml(f.identity)}" placeholder="من فردی هستم که..." />
                </div>
                <div class="thb-grid-2">
                    <div>
                        <label class="thb-label" for="thb-f-cat">دسته‌بندی</label>
                        <select id="thb-f-cat" class="thb-select">${HABIT_CATEGORIES.map(c => `<option value="${c.id}" ${f.category === c.id ? 'selected' : ''}>${c.icon} ${c.label}</option>`).join('')}</select>
                    </div>
                    <div>
                        <label class="thb-label" for="thb-f-status">وضعیت</label>
                        <select id="thb-f-status" class="thb-select">${Object.values(HABIT_STATUSES).map(s => `<option value="${s.id}" ${f.status === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}</select>
                    </div>
                </div>
                <div>
                    <span class="thb-label">آیکون عادت</span>
                    <div class="thb-color-row">${HABIT_ICONS.map(ic => `<button type="button" class="thb-ic-btn ${f.icon === ic ? 'active' : ''}" data-act="pick-icon" data-icon="${ic}">${ic}</button>`).join('')}</div>
                </div>
                <div class="thb-grid-2">
                    <div><label class="thb-label" for="thb-f-cueTime">زمان / نشانه اجرا</label><input type="text" id="thb-f-cueTime" class="thb-input" value="${escapeHtml(f.cueTime)}" placeholder="مثلاً: بعد از صبحانه" /></div>
                    <div><label class="thb-label" for="thb-f-min">نسخه حداقلی (روز سخت)</label><input type="text" id="thb-f-min" class="thb-input" value="${escapeHtml(f.minVersion)}" placeholder="مثلاً: فقط ۲ صفحه" /></div>
                </div>
                <div>
                    <span class="thb-label">روزهای تکرار</span>
                    <div class="thb-days-row">${WEEKDAYS_SHORT.map((lbl, idx) => `<button type="button" class="thb-day-btn ${f.days.includes(idx) ? 'active' : ''}" data-act="toggle-day" data-day="${idx}">${lbl}</button>`).join('')}</div>
                </div>
                <button type="button" class="thb-adv-toggle" data-act="toggle-adv">
                    <span>چرخه ۴ مرحله‌ای Atomic Habits و دوره آزمایشی</span>
                    <span>${uiState.formAdvancedOpen ? '▴' : '▾'}</span>
                </button>
                ${uiState.formAdvancedOpen ? `
                    <div class="thb-grid-2">
                        <div><label class="thb-label" for="thb-f-dur">مدت زمان (دقیقه)</label><input type="number" id="thb-f-dur" class="thb-input" min="0" value="${f.durationMins || 0}" /></div>
                        <div><label class="thb-label" for="thb-f-trial">دوره آزمایشی (روز)</label><input type="number" id="thb-f-trial" class="thb-input" min="0" value="${f.trialDays || 0}" /></div>
                    </div>
                    <div><label class="thb-label" for="thb-f-start">تاریخ شروع</label><input type="date" id="thb-f-start" class="thb-input" dir="ltr" value="${escapeHtml(f.startDate || getTehranTodayISO())}" /></div>
                    <div><label class="thb-label" for="thb-f-cue">۱. Cue (نشانه شروع)</label><input type="text" id="thb-f-cue" class="thb-input" value="${escapeHtml(f.cue)}" placeholder="چه اتفاقی این عادت را یادآوری می‌کند؟" /></div>
                    <div><label class="thb-label" for="thb-f-craving">۲. Craving (دلیل و اشتیاق)</label><input type="text" id="thb-f-craving" class="thb-input" value="${escapeHtml(f.craving)}" placeholder="چرا انجام دادنش برایت ارزشمند است؟" /></div>
                    <div><label class="thb-label" for="thb-f-response">۳. Response (رفتار واقعی)</label><input type="text" id="thb-f-response" class="thb-input" value="${escapeHtml(f.response)}" placeholder="دقیقاً چه کاری انجام می‌دهی؟" /></div>
                    <div><label class="thb-label" for="thb-f-reward">۴. Reward (پاداش)</label><input type="text" id="thb-f-reward" class="thb-input" value="${escapeHtml(f.reward)}" placeholder="حس خوب یا پاداش بلافاصله بعد از انجام" /></div>
                ` : ''}
            `;
        } else if (type === 'dailies') {
            fieldsHtml = `<div><span class="thb-label">روزهای تکرار</span><div class="thb-days-row">${WEEKDAYS_SHORT.map((lbl, idx) => `<button type="button" class="thb-day-btn ${f.days.includes(idx) ? 'active' : ''}" data-act="toggle-day" data-day="${idx}">${lbl}</button>`).join('')}</div></div>`;
        } else {
            fieldsHtml = `<div class="thb-grid-2">
                <div><span class="thb-label">اولویت</span><div class="thb-seg">
                    <button type="button" class="thb-seg-btn ${f.priority === 'low' ? 'active' : ''}" data-act="set-prio" data-val="low">کم</button>
                    <button type="button" class="thb-seg-btn ${f.priority === 'medium' ? 'active' : ''}" data-act="set-prio" data-val="medium">متوسط</button>
                    <button type="button" class="thb-seg-btn ${f.priority === 'high' ? 'active' : ''}" data-act="set-prio" data-val="high">زیاد</button>
                </div></div>
                <div><label class="thb-label" for="thb-f-due">سررسید (اختیاری)</label><input type="date" id="thb-f-due" class="thb-input" dir="ltr" value="${escapeHtml(f.dueDate)}" /></div>
            </div>`;
        }

        sheet.innerHTML = `
            <div class="thb-sheet-head">
                <strong style="font-size:15px;">${isEdit ? 'ویرایش' : 'افزودن'} ${type === 'habits' ? 'عادت' : (type === 'dailies' ? 'کار روزانه' : 'کار')}</strong>
                <button type="button" class="thb-icon-btn" data-act="close-sheet" aria-label="بستن">${ICONS.close}</button>
            </div>
            <div class="thb-sheet-body">
                ${!isEdit ? `<div class="thb-seg">
                    <button type="button" class="thb-seg-btn ${type === 'habits' ? 'active' : ''}" data-act="set-form-type" data-val="habits">عادت</button>
                    <button type="button" class="thb-seg-btn ${type === 'dailies' ? 'active' : ''}" data-act="set-form-type" data-val="dailies">روزانه</button>
                    <button type="button" class="thb-seg-btn ${type === 'todos' ? 'active' : ''}" data-act="set-form-type" data-val="todos">کار</button>
                </div>` : ''}
                <div><label class="thb-label" for="thb-f-title">نام</label><input type="text" id="thb-f-title" class="thb-input" value="${escapeHtml(f.title)}" placeholder="مثلاً: مطالعه کتاب" /></div>
                <div><span class="thb-label">رنگ</span><div class="thb-color-row">${HABITICA_COLORS.map(c => `<button type="button" class="thb-c-dot ${safeCol === c.hex.toLowerCase() ? 'active' : ''}" style="background:${c.hex};" data-act="pick-color" data-color="${c.hex}"></button>`).join('')}</div></div>
                ${fieldsHtml}
                <div><label class="thb-label" for="thb-f-note">توضیحات و هدف (اختیاری)</label><textarea id="thb-f-note" class="thb-textarea">${escapeHtml(f.note)}</textarea></div>
            </div>
            <div class="thb-sheet-foot">
                <button type="button" class="thb-primary-btn" data-act="submit-form">${isEdit ? 'ذخیره تغییرات' : 'افزودن'}</button>
                ${isEdit ? `<button type="button" class="thb-danger-btn" data-act="delete-item">${ICONS.trash} حذف</button>` : ''}
            </div>
        `;
    }

    function submitForm() {
        const f = uiState.form;
        const title = String(f.title || '').trim();
        if (!title) { showToast('نام را وارد کن', false); return; }

        const type = uiState.editingType;
        const isEdit = Boolean(uiState.editingId);
        const todayISO = getTehranTodayISO();
        rememberCustomColor(f.color);
        pushUndoSnapshot(isEdit ? 'ویرایش' : 'افزودن');

        if (type === 'habits') {
            const payload = {
                title, note: String(f.note || '').trim(), identity: String(f.identity || '').trim(),
                category: f.category || 'routine', icon: f.icon || '🌱', color: normalizeHex6(f.color, '#24cc8f'),
                cueTime: String(f.cueTime || '').trim(),
                days: Array.isArray(f.days) && f.days.length ? f.days.slice().sort((a, b) => a - b) : [0, 1, 2, 3, 4, 5, 6],
                durationMins: Math.max(0, Math.floor(Number(f.durationMins) || 0)),
                minVersion: String(f.minVersion || '').trim(),
                startDate: /^\d{4}-\d{2}-\d{2}$/.test(f.startDate || '') ? f.startDate : todayISO,
                trialDays: Math.max(0, Math.floor(Number(f.trialDays) || 0)),
                status: HABIT_STATUSES[f.status] ? f.status : 'active',
                loop: {
                    cue: String(f.cue || f.cueTime || '').trim(),
                    craving: String(f.craving || '').trim(),
                    response: String(f.response || '').trim(),
                    reward: String(f.reward || '').trim()
                }
            };
            if (isEdit) {
                const target = uiState.store.habits.find(h => h.id === uiState.editingId);
                if (target) Object.assign(target, payload);
            } else {
                uiState.store.habits.unshift(Object.assign({ id: generateId('hb'), logs: {}, mode: 'positive', positiveOnly: true, createdAt: Date.now() }, payload));
            }
        } else if (type === 'dailies') {
            const days = Array.isArray(f.days) && f.days.length ? f.days.slice().sort((a, b) => a - b) : [0, 1, 2, 3, 4, 5, 6];
            if (isEdit) {
                const t = uiState.store.dailies.find(d => d.id === uiState.editingId);
                if (t) Object.assign(t, { title, note: f.note || '', color: f.color, days });
            } else {
                uiState.store.dailies.unshift({ id: generateId('dl'), title, note: f.note || '', color: f.color, days, doneDates: {}, streak: 0, createdAt: Date.now() });
            }
        } else {
            if (isEdit) {
                const t = uiState.store.todos.find(x => x.id === uiState.editingId);
                if (t) Object.assign(t, { title, note: f.note || '', color: f.color, priority: f.priority || 'medium', dueDate: f.dueDate || '' });
            } else {
                uiState.store.todos.unshift({ id: generateId('td'), title, note: f.note || '', color: f.color, priority: f.priority || 'medium', dueDate: f.dueDate || '', done: false, doneAt: null, createdAt: Date.now() });
            }
        }

        uiState.activeTab = type;
        uiState.store = saveStore(uiState.store);
        closeSheet();
        updateHeaderAndNav();
        renderActiveList();
        showToast(isEdit ? 'تغییرات ذخیره شد' : 'ذخیره شد', true);
    }

    function deleteEditingItem() {
        if (!uiState.editingId || !window.confirm('این مورد حذف شود؟')) return;
        pushUndoSnapshot('حذف');
        const type = uiState.editingType;
        uiState.store[type] = (uiState.store[type] || []).filter(x => x.id !== uiState.editingId);
        uiState.store = saveStore(uiState.store);
        uiState.editingId = null;
        closeSheet();
        updateHeaderAndNav();
        renderActiveList();
        showToast('حذف شد', true);
    }

    function closeSheet() {
        uiState.sheetMode = null;
        const bd = document.getElementById('thb-sheet-backdrop');
        if (bd) { bd.classList.remove('is-open'); bd.setAttribute('aria-hidden', 'true'); }
    }

    /* ==================== اسکلت اصلی Overlay ==================== */

    function ensureOverlay() {
        let ov = document.getElementById('thb-overlay');
        if (ov) return ov;
        ov = document.createElement('section');
        ov.id = 'thb-overlay';
        ov.setAttribute('aria-label', 'عادت‌ها و Atomic Habits');
        ov.innerHTML = `
            <header class="thb-header">
                <div class="thb-header-row">
                    <div class="thb-h-left">
                        <button type="button" class="thb-icon-btn" data-act="close" aria-label="بستن">${ICONS.close}</button>
                        <div><h2 class="thb-title" id="thb-hdr-title">عادت‌ها</h2><p class="thb-subtitle" id="thb-hdr-sub"></p></div>
                    </div>
                    <div class="thb-h-right">
                        <button type="button" class="thb-icon-btn" id="thb-undo-btn" data-act="undo" disabled aria-label="برگرداندن">${ICONS.undo}</button>
                        <button type="button" class="thb-icon-btn" id="thb-search-btn" data-act="toggle-search" aria-label="جستجو">${ICONS.search}</button>
                        <button type="button" class="thb-icon-btn" id="thb-filter-btn" data-act="toggle-filter" aria-label="فیلتر">${ICONS.filter}</button>
                    </div>
                </div>
                <div class="thb-slide-panel" id="thb-search-panel"><div class="thb-slide-inner"><input type="search" id="thb-search-in" class="thb-search-in" placeholder="جستجو در نام، هویت یا یادداشت..." /></div></div>
                <div class="thb-slide-panel" id="thb-filter-panel"><div class="thb-slide-inner"><div class="thb-filter-row" id="thb-filter-row"></div></div></div>
            </header>
            <div class="thb-body" id="thb-body"><div class="thb-container" id="thb-list-slot"></div></div>
            <nav class="thb-bottom-nav" aria-label="ناوبری عادت‌ها">
                <button type="button" class="thb-nav-item" data-act="set-tab" data-tab="habits">${ICONS.habitsNav}<span>عادت‌ها</span></button>
                <button type="button" class="thb-nav-item" data-act="set-tab" data-tab="dailies"><span class="thb-nav-badge is-zero" id="thb-badge-dailies">۰</span>${ICONS.dailiesNav}<span>روزانه</span></button>
                <div class="thb-diamond-slot"><button type="button" class="thb-diamond-fab" data-act="open-add" aria-label="افزودن">${ICONS.plus}</button></div>
                <button type="button" class="thb-nav-item" data-act="set-tab" data-tab="todos"><span class="thb-nav-badge is-zero" id="thb-badge-todos">۰</span>${ICONS.todosNav}<span>کارها</span></button>
                <button type="button" class="thb-nav-item" data-act="go-calendar">${ICONS.calNav}<span>تقویم</span></button>
            </nav>
            <div class="thb-sheet-backdrop" id="thb-sheet-backdrop" aria-hidden="true"><div class="thb-sheet" id="thb-sheet" role="dialog"></div></div>
        `;
        bindEvents(ov);
        document.body.appendChild(ov);
        return ov;
    }

    function updateHeaderAndNav() {
        const ov = document.getElementById('thb-overlay');
        if (!ov) return;
        const todayISO = getTehranTodayISO();
        const todayIdx = getTehranDayIndex(todayISO);
        const dailiesLeft = uiState.store.dailies.filter(d => d.days.includes(todayIdx) && !d.doneDates[todayISO]).length;
        const todosLeft = uiState.store.todos.filter(t => !t.done).length;

        ov.querySelector('#thb-hdr-title').textContent = uiState.activeTab === 'habits' ? 'عادت‌ها' : (uiState.activeTab === 'dailies' ? 'کارهای روزانه' : 'لیست کارها');
        ov.querySelector('#thb-hdr-sub').textContent = getTehranHeaderDate(todayISO);
        ov.querySelector('#thb-undo-btn').disabled = !undoStack.length;
        ov.querySelector('#thb-search-btn').classList.toggle('is-active', uiState.searchOpen);
        ov.querySelector('#thb-filter-btn').classList.toggle('is-active', uiState.filterOpen);
        ov.querySelector('#thb-search-panel').classList.toggle('is-open', uiState.searchOpen);
        ov.querySelector('#thb-filter-panel').classList.toggle('is-open', uiState.filterOpen);
        ov.querySelectorAll('.thb-nav-item[data-tab]').forEach(b => b.classList.toggle('active', b.getAttribute('data-tab') === uiState.activeTab));

        const bd = ov.querySelector('#thb-badge-dailies');
        const bt = ov.querySelector('#thb-badge-todos');
        bd.textContent = toFaDigits(dailiesLeft); bd.classList.toggle('is-zero', dailiesLeft === 0);
        bt.textContent = toFaDigits(todosLeft); bt.classList.toggle('is-zero', todosLeft === 0);

        const row = ov.querySelector('#thb-filter-row');
        let chips = [], cur = '', act = '';
        if (uiState.activeTab === 'habits') { cur = uiState.filterHabits; act = 'set-f-h'; chips = [['active', 'فعال'], ['paused', 'متوقف‌شده'], ['completed', 'تکمیل‌شده'], ['all', 'همه']]; }
        else if (uiState.activeTab === 'dailies') { cur = uiState.filterDailies; act = 'set-f-d'; chips = [['due', 'امروز'], ['left', 'باقی‌مانده'], ['done', 'انجام‌شده'], ['all', 'همه']]; }
        else { cur = uiState.filterTodos; act = 'set-f-t'; chips = [['active', 'فعال'], ['high', 'اولویت زیاد'], ['done', 'انجام‌شده'], ['all', 'همه']]; }
        row.innerHTML = chips.map(([id, lbl]) => `<button type="button" class="thb-fchip ${cur === id ? 'active' : ''}" data-act="${act}" data-val="${id}">${lbl}</button>`).join('');
    }

    function renderActiveList() {
        const slot = document.getElementById('thb-list-slot');
        if (!slot) return;
        const todayISO = getTehranTodayISO();
        slot.innerHTML = uiState.activeTab === 'habits'
            ? renderHabitsListHtml()
            : (uiState.activeTab === 'dailies' ? renderDailiesListHtml(todayISO) : renderTodosListHtml());
    }

    function bindEvents(ov) {
        ov.addEventListener('click', e => {
            if (e.target && e.target.id === 'thb-sheet-backdrop') {
                e.preventDefault();
                closeSheet();
                return;
            }
            const el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
            if (!el || !ov.contains(el)) return;
            e.preventDefault();
            e.stopPropagation();
            const act = el.getAttribute('data-act');

            if (act === 'close' || act === 'go-calendar') close();
            else if (act === 'undo') performUndo();
            else if (act === 'toggle-search') { uiState.searchOpen = !uiState.searchOpen; updateHeaderAndNav(); }
            else if (act === 'toggle-filter') { uiState.filterOpen = !uiState.filterOpen; updateHeaderAndNav(); }
            else if (act === 'set-f-h') { uiState.filterHabits = el.getAttribute('data-val'); updateHeaderAndNav(); renderActiveList(); }
            else if (act === 'set-f-d') { uiState.filterDailies = el.getAttribute('data-val'); updateHeaderAndNav(); renderActiveList(); }
            else if (act === 'set-f-t') { uiState.filterTodos = el.getAttribute('data-val'); updateHeaderAndNav(); renderActiveList(); }
            else if (act === 'set-tab') { uiState.activeTab = el.getAttribute('data-tab'); updateHeaderAndNav(); renderActiveList(); }
            else if (act === 'open-add') openFormSheet(uiState.activeTab, null);
            else if (act === 'close-sheet') closeSheet();
            else if (act === 'log-habit') logHabitForDate(el.getAttribute('data-id'), getTehranTodayISO(), el.getAttribute('data-status'));
            else if (act === 'open-detail') openHabitDetail(el.getAttribute('data-id'));
            else if (act === 'detail-range') { uiState.detailRange = el.getAttribute('data-val'); renderDetailSheet(); }
            else if (act === 'pick-detail-date') { uiState.detailSelectedDate = el.getAttribute('data-date'); renderDetailSheet(); }
            else if (act === 'detail-log') logHabitForDate(uiState.detailHabitId, uiState.detailSelectedDate, el.getAttribute('data-status'));
            else if (act === 'save-detail-note') {
                const noteVal = (ov.querySelector('#thb-detail-note-in')?.value || '').trim();
                logHabitForDate(uiState.detailHabitId, uiState.detailSelectedDate, undefined, noteVal);
            }
            else if (act === 'edit-detail-habit') {
                const h = uiState.store.habits.find(x => x.id === uiState.detailHabitId);
                if (h) openFormSheet('habits', h);
            }
            else if (act === 'toggle-daily') {
                const id = el.getAttribute('data-id');
                const todayISO = getTehranTodayISO();
                const d = uiState.store.dailies.find(x => x.id === id);
                if (!d) return;
                pushUndoSnapshot('تیک روزانه');
                if (d.doneDates[todayISO]) delete d.doneDates[todayISO]; else d.doneDates[todayISO] = true;
                d.streak = computeDailyStreak(d, todayISO);
                uiState.store = saveStore(uiState.store);
                updateHeaderAndNav(); renderActiveList();
            }
            else if (act === 'toggle-todo') {
                const t = uiState.store.todos.find(x => x.id === el.getAttribute('data-id'));
                if (!t) return;
                pushUndoSnapshot('تیک کار');
                t.done = !t.done; t.doneAt = t.done ? Date.now() : null;
                uiState.store = saveStore(uiState.store);
                updateHeaderAndNav(); renderActiveList();
            }
            else if (act === 'edit-item') {
                const type = el.getAttribute('data-type');
                const found = (uiState.store[type] || []).find(x => x.id === el.getAttribute('data-id'));
                if (found) openFormSheet(type, found);
            }
            else if (act === 'set-form-type') { uiState.editingType = el.getAttribute('data-val'); renderFormSheet(); }
            else if (act === 'pick-color') { uiState.form.color = el.getAttribute('data-color'); renderFormSheet(); }
            else if (act === 'pick-icon') { uiState.form.icon = el.getAttribute('data-icon'); renderFormSheet(); }
            else if (act === 'toggle-adv') { uiState.formAdvancedOpen = !uiState.formAdvancedOpen; renderFormSheet(); }
            else if (act === 'toggle-day') {
                const d = Number(el.getAttribute('data-day'));
                const i = uiState.form.days.indexOf(d);
                if (i !== -1) { if (uiState.form.days.length > 1) uiState.form.days.splice(i, 1); }
                else uiState.form.days.push(d);
                renderFormSheet();
            }
            else if (act === 'set-prio') { uiState.form.priority = el.getAttribute('data-val'); renderFormSheet(); }
            else if (act === 'submit-form') submitForm();
            else if (act === 'delete-item') deleteEditingItem();
        });

        ov.addEventListener('input', e => {
            const id = e.target && e.target.id;
            if (id === 'thb-search-in') { uiState.searchQuery = e.target.value; renderActiveList(); }
            else if (id === 'thb-f-title') uiState.form.title = e.target.value;
            else if (id === 'thb-f-note') uiState.form.note = e.target.value;
            else if (id === 'thb-f-identity') uiState.form.identity = e.target.value;
            else if (id === 'thb-f-cueTime') uiState.form.cueTime = e.target.value;
            else if (id === 'thb-f-min') uiState.form.minVersion = e.target.value;
            else if (id === 'thb-f-dur') uiState.form.durationMins = e.target.value;
            else if (id === 'thb-f-trial') uiState.form.trialDays = e.target.value;
            else if (id === 'thb-f-start') uiState.form.startDate = e.target.value;
            else if (id === 'thb-f-cue') uiState.form.cue = e.target.value;
            else if (id === 'thb-f-craving') uiState.form.craving = e.target.value;
            else if (id === 'thb-f-response') uiState.form.response = e.target.value;
            else if (id === 'thb-f-reward') uiState.form.reward = e.target.value;
            else if (id === 'thb-f-due') uiState.form.dueDate = e.target.value;
        });

        ov.addEventListener('change', e => {
            const id = e.target && e.target.id;
            if (id === 'thb-f-cat') uiState.form.category = e.target.value;
            else if (id === 'thb-f-status') uiState.form.status = e.target.value;
        });

        ov.addEventListener('keydown', e => {
            if (e.key === 'Enter' && e.target && e.target.id === 'thb-f-title') {
                e.preventDefault();
                submitForm();
            } else if (e.key === 'Enter' && e.target && e.target.id === 'thb-detail-note-in') {
                e.preventDefault();
                logHabitForDate(uiState.detailHabitId, uiState.detailSelectedDate, undefined, e.target.value.trim());
            }
        });
    }

    /* ==================== ادغام اختصاصی داخل تقویم (#tltb-overlay سمت راست) ==================== */

    function positionCalendarFab(calOverlay, fab) {
        if (!calOverlay || !fab) return;
        const overlayRect = calOverlay.getBoundingClientRect();
        const bottomBar = calOverlay.querySelector('.tltb-bottom-bar, .tltb-bottom-dock');
        let bottomPx = 18;
        if (bottomBar && bottomBar.offsetHeight > 0) {
            bottomPx = Math.max(18, Math.round(overlayRect.bottom - bottomBar.getBoundingClientRect().top) + 12);
        }
        fab.style.right = '14px';
        fab.style.left = 'auto';
        fab.style.bottom = `${bottomPx}px`;
        fab.classList.toggle('is-hidden', calOverlay.classList.contains('is-sheet-open'));
    }

    function syncCalendarIntegration() {
        const strayFab = document.getElementById('thb-fab');
        if (strayFab) strayFab.remove();

        const calOverlay = document.getElementById('tltb-overlay');
        if (!calOverlay || !calOverlay.classList.contains('open')) return;

        const todayISO = getTehranTodayISO();
        const dueHabits = uiState.store.habits.filter(h => (h.status || 'active') === 'active' && isScheduledOnDate(h, todayISO));
        const doneHabits = dueHabits.filter(h => h.logs?.[todayISO]?.status === 'full' || h.logs?.[todayISO]?.status === 'min').length;
        const leftHabits = Math.max(0, dueHabits.length - doneHabits);
        const pct = dueHabits.length ? Math.round((doneHabits / dueHabits.length) * 100) : 0;

        let calFab = document.getElementById('thb-cal-fab');
        if (!calFab || calFab.parentElement !== calOverlay) {
            if (calFab) calFab.remove();
            calFab = document.createElement('button');
            calFab.type = 'button';
            calFab.id = 'thb-cal-fab';
            calFab.setAttribute('aria-label', 'باز کردن عادت‌ها');
            calFab.innerHTML = `<span class="thb-fab-diamond"></span><span>عادت‌ها</span><span class="thb-fab-cnt" id="thb-cal-fab-cnt" style="display:none;"></span>`;
            calFab.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); open('habits'); });
            calOverlay.appendChild(calFab);
        }
        const fabCnt = calFab.querySelector('#thb-cal-fab-cnt');
        if (fabCnt) {
            if (leftHabits > 0) { fabCnt.textContent = toFaDigits(leftHabits); fabCnt.style.display = 'inline-flex'; }
            else fabCnt.style.display = 'none';
        }
        positionCalendarFab(calOverlay, calFab);

        const scrollArea = calOverlay.querySelector('.tltb-scroll-area');
        if (!scrollArea) return;
        let strip = document.getElementById('thb-cal-strip');
        if (!strip || strip.parentElement !== calOverlay) {
            if (strip) strip.remove();
            strip = document.createElement('section');
            strip.id = 'thb-cal-strip';
            strip.setAttribute('aria-label', 'عادت‌های امروز');
            strip.addEventListener('click', e => {
                const b = e.target && e.target.closest ? e.target.closest('[data-cs-act]') : null;
                if (!b) return;
                e.preventDefault();
                e.stopPropagation();
                const act = b.getAttribute('data-cs-act');
                if (act === 'toggle-exp') { uiState.calStripExpanded = !uiState.calStripExpanded; strip.classList.toggle('is-exp', uiState.calStripExpanded); }
                else if (act === 'open-full') open('habits');
                else if (act === 'log-h') logHabitForDate(b.getAttribute('data-id'), todayISO, 'full');
            });
            calOverlay.insertBefore(strip, scrollArea);
        }
        strip.classList.toggle('is-exp', Boolean(uiState.calStripExpanded && dueHabits.length));

        const sig = `${doneHabits}/${dueHabits.length}|${pct}|` + dueHabits.map(h => `${h.id}:${h.logs?.[todayISO]?.status || ''}:${h.color}:${h.title}`).join(',');
        if (strip.dataset.sig === sig) return;
        strip.dataset.sig = sig;

        const chips = dueHabits.map(h => {
            const st = h.logs?.[todayISO]?.status || '';
            const cls = st === 'full' ? 'is-full' : (st === 'min' ? 'is-min' : '');
            return `<button type="button" class="thb-cs-chip ${cls}" data-cs-act="log-h" data-id="${h.id}"><span class="thb-cs-dot" style="background:${h.color};"></span><span>${escapeHtml(h.icon || '🌱')} ${escapeHtml(h.title)}</span></button>`;
        }).join('');

        strip.innerHTML = `<div class="thb-cs-head">
            <button type="button" class="thb-cs-toggle" data-cs-act="toggle-exp"><span>عادت‌های امروز <span class="thb-cs-badge">${toFaDigits(doneHabits)}/${toFaDigits(dueHabits.length)}</span></span>${dueHabits.length ? '<span>▾</span>' : ''}</button>
            <button type="button" class="thb-cs-open" data-cs-act="open-full">باز کردن عادت‌ها</button>
        </div>${dueHabits.length ? `<div class="thb-cs-collapse"><div class="thb-cs-collapse-in"><div class="thb-cs-row">${chips}</div></div></div>` : ''}<div class="thb-cs-prog"><div class="thb-cs-prog-bar" style="width:${pct}%"></div></div>`;
    }

    let calSyncQueued = false;
    function scheduleCalendarSync() {
        if (calSyncQueued) return;
        calSyncQueued = true;
        requestAnimationFrame(() => {
            calSyncQueued = false;
            syncCalendarIntegration();
        });
    }

    /* ==================== API عمومی (open / close مطمئن و بدون قفل باقی‌مانده) ==================== */

    function open(initialTab) {
        try {
            injectStyles();
            clearTimeout(overlayCloseTimer);
            uiState.store = loadStore();
            if (TAB_ORDER.includes(initialTab)) uiState.activeTab = initialTab;
            const ov = ensureOverlay();

            if (!uiState.isOpen) {
                uiState.isOpen = true;
                uiState.sheetMode = null;
                closeSheet();
                lockBodyScroll();
                try { document.body.classList.add('thb-open'); } catch (_) {}
                ov.classList.add('is-mounted');
                updateHeaderAndNav();
                renderActiveList();
                if (prefersReducedMotion()) {
                    ov.classList.add('is-visible');
                } else {
                    requestAnimationFrame(() => {
                        if (uiState.isOpen) ov.classList.add('is-visible');
                    });
                }
            } else {
                ov.classList.add('is-mounted', 'is-visible');
                updateHeaderAndNav();
                renderActiveList();
            }
        } catch (err) {
            console.error('[tilo-habits] open failed:', err);
            close(true);
        }
    }

    function close(immediate) {
        // ۱) وضعیت بسته می‌شود
        uiState.isOpen = false;
        closeSheet();
        clearTimeout(overlayCloseTimer);

        const ov = document.getElementById('thb-overlay');
        // ۲) بلافاصله is-visible برداشته می‌شود تا pointer-events درجا none شود
        if (ov) ov.classList.remove('is-visible', 'open');

        // ۳) بلافاصله کلاس بدنه و قفل اسکرول آزاد می‌شوند (بدون انتظار برای تایمر)
        try { document.body.classList.remove('thb-open'); } catch (_) {}
        unlockBodyScroll();

        // ۴) سپس is-mounted حذف می‌شود
        if (ov) {
            if (immediate || prefersReducedMotion()) {
                ov.classList.remove('is-mounted');
            } else {
                overlayCloseTimer = setTimeout(() => {
                    if (!uiState.isOpen) ov.classList.remove('is-mounted');
                }, 220);
            }
        }
        scheduleCalendarSync();
    }

    function toggle() { if (uiState.isOpen) close(); else open('habits'); }

    window.tiloHabits = { open, close, toggle, undo: performUndo };

    function boot() {
        injectStyles();
        sanitizeStuckBodyLock();
        scheduleCalendarSync();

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
        if (document.body) {
            obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
        }

        window.addEventListener('resize', scheduleCalendarSync);
        window.addEventListener('tilo:planner-updated', scheduleCalendarSync);
        document.addEventListener('keydown', e => {
            if (e.key !== 'Escape' || !uiState.isOpen) return;
            e.preventDefault();
            if (uiState.sheetMode) closeSheet();
            else close();
        });
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                uiState.store = loadStore();
                if (uiState.isOpen) { updateHeaderAndNav(); renderActiveList(); }
                else sanitizeStuckBodyLock();
                scheduleCalendarSync();
            }
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
