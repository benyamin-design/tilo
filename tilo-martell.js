/**
 * tilo | ماژول تایم‌بلاک زندگی (نسخه ارتقایافته بر پایه v3 + گرید ساعتی گوگل‌مانند + ارسال تصویر رنگی)
 * کلید اصلی (بدون تغییر): tilo_martell_planner
 * منطقه زمانی مرجع: Asia/Tehran | شروع هفته: شنبه
 */
(function () {
    'use strict';

    if (window.__TILO_LIFE_TIMEBLOCK_LOADED__) return;
    window.__TILO_LIFE_TIMEBLOCK_LOADED__ = true;

    const STORAGE_KEY = 'tilo_martell_planner';
    const BACKUP_KEY = 'tilo_martell_planner_ai_backup';
    const CUSTOM_COLORS_KEY = 'tilo_martell_custom_colors';
    const TILO_PARTS_KEY = 'sp_pro_parts';
    const TILO_NOTES_KEY = 'tilo_notes';
    const SCHEMA_VERSION = 2;

    const WEEKDAYS_FA = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
    const WEEKDAYS_SHORT_FA = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
    const WEEKDAY_KEYS = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];
    const WHEEL_HOURS = Array.from({ length: 24 }, (_, i) => i);
    const WHEEL_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
    const WHEEL_ITEM_HEIGHT = 36;

    const HOUR_HEIGHT_PX = 68;
    const PX_PER_MIN = HOUR_HEIGHT_PX / 60;
    const MIN_GRID_EVENT_H = 30;
    const DEFAULT_START_MIN = 5 * 60;
    const DEFAULT_END_MIN = 23 * 60;

    const QUICK_START_PRESETS = [
        { label: '05:00', h: 5, m: 0 },
        { label: '07:15', h: 7, m: 15 },
        { label: '14:30', h: 14, m: 30 },
        { label: '16:00', h: 16, m: 0 },
        { label: '21:00', h: 21, m: 0 }
    ];

    const COLOR_PRESETS = [
        '#10b981',
        '#14b8a6',
        '#38bdf8',
        '#6366f1',
        '#f59e0b',
        '#f43f5e',
        '#a855f7',
        '#64748b'
    ];

    const CATEGORIES = {
        deep: {
            id: 'deep',
            label: 'کار عمیق / تخصصی',
            short: 'عمیق',
            icon: '🎯',
            studyRelevant: true,
            defaultColor: '#10b981',
            palette: ['#10b981', '#059669', '#14b8a6', '#34d399']
        },
        general: {
            id: 'general',
            label: 'نیمه‌عمیق / عمومی',
            short: 'عمومی',
            icon: '📘',
            studyRelevant: true,
            defaultColor: '#38bdf8',
            palette: ['#38bdf8', '#6366f1', '#60a5fa', '#818cf8']
        },
        recovery: {
            id: 'recovery',
            label: 'ریکاوری و استراحت',
            short: 'استراحت',
            icon: '☕',
            studyRelevant: false,
            defaultColor: '#64748b',
            palette: ['#64748b']
        },
        growth: {
            id: 'growth',
            label: 'رشد فردی',
            short: 'رشد فردی',
            icon: '🌱',
            studyRelevant: true,
            defaultColor: '#f59e0b',
            palette: ['#f59e0b', '#eab308', '#d97706']
        },
        health: {
            id: 'health',
            label: 'ورزش و سلامت',
            short: 'سلامت',
            icon: '💪',
            studyRelevant: false,
            defaultColor: '#f43f5e',
            palette: ['#f43f5e', '#fb7185', '#ec4899']
        }
    };

    /* ==================== ابزارهای رنگ، خوانایی، تاریخ و زمان ==================== */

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

    function hexToRgba(hex, alpha = 0.14) {
        const { r, g, b } = hexToRgb(hex);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function isValidHex(color) {
        return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(String(color || '').trim());
    }

    function normalizeHex6(color) {
        const c = String(color || '').trim();
        if (/^#[0-9a-fA-F]{6}$/.test(c)) return c.toLowerCase();
        if (/^#[0-9a-fA-F]{3}$/.test(c)) return `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`.toLowerCase();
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

    function getTehranNowMinutes() {
        try {
            const parts = new Intl.DateTimeFormat('en-GB', {
                timeZone: 'Asia/Tehran',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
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
        const offsetFromSaturday = (jsDay + 1) % 7;
        return addDaysISO(iso, -offsetFromSaturday);
    }

    function getPersianDateInfo(iso) {
        try {
            const dt = parseISOToUTCNoon(iso);
            const weekday = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', weekday: 'long' }).format(dt);
            const dayNum = toEnDigits(new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', day: 'numeric' }).format(dt));
            const monthName = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', month: 'long' }).format(dt);
            const fullDate = toEnDigits(new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', year: 'numeric', month: 'long', day: 'numeric' }).format(dt));
            return { weekday, dayNum, monthName, fullDate, shortDate: `${dayNum} ${monthName}` };
        } catch (_) {
            return { weekday: 'روز', dayNum: '', monthName: '', fullDate: iso, shortDate: iso };
        }
    }

    function minutesToHHMM(mins) {
        if (mins === null || mins === undefined || Number.isNaN(Number(mins))) return '';
        const clamped = Math.max(0, Math.min(1440, Math.round(Number(mins))));
        return `${pad2(Math.floor(clamped / 60))}:${pad2(clamped % 60)}`;
    }

    function minutesToWheelParts(mins) {
        const clamped = Math.max(0, Math.min(1435, Math.round(Number(mins) || 0)));
        const h = Math.min(23, Math.floor(clamped / 60));
        const m = Math.min(55, Math.round((clamped % 60) / 5) * 5);
        return { h, m };
    }

    function parseTextTimeToMinutes(input) {
        const raw = toEnDigits(String(input || '')).trim().replace(/[٫.,،]/g, ':');
        if (!raw) return null;
        let h = null, m = 0;
        if (/^\d{1,2}:\d{2}$/.test(raw)) {
            const [hStr, mStr] = raw.split(':');
            h = parseInt(hStr, 10);
            m = parseInt(mStr, 10);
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

    function formatDurationFa(mins) {
        const m = Math.max(0, Math.round(Number(mins) || 0));
        if (m === 0) return '0 دقیقه';
        const h = Math.floor(m / 60);
        const rem = m % 60;
        if (h > 0 && rem > 0) return `${h} ساعت و ${rem} دقیقه`;
        if (h > 0) return `${h} ساعت`;
        return `${rem} دقیقه`;
    }

    function formatShortDurationEn(mins) {
        const m = Math.max(0, Math.round(Number(mins) || 0));
        if (m === 0) return '0m';
        const h = Math.floor(m / 60);
        const rem = m % 60;
        if (h > 0 && rem > 0) return `${h}h ${rem}m`;
        if (h > 0) return `${h}h`;
        return `${rem}m`;
    }

    function generateId(prefix = 'blk') {
        return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    }

    /* ==================== قفل استاندارد اسکرول صفحه اصلی ==================== */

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

    /* ==================== مدیریت داده و رنگ‌های سفارشی ==================== */

    function loadCustomColors() {
        try {
            const raw = localStorage.getItem(CUSTOM_COLORS_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(arr)) return [];
            const presetSet = new Set(COLOR_PRESETS.map(c => c.toLowerCase()));
            return arr.filter(isValidHex).map(normalizeHex6).filter((c, i, a) => !presetSet.has(c) && a.indexOf(c) === i).slice(0, 10);
        } catch (_) { return []; }
    }

    function rememberCustomColor(hex) {
        if (!isValidHex(hex)) return;
        const norm = normalizeHex6(hex);
        if (COLOR_PRESETS.map(c => c.toLowerCase()).includes(norm)) return;
        const next = [norm, ...uiState.customColors.filter(c => c !== norm)].slice(0, 10);
        uiState.customColors = next;
        try { localStorage.setItem(CUSTOM_COLORS_KEY, JSON.stringify(next)); } catch (_) {}
    }

    function normalizeBlock(raw, index = 0) {
        const catKey = CATEGORIES[raw?.category] ? raw.category : 'deep';
        const catObj = CATEGORIES[catKey];
        let start = raw?.start !== null && raw?.start !== undefined && raw?.start !== '' ? Number(raw.start) : null;
        let end = raw?.end !== null && raw?.end !== undefined && raw?.end !== '' ? Number(raw.end) : null;

        if (start !== null && (Number.isNaN(start) || start < 0 || start > 1440)) start = null;
        if (end !== null && (Number.isNaN(end) || end < 0 || end > 1440)) end = null;
        if (start !== null && end !== null && end <= start) end = Math.min(1440, start + 30);
        if (start === null || end === null) { start = null; end = null; }

        const color = isValidHex(raw?.color) ? normalizeHex6(raw.color) : catObj.palette[index % catObj.palette.length];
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

    function enforceSingleDominoPerDay(blocks, preferredDominoId = null) {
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

    function saveStore(store, options = { backup: false }) {
        try {
            if (options.backup) createAutoBackup();
            const normalized = normalizeStore(store);
            normalized.updatedAt = Date.now();
            const serialized = JSON.stringify(normalized);
            localStorage.setItem(STORAGE_KEY, serialized);
            try {
                window.dispatchEvent(new CustomEvent('tilo:planner-updated', { detail: normalized }));
                window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: serialized }));
            } catch (_) {}
            return normalized;
        } catch (err) {
            console.warn('tilo-martell: saveStore failed', err);
            return store;
        }
    }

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

    const uiState = {
        isOpen: false,
        store: loadStore(),
        customColors: loadCustomColors(),
        selectedDate: getTehranTodayISO(),
        weekStartISO: getSaturdayOfWeekISO(getTehranTodayISO()),
        viewMode: 'day',       // 'day' | 'week'
        daySubView: 'timeline', // پیش‌فرض گرید ساعتی گوگل‌مانند (صفحه خالی قابل کلیک) | 'list'
        needsAutoScroll: true,
        expandedNotes: {},
        openActionMenuId: null,
        openAccordions: {
            paste: false,
            routine: false,
            review: false,
            energy: false,
            backup: false
        },
        sheetOpen: false,
        editingBlockId: null,
        form: {
            title: '',
            note: '',
            category: 'deep',
            color: '#10b981',
            hasTime: true,
            startH: 16,
            startM: 0,
            endH: 17,
            endM: 0,
            done: false,
            domino: false
        },
        shareOpen: false,
        shareScope: 'day',  // 'day' | 'week'
        shareTheme: 'dark', // 'dark' | 'light'
        shareDataUrl: '',
        delayOpen: false,
        customDelayInput: '20',
        pasteRaw: '',
        pasteTargetMode: 'selected',
        pasteApplyMode: 'replace',
        pastePreview: null,
        routineTarget: 'tomorrow',
        routineMode: 'append',
        selectedForTimer: {},
        toastMsg: '',
        toastTimer: null
    };

    function showToast(msg) {
        uiState.toastMsg = msg;
        clearTimeout(uiState.toastTimer);
        renderToast();
        uiState.toastTimer = setTimeout(() => {
            uiState.toastMsg = '';
            renderToast();
        }, 2700);
    }

    /* ==================== پارسر آفلاین برنامه متنی ==================== */

    function inferCategoryFromText(text) {
        const t = String(text || '').toLowerCase();
        if (/استراحت|ریکاوری|ناهار|شام|صبحانه|خواب|چرت|میان.?وعده|نفس|استراحت کوتاه/.test(t)) return 'recovery';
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
                if (ps === null || pe === null) warnings.push(`ساعت نامعتبر (${timeRangeMatch[0]})`);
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

    function resolveTargetDateFromMode(mode) {
        const today = getTehranTodayISO();
        if (mode === 'today') return today;
        if (mode === 'tomorrow') return addDaysISO(today, 1);
        if (mode === 'selected') return uiState.selectedDate;
        const map = { sat: 0, sun: 1, mon: 2, tue: 3, wed: 4, thu: 5, fri: 6 };
        if (mode in map) return addDaysISO(uiState.weekStartISO, map[mode]);
        return uiState.selectedDate;
    }

    function getDaySelectorOptionsHtml(selectedMode, includeSelectedOption = false) {
        const todayISO = getTehranTodayISO();
        const tomorrowISO = addDaysISO(todayISO, 1);
        const selInfo = getPersianDateInfo(uiState.selectedDate);
        const todayInfo = getPersianDateInfo(todayISO);
        const tomInfo = getPersianDateInfo(tomorrowISO);

        let html = '';
        if (includeSelectedOption) html += `<option value="selected" ${selectedMode === 'selected' ? 'selected' : ''}>روز انتخاب‌شده (${selInfo.weekday} ${selInfo.shortDate})</option>`;
        html += `<option value="today" ${selectedMode === 'today' ? 'selected' : ''}>امروز (${todayInfo.weekday} ${todayInfo.shortDate})</option>`;
        html += `<option value="tomorrow" ${selectedMode === 'tomorrow' ? 'selected' : ''}>فردا (${tomInfo.weekday} ${tomInfo.shortDate})</option>`;
        WEEKDAY_KEYS.forEach((key, idx) => {
            const info = getPersianDateInfo(addDaysISO(uiState.weekStartISO, idx));
            html += `<option value="${key}" ${selectedMode === key ? 'selected' : ''}>${WEEKDAYS_FA[idx]} (${info.shortDate})</option>`;
        });
        return html;
    }

    /* ==================== عملیات اصلی روی بلوک‌ها ==================== */

    function getBlocksForDate(dateISO) {
        return uiState.store.blocks
            .filter(b => b.date === dateISO)
            .sort((a, b) => {
                if (a.start === null && b.start === null) return 0;
                if (a.start === null) return 1;
                if (b.start === null) return -1;
                return a.start - b.start || (a.end - b.end);
            });
    }

    function findOverlap(dateISO, start, end, excludeId = null) {
        if (start === null || end === null) return null;
        return getBlocksForDate(dateISO).find(b => {
            if (b.id === excludeId || b.start === null || b.end === null) return false;
            return start < b.end && end > b.start;
        }) || null;
    }

    // محاسبه ستون‌بندی کنار هم برای بلوک‌های هم‌زمان (جلوگیری از توهم‌رفتن)
    function computeOverlapLayout(timed) {
        if (!timed.length) return [];
        const sorted = timed.slice().sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
        const result = [];
        let cluster = [];
        let clusterEnd = -1;

        const flush = () => {
            if (!cluster.length) return;
            const colEnds = [];
            const placed = cluster.map(b => {
                let col = colEnds.findIndex(t => t <= b.start);
                if (col === -1) { col = colEnds.length; colEnds.push(b.end); }
                else colEnds[col] = b.end;
                return { b, col, cols: 1 };
            });
            const totalCols = Math.max(1, colEnds.length);
            placed.forEach(p => { p.cols = totalCols; result.push(p); });
            cluster = [];
            clusterEnd = -1;
        };

        sorted.forEach(b => {
            if (!cluster.length || b.start < clusterEnd) {
                cluster.push(b);
                clusterEnd = Math.max(clusterEnd, b.end);
            } else {
                flush();
                cluster.push(b);
                clusterEnd = b.end;
            }
        });
        flush();
        return result;
    }

    function upsertBlock(blockData) {
        const existing = blockData.id ? uiState.store.blocks.find(b => b.id === blockData.id) : null;
        const isEdit = Boolean(existing);
        const normalized = normalizeBlock({
            ...(existing || {}),
            ...blockData,
            id: isEdit ? blockData.id : generateId('blk')
        });

        rememberCustomColor(normalized.color);

        let nextBlocks = [...uiState.store.blocks];
        if (isEdit) nextBlocks = nextBlocks.map(b => (b.id === normalized.id ? normalized : b));
        else nextBlocks.push(normalized);

        if (normalized.domino) nextBlocks = enforceSingleDominoPerDay(nextBlocks, normalized.id);
        uiState.store.blocks = nextBlocks;
        uiState.store = saveStore(uiState.store, { backup: false });
        showToast(isEdit ? 'تغییرات ذخیره شد ✓' : 'تایم‌بلاک اضافه شد ✓');
    }

    function toggleBlockDomino(blockId) {
        const target = uiState.store.blocks.find(b => b.id === blockId);
        if (!target) return false;
        const willBeDomino = !target.domino;
        uiState.store.blocks.forEach(b => {
            if (b.date === target.date) {
                const flag = willBeDomino ? (b.id === target.id) : false;
                b.domino = flag;
                b.isDomino = flag;
            }
        });
        uiState.store = saveStore(uiState.store);
        showToast(willBeDomino ? `«${target.title}» سنگ بزرگ روز شد ⭐` : 'سنگ بزرگ برداشته شد');
        return willBeDomino;
    }

    function toggleBlockDone(blockId) {
        const blk = uiState.store.blocks.find(b => b.id === blockId);
        if (!blk) return;
        blk.done = !blk.done;
        uiState.store = saveStore(uiState.store);
        if (blk.done) {
            try { if (navigator.vibrate) navigator.vibrate(15); } catch (_) {}
            showToast(blk.domino ? '⭐ سنگ بزرگ امروز کامل شد ✓' : 'تسک کامل شد ✓');
        } else {
            showToast('از حالت تکمیل خارج شد');
        }
    }

    function toggleAllDayDone(dateISO) {
        const dayBlocks = getBlocksForDate(dateISO);
        if (!dayBlocks.length) return;
        const allDone = dayBlocks.every(b => b.done);
        const nextVal = !allDone;
        uiState.store.blocks.forEach(b => {
            if (b.date === dateISO) b.done = nextVal;
        });
        uiState.store = saveStore(uiState.store);
        if (nextVal) {
            try { if (navigator.vibrate) navigator.vibrate([15, 40, 15]); } catch (_) {}
            showToast('همه تسک‌های این روز کامل شدند ✓');
        } else {
            showToast('وضعیت تکمیل همه تسک‌ها برداشته شد');
        }
    }

    function deleteBlockToTrash(blockId) {
        const idx = uiState.store.blocks.findIndex(b => b.id === blockId);
        if (idx === -1) return;
        const [removed] = uiState.store.blocks.splice(idx, 1);
        uiState.store.trash.unshift(removed);
        uiState.store.trash = uiState.store.trash.slice(0, 40);
        if (uiState.openActionMenuId === blockId) uiState.openActionMenuId = null;
        uiState.store = saveStore(uiState.store, { backup: true });
        showToast('به سطل بازیابی منتقل شد');
    }

    function restoreFromTrash(blockId) {
        const idx = uiState.store.trash.findIndex(b => b.id === blockId);
        if (idx === -1) return;
        const [restored] = uiState.store.trash.splice(idx, 1);
        restored.domino = false;
        restored.isDomino = false;
        uiState.store.blocks.push(restored);
        uiState.store = saveStore(uiState.store);
        showToast('کار بازیابی شد ✓');
    }

    function nudgeBlockTime(blockId, deltaMinutes) {
        const blk = uiState.store.blocks.find(b => b.id === blockId);
        if (!blk || blk.start === null || blk.end === null) return;
        const duration = blk.end - blk.start;
        const nextStart = Math.max(0, Math.min(1440 - duration, blk.start + deltaMinutes));
        if (nextStart === blk.start) return;
        blk.start = nextStart;
        blk.end = nextStart + duration;
        uiState.store = saveStore(uiState.store);
        showToast(deltaMinutes > 0 ? `+${deltaMinutes} دقیقه عقب افتاد` : `${Math.abs(deltaMinutes)} دقیقه جلو افتاد`);
    }

    function moveBlockOrder(blockId, direction) {
        const dayBlocks = getBlocksForDate(uiState.selectedDate);
        const idx = dayBlocks.findIndex(b => b.id === blockId);
        const targetIdx = idx + direction;
        if (idx === -1 || targetIdx < 0 || targetIdx >= dayBlocks.length) return;
        const curr = dayBlocks[idx], adj = dayBlocks[targetIdx];

        if (curr.start !== null && curr.end !== null && adj.start !== null && adj.end !== null) {
            const first = direction < 0 ? adj : curr;
            const second = direction < 0 ? curr : adj;
            const baseStart = first.start;
            const gap = Math.max(0, second.start - first.end);
            const durFirst = first.end - first.start;
            const durSecond = second.end - second.start;
            second.start = baseStart;
            second.end = Math.min(1440, baseStart + durSecond);
            first.start = Math.min(1440 - durFirst, second.end + gap);
            first.end = Math.min(1440, first.start + durFirst);
        }

        const idxA = uiState.store.blocks.findIndex(b => b.id === curr.id);
        const idxB = uiState.store.blocks.findIndex(b => b.id === adj.id);
        if (idxA !== -1 && idxB !== -1) {
            const tmp = uiState.store.blocks[idxA];
            uiState.store.blocks[idxA] = uiState.store.blocks[idxB];
            uiState.store.blocks[idxB] = tmp;
        }
        uiState.store = saveStore(uiState.store);
    }

    function applyBatchShift(dateISO, deltaMins) {
        const delta = Number(deltaMins) || 0;
        if (delta === 0) { showToast('مقدار دقیقه را وارد کنید'); return; }
        const nowMins = dateISO === getTehranTodayISO() ? getTehranNowMinutes() : -1;
        let shiftedCount = 0;

        uiState.store.blocks.forEach(b => {
            if (b.date !== dateISO || b.done || b.start === null || b.end === null) return;
            if (nowMins >= 0 && b.end <= nowMins) return;
            const dur = b.end - b.start;
            const nextStart = Math.max(0, Math.min(1440 - dur, b.start + delta));
            if (nextStart !== b.start) {
                b.start = nextStart;
                b.end = nextStart + dur;
                shiftedCount++;
            }
        });

        if (shiftedCount > 0) {
            uiState.store = saveStore(uiState.store, { backup: true });
            const absMin = Math.abs(delta);
            showToast(delta > 0 ? `${shiftedCount} کار ${absMin} دقیقه عقب افتاد` : `${shiftedCount} کار ${absMin} دقیقه جلو افتاد`);
        } else {
            showToast('کار انجام‌نشده و زمان‌داری برای جابه‌جایی یافت نشد');
        }
    }

    function sendBlocksToStudyTimer(blockIds) {
        const selected = uiState.store.blocks.filter(b => blockIds.includes(b.id));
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
                eventDetail: { id: b.id, title: b.title, topic: b.title, minutes: dur, plannedTime: dur, note: b.note || '', category: b.category, isNonStudy, isLife: isNonStudy },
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
            uiState.selectedForTimer = {};
            showToast(`${selected.length} پارت به صف تایمر مطالعه اضافه شد 🚀`);
            return true;
        }
        showToast('خطا در به‌روزرسانی صف تایمر؛ دوباره تلاش کنید');
        return false;
    }

    /* ==================== ساخت تصویر رنگی برنامه برای ارسال (Canvas بدون وابستگی) ==================== */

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
        while (out.length > 1 && ctx.measureText(out + '…').width > maxW) {
            out = out.slice(0, -1);
        }
        return out + '…';
    }

    function buildColorfulScheduleCanvas(scope, themeMode) {
        const isLight = themeMode === 'light';
        const palette = isLight ? {
            bg: '#f4f6f3', card: '#ffffff', text: '#14201a', muted: '#5a6d62',
            border: '#d6dfd9', accent: '#1d6b4c', accentSoft: '#e3f1ea'
        } : {
            bg: '#0f1613', card: '#17221d', text: '#eef5f1', muted: '#95aca0',
            border: '#2b3e35', accent: '#6ee7b7', accentSoft: 'rgba(110,231,183,0.14)'
        };

        const dpr = 2;
        const W = 760;
        const PAD = 32;
        const FONT = 'Vazirmatn, Tahoma, sans-serif';

        const daysList = scope === 'week'
            ? WEEKDAYS_FA.map((name, idx) => {
                const iso = addDaysISO(uiState.weekStartISO, idx);
                return { iso, info: getPersianDateInfo(iso), blocks: getBlocksForDate(iso) };
            }).filter(d => d.blocks.length > 0)
            : [{ iso: uiState.selectedDate, info: getPersianDateInfo(uiState.selectedDate), blocks: getBlocksForDate(uiState.selectedDate) }];

        const allBlocks = daysList.flatMap(d => d.blocks);
        const doneCount = allBlocks.filter(b => b.done).length;
        const totalMins = allBlocks.reduce((acc, b) => (b.start !== null && b.end !== null && b.end > b.start ? acc + (b.end - b.start) : acc), 0);

        // محاسبه دقیق ارتفاع بوم
        let H = 136; // هدر + فاصله
        if (!allBlocks.length) {
            H += 140;
        } else {
            daysList.forEach(day => {
                if (scope === 'week') H += 42;
                day.blocks.forEach(b => {
                    H += b.note ? 86 : 68;
                    H += 10;
                });
                H += 8;
            });
        }
        H += 54; // فوتر

        const canvas = document.createElement('canvas');
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);

        // پس‌زمینه
        ctx.fillStyle = palette.bg;
        ctx.fillRect(0, 0, W, H);

        // نوار رنگی ظریف بالای کارت
        ctx.fillStyle = '#10b981';
        ctx.fillRect(0, 0, W, 6);

        // هدر
        const headerInfo = getPersianDateInfo(uiState.selectedDate);
        const titleText = scope === 'week'
            ? `برنامه هفتگی (${getPersianDateInfo(uiState.weekStartISO).shortDate} تا ${getPersianDateInfo(addDaysISO(uiState.weekStartISO, 6)).shortDate})`
            : `برنامه ${headerInfo.weekday} · ${headerInfo.fullDate}`;

        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillStyle = palette.text;
        ctx.font = `800 23px ${FONT}`;
        ctx.fillText(trimCanvasText(ctx, titleText, W - PAD * 2 - 110), W - PAD, 56);

        // بج tilo سمت چپ هدر
        drawRoundRect(ctx, PAD, 30, 88, 34, 10);
        ctx.fillStyle = palette.accentSoft;
        ctx.fill();
        ctx.direction = 'ltr';
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.accent;
        ctx.font = `800 16px ${FONT}`;
        ctx.fillText('tilo', PAD + 44, 53);

        // خط خلاصه زیر هدر
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillStyle = palette.muted;
        ctx.font = `600 14px ${FONT}`;
        const summaryStr = `${doneCount} از ${allBlocks.length} انجام‌شده  •  مجموع زمان: ${formatDurationFa(totalMins)}`;
        ctx.fillText(summaryStr, W - PAD, 90);

        // خط جداکننده
        ctx.strokeStyle = palette.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(PAD, 110);
        ctx.lineTo(W - PAD, 110);
        ctx.stroke();

        let y = 130;

        if (!allBlocks.length) {
            drawRoundRect(ctx, PAD, y, W - PAD * 2, 100, 14);
            ctx.fillStyle = palette.card;
            ctx.fill();
            ctx.strokeStyle = palette.border;
            ctx.stroke();
            ctx.direction = 'rtl';
            ctx.textAlign = 'center';
            ctx.fillStyle = palette.muted;
            ctx.font = `700 16px ${FONT}`;
            ctx.fillText('هنوز تایم‌بلاکی برای این بازه ثبت نشده است', W / 2, y + 56);
            y += 120;
        } else {
            daysList.forEach(day => {
                if (scope === 'week') {
                    ctx.direction = 'rtl';
                    ctx.textAlign = 'right';
                    ctx.fillStyle = palette.accent;
                    ctx.font = `800 16px ${FONT}`;
                    ctx.fillText(`${day.info.weekday} · ${day.info.shortDate}`, W - PAD, y + 24);
                    y += 42;
                }

                day.blocks.forEach(b => {
                    const cardH = b.note ? 86 : 68;
                    const c = normalizeHex6(b.color);
                    const cat = CATEGORIES[b.category] || CATEGORIES.deep;
                    const hasTime = b.start !== null && b.end !== null && b.end > b.start;
                    const timeStr = hasTime ? `${minutesToHHMM(b.start)} – ${minutesToHHMM(b.end)}` : 'بدون ساعت';
                    const durStr = hasTime ? formatDurationFa(b.end - b.start) : '';

                    // پس‌زمینه رنگی کارت
                    drawRoundRect(ctx, PAD, y, W - PAD * 2, cardH, 14);
                    ctx.fillStyle = hexToRgba(c, isLight ? 0.16 : 0.24);
                    ctx.fill();
                    ctx.strokeStyle = hexToRgba(c, isLight ? 0.5 : 0.55);
                    ctx.lineWidth = 1.5;
                    ctx.stroke();

                    // نوار رنگی پررنگ سمت راست کارت
                    drawRoundRect(ctx, W - PAD - 8, y + 1, 8, cardH - 2, 4);
                    ctx.fillStyle = c;
                    ctx.fill();

                    // دایره وضعیت انجام (سمت راست کنار نوار)
                    const chkX = W - PAD - 34;
                    const chkY = y + cardH / 2;
                    ctx.beginPath();
                    ctx.arc(chkX, chkY, 12, 0, Math.PI * 2);
                    if (b.done) {
                        ctx.fillStyle = c;
                        ctx.fill();
                        ctx.fillStyle = getContrastText(c);
                        ctx.direction = 'ltr';
                        ctx.textAlign = 'center';
                        ctx.font = `800 13px ${FONT}`;
                        ctx.fillText('✓', chkX, chkY + 5);
                    } else {
                        ctx.strokeStyle = c;
                        ctx.lineWidth = 2;
                        ctx.stroke();
                    }

                    // عنوان کار
                    const titleRight = W - PAD - 58;
                    const maxTitleW = W - PAD * 2 - 220;
                    ctx.direction = 'rtl';
                    ctx.textAlign = 'right';
                    ctx.fillStyle = b.done ? palette.muted : palette.text;
                    ctx.font = `800 16px ${FONT}`;
                    const domPrefix = b.domino ? '⭐ ' : '';
                    ctx.fillText(trimCanvasText(ctx, domPrefix + b.title, maxTitleW), titleRight, y + 29);

                    // زیرعنوان: دسته و مدت
                    ctx.fillStyle = palette.muted;
                    ctx.font = `600 12.5px ${FONT}`;
                    const subMeta = `${cat.icon} ${cat.short}${durStr ? '  ·  ' + durStr : ''}`;
                    ctx.fillText(subMeta, titleRight, y + 51);

                    // یادداشت در صورت وجود
                    if (b.note) {
                        ctx.fillStyle = palette.muted;
                        ctx.font = `500 12px ${FONT}`;
                        ctx.fillText(trimCanvasText(ctx, b.note, W - PAD * 2 - 80), titleRight, y + 73);
                    }

                    // کپسول ساعت سمت چپ
                    const badgeW = 128;
                    const badgeH = 30;
                    const badgeX = PAD + 14;
                    const badgeY = y + (b.note ? 16 : 19);
                    drawRoundRect(ctx, badgeX, badgeY, badgeW, badgeH, 9);
                    ctx.fillStyle = c;
                    ctx.fill();

                    ctx.direction = 'ltr';
                    ctx.textAlign = 'center';
                    ctx.fillStyle = getContrastText(c);
                    ctx.font = `800 13px ui-monospace, SFMono-Regular, Menlo, monospace`;
                    ctx.fillText(timeStr, badgeX + badgeW / 2, badgeY + 20);

                    y += cardH + 10;
                });
                y += 8;
            });
        }

        // فوتر
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.muted;
        ctx.font = `600 12px ${FONT}`;
        ctx.fillText('ساخته‌شده با تایم‌بلاک زندگی tilo', W / 2, H - 18);

        return canvas;
    }

    function buildPlainTextSchedule(scope) {
        const daysList = scope === 'week'
            ? WEEKDAYS_FA.map((_, idx) => {
                const iso = addDaysISO(uiState.weekStartISO, idx);
                return { info: getPersianDateInfo(iso), blocks: getBlocksForDate(iso) };
            }).filter(d => d.blocks.length > 0)
            : [{ info: getPersianDateInfo(uiState.selectedDate), blocks: getBlocksForDate(uiState.selectedDate) }];

        const lines = [];
        daysList.forEach(day => {
            lines.push(`📅 ${day.info.weekday} · ${day.info.fullDate}`);
            if (!day.blocks.length) {
                lines.push('  (برنامه‌ای ثبت نشده)');
            } else {
                day.blocks.forEach(b => {
                    const t = (b.start !== null && b.end !== null) ? `${minutesToHHMM(b.start)} تا ${minutesToHHMM(b.end)}` : 'بدون ساعت';
                    const mark = b.done ? '✅' : '⬜';
                    const star = b.domino ? ' ⭐' : '';
                    lines.push(`${mark} ${t} | ${b.title}${star}${b.note ? ` (${b.note})` : ''}`);
                });
            }
            lines.push('');
        });
        return lines.join('\n').trim();
    }

    function generateSharePreview() {
        try {
            const canvas = buildColorfulScheduleCanvas(uiState.shareScope, uiState.shareTheme);
            uiState.shareDataUrl = canvas.toDataURL('image/png');
        } catch (err) {
            console.warn('tilo-martell: canvas export failed', err);
            uiState.shareDataUrl = '';
        }
    }

    async function shareOrDownloadColorfulImage(forceDownload = false) {
        try {
            const canvas = buildColorfulScheduleCanvas(uiState.shareScope, uiState.shareTheme);
            const fileName = `tilo-schedule-${uiState.shareScope === 'week' ? 'week-' : ''}${uiState.selectedDate}.png`;

            const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
            if (!blob) { showToast('ساخت تصویر ناموفق بود'); return; }

            if (!forceDownload && navigator.share && typeof File !== 'undefined') {
                const file = new File([blob], fileName, { type: 'image/png' });
                if (!navigator.canShare || navigator.canShare({ files: [file] })) {
                    await navigator.share({
                        files: [file],
                        title: 'برنامه رنگی tilo',
                        text: `برنامه ${getPersianDateInfo(uiState.selectedDate).weekday} (${getPersianDateInfo(uiState.selectedDate).shortDate})`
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
            setTimeout(() => URL.revokeObjectURL(url), 1500);
            showToast('تصویر رنگی برنامه ذخیره شد — حالا می‌تونی بفرستی ✓');
        } catch (err) {
            if (err && err.name === 'AbortError') return;
            showToast('ارسال تصویر لغو یا با خطا مواجه شد');
        }
    }

    /* ==================== استایل‌های CSS (رفع کامل تداخل‌ها + ظاهر تمیز و بالغ) ==================== */

    function injectStyles() {
        if (document.getElementById('tltb-styles')) return;
        const style = document.createElement('style');
        style.id = 'tltb-styles';
        style.textContent = `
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
                background: #1a3329;
                color: #82e0b6;
                border: 1px solid #2d5a47;
                border-radius: 13px;
                padding: 8px 14px;
                font-family: Vazirmatn, Tahoma, sans-serif;
                font-size: 12.5px;
                font-weight: 800;
                cursor: pointer;
                box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);
                direction: rtl;
                touch-action: manipulation;
                transition: transform 0.15s ease, border-color 0.15s ease;
            }
            #tltb-launcher-btn:active { transform: scale(0.97); }

            /* پنجره اصلی تمام‌صفحه */
            html body > #tltb-overlay {
                --tltb-bg: #101714;
                --tltb-surface: #17211c;
                --tltb-elevated: #202e28;
                --tltb-border: #2e4b3d;
                --tltb-border-soft: rgba(130, 200, 168, 0.15);
                --tltb-grid-line: rgba(255, 255, 255, 0.08);
                --tltb-grid-half: rgba(255, 255, 255, 0.04);
                --tltb-accent: #6ee7b7;
                --tltb-accent-solid: #2b6b4f;
                --tltb-accent-bg: rgba(110, 231, 183, 0.13);
                --tltb-text: #edf5f0;
                --tltb-muted: #93aba0;
                --tltb-danger: #f87171;
                --tltb-warn: #fbbf24;
                --tltb-now: #f28b82;

                position: fixed !important;
                inset: 0 !important;
                z-index: 2147483000 !important;
                background: var(--tltb-bg);
                color: var(--tltb-text);
                font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                direction: rtl;
                display: none !important;
                flex-direction: column;
                overflow: hidden;
                overscroll-behavior: contain;
            }
            html body > #tltb-overlay.open { display: flex !important; }

            body.tilo-theme-day #tltb-overlay {
                --tltb-bg: #f4f6f3;
                --tltb-surface: #ffffff;
                --tltb-elevated: #ebf0ed;
                --tltb-border: #b5cfc0;
                --tltb-border-soft: #d8e2dc;
                --tltb-grid-line: #e2e8e4;
                --tltb-grid-half: #eff3f0;
                --tltb-accent: #1d6b4c;
                --tltb-accent-solid: #1d6b4c;
                --tltb-accent-bg: #e2f2ea;
                --tltb-text: #14201a;
                --tltb-muted: #566b60;
                --tltb-now: #e14d43;
            }

            #tltb-overlay *, #tltb-overlay *::before, #tltb-overlay *::after {
                box-sizing: border-box;
                -webkit-tap-highlight-color: transparent;
            }
            #tltb-overlay button, #tltb-overlay input, #tltb-overlay select, #tltb-overlay textarea {
                font-family: inherit;
            }
            .tltb-num {
                font-variant-numeric: tabular-nums;
                direction: ltr;
                unicode-bidi: isolate;
            }

            /* هدر بالا — بدون تداخل در عرض موبایل */
            .tltb-topbar {
                background: var(--tltb-surface);
                border-bottom: 1px solid var(--tltb-border-soft);
                padding: calc(10px + env(safe-area-inset-top, 0px)) 12px 10px 12px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                flex-shrink: 0;
            }
            .tltb-title-group { min-width: 0; flex: 1; }
            .tltb-title-group h2 {
                margin: 0;
                font-size: 14.5px;
                font-weight: 800;
                color: var(--tltb-text);
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .tltb-title-group p {
                margin: 2px 0 0 0;
                font-size: 10.5px;
                color: var(--tltb-muted);
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .tltb-top-actions {
                display: flex;
                align-items: center;
                gap: 5px;
                flex-shrink: 0;
            }
            .tltb-pill-btn {
                background: var(--tltb-elevated);
                color: var(--tltb-text);
                border: 1px solid var(--tltb-border-soft);
                border-radius: 10px;
                min-height: 34px;
                padding: 5px 10px;
                font-size: 11.5px;
                font-weight: 700;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 4px;
                white-space: nowrap;
                touch-action: manipulation;
                transition: transform 0.13s ease, border-color 0.13s ease, background-color 0.13s ease;
            }
            .tltb-pill-btn:active { transform: scale(0.96); }
            .tltb-pill-btn.accent {
                background: var(--tltb-accent-solid);
                color: #ffffff;
                border-color: var(--tltb-accent-solid);
            }
            .tltb-pill-btn.share-btn {
                background: var(--tltb-accent-bg);
                color: var(--tltb-accent);
                border-color: var(--tltb-border);
            }
            .tltb-close-btn {
                width: 34px;
                height: 34px;
                border-radius: 10px;
                border: 1px solid var(--tltb-border-soft);
                background: var(--tltb-elevated);
                color: var(--tltb-text);
                font-size: 18px;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
                touch-action: manipulation;
            }

            /* اسکرول محتوای اصلی */
            .tltb-scroll-area {
                flex: 1 1 0;
                min-height: 0;
                overflow-y: auto;
                overscroll-behavior: contain;
                -webkit-overflow-scrolling: touch;
                padding: 10px 11px 28px 11px;
            }
            .tltb-container {
                max-width: 820px;
                margin: 0 auto;
                display: flex;
                flex-direction: column;
                gap: 10px;
                min-width: 0;
            }
            .tltb-card {
                background: var(--tltb-surface);
                border: 1px solid var(--tltb-border-soft);
                border-radius: 15px;
                padding: 11px;
                min-width: 0;
            }

            /* نوار ناوبری هفته و ۷ روز بدون تداخل */
            .tltb-week-nav {
                display: flex;
                align-items: center;
                justify-content: space-between;
                margin-bottom: 8px;
                gap: 6px;
            }
            .tltb-week-label {
                font-size: 12px;
                font-weight: 800;
                color: var(--tltb-text);
                text-align: center;
                min-width: 0;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .tltb-days-grid {
                display: grid;
                grid-template-columns: repeat(7, minmax(0, 1fr));
                gap: 4px;
            }
            .tltb-day-pill {
                min-width: 0;
                min-height: 52px;
                background: var(--tltb-bg);
                border: 1px solid var(--tltb-border-soft);
                border-radius: 11px;
                padding: 5px 2px;
                text-align: center;
                cursor: pointer;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: 2px;
                overflow: hidden;
                touch-action: manipulation;
                transition: border-color 0.14s, background-color 0.14s, transform 0.12s;
            }
            .tltb-day-pill:active { transform: scale(0.95); }
            .tltb-day-pill .d-name {
                font-size: 10.5px;
                font-weight: 700;
                color: var(--tltb-muted);
                line-height: 1.1;
                white-space: nowrap;
            }
            .tltb-day-pill .d-num {
                font-size: 13px;
                font-weight: 800;
                color: var(--tltb-text);
                font-variant-numeric: tabular-nums;
            }
            .tltb-day-pill .d-dot {
                width: 5px;
                height: 5px;
                border-radius: 50%;
                background: transparent;
            }
            .tltb-day-pill.has-blocks .d-dot { background: var(--tltb-accent); }
            .tltb-day-pill.is-today { border-style: dashed; border-color: var(--tltb-accent); }
            .tltb-day-pill.selected {
                background: var(--tltb-accent-solid);
                border-color: var(--tltb-accent-solid);
            }
            .tltb-day-pill.selected .d-name,
            .tltb-day-pill.selected .d-num { color: #ffffff; }
            .tltb-day-pill.selected.has-blocks .d-dot { background: #ffffff; }

            /* کارت سنگ بزرگ روز */
            .tltb-domino-card {
                background: var(--tltb-surface);
                border: 1.5px solid var(--tltb-border);
                border-right: 4px solid var(--tltb-accent);
                border-radius: 14px;
                padding: 9px 11px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                min-width: 0;
            }
            .tltb-domino-badge {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                font-size: 10.5px;
                font-weight: 800;
                color: var(--tltb-accent);
                background: var(--tltb-accent-bg);
                padding: 2px 8px;
                border-radius: 999px;
                margin-bottom: 3px;
            }

            /* هدر کارت روز + نوار پیشرفت */
            .tltb-section-head {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                margin-bottom: 8px;
            }
            .tltb-day-progress {
                width: 100%;
                height: 5px;
                border-radius: 99px;
                background: var(--tltb-bg);
                overflow: hidden;
                margin-bottom: 10px;
            }
            .tltb-day-progress-fill {
                height: 100%;
                border-radius: 99px;
                background: var(--tltb-accent-solid);
                transition: width 0.25s ease;
            }
            .tltb-segmented {
                display: inline-flex;
                background: var(--tltb-bg);
                border: 1px solid var(--tltb-border-soft);
                border-radius: 10px;
                padding: 2px;
            }
            .tltb-seg-btn {
                border: none;
                background: transparent;
                color: var(--tltb-muted);
                font-size: 11px;
                font-weight: 800;
                padding: 5px 10px;
                border-radius: 8px;
                cursor: pointer;
                touch-action: manipulation;
            }
            .tltb-seg-btn.active {
                background: var(--tltb-accent-solid);
                color: #ffffff;
            }

            /* ==================== گرید ساعتی گوگل‌مانند (کلیک روی فضای خالی = افزودن) ==================== */
            .tltb-grid-hint {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 7px 10px;
                margin-bottom: 8px;
                border-radius: 10px;
                background: var(--tltb-bg);
                border: 1px dashed var(--tltb-border-soft);
                font-size: 11px;
                color: var(--tltb-muted);
            }
            .tltb-gcal-day {
                position: relative;
                display: grid;
                grid-template-columns: 48px minmax(0, 1fr);
                direction: ltr;
                user-select: none;
                margin-top: 6px;
            }
            .tltb-gcal-axis {
                position: relative;
                height: 100%;
            }
            .tltb-gcal-hour {
                position: absolute;
                right: 7px;
                transform: translateY(-50%);
                font-size: 10.5px;
                font-weight: 700;
                color: var(--tltb-muted);
                font-variant-numeric: tabular-nums;
                line-height: 1;
            }
            .tltb-gcal-canvas {
                position: relative;
                height: 100%;
                border-left: 1px solid var(--tltb-grid-line);
            }
            .tltb-gcal-line {
                position: absolute;
                left: 0;
                right: 0;
                height: 1px;
                background: var(--tltb-grid-line);
                pointer-events: none;
                z-index: 0;
            }
            .tltb-gcal-line.is-half {
                background: transparent;
                border-top: 1px dashed var(--tltb-grid-half);
            }
            .tltb-gcal-hit {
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
            .tltb-gcal-hit:hover {
                background: rgba(110, 231, 183, 0.06);
            }
            .tltb-gcal-hit:active {
                background: rgba(110, 231, 183, 0.16);
            }
            .tltb-gcal-event {
                position: absolute;
                z-index: 3;
                border-radius: 9px;
                overflow: hidden;
                display: flex;
                align-items: stretch;
                direction: rtl;
                cursor: pointer;
                box-shadow: 0 2px 6px rgba(0, 0, 0, 0.16);
                transition: opacity 0.15s ease, filter 0.14s ease;
            }
            .tltb-gcal-event:active { filter: brightness(1.07); }
            .tltb-gcal-event.is-done { opacity: 0.5; }
            .tltb-gcal-event.is-done .tltb-ge-title { text-decoration: line-through; }
            .tltb-gcal-event.is-domino { box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.65); }

            .tltb-ge-chk {
                width: 34px;
                flex-shrink: 0;
                border: none;
                background: rgba(0, 0, 0, 0.14);
                color: inherit;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                padding: 0;
                touch-action: manipulation;
            }
            .tltb-ge-chk-dot {
                width: 18px;
                height: 18px;
                border-radius: 5px;
                border: 1.8px solid currentColor;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 11px;
                font-weight: 900;
            }
            .tltb-ge-chk-dot.on {
                background: currentColor;
            }
            .tltb-ge-chk-dot.on span {
                color: #0e1613;
            }
            .tltb-ge-body {
                flex: 1;
                min-width: 0;
                padding: 4px 8px;
                display: flex;
                flex-direction: column;
                justify-content: center;
                gap: 1px;
                text-align: right;
            }
            .tltb-ge-title {
                font-size: 12.5px;
                font-weight: 800;
                line-height: 1.25;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .tltb-ge-time {
                font-size: 10.5px;
                font-weight: 600;
                opacity: 0.9;
                direction: ltr;
                unicode-bidi: isolate;
                text-align: right;
                font-variant-numeric: tabular-nums;
            }
            .tltb-gcal-now {
                position: absolute;
                left: 0;
                right: 0;
                height: 2px;
                background: var(--tltb-now);
                z-index: 6;
                pointer-events: none;
            }
            .tltb-gcal-now-dot {
                position: absolute;
                left: -5px;
                top: -4px;
                width: 10px;
                height: 10px;
                border-radius: 50%;
                background: var(--tltb-now);
            }
            .tltb-gcal-now-pill {
                position: absolute;
                left: -46px;
                top: -9px;
                background: var(--tltb-now);
                color: #ffffff;
                font-size: 9.5px;
                font-weight: 800;
                padding: 1px 5px;
                border-radius: 6px;
                font-variant-numeric: tabular-nums;
            }

            /* کارت بلاک نمای لیست (با دکمه تیک واضح و بدون تداخل) */
            .tltb-block-list {
                display: flex;
                flex-direction: column;
                gap: 7px;
            }
            .tltb-block-wrap {
                border: 1px solid var(--tltb-border-soft);
                border-right-width: 4px;
                border-radius: 12px;
                overflow: hidden;
                min-width: 0;
                transition: opacity 0.15s ease, border-color 0.14s ease;
            }
            .tltb-block-wrap.is-done { opacity: 0.54; }
            .tltb-block-wrap.is-done .tltb-blk-title { text-decoration: line-through; }
            .tltb-block-row {
                padding: 8px 10px;
                display: flex;
                align-items: center;
                gap: 9px;
                cursor: pointer;
                min-width: 0;
            }
            .tltb-check-btn {
                width: 28px;
                height: 28px;
                border-radius: 8px;
                border: 2px solid var(--tltb-border);
                background: rgba(0, 0, 0, 0.14);
                color: transparent;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                flex-shrink: 0;
                font-size: 13px;
                font-weight: 900;
                touch-action: manipulation;
                transition: all 0.13s ease;
            }
            .tltb-check-btn.checked {
                background: var(--tltb-accent-solid);
                border-color: var(--tltb-accent-solid);
                color: #ffffff;
            }
            .tltb-blk-main { flex: 1; min-width: 0; }
            .tltb-blk-top {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 6px;
                margin-bottom: 2px;
            }
            .tltb-time-range {
                font-size: 11.5px;
                font-weight: 800;
                color: var(--tltb-text);
                font-variant-numeric: tabular-nums;
                direction: ltr;
                unicode-bidi: isolate;
            }
            .tltb-duration-tag {
                font-size: 10px;
                font-weight: 700;
                color: var(--tltb-muted);
                background: rgba(255, 255, 255, 0.06);
                padding: 1px 6px;
                border-radius: 6px;
            }
            body.tilo-theme-day .tltb-duration-tag { background: rgba(0, 0, 0, 0.05); }
            .tltb-cat-badge { font-size: 10px; font-weight: 800; padding: 1px 6px; border-radius: 6px; }
            .tltb-blk-title {
                font-size: 13.5px;
                font-weight: 800;
                line-height: 1.4;
                color: var(--tltb-text);
                margin: 0;
                overflow-wrap: anywhere;
            }
            .tltb-blk-note {
                font-size: 11px;
                color: var(--tltb-muted);
                margin: 4px 0 0 0;
                line-height: 1.5;
                background: rgba(0, 0, 0, 0.14);
                padding: 5px 8px;
                border-radius: 7px;
            }
            body.tilo-theme-day .tltb-blk-note { background: rgba(0, 0, 0, 0.04); }

            .tltb-blk-actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
            .tltb-icon-btn {
                min-width: 30px;
                height: 30px;
                padding: 0 7px;
                border-radius: 8px;
                border: 1px solid transparent;
                background: rgba(0, 0, 0, 0.14);
                color: var(--tltb-muted);
                font-size: 11.5px;
                font-weight: 800;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 4px;
                touch-action: manipulation;
            }
            body.tilo-theme-day .tltb-icon-btn { background: rgba(0, 0, 0, 0.05); }
            .tltb-icon-btn.domino-on { color: #fbbf24; background: rgba(251, 191, 36, 0.16); border-color: rgba(251, 191, 36, 0.4); }
            .tltb-icon-btn.menu-open, .tltb-icon-btn.edit-accent { color: var(--tltb-accent); border-color: var(--tltb-border); background: var(--tltb-accent-bg); }
            .tltb-icon-btn:disabled { opacity: 0.32; cursor: default; }
            .tltb-drawer-actions {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
                padding: 8px 10px;
                background: rgba(0, 0, 0, 0.2);
                border-top: 1px solid var(--tltb-border-soft);
            }
            body.tilo-theme-day .tltb-drawer-actions { background: rgba(0, 0, 0, 0.03); }
            .tltb-act-group { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }

            /* آکاردئون‌ها، پیش‌نمایش و انرژی */
            .tltb-accordion { background: var(--tltb-surface); border: 1px solid var(--tltb-border-soft); border-radius: 14px; overflow: hidden; }
            .tltb-acc-header {
                width: 100%; background: transparent; border: none; color: var(--tltb-text);
                padding: 11px 14px; font-size: 12.5px; font-weight: 800;
                display: flex; align-items: center; justify-content: space-between; cursor: pointer; text-align: right;
            }
            .tltb-acc-body { padding: 11px 14px 14px 14px; border-top: 1px solid var(--tltb-border-soft); display: flex; flex-direction: column; gap: 9px; }

            .tltb-preview-box { background: var(--tltb-bg); border: 1px solid var(--tltb-border); border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 7px; }
            .tltb-preview-item { display: flex; align-items: flex-start; gap: 8px; font-size: 11.5px; padding: 7px 9px; border-radius: 9px; border: 1px solid var(--tltb-border-soft); border-right-width: 3.5px; cursor: pointer; }
            .tltb-preview-item.is-warn { border-color: rgba(248, 113, 113, 0.65) !important; background: rgba(248, 113, 113, 0.1) !important; }
            .tltb-preview-item.is-unchecked { opacity: 0.45; }
            .tltb-warn-badge { display: inline-block; margin-top: 3px; font-size: 10px; font-weight: 800; color: #fecaca; background: rgba(248, 113, 113, 0.25); padding: 1px 6px; border-radius: 5px; }

            .tltb-energy-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
            .tltb-gauge-box { position: relative; width: 210px; height: 116px; display: flex; align-items: flex-end; justify-content: center; }
            .tltb-gauge-center { position: absolute; bottom: 8px; left: 0; right: 0; text-align: center; pointer-events: none; }
            .tltb-gauge-total { font-size: 18px; font-weight: 900; color: var(--tltb-accent); line-height: 1.1; }
            .tltb-gauge-sub { font-size: 10.5px; color: var(--tltb-muted); margin-top: 2px; }
            .tltb-energy-status { width: 100%; text-align: center; font-size: 11.5px; font-weight: 800; padding: 7px 10px; border-radius: 10px; background: var(--tltb-bg); border: 1px solid var(--tltb-border-soft); }
            .tltb-energy-legend { width: 100%; display: flex; flex-direction: column; gap: 6px; }
            .tltb-energy-row { display: flex; flex-direction: column; gap: 3px; font-size: 11.5px; }
            .tltb-energy-row-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
            .tltb-energy-dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; flex-shrink: 0; }

            /* نوار پایین ثابت با safe-area */
            .tltb-bottom-bar {
                background: var(--tltb-surface);
                border-top: 1px solid var(--tltb-border-soft);
                padding: 9px 14px calc(9px + env(safe-area-inset-bottom, 0px)) 14px;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                flex-shrink: 0;
            }
            .tltb-add-primary-btn {
                flex: 1;
                max-width: 480px;
                min-height: 44px;
                background: var(--tltb-accent-solid);
                color: #ffffff;
                border: none;
                border-radius: 12px;
                padding: 10px 16px;
                font-size: 13.5px;
                font-weight: 800;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                touch-action: manipulation;
            }
            .tltb-add-primary-btn:active { transform: scale(0.98); }

            /* فرم‌ها و ورودی‌ها (۱۶px در موبایل برای جلوگیری از زوم iOS) */
            .tltb-input, .tltb-select, .tltb-textarea {
                width: 100%;
                min-height: 42px;
                background: var(--tltb-bg);
                color: var(--tltb-text);
                border: 1px solid var(--tltb-border-soft);
                border-radius: 10px;
                padding: 8px 11px;
                font-size: 14px;
                outline: none;
            }
            @media (max-width: 767px) {
                .tltb-input, .tltb-select, .tltb-textarea { font-size: 16px; }
            }
            .tltb-input:focus, .tltb-select:focus, .tltb-textarea:focus { border-color: var(--tltb-accent); }

            .tltb-color-row { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; }
            .tltb-color-dot { width: 26px; height: 26px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; padding: 0; }
            .tltb-color-dot.active { border-color: var(--tltb-text); transform: scale(1.12); box-shadow: 0 0 0 2px var(--tltb-accent); }
            .tltb-color-custom-wrap { display: inline-flex; align-items: center; gap: 5px; background: var(--tltb-bg); border: 1px solid var(--tltb-border-soft); border-radius: 9px; padding: 2px 8px 2px 4px; }
            .tltb-color-native { width: 24px; height: 22px; border: none; border-radius: 6px; background: transparent; cursor: pointer; padding: 0; }
            .tltb-color-hex { font-size: 10.5px; font-family: ui-monospace, monospace; color: var(--tltb-muted); direction: ltr; }

            /* چرخ انتخاب ساعت ۲۴ ساعته (حفظ‌شده و بهینه‌شده) */
            .tltb-time-panel { background: var(--tltb-bg); border: 1px solid var(--tltb-border-soft); border-radius: 14px; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
            .tltb-time-summary-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 10px; background: var(--tltb-surface); border: 1px solid var(--tltb-border-soft); border-radius: 10px; }
            .tltb-time-summary-range { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 14.5px; font-weight: 900; color: var(--tltb-accent); direction: ltr; }
            .tltb-time-summary-dur { font-size: 11px; font-weight: 700; color: var(--tltb-muted); }
            .tltb-wheel-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
            .tltb-wheel-card { background: var(--tltb-surface); border: 1px solid var(--tltb-border-soft); border-radius: 12px; padding: 6px 6px 8px 6px; min-width: 0; }
            .tltb-wheel-title { font-size: 10.5px; font-weight: 800; color: var(--tltb-muted); text-align: center; margin-bottom: 4px; }
            .tltb-wheel-pair { position: relative; display: grid; grid-template-columns: 1fr 12px 1fr; align-items: center; height: 108px; direction: ltr; overflow: hidden; }
            .tltb-wheel-highlight { position: absolute; left: 3px; right: 3px; top: 36px; height: 36px; border-radius: 8px; background: var(--tltb-accent-bg); border-top: 1px solid var(--tltb-border); border-bottom: 1px solid var(--tltb-border); pointer-events: none; z-index: 1; }
            .tltb-wheel-colon { text-align: center; font-family: ui-monospace, monospace; font-size: 15px; font-weight: 900; color: var(--tltb-accent); position: relative; z-index: 2; pointer-events: none; }
            .tltb-wheel-col { height: 108px; overflow-y: auto; scroll-snap-type: y mandatory; scrollbar-width: none; padding: 36px 0; position: relative; z-index: 2; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; }
            .tltb-wheel-col::-webkit-scrollbar { display: none; }
            .tltb-wheel-item { height: 36px; display: flex; align-items: center; justify-content: center; scroll-snap-align: center; font-family: ui-monospace, monospace; font-size: 13.5px; font-weight: 700; color: var(--tltb-muted); opacity: 0.42; cursor: pointer; user-select: none; }
            .tltb-wheel-item.active { color: var(--tltb-accent); opacity: 1; font-size: 15.5px; font-weight: 900; }
            .tltb-presets-row { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
            .tltb-presets-label { font-size: 10.5px; color: var(--tltb-muted); margin-left: 2px; }

            /* باتم‌شیت با هدر و فوتر ثابت (بدون تداخل و برش محتوا) */
            .tltb-sheet-backdrop {
                position: fixed; inset: 0; background: rgba(5, 10, 8, 0.72); backdrop-filter: blur(3px);
                z-index: 2147483100; display: flex; align-items: flex-end; justify-content: center;
            }
            @media (min-width: 640px) { .tltb-sheet-backdrop { align-items: center; padding: 16px; } }
            .tltb-sheet {
                background: var(--tltb-surface); border: 1px solid var(--tltb-border);
                border-radius: 20px 20px 0 0; width: 100%; max-width: 500px; max-height: 92dvh;
                display: flex; flex-direction: column; overflow: hidden;
            }
            @media (min-width: 640px) { .tltb-sheet { border-radius: 18px; } }
            .tltb-sheet-head {
                display: flex; justify-content: space-between; align-items: center;
                padding: 12px 15px; border-bottom: 1px solid var(--tltb-border-soft); flex-shrink: 0;
            }
            .tltb-sheet-body {
                flex: 1 1 auto; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
                padding: 13px 15px; display: flex; flex-direction: column; gap: 10px;
            }
            .tltb-sheet-foot {
                padding: 10px 15px calc(10px + env(safe-area-inset-bottom, 0px)) 15px;
                border-top: 1px solid var(--tltb-border-soft); background: var(--tltb-surface);
                display: flex; gap: 8px; flex-shrink: 0;
            }
            .tltb-cat-pills { display: flex; flex-wrap: wrap; gap: 6px; }
            .tltb-cat-pill { border: 1px solid var(--tltb-border-soft); background: var(--tltb-bg); color: var(--tltb-muted); border-radius: 9px; padding: 6px 10px; font-size: 11.5px; font-weight: 800; cursor: pointer; }
            .tltb-cat-pill.active { color: #06140e; border-color: transparent; }

            /* پیش‌نمایش کارت ارسال رنگی */
            .tltb-share-preview-wrap {
                background: var(--tltb-bg);
                border: 1px solid var(--tltb-border-soft);
                border-radius: 12px;
                padding: 8px;
                max-height: 46dvh;
                overflow-y: auto;
                text-align: center;
            }
            .tltb-share-preview-img {
                width: 100%;
                height: auto;
                border-radius: 8px;
                display: block;
            }

            /* Toast (تگ aside برای ایمنی در برابر CSS صفحه اصلی) */
            html body > #tltb-toast {
                position: fixed !important;
                top: calc(14px + env(safe-area-inset-top, 0px));
                left: 50%;
                transform: translateX(-50%);
                z-index: 2147483600 !important;
                background: #14261f;
                color: #6ee7b7;
                border: 1px solid #2d5a47;
                padding: 8px 16px;
                border-radius: 999px;
                font-family: Vazirmatn, Tahoma, sans-serif;
                font-size: 12px;
                font-weight: 800;
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.42);
                pointer-events: none;
                max-width: 92vw;
                text-align: center;
                display: block !important;
            }

            @media (prefers-reduced-motion: reduce) {
                #tltb-overlay, #tltb-overlay *, #tltb-launcher-btn {
                    animation: none !important;
                    transition-duration: 0.01ms !important;
                }
            }
        `;
        document.head.appendChild(style);
    }

    /* ==================== رندر بخش‌های رابط کاربری ==================== */

    function renderToast() {
        let el = document.getElementById('tltb-toast');
        if (!uiState.toastMsg) { if (el) el.remove(); return; }
        if (!el) {
            el = document.createElement('aside');
            el.id = 'tltb-toast';
            el.setAttribute('role', 'status');
            document.body.appendChild(el);
        }
        el.textContent = uiState.toastMsg;
    }

    function renderWeekHeaderAndDays() {
        const todayISO = getTehranTodayISO();
        const startInfo = getPersianDateInfo(uiState.weekStartISO);
        const endInfo = getPersianDateInfo(addDaysISO(uiState.weekStartISO, 6));

        const daysHtml = WEEKDAYS_SHORT_FA.map((shortName, idx) => {
            const dateISO = addDaysISO(uiState.weekStartISO, idx);
            const info = getPersianDateInfo(dateISO);
            const hasBlocks = uiState.store.blocks.some(b => b.date === dateISO);
            const isSelected = uiState.selectedDate === dateISO;
            const isToday = todayISO === dateISO;

            return `
                <button type="button"
                    class="tltb-day-pill ${hasBlocks ? 'has-blocks' : ''} ${isSelected ? 'selected' : ''} ${isToday ? 'is-today' : ''}"
                    data-select-date="${dateISO}"
                    title="${WEEKDAYS_FA[idx]} ${info.shortDate}">
                    <span class="d-name">${shortName}</span>
                    <span class="d-num">${info.dayNum}</span>
                    <span class="d-dot"></span>
                </button>
            `;
        }).join('');

        return `
            <div class="tltb-card">
                <div class="tltb-week-nav">
                    <button type="button" class="tltb-pill-btn" data-nav-week="-7">‹ قبلی</button>
                    <span class="tltb-week-label">${startInfo.shortDate} تا ${endInfo.shortDate}</span>
                    <button type="button" class="tltb-pill-btn" data-nav-week="7">بعدی ›</button>
                </div>
                <div class="tltb-days-grid">${daysHtml}</div>
            </div>
        `;
    }

    function renderDominoSection(dayBlocks) {
        const domino = dayBlocks.find(b => b.domino);
        if (!domino) {
            if (!dayBlocks.length) return '';
            return `
                <div class="tltb-card" style="display:flex; align-items:center; justify-content:space-between; gap:8px; border-style:dashed;">
                    <span style="font-size:11.5px; color:var(--tltb-muted);">⭐ هنوز <strong>سنگ بزرگ امروز</strong> انتخاب نشده است.</span>
                    <button type="button" class="tltb-pill-btn" data-set-first-domino="1">انتخاب اولین کار</button>
                </div>
            `;
        }

        const hasTime = domino.start !== null && domino.end !== null;
        const timeRange = hasTime ? `${minutesToHHMM(domino.start)} - ${minutesToHHMM(domino.end)}` : 'بدون ساعت';

        return `
            <div class="tltb-domino-card">
                <div style="display:flex; align-items:center; gap:9px; flex:1; min-width:0;">
                    <button type="button" class="tltb-check-btn ${domino.done ? 'checked' : ''}" data-toggle-done="${domino.id}" title="تکمیل سنگ بزرگ">✓</button>
                    <div style="min-width:0; flex:1;">
                        <div class="tltb-domino-badge">⭐ سنگ بزرگ · <span class="tltb-num">${timeRange}</span></div>
                        <div class="tltb-blk-title" style="${domino.done ? 'text-decoration:line-through; opacity:0.65;' : ''}">${escapeHtml(domino.title)}</div>
                    </div>
                </div>
                <div class="tltb-blk-actions">
                    <button type="button" class="tltb-icon-btn edit-accent" data-edit-block="${domino.id}" title="ویرایش">✎</button>
                    <button type="button" class="tltb-icon-btn domino-on" data-toggle-domino="${domino.id}" title="لغو سنگ بزرگ">⭐</button>
                </div>
            </div>
        `;
    }

    function renderBlockCard(b, index, totalCount) {
        const cat = CATEGORIES[b.category] || CATEGORIES.deep;
        const hasTime = b.start !== null && b.end !== null;
        const timeRangeStr = hasTime ? `${minutesToHHMM(b.start)} - ${minutesToHHMM(b.end)}` : 'بدون ساعت';
        const durStr = hasTime ? formatDurationFa(b.end - b.start) : '';
        const noteOpen = Boolean(uiState.expandedNotes[b.id]);
        const menuOpen = uiState.openActionMenuId === b.id;

        return `
            <div class="tltb-block-wrap ${b.done ? 'is-done' : ''}"
                 style="background-color:${hexToRgba(b.color, 0.11)}; border-color:${hexToRgba(b.color, 0.34)}; border-right-color:${escapeHtml(b.color)};">
                <div class="tltb-block-row" data-card-select="${b.id}">
                    <button type="button" class="tltb-check-btn ${b.done ? 'checked' : ''}" data-toggle-done="${b.id}" aria-label="کامل کردن تسک">✓</button>
                    <div class="tltb-blk-main">
                        <div class="tltb-blk-top">
                            <span class="tltb-time-range">${timeRangeStr}</span>
                            ${durStr ? `<span class="tltb-duration-tag">${durStr}</span>` : ''}
                            <span class="tltb-cat-badge" style="background:${hexToRgba(b.color, 0.2)}; color:${b.color};">${cat.icon} ${cat.short}</span>
                        </div>
                        <p class="tltb-blk-title">${escapeHtml(b.title)}</p>
                        ${b.note && noteOpen ? `<div class="tltb-blk-note">${escapeHtml(b.note)}</div>` : ''}
                    </div>
                    <div class="tltb-blk-actions">
                        <button type="button" class="tltb-icon-btn ${b.domino ? 'domino-on' : ''}" data-toggle-domino="${b.id}" title="سنگ بزرگ روز">${b.domino ? '⭐' : '☆'}</button>
                        <button type="button" class="tltb-icon-btn ${menuOpen ? 'menu-open' : ''}" data-toggle-menu="${b.id}" title="ابزارها">⋯</button>
                    </div>
                </div>
                ${menuOpen ? `
                    <div class="tltb-drawer-actions">
                        <div class="tltb-act-group">
                            <button type="button" class="tltb-icon-btn edit-accent" data-edit-block="${b.id}">✎ ویرایش</button>
                            <button type="button" class="tltb-icon-btn" data-move-block="${b.id}:-1" ${index === 0 ? 'disabled' : ''}>↑</button>
                            <button type="button" class="tltb-icon-btn" data-move-block="${b.id}:1" ${index === totalCount - 1 ? 'disabled' : ''}>↓</button>
                            ${hasTime ? `<button type="button" class="tltb-icon-btn tltb-num" data-nudge-block="${b.id}:-15">-15</button>` : ''}
                            ${hasTime ? `<button type="button" class="tltb-icon-btn tltb-num" data-nudge-block="${b.id}:15">+15</button>` : ''}
                        </div>
                        <div class="tltb-act-group">
                            ${b.note ? `<button type="button" class="tltb-icon-btn" data-toggle-note="${b.id}">${noteOpen ? 'بستن متن' : '📝 متن'}</button>` : ''}
                            <button type="button" class="tltb-icon-btn" data-send-single-timer="${b.id}">⏱️ تایمر</button>
                            <button type="button" class="tltb-icon-btn" style="color:var(--tltb-danger);" data-del-block="${b.id}">🗑️</button>
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    }

    /* ==================== گرید ساعتی گوگل‌مانند (حتی در روز خالی با یک کلیک اضافه می‌شود) ==================== */

    function renderGoogleHourlyGrid(dayBlocks) {
        const timed = dayBlocks.filter(b => b.start !== null && b.end !== null && b.end > b.start);
        const untimed = dayBlocks.filter(b => b.start === null || b.end === null);
        const isToday = uiState.selectedDate === getTehranTodayISO();
        const nowMins = getTehranNowMinutes();

        let rangeStart = DEFAULT_START_MIN;
        let rangeEnd = DEFAULT_END_MIN;
        if (timed.length) {
            rangeStart = Math.max(0, Math.min(rangeStart, Math.floor(Math.min(...timed.map(b => b.start)) / 60) * 60));
            rangeEnd = Math.min(24 * 60, Math.max(rangeEnd, Math.ceil(Math.max(...timed.map(b => b.end)) / 60) * 60));
        }
        if (isToday) {
            rangeStart = Math.min(rangeStart, Math.max(0, Math.floor(nowMins / 60) * 60));
            rangeEnd = Math.max(rangeEnd, Math.min(24 * 60, Math.ceil((nowMins + 60) / 60) * 60));
        }
        const totalHeight = Math.round((rangeEnd - rangeStart) * PX_PER_MIN);

        let axisHtml = '';
        let linesHtml = '';
        let hitsHtml = '';

        for (let m = rangeStart; m <= rangeEnd; m += 60) {
            const top = Math.round((m - rangeStart) * PX_PER_MIN);
            if (m < rangeEnd) {
                axisHtml += `<div class="tltb-gcal-hour" style="top:${top}px">${minutesToHHMM(m)}</div>`;
                linesHtml += `<div class="tltb-gcal-line" style="top:${top}px"></div>`;
                linesHtml += `<div class="tltb-gcal-line is-half" style="top:${top + HOUR_HEIGHT_PX / 2}px"></div>`;
                hitsHtml += `<button type="button" class="tltb-gcal-hit" style="top:${top}px; height:${HOUR_HEIGHT_PX / 2}px" data-add-at-slot="${m}:${Math.min(1440, m + 60)}" title="افزودن در ساعت ${minutesToHHMM(m)}"></button>`;
                hitsHtml += `<button type="button" class="tltb-gcal-hit" style="top:${top + HOUR_HEIGHT_PX / 2}px; height:${HOUR_HEIGHT_PX / 2}px" data-add-at-slot="${m + 30}:${Math.min(1440, m + 90)}" title="افزودن در ساعت ${minutesToHHMM(m + 30)}"></button>`;
            } else {
                linesHtml += `<div class="tltb-gcal-line" style="top:${top}px"></div>`;
            }
        }

        const layout = computeOverlapLayout(timed);
        const eventsHtml = layout.map(item => {
            const b = item.b;
            const top = Math.round((b.start - rangeStart) * PX_PER_MIN) + 1;
            const height = Math.max(MIN_GRID_EVENT_H, Math.round((b.end - b.start) * PX_PER_MIN) - 3);
            const widthPct = 100 / item.cols;
            const leftPct = item.col * widthPct;
            const color = normalizeHex6(b.color);
            const fg = getContrastText(color);
            const showTime = height >= 44;

            return `
                <div class="tltb-gcal-event ${b.done ? 'is-done' : ''} ${b.domino ? 'is-domino' : ''}"
                     data-edit-block="${b.id}"
                     style="top:${top}px; height:${height}px; left:calc(${leftPct}% + 2px); width:calc(${widthPct}% - 4px); background:${color}; color:${fg};">
                    <button type="button" class="tltb-ge-chk" data-toggle-done="${b.id}" title="کامل کردن تسک">
                        <span class="tltb-ge-chk-dot ${b.done ? 'on' : ''}"><span>${b.done ? '✓' : ''}</span></span>
                    </button>
                    <div class="tltb-ge-body">
                        <span class="tltb-ge-title">${b.domino ? '⭐ ' : ''}${escapeHtml(b.title)}</span>
                        ${showTime ? `<span class="tltb-ge-time">${minutesToHHMM(b.start)} – ${minutesToHHMM(b.end)}</span>` : ''}
                    </div>
                </div>
            `;
        }).join('');

        const nowHtml = (isToday && nowMins >= rangeStart && nowMins <= rangeEnd)
            ? `<div class="tltb-gcal-now" style="top:${Math.round((nowMins - rangeStart) * PX_PER_MIN)}px"><span class="tltb-gcal-now-dot"></span><span class="tltb-gcal-now-pill">${minutesToHHMM(nowMins)}</span></div>`
            : '';

        const hintBar = `
            <div class="tltb-grid-hint">
                <span>روی هر ساعت خالی بزن تا با یک کلیک اضافه شود</span>
                ${!dayBlocks.length ? `<button type="button" class="tltb-pill-btn" data-open-acc="paste">📋 پیست از متن</button>` : ''}
            </div>
        `;

        const untimedHtml = untimed.length ? `
            <div style="margin-bottom:8px;">
                <div style="font-size:10.5px; font-weight:800; color:var(--tltb-muted); margin-bottom:5px;">بدون ساعت مشخص:</div>
                <div class="tltb-block-list">${untimed.map((b, idx) => renderBlockCard(b, idx, untimed.length)).join('')}</div>
            </div>
        ` : '';

        return `
            ${hintBar}
            ${untimedHtml}
            <div class="tltb-gcal-day" style="height:${totalHeight}px" data-range-start="${rangeStart}">
                <div class="tltb-gcal-axis">${axisHtml}</div>
                <div class="tltb-gcal-canvas">
                    ${linesHtml}
                    ${hitsHtml}
                    ${eventsHtml}
                    ${nowHtml}
                </div>
            </div>
        `;
    }

    function renderDayView() {
        const dayBlocks = getBlocksForDate(uiState.selectedDate);
        const info = getPersianDateInfo(uiState.selectedDate);
        const doneCount = dayBlocks.filter(b => b.done).length;
        const pct = dayBlocks.length ? Math.round((doneCount / dayBlocks.length) * 100) : 0;
        const allDone = dayBlocks.length > 0 && doneCount === dayBlocks.length;

        const delayHtml = uiState.delayOpen ? `
            <div style="background:var(--tltb-bg); border:1px solid var(--tltb-border); border-radius:11px; padding:9px; margin-bottom:9px; display:flex; flex-direction:column; gap:8px;">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                    <span style="font-size:11.5px; font-weight:800;">جابه‌جایی دسته‌ای کارهای مانده:</span>
                    <button type="button" class="tltb-pill-btn" data-toggle-delay="0">بستن</button>
                </div>
                <div style="display:flex; gap:5px; flex-wrap:wrap;">
                    ${[-30, -15, 15, 30, 45, 60].map(m => `<button type="button" class="tltb-pill-btn tltb-num" data-exec-delay="${m}">${m > 0 ? `+${m}` : `${m}`}m</button>`).join('')}
                </div>
                <div style="display:flex; align-items:center; gap:6px;">
                    <input type="number" id="tltb-custom-delay-input" class="tltb-input tltb-num" style="max-width:96px; text-align:center;" min="1" max="600" placeholder="دقیقه" value="${escapeHtml(uiState.customDelayInput)}" />
                    <button type="button" class="tltb-pill-btn accent" data-exec-custom-delay="1">عقب (+)</button>
                    <button type="button" class="tltb-pill-btn" data-exec-custom-delay="-1">جلو (-)</button>
                </div>
            </div>
        ` : '';

        const mainBody = uiState.daySubView === 'timeline'
            ? renderGoogleHourlyGrid(dayBlocks)
            : (dayBlocks.length
                ? `<div class="tltb-block-list">${dayBlocks.map((b, idx) => renderBlockCard(b, idx, dayBlocks.length)).join('')}</div>`
                : renderGoogleHourlyGrid(dayBlocks));

        return `
            ${renderDominoSection(dayBlocks)}

            <div class="tltb-card">
                <div class="tltb-section-head">
                    <div style="min-width:0;">
                        <span style="font-size:13.5px; font-weight:900; color:var(--tltb-text);">${info.weekday} · ${info.shortDate}</span>
                        <span style="font-size:11px; color:var(--tltb-muted); margin-right:6px;">(<span class="tltb-num">${doneCount}/${dayBlocks.length}</span> کامل)</span>
                    </div>
                    <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                        ${dayBlocks.length ? `<button type="button" class="tltb-pill-btn ${allDone ? 'accent' : ''}" data-toggle-all-done="1">${allDone ? '✓ همه کامل شد' : '✓ تکمیل همه'}</button>` : ''}
                        ${dayBlocks.some(b => !b.done && b.start !== null) ? `<button type="button" class="tltb-pill-btn" data-toggle-delay="1">⏳ جابه‌جایی</button>` : ''}
                        <div class="tltb-segmented">
                            <button type="button" class="tltb-seg-btn ${uiState.daySubView === 'timeline' ? 'active' : ''}" data-subview="timeline">محور ساعتی</button>
                            <button type="button" class="tltb-seg-btn ${uiState.daySubView === 'list' ? 'active' : ''}" data-subview="list">لیست</button>
                        </div>
                    </div>
                </div>
                ${dayBlocks.length ? `<div class="tltb-day-progress"><div class="tltb-day-progress-fill" style="width:${pct}%"></div></div>` : ''}
                ${delayHtml}
                ${mainBody}
            </div>
        `;
    }

    function renderWeekOverview() {
        return `<div style="display:flex; flex-direction:column; gap:8px;">${WEEKDAYS_FA.map((dayName, idx) => {
            const dateISO = addDaysISO(uiState.weekStartISO, idx);
            const info = getPersianDateInfo(dateISO);
            const blocks = getBlocksForDate(dateISO);
            const domino = blocks.find(b => b.domino);
            const doneCount = blocks.filter(b => b.done).length;
            const studyMins = blocks.reduce((acc, b) => (!CATEGORIES[b.category]?.studyRelevant || b.start === null || b.end === null ? acc : acc + (b.end - b.start)), 0);

            return `
                <div class="tltb-card" style="cursor:pointer;" data-jump-day="${dateISO}">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
                        <strong style="font-size:13.5px; color:var(--tltb-accent);">${dayName} · ${info.shortDate}</strong>
                        <span style="font-size:11px; color:var(--tltb-muted);"><span class="tltb-num">${doneCount}/${blocks.length}</span> · ${formatDurationFa(studyMins)} مطالعه</span>
                    </div>
                    ${domino
                        ? `<div style="font-size:12px; font-weight:700;">⭐ سنگ بزرگ: ${escapeHtml(domino.title)}</div>`
                        : `<div style="font-size:11.5px; color:var(--tltb-muted);">${blocks.length ? blocks.slice(0, 3).map(b => escapeHtml(b.title)).join('، ') : 'خالی — بزن تا اضافه کنی'}</div>`
                    }
                </div>
            `;
        }).join('')}</div>`;
    }

    function renderEnergyChartHtml(dayBlocks) {
        const minsByCat = { deep: 0, general: 0, recovery: 0, growth: 0, health: 0 };
        let totalMins = 0;
        dayBlocks.forEach(b => {
            if (b.start !== null && b.end !== null && b.end > b.start) {
                const d = b.end - b.start;
                minsByCat[b.category] = (minsByCat[b.category] || 0) + d;
                totalMins += d;
            }
        });

        const arcLen = Math.PI * 76;
        const activeCats = Object.values(CATEGORIES).filter(c => minsByCat[c.id] > 0);
        const gapSize = activeCats.length > 1 ? 2.2 : 0;
        let offset = 0;

        const segmentsSvg = activeCats.map(c => {
            const rawLen = (totalMins > 0 ? minsByCat[c.id] / totalMins : 0) * arcLen;
            const drawLen = Math.max(2, rawLen - gapSize);
            const path = `<path d="M 24 98 A 76 76 0 0 1 176 98" fill="none" stroke="${c.defaultColor}" stroke-width="15" stroke-dasharray="${drawLen.toFixed(2)} ${(arcLen * 2).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" />`;
            offset += rawLen;
            return path;
        }).join('');

        const studyMins = minsByCat.deep + minsByCat.general;
        const deepPct = totalMins > 0 ? Math.round((minsByCat.deep / totalMins) * 100) : 0;
        const recPct = totalMins > 0 ? Math.round((minsByCat.recovery / totalMins) * 100) : 0;
        let statusText = 'هنوز تایم‌بلاک زمان‌داری برای تحلیل انرژی ثبت نشده است.';
        if (totalMins > 0) {
            if (studyMins >= 180 && recPct < 10) statusText = '⚠️ استراحت کم است؛ بین پارت‌های سنگین کمی ریکاوری اضافه کن.';
            else if (deepPct > 70 && totalMins >= 240) statusText = '🔥 فشار کار عمیق بالاست؛ برای حفظ راندمان کمی استراحت بگذار.';
            else if (studyMins === 0) statusText = '📌 هنوز پارت درسی ثبت نشده است.';
            else if (recPct >= 10 && studyMins >= 120) statusText = '✅ تعادل انرژی و مطالعه امروز عالی است.';
            else statusText = '🌿 ترکیب انرژی قابل قبول است.';
        }

        const legendRows = Object.values(CATEGORIES).map(c => {
            const mins = minsByCat[c.id] || 0;
            const pct = totalMins > 0 ? Math.round((mins / totalMins) * 100) : 0;
            return `
                <div class="tltb-energy-row">
                    <div class="tltb-energy-row-head">
                        <span style="display:inline-flex; align-items:center; gap:6px; font-weight:700;"><span class="tltb-energy-dot" style="background:${c.defaultColor};"></span><span>${c.icon} ${c.short}</span></span>
                        <span class="tltb-num" style="color:var(--tltb-muted); font-size:11px;"><strong style="color:var(--tltb-text);">${mins}m</strong> · ${pct}%</span>
                    </div>
                    <div style="height:5px; background:var(--tltb-bg); border-radius:99px; overflow:hidden;"><div style="height:100%; width:${pct}%; background:${c.defaultColor}; border-radius:99px;"></div></div>
                </div>
            `;
        }).join('');

        return `
            <div class="tltb-energy-wrap">
                <div class="tltb-gauge-box">
                    <svg viewBox="0 0 200 112" width="210" height="116"><path d="M 24 98 A 76 76 0 0 1 176 98" fill="none" stroke="rgba(45,90,71,0.35)" stroke-width="15" stroke-linecap="round" />${segmentsSvg}</svg>
                    <div class="tltb-gauge-center">
                        <div class="tltb-gauge-total tltb-num">${formatShortDurationEn(totalMins)}</div>
                        <div class="tltb-gauge-sub">مجموع (${totalMins} دقیقه)</div>
                    </div>
                </div>
                <div class="tltb-energy-status">${statusText}</div>
                <div class="tltb-energy-legend">${legendRows}</div>
            </div>
        `;
    }

    function renderAccordions() {
        const dayBlocks = getBlocksForDate(uiState.selectedDate);
        const selectedInfo = getPersianDateInfo(uiState.selectedDate);
        const reviewData = uiState.store.finalized[uiState.selectedDate] || { note: '' };
        const studyBlocks = dayBlocks.filter(b => CATEGORIES[b.category]?.studyRelevant);

        let previewHtml = '';
        if (uiState.pastePreview && Array.isArray(uiState.pastePreview.blocks)) {
            const items = uiState.pastePreview.blocks;
            const checkedCount = items.filter(b => b.selected).length;
            const targetInfo = getPersianDateInfo(resolveTargetDateFromMode(uiState.pasteTargetMode));
            const modeText = uiState.pasteApplyMode === 'replace' ? 'جایگزینی کامل' : 'اضافه کردن';

            previewHtml = `
                <div class="tltb-preview-box">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
                        <span style="font-size:11.5px; font-weight:800; color:var(--tltb-accent);">پیش‌نمایش (${checkedCount}/${items.length}) · ${targetInfo.weekday} ${targetInfo.shortDate}</span>
                        <div style="display:flex; gap:5px;">
                            <button type="button" class="tltb-pill-btn" data-paste-select-all="1">همه</button>
                            <button type="button" class="tltb-pill-btn" data-paste-select-all="0">هیچ‌کدام</button>
                        </div>
                    </div>
                    ${items.map((b, idx) => {
                        const tLabel = (b.start !== null && b.end !== null) ? `${minutesToHHMM(b.start)} - ${minutesToHHMM(b.end)}` : 'بدون ساعت';
                        return `
                            <label class="tltb-preview-item ${b.hasError ? 'is-warn' : ''} ${!b.selected ? 'is-unchecked' : ''}" style="border-right-color:${b.color}; ${b.hasError ? '' : `background:${hexToRgba(b.color, 0.09)};`}">
                                <input type="checkbox" data-paste-chk="${idx}" ${b.selected ? 'checked' : ''} style="margin-top:3px;" />
                                <div style="flex:1; min-width:0;">
                                    <div><strong class="tltb-num">${tLabel}</strong> | ${escapeHtml(b.title || '(بدون عنوان)')} <span style="color:${b.color};">(${CATEGORIES[b.category].short})</span>${b.domino ? ' ⭐' : ''}</div>
                                    ${b.note ? `<div style="font-size:10.5px; color:var(--tltb-muted); margin-top:2px;">${escapeHtml(b.note)}</div>` : ''}
                                    ${b.warnings && b.warnings.length ? `<div class="tltb-warn-badge">⚠️ ${escapeHtml(b.warnings.join(' · '))}</div>` : ''}
                                </div>
                            </label>
                        `;
                    }).join('')}
                    <button type="button" class="tltb-pill-btn accent" style="width:100%;" data-apply-paste="1">✓ اعمال ${checkedCount} پارت (${modeText} + بکاپ خودکار)</button>
                </div>
            `;
        }

        return `
            <div class="tltb-accordion">
                <button type="button" class="tltb-acc-header" data-toggle-acc="paste">
                    <span>📋 چسباندن برنامه از متن (آفلاین)</span><span>${uiState.openAccordions.paste ? '▴' : '▾'}</span>
                </button>
                ${uiState.openAccordions.paste ? `
                    <div class="tltb-acc-body">
                        <textarea id="tltb-paste-textarea" class="tltb-textarea" rows="5" placeholder="شنبه جایگزین&#10;07:15 تا 08:45 | حسابان ۲ | دسته: عمیق | سنگ بزرگ&#10;15:30 تا 16:55 | فیزیک ۳ | تست فصل ۲">${escapeHtml(uiState.pasteRaw)}</textarea>
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                            <div><label style="font-size:10.5px; color:var(--tltb-muted); display:block; margin-bottom:4px;">روز هدف:</label><select id="tltb-paste-target" class="tltb-select">${getDaySelectorOptionsHtml(uiState.pasteTargetMode, true)}</select></div>
                            <div><label style="font-size:10.5px; color:var(--tltb-muted); display:block; margin-bottom:4px;">حالت اعمال:</label><select id="tltb-paste-mode" class="tltb-select"><option value="replace" ${uiState.pasteApplyMode === 'replace' ? 'selected' : ''}>جایگزینی کامل همان روز</option><option value="append" ${uiState.pasteApplyMode === 'append' ? 'selected' : ''}>اضافه به همان روز</option></select></div>
                        </div>
                        <button type="button" class="tltb-pill-btn" style="width:100%;" data-preview-paste="1">🔍 پیش‌نمایش هوشمند متن</button>
                        ${previewHtml}
                    </div>
                ` : ''}
            </div>

            <div class="tltb-accordion">
                <button type="button" class="tltb-acc-header" data-toggle-acc="routine">
                    <span>🔁 کپی روتین (${selectedInfo.weekday} به روز دیگر)</span><span>${uiState.openAccordions.routine ? '▴' : '▾'}</span>
                </button>
                ${uiState.openAccordions.routine ? `
                    <div class="tltb-acc-body">
                        <p style="font-size:11px; color:var(--tltb-muted); margin:0;">مبدأ: <strong>${selectedInfo.weekday} (${selectedInfo.shortDate})</strong> — ${dayBlocks.length} تایم‌بلاک</p>
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                            <div><label style="font-size:10.5px; color:var(--tltb-muted); display:block; margin-bottom:4px;">روز مقصد:</label><select id="tltb-routine-target" class="tltb-select">${getDaySelectorOptionsHtml(uiState.routineTarget, false)}</select></div>
                            <div><label style="font-size:10.5px; color:var(--tltb-muted); display:block; margin-bottom:4px;">حالت کپی:</label><select id="tltb-routine-mode" class="tltb-select"><option value="append" ${uiState.routineMode === 'append' ? 'selected' : ''}>اضافه به مقصد</option><option value="replace" ${uiState.routineMode === 'replace' ? 'selected' : ''}>جایگزینی مقصد</option></select></div>
                        </div>
                        <button type="button" class="tltb-pill-btn accent" style="width:100%;" data-exec-routine="1">کپی برنامه به روز مقصد</button>
                    </div>
                ` : ''}
            </div>

            <div class="tltb-accordion">
                <button type="button" class="tltb-acc-header" data-toggle-acc="review">
                    <span>🌙 بازبینی شب و ذخیره در دفترچه یادداشت</span><span>${uiState.openAccordions.review ? '▴' : '▾'}</span>
                </button>
                ${uiState.openAccordions.review ? `
                    <div class="tltb-acc-body">
                        <div style="display:flex; justify-content:space-between; font-size:11.5px;">
                            <span>انجام‌شده: <strong class="tltb-num" style="color:var(--tltb-accent);">${dayBlocks.filter(b => b.done).length}</strong></span>
                            <span>باقی‌مانده: <strong class="tltb-num" style="color:var(--tltb-warn);">${dayBlocks.filter(b => !b.done).length}</strong></span>
                        </div>
                        <textarea id="tltb-review-note" class="tltb-textarea" rows="3" placeholder="امروز چطور گذشت؟">${escapeHtml(reviewData.note || '')}</textarea>
                        <div style="display:flex; flex-wrap:wrap; gap:6px;">
                            <button type="button" class="tltb-pill-btn accent" style="flex:1;" data-save-review="1">ثبت بازبینی در یادداشت‌ها</button>
                            ${dayBlocks.some(b => !b.done) ? `<button type="button" class="tltb-pill-btn" data-carry-tomorrow="1">انتقال مانده‌ها به فردا ➔</button>` : ''}
                        </div>
                    </div>
                ` : ''}
            </div>

            <div class="tltb-accordion">
                <button type="button" class="tltb-acc-header" data-toggle-acc="energy">
                    <span>⚡ تعادل انرژی روز و ارسال به تایمر</span><span>${uiState.openAccordions.energy ? '▴' : '▾'}</span>
                </button>
                ${uiState.openAccordions.energy ? `
                    <div class="tltb-acc-body">
                        ${renderEnergyChartHtml(dayBlocks)}
                        ${studyBlocks.length ? `
                            <div style="border-top:1px solid var(--tltb-border-soft); padding-top:9px; display:flex; flex-direction:column; gap:6px;">
                                <div style="font-size:11.5px; font-weight:800;">ارسال پارت‌های مطالعاتی به صف تایمر:</div>
                                ${studyBlocks.map(b => `
                                    <label style="display:flex; align-items:center; gap:7px; font-size:11.5px; background:var(--tltb-bg); padding:7px 9px; border-radius:9px; cursor:pointer;">
                                        <input type="checkbox" data-timer-chk="${b.id}" ${uiState.selectedForTimer[b.id] ? 'checked' : ''} />
                                        <span style="flex:1;">${escapeHtml(b.title)}</span>
                                        <span style="color:var(--tltb-muted); font-size:10.5px;">${b.start !== null ? formatDurationFa(b.end - b.start) : '60 دقیقه'}</span>
                                    </label>
                                `).join('')}
                                <button type="button" class="tltb-pill-btn accent" style="width:100%;" data-send-selected-timer="1">⏱️ ارسال انتخاب‌شده‌ها به تایمر</button>
                            </div>
                        ` : ''}
                    </div>
                ` : ''}
            </div>

            <div class="tltb-accordion">
                <button type="button" class="tltb-acc-header" data-toggle-acc="backup">
                    <span>💾 پشتیبان‌گیری و سطل بازیابی (${uiState.store.trash.length})</span><span>${uiState.openAccordions.backup ? '▴' : '▾'}</span>
                </button>
                ${uiState.openAccordions.backup ? `
                    <div class="tltb-acc-body">
                        <div style="display:flex; flex-wrap:wrap; gap:6px;">
                            <button type="button" class="tltb-pill-btn" data-export-json="1">⬇️ دانلود پشتیبان</button>
                            <label class="tltb-pill-btn" style="cursor:pointer;">⬆️ بازیابی فایل<input type="file" id="tltb-import-file" accept=".json" style="display:none;" /></label>
                            ${localStorage.getItem(BACKUP_KEY) ? `<button type="button" class="tltb-pill-btn" data-restore-autobackup="1">↩️ بکاپ خودکار</button>` : ''}
                        </div>
                        ${uiState.store.trash.length ? `
                            <div style="display:flex; flex-direction:column; gap:5px; margin-top:4px;">
                                ${uiState.store.trash.slice(0, 12).map(t => `
                                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; background:var(--tltb-bg); padding:7px 9px; border-radius:9px; font-size:11.5px;">
                                        <span style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(t.title)} <span style="color:var(--tltb-muted); font-size:10px;">(${getPersianDateInfo(t.date).shortDate})</span></span>
                                        <button type="button" class="tltb-pill-btn" data-restore-trash="${t.id}">بازیابی</button>
                                    </div>
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>
                ` : ''}
            </div>
        `;
    }

    /* ==================== باتم‌شیت ارسال رنگی برنامه ==================== */

    function renderShareSheet() {
        if (!uiState.shareOpen) return '';
        return `
            <div class="tltb-sheet-backdrop" id="tltb-share-backdrop">
                <div class="tltb-sheet">
                    <div class="tltb-sheet-head">
                        <h3 style="margin:0; font-size:14.5px; font-weight:900;">📤 ارسال رنگی برنامه</h3>
                        <button type="button" class="tltb-close-btn" data-close-share="1">×</button>
                    </div>
                    <div class="tltb-sheet-body">
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                            <div class="tltb-segmented">
                                <button type="button" class="tltb-seg-btn ${uiState.shareScope === 'day' ? 'active' : ''}" data-share-scope="day">همین روز</button>
                                <button type="button" class="tltb-seg-btn ${uiState.shareScope === 'week' ? 'active' : ''}" data-share-scope="week">کل هفته</button>
                            </div>
                            <div class="tltb-segmented">
                                <button type="button" class="tltb-seg-btn ${uiState.shareTheme === 'dark' ? 'active' : ''}" data-share-theme="dark">کارت تیره</button>
                                <button type="button" class="tltb-seg-btn ${uiState.shareTheme === 'light' ? 'active' : ''}" data-share-theme="light">کارت روشن</button>
                            </div>
                        </div>

                        <div class="tltb-share-preview-wrap">
                            ${uiState.shareDataUrl
                                ? `<img src="${uiState.shareDataUrl}" alt="پیش‌نمایش کارت رنگی برنامه" class="tltb-share-preview-img" />`
                                : `<p style="font-size:12px; color:var(--tltb-muted); padding:20px;">در حال آماده‌سازی تصویر...</p>`
                            }
                        </div>
                    </div>
                    <div class="tltb-sheet-foot" style="flex-direction:column;">
                        <button type="button" class="tltb-add-primary-btn" style="max-width:100%;" data-exec-share-img="1">📤 ارسال مستقیم تصویر رنگی</button>
                        <div style="display:flex; gap:8px;">
                            <button type="button" class="tltb-pill-btn" style="flex:1;" data-exec-download-img="1">⬇️ ذخیره تصویر PNG</button>
                            <button type="button" class="tltb-pill-btn" style="flex:1;" data-exec-copy-text="1">📋 کپی متن برنامه</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /* ==================== باتم‌شیت افزودن و ویرایش + چرخ ساعت ۲۴ ساعته ==================== */

    function getFormStartEndMinutes() {
        const f = uiState.form;
        return { start: f.startH * 60 + f.startM, end: f.endH * 60 + f.endM };
    }

    function openAddOrEditSheet(block = null, presetSlot = null) {
        uiState.shareOpen = false;
        uiState.customColors = loadCustomColors();

        if (block) {
            const sp = minutesToWheelParts(block.start !== null ? block.start : 960);
            const ep = minutesToWheelParts(block.end !== null ? block.end : 1020);
            uiState.editingBlockId = block.id;
            uiState.form = {
                title: block.title,
                note: block.note || '',
                category: block.category,
                color: isValidHex(block.color) ? normalizeHex6(block.color) : (CATEGORIES[block.category]?.defaultColor || '#10b981'),
                hasTime: block.start !== null && block.end !== null,
                startH: sp.h, startM: sp.m, endH: ep.h, endM: ep.m,
                done: Boolean(block.done),
                domino: Boolean(block.domino)
            };
        } else {
            let defStart = 960, defEnd = 1020;
            if (presetSlot && presetSlot.start !== undefined && presetSlot.end !== undefined) {
                defStart = Math.max(0, Math.min(1410, Number(presetSlot.start)));
                defEnd = Math.max(defStart + 30, Math.min(1435, Number(presetSlot.end)));
            } else {
                const existing = getBlocksForDate(uiState.selectedDate).filter(b => b.end !== null);
                const lastEnd = existing.length ? existing[existing.length - 1].end : 960;
                defStart = Math.min(1375, lastEnd);
                defEnd = Math.min(1435, defStart + 60);
            }
            const sp = minutesToWheelParts(defStart);
            const ep = minutesToWheelParts(defEnd);
            uiState.editingBlockId = null;
            uiState.form = {
                title: '',
                note: '',
                category: 'deep',
                color: CATEGORIES.deep.defaultColor,
                hasTime: true,
                startH: sp.h, startM: sp.m, endH: ep.h, endM: ep.m,
                done: false,
                domino: !getBlocksForDate(uiState.selectedDate).some(b => b.domino)
            };
        }
        uiState.sheetOpen = true;
        renderOverlay();
        setTimeout(() => {
            const inp = document.getElementById('tltb-form-title');
            if (inp && !block) {
                try { inp.focus({ preventScroll: true }); } catch (_) { inp.focus(); }
            }
        }, 45);
    }

    function renderWheelColumnHtml(fieldKey, values, selectedVal) {
        return `
            <div class="tltb-wheel-col" data-wheel-col="${fieldKey}">
                ${values.map((val, idx) => `<div class="tltb-wheel-item ${val === selectedVal ? 'active' : ''}" data-wheel-idx="${idx}" data-wheel-val="${val}">${pad2(val)}</div>`).join('')}
            </div>
        `;
    }

    function renderOverlapBannerHtml() {
        if (!uiState.form.hasTime) return '';
        const { start, end } = getFormStartEndMinutes();
        if (end <= start) {
            return `<div style="background:rgba(248,113,113,0.12); border:1px solid rgba(248,113,113,0.45); color:#fecaca; border-radius:10px; padding:7px 10px; font-size:11px;">ساعت پایان باید بعد از ساعت شروع باشد.</div>`;
        }
        const overlap = findOverlap(uiState.selectedDate, start, end, uiState.editingBlockId);
        if (!overlap) return '';
        return `
            <div style="background:rgba(251,191,36,0.12); border:1px solid rgba(251,191,36,0.45); color:#fde68a; border-radius:10px; padding:7px 10px; font-size:11px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
                <span>هم‌زمان با «${escapeHtml(overlap.title)}»</span>
                <button type="button" class="tltb-pill-btn" data-fix-overlap="${overlap.end}">تنظیم بعد از آن</button>
            </div>
        `;
    }

    function renderAddEditSheet() {
        if (!uiState.sheetOpen) return '';
        const f = uiState.form;
        const isEdit = Boolean(uiState.editingBlockId);
        const { start, end } = getFormStartEndMinutes();
        const durText = end > start ? formatDurationFa(end - start) : 'بازه نامعتبر';
        const safeColor = normalizeHex6(f.color);

        return `
            <div class="tltb-sheet-backdrop" id="tltb-sheet-backdrop">
                <div class="tltb-sheet">
                    <div class="tltb-sheet-head">
                        <h3 style="margin:0; font-size:14.5px; font-weight:900;">${isEdit ? 'ویرایش تایم‌بلاک' : 'افزودن تایم‌بلاک جدید'}</h3>
                        <button type="button" class="tltb-close-btn" data-close-sheet="1">×</button>
                    </div>

                    <div class="tltb-sheet-body">
                        <input type="text" id="tltb-form-title" class="tltb-input" placeholder="عنوان کار (مثلاً: تست‌زنی حسابان ۲)" value="${escapeHtml(f.title)}" />

                        <div>
                            <div style="font-size:11px; color:var(--tltb-muted); margin-bottom:5px;">رنگ کارت:</div>
                            <div class="tltb-color-row">
                                ${COLOR_PRESETS.map(hex => `<button type="button" class="tltb-color-dot ${safeColor === hex.toLowerCase() ? 'active' : ''}" style="background:${hex};" data-pick-color="${hex}"></button>`).join('')}
                                ${uiState.customColors.map(hex => `<button type="button" class="tltb-color-dot ${safeColor === hex ? 'active' : ''}" style="background:${hex};" data-pick-color="${hex}"></button>`).join('')}
                                <label class="tltb-color-custom-wrap" title="رنگ دلخواه">
                                    <input type="color" id="tltb-form-color-input" class="tltb-color-native" value="${escapeHtml(safeColor)}" />
                                    <span id="tltb-form-color-hex" class="tltb-color-hex">${escapeHtml(safeColor)}</span>
                                </label>
                            </div>
                        </div>

                        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; background:var(--tltb-bg); padding:9px 11px; border-radius:11px;">
                            <label style="display:inline-flex; align-items:center; gap:6px; font-size:12px; font-weight:700; cursor:pointer;">
                                <input type="checkbox" id="tltb-form-hastime" ${f.hasTime ? 'checked' : ''} />
                                <span>ساعت مشخص</span>
                            </label>
                            <label style="display:inline-flex; align-items:center; gap:6px; font-size:12px; font-weight:800; color:var(--tltb-accent); cursor:pointer;">
                                <input type="checkbox" id="tltb-form-domino" ${f.domino ? 'checked' : ''} />
                                <span>⭐ سنگ بزرگ</span>
                            </label>
                            ${isEdit ? `
                                <label style="display:inline-flex; align-items:center; gap:6px; font-size:12px; font-weight:800; cursor:pointer;">
                                    <input type="checkbox" id="tltb-form-done" ${f.done ? 'checked' : ''} />
                                    <span>✓ کامل شد</span>
                                </label>
                            ` : ''}
                        </div>

                        ${f.hasTime ? `
                            <div class="tltb-time-panel">
                                <div class="tltb-time-summary-bar">
                                    <span id="tltb-live-range" class="tltb-time-summary-range">${pad2(f.startH)}:${pad2(f.startM)} - ${pad2(f.endH)}:${pad2(f.endM)}</span>
                                    <span id="tltb-live-dur" class="tltb-time-summary-dur">${durText}</span>
                                </div>
                                <div class="tltb-wheel-grid">
                                    <div class="tltb-wheel-card">
                                        <div class="tltb-wheel-title">شروع (24 ساعته)</div>
                                        <div class="tltb-wheel-pair">
                                            <div class="tltb-wheel-highlight"></div>
                                            ${renderWheelColumnHtml('startH', WHEEL_HOURS, f.startH)}
                                            <div class="tltb-wheel-colon">:</div>
                                            ${renderWheelColumnHtml('startM', WHEEL_MINUTES, f.startM)}
                                        </div>
                                    </div>
                                    <div class="tltb-wheel-card">
                                        <div class="tltb-wheel-title">پایان (24 ساعته)</div>
                                        <div class="tltb-wheel-pair">
                                            <div class="tltb-wheel-highlight"></div>
                                            ${renderWheelColumnHtml('endH', WHEEL_HOURS, f.endH)}
                                            <div class="tltb-wheel-colon">:</div>
                                            ${renderWheelColumnHtml('endM', WHEEL_MINUTES, f.endM)}
                                        </div>
                                    </div>
                                </div>
                                <div class="tltb-presets-row">
                                    <span class="tltb-presets-label">شروع سریع:</span>
                                    ${QUICK_START_PRESETS.map(p => `<button type="button" class="tltb-pill-btn tltb-num" data-quick-start="${p.h}:${p.m}">${p.label}</button>`).join('')}
                                </div>
                                <div class="tltb-presets-row">
                                    <span class="tltb-presets-label">مدت:</span>
                                    ${[30, 45, 60, 75, 90].map(dur => `<button type="button" class="tltb-pill-btn tltb-num" data-quick-dur="${dur}">${dur}m</button>`).join('')}
                                </div>
                            </div>
                        ` : ''}

                        <div id="tltb-live-overlap">${renderOverlapBannerHtml()}</div>

                        <div>
                            <div style="font-size:11px; color:var(--tltb-muted); margin-bottom:5px;">دسته‌بندی:</div>
                            <div class="tltb-cat-pills">
                                ${Object.values(CATEGORIES).map(c => {
                                    const active = f.category === c.id;
                                    return `<button type="button" class="tltb-cat-pill ${active ? 'active' : ''}" style="${active ? `background:${c.defaultColor};` : ''}" data-pick-cat="${c.id}">${c.icon} ${c.short}</button>`;
                                }).join('')}
                            </div>
                        </div>

                        <textarea id="tltb-form-note" class="tltb-textarea" rows="2" placeholder="یادداشت یا جزئیات کوتاه (اختیاری)...">${escapeHtml(f.note)}</textarea>

                        ${isEdit ? `
                            <div style="display:flex; flex-wrap:wrap; gap:6px;">
                                <button type="button" class="tltb-pill-btn" data-send-single-timer="${uiState.editingBlockId}">⏱️ ارسال به تایمر</button>
                                <button type="button" class="tltb-pill-btn" style="color:var(--tltb-danger);" data-del-sheet-block="${uiState.editingBlockId}">🗑️ حذف</button>
                            </div>
                        ` : ''}
                    </div>

                    <div class="tltb-sheet-foot">
                        <button type="button" class="tltb-add-primary-btn" style="max-width:100%;" data-submit-form="1">
                            ✓ ${isEdit ? 'ذخیره تغییرات' : 'افزودن به برنامه'}
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    function updateLiveTimeFeedback(overlay) {
        const f = uiState.form;
        const { start, end } = getFormStartEndMinutes();
        const rangeEl = overlay.querySelector('#tltb-live-range');
        const durEl = overlay.querySelector('#tltb-live-dur');
        const overlapEl = overlay.querySelector('#tltb-live-overlap');
        if (rangeEl) rangeEl.textContent = `${pad2(f.startH)}:${pad2(f.startM)} - ${pad2(f.endH)}:${pad2(f.endM)}`;
        if (durEl) durEl.textContent = end > start ? formatDurationFa(end - start) : 'بازه نامعتبر';
        if (overlapEl) {
            overlapEl.innerHTML = renderOverlapBannerHtml();
            bindFixOverlapButton(overlay);
        }
    }

    function syncWheelPositions(overlay, smooth = false) {
        const f = uiState.form;
        const targets = {
            startH: WHEEL_HOURS.indexOf(f.startH),
            startM: WHEEL_MINUTES.indexOf(f.startM),
            endH: WHEEL_HOURS.indexOf(f.endH),
            endM: WHEEL_MINUTES.indexOf(f.endM)
        };
        Object.keys(targets).forEach(key => {
            const col = overlay.querySelector(`[data-wheel-col="${key}"]`);
            if (!col) return;
            const idx = Math.max(0, targets[key]);
            const top = idx * WHEEL_ITEM_HEIGHT;
            if (smooth && typeof col.scrollTo === 'function') col.scrollTo({ top, behavior: 'smooth' });
            else col.scrollTop = top;
            col.querySelectorAll('.tltb-wheel-item').forEach((item, i) => item.classList.toggle('active', i === idx));
        });
    }

    function bindFixOverlapButton(overlay) {
        overlay.querySelector('[data-fix-overlap]')?.addEventListener('click', e => {
            const newStart = Number(e.currentTarget.getAttribute('data-fix-overlap'));
            const { start, end } = getFormStartEndMinutes();
            const dur = Math.max(15, end > start ? end - start : 60);
            const sp = minutesToWheelParts(Math.min(1435 - Math.min(dur, 1435), newStart));
            const ep = minutesToWheelParts(Math.min(1435, sp.h * 60 + sp.m + dur));
            uiState.form.startH = sp.h; uiState.form.startM = sp.m;
            uiState.form.endH = ep.h; uiState.form.endM = ep.m;
            syncWheelPositions(overlay, true);
            updateLiveTimeFeedback(overlay);
        });
    }

    /* ==================== رندر کل صفحه + اسکرول خودکار نرم ==================== */

    function renderOverlay() {
        let overlay = document.getElementById('tltb-overlay');
        if (!overlay) {
            overlay = document.createElement('section');
            overlay.id = 'tltb-overlay';
            overlay.setAttribute('aria-label', 'تایم‌بلاک زندگی');
            document.body.appendChild(overlay);
        }

        const prevScrollArea = overlay.querySelector('.tltb-scroll-area');
        const savedScrollTop = prevScrollArea ? prevScrollArea.scrollTop : 0;

        overlay.classList.toggle('open', uiState.isOpen);
        if (!uiState.isOpen) return;

        overlay.innerHTML = `
            <header class="tltb-topbar">
                <div class="tltb-title-group">
                    <h2>🌿 تایم‌بلاک زندگی</h2>
                    <p>${getPersianDateInfo(uiState.selectedDate).weekday} · ${getPersianDateInfo(uiState.selectedDate).fullDate}</p>
                </div>
                <div class="tltb-top-actions">
                    <button type="button" class="tltb-pill-btn share-btn" data-open-share="1" title="ارسال تصویر رنگی برنامه">📤 ارسال رنگی</button>
                    <button type="button" class="tltb-pill-btn" data-jump-today="1">امروز</button>
                    <button type="button" class="tltb-pill-btn" data-toggle-view="1">${uiState.viewMode === 'day' ? 'هفته' : 'روز'}</button>
                    <button type="button" class="tltb-close-btn" data-close-planner="1" aria-label="بستن">×</button>
                </div>
            </header>

            <div class="tltb-scroll-area">
                <div class="tltb-container">
                    ${renderWeekHeaderAndDays()}
                    ${uiState.viewMode === 'day' ? renderDayView() : renderWeekOverview()}
                    ${renderAccordions()}
                </div>
            </div>

            <div class="tltb-bottom-bar">
                <button type="button" class="tltb-add-primary-btn" data-open-add="1">
                    <span>+</span>
                    <span>افزودن تایم‌بلاک برای ${getPersianDateInfo(uiState.selectedDate).weekday}</span>
                </button>
            </div>

            ${renderAddEditSheet()}
            ${renderShareSheet()}
        `;

        bindOverlayEvents(overlay);

        const newScrollArea = overlay.querySelector('.tltb-scroll-area');
        if (uiState.needsAutoScroll && uiState.viewMode === 'day' && uiState.daySubView === 'timeline' && newScrollArea) {
            uiState.needsAutoScroll = false;
            const grid = overlay.querySelector('.tltb-gcal-day');
            if (grid) {
                const rangeStart = Number(grid.getAttribute('data-range-start') || DEFAULT_START_MIN);
                const isToday = uiState.selectedDate === getTehranTodayISO();
                const dayTimed = getBlocksForDate(uiState.selectedDate).filter(b => b.start !== null);
                const focusMin = isToday ? getTehranNowMinutes() : (dayTimed.length ? dayTimed[0].start : 7 * 60);
                const offsetInGrid = Math.max(0, Math.round((focusMin - rangeStart) * PX_PER_MIN) - 100);
                const gridTop = grid.offsetTop;
                requestAnimationFrame(() => {
                    newScrollArea.scrollTop = Math.max(0, gridTop + offsetInGrid - 80);
                });
            }
        } else if (newScrollArea && savedScrollTop > 0) {
            newScrollArea.scrollTop = savedScrollTop;
        }
    }

    function bindOverlayEvents(overlay) {
        overlay.querySelector('[data-close-planner]')?.addEventListener('click', closePlanner);
        overlay.querySelector('[data-open-share]')?.addEventListener('click', () => {
            uiState.shareScope = uiState.viewMode === 'week' ? 'week' : 'day';
            uiState.shareTheme = document.body.classList.contains('tilo-theme-day') ? 'light' : 'dark';
            generateSharePreview();
            uiState.shareOpen = true;
            renderOverlay();
        });
        overlay.querySelector('[data-jump-today]')?.addEventListener('click', () => {
            const today = getTehranTodayISO();
            uiState.selectedDate = today;
            uiState.weekStartISO = getSaturdayOfWeekISO(today);
            uiState.viewMode = 'day';
            uiState.openActionMenuId = null;
            uiState.needsAutoScroll = true;
            renderOverlay();
        });
        overlay.querySelector('[data-toggle-view]')?.addEventListener('click', () => {
            uiState.viewMode = uiState.viewMode === 'day' ? 'week' : 'day';
            renderOverlay();
        });
        overlay.querySelectorAll('[data-nav-week]').forEach(btn => {
            btn.addEventListener('click', () => {
                const delta = Number(btn.getAttribute('data-nav-week'));
                uiState.weekStartISO = addDaysISO(uiState.weekStartISO, delta);
                uiState.selectedDate = addDaysISO(uiState.selectedDate, delta);
                uiState.openActionMenuId = null;
                renderOverlay();
            });
        });
        overlay.querySelectorAll('[data-select-date]').forEach(btn => {
            btn.addEventListener('click', () => {
                uiState.selectedDate = btn.getAttribute('data-select-date');
                uiState.viewMode = 'day';
                uiState.openActionMenuId = null;
                uiState.needsAutoScroll = true;
                renderOverlay();
            });
        });
        overlay.querySelectorAll('[data-jump-day]').forEach(card => {
            card.addEventListener('click', () => {
                uiState.selectedDate = card.getAttribute('data-jump-day');
                uiState.viewMode = 'day';
                uiState.openActionMenuId = null;
                uiState.needsAutoScroll = true;
                renderOverlay();
            });
        });
        overlay.querySelectorAll('[data-subview]').forEach(btn => {
            btn.addEventListener('click', () => {
                uiState.daySubView = btn.getAttribute('data-subview');
                if (uiState.daySubView === 'timeline') uiState.needsAutoScroll = true;
                renderOverlay();
            });
        });
        overlay.querySelector('[data-toggle-all-done]')?.addEventListener('click', () => {
            toggleAllDayDone(uiState.selectedDate);
            renderOverlay();
        });
        overlay.querySelector('[data-set-first-domino]')?.addEventListener('click', e => {
            e.preventDefault(); e.stopPropagation();
            const dayBlocks = getBlocksForDate(uiState.selectedDate);
            if (!dayBlocks.length) return;
            toggleBlockDomino((dayBlocks.find(b => !b.done) || dayBlocks[0]).id);
            renderOverlay();
        });

        overlay.querySelectorAll('[data-card-select]').forEach(cardEl => {
            cardEl.addEventListener('click', e => {
                if (e.target.closest('button, input, label, a, .tltb-drawer-actions')) return;
                const id = cardEl.getAttribute('data-card-select');
                uiState.openActionMenuId = uiState.openActionMenuId === id ? null : id;
                renderOverlay();
            });
        });
        overlay.querySelectorAll('[data-edit-block]').forEach(el => {
            el.addEventListener('click', e => {
                if (e.target.closest('[data-toggle-done]')) return;
                e.preventDefault(); e.stopPropagation();
                const blk = uiState.store.blocks.find(b => b.id === el.getAttribute('data-edit-block'));
                if (blk) openAddOrEditSheet(blk);
            });
        });
        overlay.querySelectorAll('[data-toggle-done]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault(); e.stopPropagation();
                toggleBlockDone(btn.getAttribute('data-toggle-done'));
                renderOverlay();
            });
        });
        overlay.querySelectorAll('[data-toggle-domino]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault(); e.stopPropagation();
                toggleBlockDomino(btn.getAttribute('data-toggle-domino'));
                renderOverlay();
            });
        });
        overlay.querySelectorAll('[data-toggle-menu]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault(); e.stopPropagation();
                const id = btn.getAttribute('data-toggle-menu');
                uiState.openActionMenuId = uiState.openActionMenuId === id ? null : id;
                renderOverlay();
            });
        });
        overlay.querySelectorAll('[data-move-block]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault(); e.stopPropagation();
                const [id, dir] = btn.getAttribute('data-move-block').split(':');
                moveBlockOrder(id, Number(dir));
                renderOverlay();
            });
        });
        overlay.querySelectorAll('[data-nudge-block]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault(); e.stopPropagation();
                const [id, delta] = btn.getAttribute('data-nudge-block').split(':');
                nudgeBlockTime(id, Number(delta));
                renderOverlay();
            });
        });
        overlay.querySelectorAll('[data-toggle-note]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault(); e.stopPropagation();
                const id = btn.getAttribute('data-toggle-note');
                uiState.expandedNotes[id] = !uiState.expandedNotes[id];
                renderOverlay();
            });
        });
        overlay.querySelectorAll('[data-send-single-timer]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault(); e.stopPropagation();
                sendBlocksToStudyTimer([btn.getAttribute('data-send-single-timer')]);
            });
        });
        overlay.querySelectorAll('[data-del-block]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault(); e.stopPropagation();
                deleteBlockToTrash(btn.getAttribute('data-del-block'));
                renderOverlay();
            });
        });
        overlay.querySelectorAll('[data-add-at-slot]').forEach(slotEl => {
            slotEl.addEventListener('click', () => {
                const [s, e] = slotEl.getAttribute('data-add-at-slot').split(':').map(Number);
                openAddOrEditSheet(null, { start: s, end: e });
            });
        });

        overlay.querySelectorAll('[data-toggle-delay]').forEach(btn => {
            btn.addEventListener('click', () => {
                uiState.delayOpen = btn.getAttribute('data-toggle-delay') === '1';
                renderOverlay();
            });
        });
        overlay.querySelectorAll('[data-exec-delay]').forEach(btn => {
            btn.addEventListener('click', () => {
                applyBatchShift(uiState.selectedDate, Number(btn.getAttribute('data-exec-delay')));
                uiState.delayOpen = false;
                renderOverlay();
            });
        });
        const customDelayInp = overlay.querySelector('#tltb-custom-delay-input');
        if (customDelayInp) customDelayInp.addEventListener('input', () => { uiState.customDelayInput = customDelayInp.value; });
        overlay.querySelectorAll('[data-exec-custom-delay]').forEach(btn => {
            btn.addEventListener('click', () => {
                const sign = Number(btn.getAttribute('data-exec-custom-delay')) || 1;
                const val = Math.abs(parseInt(toEnDigits(uiState.customDelayInput), 10) || 0);
                if (!val) { showToast('مقدار دقیقه را وارد کنید'); return; }
                applyBatchShift(uiState.selectedDate, sign * val);
                uiState.delayOpen = false;
                renderOverlay();
            });
        });
        overlay.querySelectorAll('[data-open-add]').forEach(btn => btn.addEventListener('click', () => openAddOrEditSheet(null)));

        // آکاردئون‌ها
        overlay.querySelectorAll('[data-toggle-acc]').forEach(btn => {
            btn.addEventListener('click', () => {
                const key = btn.getAttribute('data-toggle-acc');
                uiState.openAccordions[key] = !uiState.openAccordions[key];
                renderOverlay();
            });
        });
        overlay.querySelectorAll('[data-open-acc]').forEach(btn => {
            btn.addEventListener('click', () => {
                uiState.openAccordions[btn.getAttribute('data-open-acc')] = true;
                renderOverlay();
                setTimeout(() => {
                    const ta = document.getElementById('tltb-paste-textarea');
                    if (ta) ta.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 40);
            });
        });

        // پیست برنامه
        const pasteTa = overlay.querySelector('#tltb-paste-textarea');
        if (pasteTa) pasteTa.addEventListener('input', () => { uiState.pasteRaw = pasteTa.value; });
        overlay.querySelector('#tltb-paste-target')?.addEventListener('change', e => { uiState.pasteTargetMode = e.target.value; renderOverlay(); });
        overlay.querySelector('#tltb-paste-mode')?.addEventListener('change', e => { uiState.pasteApplyMode = e.target.value; renderOverlay(); });
        overlay.querySelector('[data-preview-paste]')?.addEventListener('click', () => {
            const parsed = parseScheduleText(uiState.pasteRaw);
            if (!parsed || !parsed.blocks.length) { showToast('هیچ تایم‌بلاکی در متن پیدا نشد'); return; }
            if (parsed.detectedTarget) uiState.pasteTargetMode = parsed.detectedTarget;
            if (parsed.detectedApplyMode) uiState.pasteApplyMode = parsed.detectedApplyMode;
            uiState.pastePreview = parsed;
            renderOverlay();
        });
        overlay.querySelectorAll('[data-paste-chk]').forEach(chk => {
            chk.addEventListener('change', () => {
                const idx = Number(chk.getAttribute('data-paste-chk'));
                if (uiState.pastePreview?.blocks?.[idx]) { uiState.pastePreview.blocks[idx].selected = chk.checked; renderOverlay(); }
            });
        });
        overlay.querySelectorAll('[data-paste-select-all]').forEach(btn => {
            btn.addEventListener('click', () => {
                const val = btn.getAttribute('data-paste-select-all') === '1';
                uiState.pastePreview?.blocks?.forEach(b => { b.selected = val; });
                renderOverlay();
            });
        });
        overlay.querySelector('[data-apply-paste]')?.addEventListener('click', () => {
            if (!uiState.pastePreview?.blocks?.length) return;
            const chosen = uiState.pastePreview.blocks.filter(b => b.selected);
            if (!chosen.length) { showToast('هیچ پارتی انتخاب نشده است'); return; }
            if (chosen.some(b => !b.title || (b.start !== null && b.end !== null && b.end <= b.start))) {
                showToast('تیک موارد خطادار را بردارید یا متن را اصلاح کنید'); return;
            }
            const targetDate = resolveTargetDateFromMode(uiState.pasteTargetMode);
            const newBlocks = chosen.map(b => ({
                id: generateId('blk'), date: targetDate, title: b.title, note: b.note || '',
                category: b.category, color: b.color, start: b.start, end: b.end,
                done: false, domino: Boolean(b.domino), isDomino: Boolean(b.domino)
            }));
            let nextAll = [...uiState.store.blocks];
            if (uiState.pasteApplyMode === 'replace') nextAll = nextAll.filter(b => b.date !== targetDate);
            uiState.store.blocks = enforceSingleDominoPerDay([...nextAll, ...newBlocks]);
            uiState.store = saveStore(uiState.store, { backup: true });
            uiState.selectedDate = targetDate;
            uiState.weekStartISO = getSaturdayOfWeekISO(targetDate);
            uiState.pasteRaw = '';
            uiState.pastePreview = null;
            uiState.needsAutoScroll = true;
            renderOverlay();
            showToast(`${newBlocks.length} پارت روی ${getPersianDateInfo(targetDate).weekday} ذخیره شد ✓`);
        });

        // کپی روتین
        overlay.querySelector('#tltb-routine-target')?.addEventListener('change', e => { uiState.routineTarget = e.target.value; });
        overlay.querySelector('#tltb-routine-mode')?.addEventListener('change', e => { uiState.routineMode = e.target.value; });
        overlay.querySelector('[data-exec-routine]')?.addEventListener('click', () => {
            const sourceBlocks = getBlocksForDate(uiState.selectedDate);
            if (!sourceBlocks.length) { showToast('روز مبدأ خالی است'); return; }
            const targetDate = resolveTargetDateFromMode(uiState.routineTarget);
            if (targetDate === uiState.selectedDate) { showToast('روز مبدأ و مقصد یکسان هستند'); return; }
            const cloned = sourceBlocks.map(b => ({ ...b, id: generateId('blk'), date: targetDate, done: false }));
            let nextAll = [...uiState.store.blocks];
            if (uiState.routineMode === 'replace') nextAll = nextAll.filter(b => b.date !== targetDate);
            uiState.store.blocks = enforceSingleDominoPerDay([...nextAll, ...cloned]);
            uiState.store = saveStore(uiState.store, { backup: true });
            renderOverlay();
            showToast(`کپی شد به ${getPersianDateInfo(targetDate).weekday} ✓`);
        });

        // بازبینی شب
        overlay.querySelector('[data-save-review]')?.addEventListener('click', () => {
            const note = overlay.querySelector('#tltb-review-note')?.value || '';
            const dayBlocks = getBlocksForDate(uiState.selectedDate);
            uiState.store.finalized[uiState.selectedDate] = { note: note.trim(), completedAt: Date.now() };
            uiState.store = saveStore(uiState.store);
            saveNightReviewToNotes(uiState.selectedDate, note, dayBlocks.filter(b => b.done).length, dayBlocks.length);
            showToast('بازبینی شب ذخیره شد 🌙');
        });
        overlay.querySelector('[data-carry-tomorrow]')?.addEventListener('click', () => {
            const undone = getBlocksForDate(uiState.selectedDate).filter(b => !b.done);
            if (!undone.length) return;
            const tomorrow = addDaysISO(uiState.selectedDate, 1);
            const moved = undone.map(b => ({ ...b, id: generateId('blk'), date: tomorrow, domino: false, isDomino: false }));
            uiState.store.blocks.push(...moved);
            uiState.store = saveStore(uiState.store, { backup: true });
            showToast(`${moved.length} کار ناتمام به فردا منتقل شد`);
        });

        // تایمر گروهی و پشتیبان
        overlay.querySelectorAll('[data-timer-chk]').forEach(chk => {
            chk.addEventListener('change', () => {
                const id = chk.getAttribute('data-timer-chk');
                if (chk.checked) uiState.selectedForTimer[id] = true;
                else delete uiState.selectedForTimer[id];
            });
        });
        overlay.querySelector('[data-send-selected-timer]')?.addEventListener('click', () => {
            sendBlocksToStudyTimer(Object.keys(uiState.selectedForTimer));
            renderOverlay();
        });
        overlay.querySelector('[data-export-json]')?.addEventListener('click', () => {
            const blob = new Blob([JSON.stringify(uiState.store, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `tilo-timeblock-${getTehranTodayISO()}.json`;
            a.click();
        });
        overlay.querySelector('#tltb-import-file')?.addEventListener('change', e => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = ev => {
                try {
                    uiState.store = saveStore(JSON.parse(ev.target.result), { backup: true });
                    renderOverlay();
                    showToast('فایل پشتیبان بازیابی شد ✓');
                } catch (_) { showToast('فایل پشتیبان معتبر نیست'); }
            };
            reader.readAsText(file);
        });
        overlay.querySelector('[data-restore-autobackup]')?.addEventListener('click', () => {
            const raw = localStorage.getItem(BACKUP_KEY);
            if (!raw) return;
            uiState.store = saveStore(raw, { backup: false });
            renderOverlay();
            showToast('آخرین بکاپ خودکار بازگردانی شد ✓');
        });
        overlay.querySelectorAll('[data-restore-trash]').forEach(btn => {
            btn.addEventListener('click', () => {
                restoreFromTrash(btn.getAttribute('data-restore-trash'));
                renderOverlay();
            });
        });

        // رویدادهای شیت ارسال رنگی
        if (uiState.shareOpen) {
            overlay.querySelector('#tltb-share-backdrop')?.addEventListener('click', e => {
                if (e.target.id === 'tltb-share-backdrop') { uiState.shareOpen = false; renderOverlay(); }
            });
            overlay.querySelector('[data-close-share]')?.addEventListener('click', () => { uiState.shareOpen = false; renderOverlay(); });
            overlay.querySelectorAll('[data-share-scope]').forEach(btn => {
                btn.addEventListener('click', () => {
                    uiState.shareScope = btn.getAttribute('data-share-scope');
                    generateSharePreview();
                    renderOverlay();
                });
            });
            overlay.querySelectorAll('[data-share-theme]').forEach(btn => {
                btn.addEventListener('click', () => {
                    uiState.shareTheme = btn.getAttribute('data-share-theme');
                    generateSharePreview();
                    renderOverlay();
                });
            });
            overlay.querySelector('[data-exec-share-img]')?.addEventListener('click', () => shareOrDownloadColorfulImage(false));
            overlay.querySelector('[data-exec-download-img]')?.addEventListener('click', () => shareOrDownloadColorfulImage(true));
            overlay.querySelector('[data-exec-copy-text]')?.addEventListener('click', async () => {
                const txt = buildPlainTextSchedule(uiState.shareScope);
                try {
                    await navigator.clipboard.writeText(txt);
                    showToast('متن برنامه کپی شد ✓');
                } catch (_) {
                    prompt('متن برنامه را کپی کنید:', txt);
                }
            });
        }

        // رویدادهای شیت افزودن / ویرایش
        if (uiState.sheetOpen) {
            overlay.querySelector('#tltb-sheet-backdrop')?.addEventListener('click', e => {
                if (e.target.id === 'tltb-sheet-backdrop') { uiState.sheetOpen = false; renderOverlay(); }
            });
            overlay.querySelector('[data-close-sheet]')?.addEventListener('click', () => { uiState.sheetOpen = false; renderOverlay(); });
            overlay.querySelector('#tltb-form-title')?.addEventListener('input', e => { uiState.form.title = e.target.value; });
            overlay.querySelector('#tltb-form-note')?.addEventListener('input', e => { uiState.form.note = e.target.value; });
            overlay.querySelector('#tltb-form-hastime')?.addEventListener('change', e => { uiState.form.hasTime = e.target.checked; renderOverlay(); });
            overlay.querySelector('#tltb-form-domino')?.addEventListener('change', e => { uiState.form.domino = e.target.checked; });
            overlay.querySelector('#tltb-form-done')?.addEventListener('change', e => { uiState.form.done = e.target.checked; });

            overlay.querySelectorAll('[data-pick-cat]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const catId = btn.getAttribute('data-pick-cat');
                    uiState.form.category = catId;
                    uiState.form.color = CATEGORIES[catId].defaultColor;
                    renderOverlay();
                });
            });
            overlay.querySelectorAll('[data-pick-color]').forEach(btn => {
                btn.addEventListener('click', () => {
                    uiState.form.color = normalizeHex6(btn.getAttribute('data-pick-color'));
                    renderOverlay();
                });
            });

            const colorInp = overlay.querySelector('#tltb-form-color-input');
            const colorHexLabel = overlay.querySelector('#tltb-form-color-hex');
            if (colorInp) {
                colorInp.addEventListener('input', e => {
                    const hex = normalizeHex6(e.target.value);
                    uiState.form.color = hex;
                    if (colorHexLabel) colorHexLabel.textContent = hex;
                });
                colorInp.addEventListener('change', e => {
                    const hex = normalizeHex6(e.target.value);
                    uiState.form.color = hex;
                    rememberCustomColor(hex);
                    renderOverlay();
                });
            }

            overlay.querySelector('[data-del-sheet-block]')?.addEventListener('click', e => {
                if (!window.confirm('این تایم‌بلاک به سطل بازیابی منتقل شود؟')) return;
                deleteBlockToTrash(e.currentTarget.getAttribute('data-del-sheet-block'));
                uiState.sheetOpen = false;
                renderOverlay();
            });

            if (uiState.form.hasTime) {
                syncWheelPositions(overlay, false);
                overlay.querySelectorAll('[data-wheel-col]').forEach(col => {
                    const fieldKey = col.getAttribute('data-wheel-col');
                    const values = (fieldKey === 'startH' || fieldKey === 'endH') ? WHEEL_HOURS : WHEEL_MINUTES;

                    col.addEventListener('scroll', () => {
                        const idx = Math.max(0, Math.min(values.length - 1, Math.round(col.scrollTop / WHEEL_ITEM_HEIGHT)));
                        const val = values[idx];
                        if (uiState.form[fieldKey] !== val) {
                            uiState.form[fieldKey] = val;
                            col.querySelectorAll('.tltb-wheel-item').forEach((item, i) => item.classList.toggle('active', i === idx));
                            updateLiveTimeFeedback(overlay);
                        }
                    }, { passive: true });

                    col.querySelectorAll('.tltb-wheel-item').forEach(item => {
                        item.addEventListener('click', () => {
                            const idx = Number(item.getAttribute('data-wheel-idx'));
                            const val = Number(item.getAttribute('data-wheel-val'));
                            uiState.form[fieldKey] = val;
                            col.scrollTo({ top: idx * WHEEL_ITEM_HEIGHT, behavior: 'smooth' });
                            col.querySelectorAll('.tltb-wheel-item').forEach((el, i) => el.classList.toggle('active', i === idx));
                            updateLiveTimeFeedback(overlay);
                        });
                    });
                });

                overlay.querySelectorAll('[data-quick-start]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const [h, m] = btn.getAttribute('data-quick-start').split(':').map(Number);
                        const prev = getFormStartEndMinutes();
                        const dur = prev.end > prev.start ? (prev.end - prev.start) : 60;
                        const ep = minutesToWheelParts(Math.min(1435, h * 60 + m + dur));
                        uiState.form.startH = h; uiState.form.startM = m;
                        uiState.form.endH = ep.h; uiState.form.endM = ep.m;
                        syncWheelPositions(overlay, true);
                        updateLiveTimeFeedback(overlay);
                    });
                });
                overlay.querySelectorAll('[data-quick-dur]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const dur = Number(btn.getAttribute('data-quick-dur'));
                        const ep = minutesToWheelParts(Math.min(1435, uiState.form.startH * 60 + uiState.form.startM + dur));
                        uiState.form.endH = ep.h; uiState.form.endM = ep.m;
                        syncWheelPositions(overlay, true);
                        updateLiveTimeFeedback(overlay);
                    });
                });
                bindFixOverlapButton(overlay);
            }

            overlay.querySelector('[data-submit-form]')?.addEventListener('click', () => {
                const title = uiState.form.title.trim();
                if (!title) { showToast('عنوان کار را وارد کنید'); return; }
                let start = null, end = null;
                if (uiState.form.hasTime) {
                    const res = getFormStartEndMinutes();
                    start = res.start; end = res.end;
                    if (end <= start) { showToast('ساعت پایان باید بعد از ساعت شروع باشد'); return; }
                }
                upsertBlock({
                    id: uiState.editingBlockId,
                    date: uiState.selectedDate,
                    title,
                    note: uiState.form.note,
                    category: uiState.form.category,
                    color: normalizeHex6(uiState.form.color),
                    start, end,
                    done: uiState.form.done,
                    domino: uiState.form.domino,
                    isDomino: uiState.form.domino
                });
                uiState.sheetOpen = false;
                renderOverlay();
            });
        }
    }

    /* ==================== باز و بسته کردن + لانچر ==================== */

    function openPlanner(dateISO = null) {
        uiState.store = loadStore();
        uiState.customColors = loadCustomColors();
        if (dateISO && /^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
            uiState.selectedDate = dateISO;
            uiState.weekStartISO = getSaturdayOfWeekISO(dateISO);
        }
        if (!uiState.isOpen) {
            lockPageScroll();
            uiState.isOpen = true;
            uiState.needsAutoScroll = true;
            try { document.body.classList.add('tltb-planner-open'); } catch (_) {}
        }
        renderOverlay();
    }

    function closePlanner() {
        if (!uiState.isOpen) return;
        uiState.isOpen = false;
        uiState.sheetOpen = false;
        uiState.shareOpen = false;
        uiState.openActionMenuId = null;
        renderOverlay();
        unlockPageScroll();
        try { document.body.classList.remove('tltb-planner-open'); } catch (_) {}
    }

    function togglePlanner() {
        if (uiState.isOpen) closePlanner();
        else openPlanner();
    }

    function mountLauncher() {
        injectStyles();
        if (!document.getElementById('tltb-fab-hide-style')) {
            const s = document.createElement('style');
            s.id = 'tltb-fab-hide-style';
            s.textContent = 'body.tltb-planner-open #tn2-fab,body.tltb-planner-open #tilo-martell-launcher,body.tltb-planner-open #tltb-floating-launcher,body.tltb-planner-open nav.soft-card{display:none!important;pointer-events:none!important}';
            document.head.appendChild(s);
        }

        const existingLauncher = document.getElementById('tilo-martell-launcher');
        if (existingLauncher) {
            const oldFloat = document.getElementById('tltb-floating-launcher');
            if (oldFloat) oldFloat.remove();
            if (!existingLauncher.dataset.tiloBound) {
                existingLauncher.dataset.tiloBound = '1';
                existingLauncher.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); openPlanner(); });
            }
            return;
        }

        const martellContainer = document.getElementById('tilo-martell');
        if (martellContainer) {
            if (!martellContainer.querySelector('#tltb-launcher-btn')) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.id = 'tltb-launcher-btn';
                btn.innerHTML = '<span>🌿</span><span>تایم‌بلاک زندگی</span>';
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
            btn.innerHTML = '<span>🌿</span><span>تایم‌بلاک زندگی</span>';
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
            if (uiState.isOpen) renderOverlay();
            return res;
        },
        sendBlocksToStudyTimer,
        parseScheduleText,
        getStore: () => loadStore(),
        getTodayBlocks: () => getBlocksForDate(getTehranTodayISO()),
        refresh: () => {
            uiState.store = loadStore();
            if (uiState.isOpen) renderOverlay();
        }
    };

    window.tiloMartellPlanner = publicApi;
    window.tiloMartell = publicApi;

    window.addEventListener('tilo:planner-updated', () => {
        uiState.store = loadStore();
        if (uiState.isOpen && !uiState.sheetOpen && !uiState.shareOpen) renderOverlay();
    });

    setInterval(() => {
        if (uiState.isOpen && !uiState.sheetOpen && !uiState.shareOpen && uiState.viewMode === 'day' && uiState.daySubView === 'timeline' && uiState.selectedDate === getTehranTodayISO()) {
            renderOverlay();
        }
    }, 60000);

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && uiState.isOpen) {
            if (uiState.shareOpen) { uiState.shareOpen = false; renderOverlay(); }
            else if (uiState.sheetOpen) { uiState.sheetOpen = false; renderOverlay(); }
            else closePlanner();
        }
    });

    function boot() {
        mountLauncher();
        setInterval(() => {
            if (!document.getElementById('tilo-martell-launcher') && !document.getElementById('tltb-floating-launcher') && !document.getElementById('tltb-launcher-btn')) {
                mountLauncher();
            }
        }, 2500);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
