/**
 * tilo | ماژول «برنامه / تایم‌بلاک» — بازطراحی کامل (نسخه v60)
 * ---------------------------------------------------------------
 * - کلید داده بدون تغییر: localStorage → tilo_martell_planner
 * - منطقه زمانی مرجع: Asia/Tehran | شروع هفته: شنبه | RTL فارسی | موبایل‌اول
 * - ساختار بلاک‌ها حفظ شده: id/date/title/note/category/color/start/end/done/domino
 * - API قبلی حفظ شده: window.tiloMartellPlanner و window.tiloMartell (open/close/toggle/…)
 * - IIFE خالص؛ بدون React/Vue/npm؛ گارد بارگذاری تکراری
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
    const TILO_PARTS_KEY = 'sp_pro_parts';
    const TILO_NOTES_KEY = 'tilo_notes';
    const SCHEMA_VERSION = 2;

    const WEEKDAYS_FA = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
    const WEEKDAYS_SHORT_FA = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
    const WEEKDAY_KEYS = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];

    const HOUR_HEIGHT_PX = 64;
    const DEFAULT_START_MIN = 16 * 60;
    const DEFAULT_DURATION_MIN = 60;

    const COLOR_PRESETS = [
        '#10b981', '#14b8a6', '#38bdf8', '#6366f1',
        '#f59e0b', '#f43f5e', '#a855f7', '#64748b'
    ];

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
        { id: 'paste', icon: '📋', label: 'پیست برنامه از متن', sub: 'چسباندن برنامه متنی با پیش‌نمایش' },
        { id: 'copy', icon: '📅', label: 'کپی روز به روز دیگر', sub: 'افزودن یا جایگزینی در مقصد' },
        { id: 'shift', icon: '⏱', label: 'تأخیر / جلو انداختن', sub: 'جابه‌جایی گروهی بلاک‌های امروز' },
        { id: 'energy', icon: '⚡', label: 'تعادل انرژی و تایمر', sub: 'ترکیب روز و ارسال به تایمر مطالعه' },
        { id: 'review', icon: '🌙', label: 'بازبینی شب', sub: 'یادداشت جمع‌بندی و انتقال مانده‌ها' },
        { id: 'share', icon: '📤', label: 'اشتراک‌گذاری برنامه', sub: 'تصویر رنگی یا متن' },
        { id: 'backup', icon: '🗂', label: 'سطل بازیابی و پشتیبان', sub: '' }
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

    /* ==================== ابزارهای متن، رقم و HTML ==================== */

    function faDigits(str) {
        return String(str ?? '').replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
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

    /* ==================== ابزارهای تاریخ و ساعت (Asia/Tehran) ==================== */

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

    function getPersianDateInfo(iso) {
        try {
            const dt = parseISOToUTCNoon(iso);
            const weekday = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', weekday: 'long' }).format(dt);
            const dayNum = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', day: 'numeric' }).format(dt);
            const monthName = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', month: 'long' }).format(dt);
            const fullDate = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', year: 'numeric', month: 'long', day: 'numeric' }).format(dt);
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

    function fmtTimeFa(mins) {
        const h = minutesToHHMM(mins);
        return h ? faDigits(h) : '';
    }

    function fmtDurCompact(mins) {
        const m = Math.max(0, Math.round(Number(mins) || 0));
        if (m === 0) return '۰ دقیقه';
        const h = Math.floor(m / 60);
        const rem = m % 60;
        if (h > 0 && rem > 0) return `${faDigits(h)} س ${faDigits(rem)} د`;
        if (h > 0) return `${faDigits(h)} ساعت`;
        return `${faDigits(rem)} دقیقه`;
    }

    function fmtDurFa(mins) {
        const m = Math.max(0, Math.round(Number(mins) || 0));
        if (m === 0) return '۰ دقیقه';
        const h = Math.floor(m / 60);
        const rem = m % 60;
        if (h > 0 && rem > 0) return `${faDigits(h)} ساعت و ${faDigits(rem)} دقیقه`;
        if (h > 0) return `${faDigits(h)} ساعت`;
        return `${faDigits(rem)} دقیقه`;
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

    function generateId(prefix) {
        return `${prefix || 'blk'}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    }

    /* ==================== قفل اسکرول صفحه ==================== */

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

    function saveStore(store, options) {
        try {
            if (options && options.backup) createAutoBackup();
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
        store: loadStore(),
        customColors: loadCustomColors(),
        selectedDate: getTehranTodayISO(),
        weekStartISO: getSaturdayOfWeekISO(getTehranTodayISO()),
        viewMode: 'list',          // 'list' | 'hour'
        drawerOpen: false,
        sheet: null,               // {type, ...} — 'edit' | 'paste' | 'copy' | 'shift' | 'energy' | 'review' | 'share' | 'backup'
        sheetBlockId: null,
        form: null,
        paste: { raw: '', target: 'selected', apply: 'replace', preview: null },
        copy: { target: 'tomorrow', apply: 'append' },
        shift: { dir: 'later', mins: 15 },
        energyChecked: {},
        shareScope: 'day',
        shareDataUrl: '',
        toastMsg: '',
        toastTimer: null,
        needsAutoScroll: true
    };

    function showToast(msg) {
        ui.toastMsg = msg;
        clearTimeout(ui.toastTimer);
        const rootEl = document.getElementById('tltb-toast');
        if (rootEl) { rootEl.textContent = msg; rootEl.classList.add('show'); }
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

    /* ==================== عملیات اصلی روی بلاک‌ها ==================== */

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
        if (!blk) return;
        blk.done = !blk.done;
        ui.store = saveStore(ui.store);
        if (blk.done) {
            try { if (navigator.vibrate) navigator.vibrate(15); } catch (_) {}
            showToast(blk.domino ? '⭐ سنگ بزرگ امروز کامل شد ✓' : 'تسک کامل شد ✓');
        } else {
            showToast('از حالت تکمیل خارج شد');
        }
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
            try { if (navigator.vibrate) navigator.vibrate([15, 40, 15]); } catch (_) {}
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
        if (ui.sheetBlockId === blockId) { ui.sheet = null; ui.sheetBlockId = null; }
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
        if (!blk || blk.start === null || blk.end === null) return;
        const duration = blk.end - blk.start;
        const nextStart = Math.max(0, Math.min(1440 - duration, blk.start + deltaMinutes));
        if (nextStart === blk.start) return;
        blk.start = nextStart;
        blk.end = nextStart + duration;
        ui.store = saveStore(ui.store);
        showToast(deltaMinutes > 0 ? `+${faDigits(deltaMinutes)} دقیقه عقب افتاد` : `${faDigits(Math.abs(deltaMinutes))} دقیقه جلو افتاد`);
    }

    function applyBatchShift(dateISO, deltaMins) {
        const delta = Number(deltaMins) || 0;
        if (delta === 0) { showToast('مقدار دقیقه را وارد کنید'); return; }
        const nowMins = dateISO === getTehranTodayISO() ? getTehranNowMinutes() : -1;
        let shiftedCount = 0;

        ui.store.blocks.forEach(b => {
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
            ui.store = saveStore(ui.store, { backup: true });
            const absMin = Math.abs(delta);
            showToast(delta > 0 ? `${faDigits(shiftedCount)} کار ${faDigits(absMin)} دقیقه عقب افتاد` : `${faDigits(shiftedCount)} کار ${faDigits(absMin)} دقیقه جلو افتاد`);
        } else {
            showToast('کار انجام‌نشده و زمان‌داری برای جابه‌جایی یافت نشد');
        }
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
        showToast(`${faDigits(moved.length)} کار ناتمام به فردا منتقل شد`);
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
        showToast(`${faDigits(payload.length)} پارت به ${targetInfo.weekday} اضافه شد ✓`);
        ui.paste.raw = '';
        ui.paste.preview = null;
        ui.sheet = null;
        return true;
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
            showToast(`${faDigits(selected.length)} پارت به صف تایمر مطالعه اضافه شد 🚀`);
            return true;
        }
        showToast('خطا در به‌روزرسانی صف تایمر؛ دوباره تلاش کنید');
        return false;
    }

    /* ==================== متن و تصویر اشتراک‌گذاری ==================== */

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
        ctx.lineTo(x, y, x + radius, y);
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

    function isLightTheme() {
        try { return document.body.classList.contains('tilo-theme-day'); } catch (_) { return false; }
    }

    function buildShareCanvas(scope) {
        const isLight = isLightTheme();
        const palette = isLight ? {
            bg: '#f4f4ef', card: '#fffefb', text: '#223027', muted: '#5a6c60',
            border: '#d4ddd9', accent: '#35634e'
        } : {
            bg: '#111916', card: '#1b2520', text: '#e9efeb', muted: '#9eb0a5',
            border: '#2b3e35', accent: '#a1cfb6'
        };

        const dpr = 2;
        const W = 720;
        const PAD = 28;
        const CARD_GAP = 10;
        const FONT = 'Vazirmatn, Tahoma, sans-serif';

        const daysList = scope === 'week'
            ? WEEKDAYS_FA.map((_, idx) => {
                const iso = addDaysISO(ui.weekStartISO, idx);
                return { iso, info: getPersianDateInfo(iso), blocks: getBlocksForDate(iso) };
            }).filter(d => d.blocks.length > 0)
            : [{ iso: ui.selectedDate, info: getPersianDateInfo(ui.selectedDate), blocks: getBlocksForDate(ui.selectedDate) }];

        // محاسبه ارتفاع
        let H = 96;
        const rowHeights = [];
        daysList.forEach(day => {
            H += 44;
            if (!day.blocks.length) { rowHeights.push(0); return; }
            day.blocks.forEach(b => { H += 54 + CARD_GAP; rowHeights.push(0); });
            H += 6;
        });
        H += 56;

        const canvas = document.createElement('canvas');
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';

        ctx.fillStyle = palette.bg;
        ctx.fillRect(0, 0, W, H);

        // هدر
        ctx.fillStyle = palette.accent;
        ctx.font = `900 21px ${FONT}`;
        ctx.fillText('برنامه tilo', W - PAD, 34);
        ctx.fillStyle = palette.muted;
        ctx.font = `600 13px ${FONT}`;
        const scopeLabel = scope === 'week'
            ? `هفته ${getPersianDateInfo(ui.weekStartISO).shortDate}`
            : getPersianDateInfo(ui.selectedDate).fullDate;
        ctx.fillText(scopeLabel, W - PAD, 62);
        ctx.fillStyle = palette.border;
        ctx.fillRect(PAD, 78, W - PAD * 2, 1);

        let y = 92;

        daysList.forEach(day => {
            ctx.fillStyle = palette.text;
            ctx.font = `800 16px ${FONT}`;
            ctx.fillText(`${day.info.weekday} · ${day.info.shortDate}`, W - PAD, y + 14);
            y += 44;

            if (!day.blocks.length) {
                ctx.fillStyle = palette.muted;
                ctx.font = `500 13px ${FONT}`;
                ctx.fillText('برنامه‌ای ثبت نشده', W - PAD, y + 12);
                y += 28;
                return;
            }

            day.blocks.forEach(b => {
                const timed = b.start !== null && b.end !== null;
                const dur = timed ? b.end - b.start : 0;
                const color = isValidHex(b.color) ? normalizeHex6(b.color) : '#64748b';

                // کارت
                ctx.fillStyle = hexToRgba(color, 0.16);
                drawRoundRect(ctx, PAD, y, W - PAD * 2, 54, 12);
                ctx.fill();
                ctx.fillStyle = color;
                drawRoundRect(ctx, W - PAD - 5, y, 5, 54, 2.5);
                ctx.fill();

                // زمان و مدت
                ctx.fillStyle = b.done ? palette.muted : color;
                ctx.font = `800 13px ${FONT}`;
                const timeText = timed
                    ? `${faDigits(minutesToHHMM(b.start))} – ${faDigits(minutesToHHMM(b.end))}  (${fmtDurCompact(dur)})`
                    : 'بدون ساعت';
                ctx.fillText(timeText, W - PAD - 16, y + 15);

                // عنوان
                ctx.fillStyle = b.done ? palette.muted : palette.text;
                ctx.font = `${b.done ? '600' : '800'} 14px ${FONT}`;
                let title = (b.done ? '✓ ' : '') + (b.domino ? '⭐ ' : '') + (b.title || 'بدون عنوان');
                title = trimCanvasText(ctx, title, W - PAD * 2 - 60);
                ctx.fillText(title, W - PAD - 16, y + 37);
                if (b.done) {
                    ctx.strokeStyle = palette.muted;
                    ctx.lineWidth = 1;
                    const tw = ctx.measureText(title).width;
                    ctx.beginPath();
                    ctx.moveTo(W - PAD - 16, y + 37);
                    ctx.lineTo(W - PAD - 16 - tw, y + 37);
                    ctx.stroke();
                }

                if (b.note) {
                    ctx.fillStyle = palette.muted;
                    ctx.font = `500 11px ${FONT}`;
                    ctx.fillText(trimCanvasText(ctx, b.note, W - PAD * 2 - 60), PAD + 14, y + 37);
                }

                y += 54 + CARD_GAP;
            });
            y += 6;
        });

        // فوتر
        ctx.fillStyle = palette.muted;
        ctx.font = `600 12px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('ساخته‌شده با tilo', W / 2, H - 24);

        return canvas;
    }

    function generateSharePreview() {
        try {
            const canvas = buildShareCanvas(ui.shareScope);
            ui.shareDataUrl = canvas.toDataURL('image/png');
        } catch (err) {
            console.warn('tilo-martell: canvas export failed', err);
            ui.shareDataUrl = '';
        }
    }

    async function shareOrDownloadColorfulImage(forceDownload) {
        try {
            const canvas = buildShareCanvas(ui.shareScope);
            const fileName = `tilo-schedule-${ui.shareScope === 'week' ? 'week-' : ''}${ui.selectedDate}.png`;

            const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
            if (!blob) { showToast('ساخت تصویر ناموفق بود'); return; }

            if (!forceDownload && navigator.share && typeof File !== 'undefined') {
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
            setTimeout(() => URL.revokeObjectURL(url), 1500);
            showToast('تصویر ذخیره شد ✓');
        } catch (err) {
            if (err && err.name === 'AbortError') return;
            showToast('ارسال تصویر لغو یا با خطا مواجه شد');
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

    /* ==================== استایل‌ها ==================== */

    function injectStyles() {
        if (document.getElementById('tltb-styles')) return;
        const style = document.createElement('style');
        style.id = 'tltb-styles';
        style.textContent = `
            /* ---------- متغیرهای محلی ماژول (هماهنگ با تم tilo) ---------- */
            #tltb-root {
                --tl-radius: var(--t-radius, 14px);
                --tl-font: Vazirmatn, Tahoma, system-ui, sans-serif;
                --tl-bg: var(--t-bg, #111916);
                --tl-card: var(--t-card, #1b2520);
                --tl-inset: var(--t-inset, #15201b);
                --tl-text: var(--t-text, #e9efeb);
                --tl-muted: var(--t-muted, #9eb0a5);
                --tl-border: var(--t-border, #304137);
                --tl-accent: var(--t-accent, #a1cfb6);
                --tl-accent-solid: var(--t-accent-solid, #35634e);
                --tl-accent-soft: var(--t-accent-soft, rgba(110, 231, 183, 0.14));
                --tl-danger: var(--t-danger, #ffb4aa);
                --tl-warning: var(--t-warning, #e5c58c);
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
                background: var(--t-accent-solid, #35634e);
                color: var(--t-on-accent, #ffffff);
                border: 1px solid var(--t-border, #3a4c40);
                border-radius: 13px;
                padding: 8px 14px;
                font-family: var(--tl-font);
                font-size: 12.5px;
                font-weight: 800;
                cursor: pointer;
                direction: rtl;
                touch-action: manipulation;
                box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);
            }
            body.tltb-planner-open #tn2-fab,
            body.tltb-planner-open #tilo-martell-launcher,
            body.tltb-planner-open #tltb-floating-launcher,
            body.tltb-planner-open #tltb-launcher-btn,
            body.tltb-planner-open nav.soft-card {
                display: none !important;
                pointer-events: none !important;
            }

            /* ---------- ریشه اورلی ---------- */
            html body > #tltb-root {
                position: fixed !important;
                inset: 0 !important;
                z-index: 2147483000 !important;
                display: none !important;
                font-family: var(--tl-font);
            }
            html body > #tltb-root.is-open { display: block !important; }
            #tltb-root * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }

            .tl-scrim {
                position: absolute;
                inset: 0;
                background: var(--t-overlay, rgba(8, 14, 11, 0.74));
            }

            .tl-panel {
                position: absolute;
                inset: 0;
                display: flex;
                flex-direction: column;
                background: var(--tl-bg);
                color: var(--tl-text);
                overflow: hidden;
                padding-bottom: env(safe-area-inset-bottom, 0px);
            }
            @media (min-width: 720px) {
                .tl-panel {
                    inset: 24px auto 24px 50%;
                    transform: translateX(50%);
                    width: min(680px, calc(100vw - 48px));
                    border-radius: 22px;
                    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.35);
                }
            }

            /* ---------- هدر ---------- */
            .tl-head {
                flex: none;
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 14px 16px 10px;
                padding-top: calc(14px + env(safe-area-inset-top, 0px));
            }
            .tl-head-title { flex: 1; min-width: 0; direction: rtl; text-align: right; }
            .tl-head-title b { display: block; font-size: 17px; font-weight: 800; line-height: 1.35; }
            .tl-head-title span { display: block; font-size: 11.5px; color: var(--tl-muted); font-weight: 600; margin-top: 1px; }
            .tl-iconbtn {
                flex: none;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 38px;
                height: 38px;
                border-radius: 12px;
                border: 1px solid var(--tl-border);
                background: var(--tl-card);
                color: var(--tl-text);
                font-size: 16px;
                cursor: pointer;
                font-family: var(--tl-font);
                font-weight: 700;
                touch-action: manipulation;
            }
            .tl-iconbtn:active { transform: scale(0.95); }
            .tl-iconbtn.is-ghost { border-color: transparent; background: transparent; color: var(--tl-muted); font-size: 20px; }
            .tl-today-btn {
                flex: none;
                display: inline-flex;
                align-items: center;
                height: 38px;
                padding: 0 14px;
                border-radius: 12px;
                border: 1px solid var(--tl-accent);
                background: transparent;
                color: var(--tl-accent);
                font-family: var(--tl-font);
                font-size: 12.5px;
                font-weight: 800;
                cursor: pointer;
                touch-action: manipulation;
            }

            /* ---------- نوار هفته ---------- */
            .tl-week {
                flex: none;
                display: grid;
                grid-template-columns: repeat(7, 1fr);
                gap: 3px;
                padding: 2px 12px 10px;
            }
            .tl-week-day {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 3px;
                padding: 8px 0 7px;
                border-radius: 14px;
                border: 1px solid transparent;
                background: transparent;
                color: var(--tl-muted);
                cursor: pointer;
                font-family: var(--tl-font);
                touch-action: manipulation;
            }
            .tl-week-day b { font-size: 13.5px; font-weight: 700; }
            .tl-week-day i { font-style: normal; font-size: 9px; font-weight: 700; opacity: 0.9; }
            .tl-week-day .tl-dot { width: 5px; height: 5px; border-radius: 50%; background: transparent; }
            .tl-week-day.has-plan .tl-dot { background: var(--tl-accent); }
            .tl-week-day.is-selected {
                background: var(--tl-accent-solid);
                color: var(--t-on-accent, #fff);
                border-color: transparent;
            }
            .tl-week-day.is-selected .tl-dot { background: var(--t-on-accent, #fff); }
            .tl-week-day.is-today:not(.is-selected) { border-color: var(--tl-border); color: var(--tl-text); }

            /* ---------- خلاصه روز ---------- */
            .tl-summary {
                flex: none;
                display: flex;
                align-items: center;
                gap: 10px;
                margin: 0 12px 10px;
                padding: 10px 14px;
                background: var(--tl-inset);
                border: 1px solid var(--tl-border);
                border-radius: var(--tl-radius);
                font-size: 12.5px;
                color: var(--tl-muted);
                font-weight: 600;
            }
            .tl-summary b { color: var(--tl-text); font-weight: 800; }
            .tl-allbtn {
                margin-inline-start: auto;
                flex: none;
                display: inline-flex;
                align-items: center;
                gap: 5px;
                height: 30px;
                padding: 0 10px;
                border-radius: 10px;
                border: 1px solid var(--tl-border);
                background: var(--tl-card);
                color: var(--tl-muted);
                font-family: var(--tl-font);
                font-size: 11px;
                font-weight: 700;
                cursor: pointer;
                touch-action: manipulation;
            }
            .tl-allbtn.is-done { color: var(--tl-accent); border-color: var(--tl-accent); }

            /* ---------- بدنه ---------- */
            .tl-body {
                flex: 1;
                overflow-y: auto;
                overscroll-behavior: contain;
                padding: 0 12px 120px;
            }
            .tl-empty {
                text-align: center;
                padding: 44px 20px;
                color: var(--tl-muted);
                font-size: 13px;
                line-height: 2;
            }
            .tl-empty b { display: block; font-size: 15px; color: var(--tl-text); font-weight: 800; margin-bottom: 4px; }

            /* ---------- کارت بلاک ---------- */
            .tl-card {
                display: flex;
                align-items: stretch;
                gap: 10px;
                margin-bottom: 8px;
                padding: 10px 12px;
                border-radius: 16px;
                background: var(--tl-card);
                border: 1px solid var(--tl-border);
                color: var(--tl-text);
            }
            .tl-card[data-tone] {
                background:
                    linear-gradient(0deg, rgba(0,0,0,0.04), rgba(0,0,0,0.04)),
                    color-mix(in srgb, var(--tone) 14%, var(--tl-card));
                border-color: color-mix(in srgb, var(--tone) 35%, var(--tl-border));
            }
            @supports not (background: color-mix(in srgb, red 10%, blue)) {
                .tl-card[data-tone] { background: var(--tl-card); border-color: var(--tl-border); }
                .tl-card[data-tone] .tl-side { background: var(--tone); }
            }
            .tl-side {
                flex: none;
                width: 4px;
                border-radius: 99px;
                align-self: stretch;
                background: var(--tone);
                opacity: 0.9;
            }
            .tl-check {
                flex: none;
                align-self: center;
                width: 30px;
                height: 30px;
                border-radius: 50%;
                border: 2px solid var(--tone);
                background: transparent;
                color: transparent;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 14px;
                font-weight: 900;
                padding: 0;
                touch-action: manipulation;
            }
            .tl-card.is-done .tl-check {
                background: var(--tone);
                color: #fff;
            }
            .tl-card-main { flex: 1; min-width: 0; cursor: pointer; padding: 1px 0; text-align: right; }
            .tl-time {
                display: flex;
                align-items: baseline;
                gap: 8px;
                font-size: 12px;
                font-weight: 800;
                font-variant-numeric: tabular-nums;
                color: var(--tone);
            }
            .tl-time .tl-dur { font-size: 10.5px; font-weight: 700; color: var(--tl-muted); }
            .tl-title {
                margin-top: 2px;
                font-size: 14.5px;
                font-weight: 800;
                line-height: 1.5;
                overflow: hidden;
                text-overflow: ellipsis;
                display: -webkit-box;
                -webkit-line-clamp: 2;
                -webkit-box-orient: vertical;
            }
            .tl-note {
                margin-top: 2px;
                font-size: 11.5px;
                color: var(--tl-muted);
                line-height: 1.6;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .tl-meta { display: flex; align-items: center; gap: 6px; margin-top: 5px; flex-wrap: wrap; }
            .tl-chip {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                height: 21px;
                padding: 0 8px;
                border-radius: 99px;
                font-size: 10px;
                font-weight: 800;
                background: var(--tl-inset);
                color: var(--tl-muted);
                border: 1px solid var(--tl-border);
            }
            .tl-chip.tone { color: var(--tone); border-color: color-mix(in srgb, var(--tone) 40%, var(--tl-border)); background: transparent; }
            .tl-card.is-done .tl-title { color: var(--tl-muted); text-decoration: line-through; text-decoration-thickness: 1.5px; }
            .tl-card.is-done { opacity: 0.75; }

            /* ---------- نمای ساعتی ---------- */
            .tl-hourwrap { position: relative; }
            .tl-hourtrack {
                position: relative;
                height: calc(24 * ${HOUR_HEIGHT_PX}px);
                border-radius: 14px;
                background: var(--tl-inset);
                border: 1px solid var(--tl-border);
                overflow: hidden;
            }
            .tl-hourrow {
                position: absolute;
                right: 0; left: 0;
                height: ${HOUR_HEIGHT_PX}px;
                border-top: 1px solid color-mix(in srgb, var(--tl-border) 55%, transparent);
                cursor: pointer;
                touch-action: manipulation;
            }
            @supports not (border-top: 1px solid color-mix(in srgb, red 10%, blue)) {
                .tl-hourrow { border-top: 1px solid var(--tl-border); }
            }
            .tl-hourn {
                position: absolute;
                right: 8px;
                top: -8px;
                font-size: 10px;
                font-weight: 800;
                color: var(--tl-muted);
                background: var(--tl-inset);
                padding: 0 4px;
                border-radius: 6px;
                line-height: 16px;
            }
            .tl-hevent {
                position: absolute;
                border-radius: 10px;
                padding: 5px 9px;
                overflow: hidden;
                cursor: pointer;
                background: color-mix(in srgb, var(--tone) 26%, var(--tl-card));
                border: 1px solid color-mix(in srgb, var(--tone) 55%, transparent);
                text-align: right;
                direction: rtl;
            }
            @supports not (background: color-mix(in srgb, red 10%, blue)) {
                .tl-hevent { background: var(--tl-card); border-inline-start: 3px solid var(--tone); }
            }
            .tl-hourevents {
                position: absolute;
                top: 0;
                bottom: 0;
                left: 8px;
                right: 56px;
            }
            .tl-hevent b {
                display: block;
                font-size: 11.5px;
                font-weight: 800;
                color: var(--tl-text);
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                line-height: 1.5;
            }
            .tl-hevent span {
                display: block;
                font-size: 9.5px;
                font-weight: 700;
                color: var(--tone);
                font-variant-numeric: tabular-nums;
                line-height: 1.5;
            }
            .tl-hevent.is-done { opacity: 0.55; }
            .tl-nowline {
                position: absolute;
                right: 4px;
                left: 8px;
                height: 0;
                border-top: 2px solid var(--tl-danger);
                z-index: 5;
                pointer-events: none;
            }
            .tl-nowline::before {
                content: '';
                position: absolute;
                right: -3px;
                top: -5px;
                width: 8px;
                height: 8px;
                border-radius: 50%;
                background: var(--tl-danger);
            }
            .tl-nowline span {
                position: absolute;
                right: 8px;
                top: -9px;
                font-size: 9px;
                font-weight: 900;
                color: #fff;
                background: var(--tl-danger);
                border-radius: 99px;
                padding: 1px 6px;
                line-height: 15px;
            }

            /* ---------- CTA پایین ---------- */
            .tl-cta {
                flex: none;
                position: absolute;
                bottom: 0;
                left: 0;
                right: 0;
                padding: 12px 16px calc(14px + env(safe-area-inset-bottom, 0px));
                background: linear-gradient(180deg, transparent, var(--tl-bg) 40%);
                pointer-events: none;
            }
            .tl-cta button {
                pointer-events: auto;
                width: 100%;
                height: 50px;
                border: none;
                border-radius: 16px;
                background: var(--tl-accent-solid);
                color: var(--t-on-accent, #fff);
                font-family: var(--tl-font);
                font-size: 14.5px;
                font-weight: 800;
                cursor: pointer;
                box-shadow: 0 8px 22px rgba(0, 0, 0, 0.3);
                touch-action: manipulation;
            }
            .tl-cta button:active { transform: scale(0.985); }

            /* ---------- کشوی ابزار و باتم‌شیت‌ها ---------- */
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
                background: rgba(0, 0, 0, 0.4);
                pointer-events: auto;
            }
            .tl-sheet {
                position: relative;
                width: 100%;
                max-width: 640px;
                max-height: 88%;
                display: flex;
                flex-direction: column;
                background: var(--tl-card);
                border: 1px solid var(--tl-border);
                border-radius: 20px 20px 0 0;
                padding-bottom: env(safe-area-inset-bottom, 0px);
                overflow: hidden;
            }
            @media (min-width: 720px) {
                .tl-sheet { border-radius: 20px; margin-bottom: 24px; max-height: 84%; }
            }
            .tl-sheet-head {
                flex: none;
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 14px 16px 10px;
                border-bottom: 1px solid var(--tl-border);
            }
            .tl-sheet-head h3 { margin: 0; flex: 1; font-size: 14.5px; font-weight: 800; text-align: right; }
            .tl-sheet-body {
                flex: 1;
                overflow-y: auto;
                overscroll-behavior: contain;
                padding: 12px 16px 16px;
                display: flex;
                flex-direction: column;
                gap: 10px;
                text-align: right;
            }
            .tl-sheet-foot {
                flex: none;
                display: flex;
                gap: 8px;
                padding: 10px 16px 14px;
                border-top: 1px solid var(--tl-border);
            }

            /* ---------- کشوی ابزارها (⋯) ---------- */
            .tl-drawer-list { display: flex; flex-direction: column; gap: 4px; }
            .tl-tool {
                display: flex;
                align-items: center;
                gap: 12px;
                width: 100%;
                padding: 12px 12px;
                border: none;
                border-radius: 14px;
                background: transparent;
                color: var(--tl-text);
                font-family: var(--tl-font);
                cursor: pointer;
                text-align: right;
                touch-action: manipulation;
            }
            .tl-tool:active { background: var(--tl-inset); }
            .tl-tool .tl-ico {
                flex: none;
                width: 40px;
                height: 40px;
                border-radius: 12px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 18px;
                background: var(--tl-inset);
                border: 1px solid var(--tl-border);
            }
            .tl-tool .tl-txt { flex: 1; min-width: 0; }
            .tl-tool .tl-txt b { display: block; font-size: 13.5px; font-weight: 800; }
            .tl-tool .tl-txt span { display: block; font-size: 11px; color: var(--tl-muted); margin-top: 1px; }
            .tl-tool .tl-arrow { flex: none; color: var(--tl-muted); font-size: 15px; }

            /* ---------- فرم‌ها ---------- */
            .tl-field { display: flex; flex-direction: column; gap: 5px; }
            .tl-field > label { font-size: 11px; font-weight: 800; color: var(--tl-muted); }
            .tl-input, .tl-textarea, .tl-select {
                width: 100%;
                border: 1px solid var(--tl-field-border, var(--tl-border));
                background: var(--tl-inset);
                color: var(--tl-text);
                border-radius: 12px;
                padding: 11px 12px;
                font-family: var(--tl-font);
                font-size: 13.5px;
                font-weight: 600;
                outline: none;
                text-align: right;
                direction: rtl;
            }
            .tl-input:focus, .tl-textarea:focus { border-color: var(--tl-accent); }
            .tl-textarea { resize: vertical; min-height: 84px; line-height: 1.9; }
            .tl-select { appearance: none; min-height: 44px; }
            .tl-numinput {
                width: 88px;
                border: 1px solid var(--tl-field-border, var(--tl-border));
                background: var(--tl-inset);
                color: var(--tl-text);
                border-radius: 12px;
                padding: 10px;
                font-family: var(--tl-font);
                font-size: 13.5px;
                font-weight: 800;
                outline: none;
                text-align: center;
                direction: ltr;
            }

            .tl-timerow {
                display: flex;
                align-items: center;
                gap: 10px;
                background: var(--tl-inset);
                border: 1px solid var(--tl-border);
                border-radius: 14px;
                padding: 10px 12px;
            }
            .tl-timerow .tl-tlabel {
                flex: none;
                width: 40px;
                font-size: 11px;
                font-weight: 800;
                color: var(--tl-muted);
            }
            .tl-stepper { flex: 1; display: flex; align-items: center; gap: 8px; direction: ltr; }
            .tl-stepbtn {
                flex: none;
                width: 40px;
                height: 40px;
                border-radius: 12px;
                border: 1px solid var(--tl-border);
                background: var(--tl-card);
                color: var(--tl-text);
                font-size: 16px;
                font-weight: 900;
                cursor: pointer;
                font-family: var(--tl-font);
                touch-action: manipulation;
            }
            .tl-stepbtn:active { transform: scale(0.94); }
            .tl-timeval {
                flex: 1;
                text-align: center;
                font-size: 20px;
                font-weight: 900;
                font-variant-numeric: tabular-nums;
                color: var(--tl-text);
                letter-spacing: 1px;
            }
            .tl-durline { font-size: 11px; color: var(--tl-muted); font-weight: 700; text-align: center; }

            .tl-chiprow { display: flex; gap: 6px; flex-wrap: wrap; }
            .tl-chipbtn {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                min-height: 36px;
                padding: 0 12px;
                border-radius: 12px;
                border: 1px solid var(--tl-border);
                background: var(--tl-inset);
                color: var(--tl-text);
                font-family: var(--tl-font);
                font-size: 11.5px;
                font-weight: 800;
                cursor: pointer;
                touch-action: manipulation;
            }
            .tl-chipbtn.is-on {
                background: var(--tl-accent-soft);
                border-color: var(--tl-accent);
                color: var(--tl-accent);
            }
            .tl-swatch {
                width: 34px;
                height: 34px;
                border-radius: 12px;
                border: 2px solid transparent;
                cursor: pointer;
                padding: 0;
                flex: none;
            }
            .tl-swatch.is-on { border-color: var(--tl-text); box-shadow: 0 0 0 2px var(--tl-card) inset; }
            .tl-colorwrap { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
            .tl-colorinput {
                width: 34px;
                height: 34px;
                padding: 0;
                border: 1px dashed var(--tl-border);
                border-radius: 12px;
                background: transparent;
                cursor: pointer;
            }

            .tl-checkrow {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 11px 12px;
                border: 1px solid var(--tl-border);
                background: var(--tl-inset);
                border-radius: 12px;
                cursor: pointer;
                font-size: 12.5px;
                font-weight: 700;
            }
            .tl-checkrow input { width: 18px; height: 18px; accent-color: var(--tl-accent-solid); flex: none; }

            .tl-banner {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 9px 12px;
                border-radius: 12px;
                font-size: 11.5px;
                font-weight: 700;
            }
            .tl-banner.warn { background: var(--t-warning-soft, rgba(229, 197, 140, 0.14)); color: var(--tl-warning); }
            .tl-banner.danger { background: var(--t-danger-soft, rgba(255, 180, 170, 0.14)); color: var(--tl-danger); }

            .tl-btn {
                flex: 1;
                min-height: 46px;
                border: none;
                border-radius: 14px;
                background: var(--tl-accent-solid);
                color: var(--t-on-accent, #fff);
                font-family: var(--tl-font);
                font-size: 13.5px;
                font-weight: 800;
                cursor: pointer;
                touch-action: manipulation;
            }
            .tl-btn:active { transform: scale(0.985); }
            .tl-btn.ghost {
                flex: none;
                background: transparent;
                color: var(--tl-muted);
                border: 1px solid var(--tl-border);
            }
            .tl-btn.danger-ghost {
                flex: none;
                background: transparent;
                color: var(--tl-danger);
                border: 1px solid color-mix(in srgb, var(--tl-danger) 45%, transparent);
            }
            @supports not (border: 1px solid color-mix(in srgb, red 10%, blue)) {
                .tl-btn.danger-ghost { border-color: var(--tl-danger); }
            }

            .tl-preview-item {
                display: flex;
                align-items: flex-start;
                gap: 9px;
                padding: 9px 10px;
                border-radius: 12px;
                border: 1px solid var(--tl-border);
                font-size: 12px;
                line-height: 1.7;
            }
            .tl-preview-item input { margin-top: 4px; flex: none; accent-color: var(--tl-accent-solid); }
            .tl-preview-item.is-unchecked { opacity: 0.45; }
            .tl-preview-item .tl-pv-head b { font-weight: 800; font-variant-numeric: tabular-nums; }
            .tl-preview-item .tl-pv-warn { color: var(--tl-warning); font-size: 10.5px; font-weight: 700; }

            .tl-energybar {
                display: flex;
                height: 12px;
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
                padding: 9px 10px;
                border: 1px solid var(--tl-border);
                border-radius: 12px;
                background: var(--tl-inset);
                font-size: 12px;
                font-weight: 700;
            }
            .tl-tr-item input { accent-color: var(--tl-accent-solid); width: 17px; height: 17px; flex: none; }
            .tl-tr-item span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            .tl-tr-item em { font-style: normal; color: var(--tl-muted); font-size: 10.5px; }

            .tl-share-img {
                width: 100%;
                border-radius: 14px;
                border: 1px solid var(--tl-border);
                display: block;
            }

            /* ---------- توست ---------- */
            html body > #tltb-toast {
                position: fixed !important;
                bottom: calc(24px + env(safe-area-inset-bottom, 0px));
                left: 50%;
                transform: translateX(-50%) translateY(12px);
                z-index: 2147483600 !important;
                display: block !important;
                max-width: min(88vw, 420px);
                padding: 10px 18px;
                border-radius: 12px;
                background: var(--t-card, #1b2520);
                color: var(--t-text, #e9efeb);
                border: 1px solid var(--t-border, #304137);
                font-family: Vazirmatn, Tahoma, sans-serif;
                font-size: 12.5px;
                font-weight: 700;
                text-align: center;
                opacity: 0;
                pointer-events: none;
                transition: opacity 0.2s ease, transform 0.2s ease;
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
            }
            html body > #tltb-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

            /* ---------- انیمیشن‌ها (با احترام به reduced-motion) ---------- */
            @media (prefers-reduced-motion: no-preference) {
                .tl-sheet { animation: tl-sheet-up 0.22s cubic-bezier(0.2, 0, 0, 1); }
                @keyframes tl-sheet-up {
                    from { transform: translateY(24px); opacity: 0.4; }
                    to { transform: translateY(0); opacity: 1; }
                }
                .tl-backdrop { animation: tl-fade 0.2s ease; }
                @keyframes tl-fade { from { opacity: 0; } to { opacity: 1; } }
                .tl-iconbtn:active, .tl-btn:active, .tl-cta button:active, .tl-stepbtn:active { transition: transform 0.12s ease; }
            }

            /* ---------- اسکرول‌بار خلوت ---------- */
            .tl-body::-webkit-scrollbar, .tl-sheet-body::-webkit-scrollbar { width: 4px; }
            .tl-body::-webkit-scrollbar-thumb, .tl-sheet-body::-webkit-scrollbar-thumb {
                background: var(--tl-border);
                border-radius: 99px;
            }
        `;
        document.head.appendChild(style);
    }

    /* ==================== سازنده‌های HTML بخش اصلی ==================== */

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

    function renderHeaderHtml() {
        const info = getPersianDateInfo(ui.selectedDate);
        const isToday = ui.selectedDate === getTehranTodayISO();
        const todayBtn = isToday
            ? ''
            : `<button type="button" class="tl-today-btn" data-act="go-today">امروز</button>`;
        return `
            <header class="tl-head">
                <div class="tl-head-title">
                    <b>${info.weekday} ${info.shortDate}</b>
                    <span>${info.fullDate}</span>
                </div>
                ${todayBtn}
                <button type="button" class="tl-iconbtn" data-act="open-drawer" aria-label="ابزارها">⋯</button>
                <button type="button" class="tl-iconbtn is-ghost" data-act="close" aria-label="بستن">✕</button>
            </header>
        `;
    }

    function renderWeekStripHtml() {
        const todayISO = getTehranTodayISO();
        const cells = WEEKDAY_KEYS.map((key, idx) => {
            const iso = addDaysISO(ui.weekStartISO, idx);
            const hasPlan = getBlocksForDate(iso).length > 0;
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
        return `<nav class="tl-week">${cells}</nav>`;
    }

    function renderSummaryHtml() {
        const dayBlocks = getBlocksForDate(ui.selectedDate);
        const total = dayBlocks.length;
        const done = dayBlocks.filter(b => b.done).length;
        const totalMins = dayBlocks.reduce((acc, b) => {
            return acc + (b.start !== null && b.end !== null && b.end > b.start ? b.end - b.start : 0);
        }, 0);
        if (!total) return '';
        const allDone = done === total;
        return `
            <div class="tl-summary">
                <span><b>${faDigits(done)}</b> از <b>${faDigits(total)}</b> انجام شد · مجموع <b>${fmtDurCompact(totalMins)}</b></span>
                <button type="button" class="tl-allbtn ${allDone ? 'is-done' : ''}" data-act="toggle-all">
                    ${allDone ? 'برداشتن همه' : 'همه انجام شد'}
                </button>
            </div>
        `;
    }

    function renderBlockCardHtml(b) {
        const cat = CATEGORIES[b.category] || CATEGORIES.deep;
        const timed = b.start !== null && b.end !== null;
        const dur = timed ? b.end - b.start : 0;
        const timeText = timed ? `${fmtTimeFa(b.start)} – ${fmtTimeFa(b.end)}` : 'بدون ساعت';
        const chip = `<span class="tl-chip tone">${cat.icon} ${cat.short}</span>`;
        const star = b.domino ? '<span class="tl-chip">⭐ سنگ بزرگ</span>' : '';
        return `
            <article class="tl-card ${b.done ? 'is-done' : ''}" data-tone style="--tone:${b.color}" data-id="${b.id}">
                <span class="tl-side" aria-hidden="true"></span>
                <button type="button" class="tl-check" data-act="toggle-done" data-id="${b.id}" aria-label="انجام شد">✓</button>
                <div class="tl-card-main" data-act="edit" data-id="${b.id}" role="button">
                    <div class="tl-time">${timeText}${timed ? `<span class="tl-dur">${fmtDurCompact(dur)}</span>` : ''}</div>
                    <div class="tl-title">${escapeHtml(b.title)}</div>
                    ${b.note ? `<div class="tl-note">${escapeHtml(b.note)}</div>` : ''}
                    <div class="tl-meta">${chip}${star}</div>
                </div>
            </article>
        `;
    }

    function renderListBodyHtml(dayBlocks) {
        if (!dayBlocks.length) {
            return `
                <div class="tl-empty">
                    <b>برنامه‌ای برای این روز نیست</b>
                    یک تایم‌بلاک اضافه کن یا روز دیگری را از نوار هفته انتخاب کن.
                </div>
            `;
        }
        return dayBlocks.map(renderBlockCardHtml).join('');
    }

    function renderHourBodyHtml(dayBlocks) {
        const PX = HOUR_HEIGHT_PX;
        const timed = dayBlocks.filter(b => b.start !== null);
        const layout = computeOverlapLayout(timed);
        const layMap = new Map(layout.map(p => [p.b.id, p]));

        const rows = [];
        for (let h = 0; h <= 23; h++) {
            rows.push(`<div class="tl-hourrow" style="top:${h * PX}px;" data-act="add-slot" data-min="${h * 60}" role="button"><span class="tl-hourn">${faDigits(pad2(h))}</span></div>`);
        }

        const events = timed.map(b => {
            const p = layMap.get(b.id) || { col: 0, cols: 1 };
            const top = Math.round(b.start / 60 * PX) + 2;
            const height = Math.max(26, Math.round((b.end - b.start) / 60 * PX) - 4);
            const widthPct = 100 / p.cols;
            const offsetPct = widthPct * p.col;
            const showTime = height >= 42;
            return `
                <div class="tl-hevent ${b.done ? 'is-done' : ''}"
                     style="--tone:${b.color}; top:${top}px; height:${height}px; right:${offsetPct}%; width:calc(${widthPct}% - 4px);"
                     data-act="edit" data-id="${b.id}" role="button">
                    <b>${escapeHtml(b.title)}${b.done ? ' ✓' : ''}</b>
                    ${showTime ? `<span>${fmtTimeFa(b.start)} – ${fmtTimeFa(b.end)}</span>` : ''}
                </div>
            `;
        }).join('');

        const nowMins = getTehranNowMinutes();
        const nowLine = ui.selectedDate === getTehranTodayISO()
            ? `<div class="tl-nowline" style="top:${Math.round(nowMins / 60 * PX)}px"><span>${fmtTimeFa(nowMins)}</span></div>`
            : '';

        const untimed = dayBlocks.filter(b => b.start === null);
        const untimedHtml = untimed.length
            ? `<div style="display:flex; flex-direction:column; gap:8px; margin-bottom:10px;">
                   <div style="font-size:11px; font-weight:800; color:var(--tl-muted);">بدون ساعت مشخص</div>
                   ${untimed.map(renderBlockCardHtml).join('')}
               </div>`
            : '';

        return `
            ${untimedHtml}
            <div class="tl-hourwrap">
                <div class="tl-hourtrack" id="tl-hourtrack">
                    ${rows.join('')}
                    <div class="tl-hourevents">${events}</div>
                    ${nowLine}
                </div>
            </div>
        `;
    }

    function renderPanelHtml() {
        const dayBlocks = getBlocksForDate(ui.selectedDate);
        const body = ui.viewMode === 'hour'
            ? renderHourBodyHtml(dayBlocks)
            : renderListBodyHtml(dayBlocks);
        const viewSwitch = `
            <div style="display:flex; gap:4px; padding:0 12px 8px;">
                <button type="button" class="tl-chipbtn ${ui.viewMode === 'list' ? 'is-on' : ''}" data-act="view-list">لیست</button>
                <button type="button" class="tl-chipbtn ${ui.viewMode === 'hour' ? 'is-on' : ''}" data-act="view-hour">محور ساعتی</button>
            </div>
        `;
        return `
            <div class="tl-scrim" data-act="close"></div>
            <div class="tl-panel">
                ${renderHeaderHtml()}
                ${renderWeekStripHtml()}
                ${renderSummaryHtml()}
                ${viewSwitch}
                <div class="tl-body" id="tl-body">${body}</div>
                <div class="tl-cta">
                    <button type="button" data-act="add">＋ افزودن بلاک</button>
                </div>
            </div>
        `;
    }

    /* ==================== کشوی ابزارها (⋯) ==================== */

    function renderDrawerHtml() {
        if (!ui.drawerOpen) return '';
        const rows = TOOLS.map(t => `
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
                    <div class="tl-sheet-head">
                        <h3>ابزارهای برنامه</h3>
                        <button type="button" class="tl-iconbtn is-ghost" data-act="close-drawer">✕</button>
                    </div>
                    <div class="tl-sheet-body"><div class="tl-drawer-list">${rows}</div></div>
                </div>
            </div>
        `;
    }

    /* ==================== باتم‌شیت‌های ابزار ==================== */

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
                        پیش‌نمایش (${faDigits(checkedCount)}/${faDigits(items.length)}) · ${targetInfo.weekday} ${targetInfo.shortDate}
                    </span>
                    <span style="display:flex; gap:5px;">
                        <button type="button" class="tl-chipbtn" data-act="paste-all" data-on="1">همه</button>
                        <button type="button" class="tl-chipbtn" data-act="paste-all" data-on="0">هیچ‌کدام</button>
                    </span>
                </div>
                ${items.map((b, idx) => {
                    const tLabel = (b.start !== null && b.end !== null) ? `${fmtTimeFa(b.start)} – ${fmtTimeFa(b.end)}` : 'بدون ساعت';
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
                <button type="button" class="tl-btn" data-act="apply-paste">اعمال ${faDigits(checkedCount)} پارت (${modeText} + پشتیبان خودکار)</button>
            `;
        }

        return `
            <div class="tl-sheet">
                <div class="tl-sheet-head">
                    <h3>پیست برنامه از متن</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <textarea id="tl-paste-ta" class="tl-textarea" rows="5"
                        placeholder="مثال:&#10;07:15 تا 08:45 | حسابان ۲ | دسته: عمیق | سنگ بزرگ&#10;15:30 تا 16:55 | فیزیک ۳ | تست فصل ۲">${escapeHtml(p.raw)}</textarea>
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
                <div class="tl-sheet-head">
                    <h3>کپی روز به روز دیگر</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div style="font-size:12px; color:var(--tl-muted); font-weight:600;">
                        مبدأ: <strong style="color:var(--tl-text);">${info.weekday} (${info.shortDate})</strong> — ${faDigits(count)} تایم‌بلاک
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
        const chips = [15, 30, 45, 60, 90].map(m =>
            `<button type="button" class="tl-chipbtn ${Number(ui.shift.mins) === m ? 'is-on' : ''}" data-act="shift-min" data-min="${m}">${faDigits(m)}</button>`
        ).join('');
        return `
            <div class="tl-sheet">
                <div class="tl-sheet-head">
                    <h3>تأخیر / جلو انداختن</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div class="tl-chiprow">
                        <button type="button" class="tl-chipbtn ${ui.shift.dir === 'later' ? 'is-on' : ''}" data-act="shift-dir" data-dir="later">دیرتر ⏱</button>
                        <button type="button" class="tl-chipbtn ${ui.shift.dir === 'earlier' ? 'is-on' : ''}" data-act="shift-dir" data-dir="earlier">زودتر ⏱</button>
                    </div>
                    <div class="tl-field"><label>مقدار (دقیقه)</label>
                        <div class="tl-chiprow">${chips}</div>
                    </div>
                    <div class="tl-field"><label>یا مقدار دلخواه</label>
                        <input id="tl-shift-custom" class="tl-numinput" type="number" min="5" max="720" step="5" value="${Number(ui.shift.mins) || 15}" data-act="shift-custom" />
                    </div>
                    <div class="tl-banner warn">فقط بلاک‌های زمان‌دار و انجام‌نشده جابه‌جا می‌شوند؛ در نمای امروز، بلاک‌های تمام‌شده دست‌نخورده می‌مانند.</div>
                </div>
                <div class="tl-sheet-foot">
                    <button type="button" class="tl-btn" data-act="exec-shift">اعمال جابه‌جایی</button>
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
                        <span><strong>${faDigits(mins)}</strong> دقیقه · ${faDigits(pct)}٪</span>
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
                        <em>${b.start !== null ? fmtDurCompact(b.end - b.start) : fmtDurCompact(60)}</em>
                    </label>
                `).join('')}
                <button type="button" class="tl-btn" data-act="send-timer">ارسال انتخاب‌شده‌ها به تایمر ⏱</button>
            </div>
        ` : '';

        return `
            <div class="tl-sheet">
                <div class="tl-sheet-head">
                    <h3>تعادل انرژی روز</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div class="tl-energybar">${segs || ''}</div>
                    <div class="tl-banner warn" style="align-self:flex-start;">${statusText}</div>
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
                <div class="tl-sheet-head">
                    <h3>بازبینی شب</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:700;">
                        <span>انجام‌شده: <strong style="color:var(--tl-accent);">${faDigits(done)}</strong></span>
                        <span>باقی‌مانده: <strong style="color:var(--tl-warning);">${faDigits(rest)}</strong></span>
                    </div>
                    <textarea id="tl-review-ta" class="tl-textarea" rows="3" placeholder="امروز چطور گذست؟">${escapeHtml(savedNote)}</textarea>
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
                <div class="tl-sheet-head">
                    <h3>اشتراک‌گذاری برنامه</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div class="tl-chiprow">
                        <button type="button" class="tl-chipbtn ${ui.shareScope === 'day' ? 'is-on' : ''}" data-act="share-scope" data-scope="day">همین روز</button>
                        <button type="button" class="tl-chipbtn ${ui.shareScope === 'week' ? 'is-on' : ''}" data-act="share-scope" data-scope="week">کل هفته</button>
                    </div>
                    ${ui.shareDataUrl
                        ? `<img src="${ui.shareDataUrl}" alt="پیش‌نمایش کارت برنامه" class="tl-share-img" />`
                        : '<div style="text-align:center; color:var(--tl-muted); font-size:12px; padding:18px;">در حال آماده‌سازی تصویر…</div>'
                    }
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
                <div style="font-size:12px; font-weight:800;">سطل بازیابی (${faDigits(trash.length)})</div>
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
                <div class="tl-sheet-head">
                    <h3>سطل بازیابی و پشتیبان</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet">✕</button>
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

    /* ==================== باتم‌شیت افزودن/ویرایش بلاک ==================== */

    function renderEditSheetHtml() {
        const f = ui.form;
        if (!f) return '';
        const isEdit = Boolean(ui.sheetBlockId);

        const overlap = findOverlap(f.date, f.startMin, f.endMin, ui.sheetBlockId);
        const overlapHtml = overlap ? `
            <div class="tl-banner danger">
                تداخل با «${escapeHtml(overlap.title)}»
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

        return `
            <div class="tl-sheet">
                <div class="tl-sheet-head">
                    <h3>${isEdit ? 'ویرایش تایم‌بلاک' : 'تایم‌بلاک جدید'}</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div class="tl-field">
                        <label>عنوان</label>
                        <input id="tl-f-title" class="tl-input" type="text" value="${escapeHtml(f.title)}" placeholder="مثلاً حسابان — فصل ۳" data-act="form-title" />
                    </div>

                    <div class="tl-timerow">
                        <span class="tl-tlabel">شروع</span>
                        <div class="tl-stepper">
                            <button type="button" class="tl-stepbtn" data-act="time-step" data-field="start" data-delta="-5">−</button>
                            <span class="tl-timeval">${fmtTimeFa(f.startMin)}</span>
                            <button type="button" class="tl-stepbtn" data-act="time-step" data-field="start" data-delta="5">+</button>
                        </div>
                    </div>
                    <div class="tl-timerow">
                        <span class="tl-tlabel">پایان</span>
                        <div class="tl-stepper">
                            <button type="button" class="tl-stepbtn" data-act="time-step" data-field="end" data-delta="-5">−</button>
                            <span class="tl-timeval">${fmtTimeFa(f.endMin)}</span>
                            <button type="button" class="tl-stepbtn" data-act="time-step" data-field="end" data-delta="5">+</button>
                        </div>
                    </div>
                    <div class="tl-durline">مدت: ${fmtDurFa(Math.max(0, f.endMin - f.startMin))}</div>
                    ${overlapHtml}

                    <div class="tl-field"><label>دسته</label><div class="tl-chiprow">${catChips}</div></div>
                    <div class="tl-field"><label>رنگ</label>
                        <div class="tl-colorwrap">${swatches}${customSwatches}
                            <input type="color" class="tl-colorinput" value="${isValidHex(f.color) ? f.color : '#10b981'}" data-act="form-color-input" aria-label="رنگ دلخواه" />
                        </div>
                    </div>

                    <div class="tl-field">
                        <label>یادداشت (اختیاری)</label>
                        <input id="tl-f-note" class="tl-input" type="text" value="${escapeHtml(f.note)}" placeholder="نکته کوتاه" data-act="form-note" />
                    </div>

                    <label class="tl-checkrow"><input type="checkbox" data-act="form-done" ${f.done ? 'checked' : ''} /> انجام شد</label>
                    <label class="tl-checkrow"><input type="checkbox" data-act="form-domino" ${f.domino ? 'checked' : ''} /> ⭐ سنگ بزرگ روز (فقط یکی در روز)</label>
                </div>
                <div class="tl-sheet-foot">
                    ${isEdit ? '<button type="button" class="tl-btn danger-ghost" data-act="delete-block">حذف</button>' : ''}
                    <button type="button" class="tl-btn" data-act="save-block">ذخیره</button>
                </div>
            </div>
        `;
    }

    /* ==================== رندر کل ==================== */

    function render() {
        const root = getRootEl();
        getToastEl();

        if (!ui.open) {
            root.classList.remove('is-open');
            root.innerHTML = '';
            return;
        }
        root.classList.add('is-open');

        let sheets = '';
        if (ui.drawerOpen) sheets += renderDrawerHtml();
        if (ui.sheet) {
            const map = {
                edit: renderEditSheetHtml,
                paste: renderPasteSheetHtml,
                copy: renderCopySheetHtml,
                shift: renderShiftSheetHtml,
                energy: renderEnergySheetHtml,
                review: renderReviewSheetHtml,
                share: renderShareSheetHtml,
                backup: renderBackupSheetHtml
            };
            const fn = map[ui.sheet];
            if (fn) {
                sheets += `<div class="tl-sheetwrap"><div class="tl-backdrop" data-act="close-sheet"></div>${fn()}</div>`;
            }
        }

        root.innerHTML = renderPanelHtml() + sheets;

        // اسکرول خودکار نمای ساعتی به «الان»
        const hourTrack = document.getElementById('tl-hourtrack');
        if (hourTrack && ui.needsAutoScroll) {
            ui.needsAutoScroll = false;
            const body = document.getElementById('tl-body');
            if (body) {
                const target = ui.selectedDate === getTehranTodayISO()
                    ? Math.max(0, Math.round(getTehranNowMinutes() / 60 * HOUR_HEIGHT_PX) - 150)
                    : Math.round(7 * HOUR_HEIGHT_PX);
                body.scrollTop = target;
            }
        }
    }

    /* ==================== کنش‌ها (Event delegation) ==================== */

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
            startMin: Math.min(start, 1435),
            endMin: Math.min(1440, start + DEFAULT_DURATION_MIN),
            done: false,
            domino: false
        };
        ui.sheet = 'edit';
        ui.sheetBlockId = null;
        render();
    }

    function openEditSheet(blockId) {
        const b = ui.store.blocks.find(x => x.id === blockId);
        if (!b) return;
        ui.form = {
            date: b.date,
            title: b.title,
            note: b.note || '',
            category: b.category,
            color: b.color,
            startMin: b.start !== null ? b.start : 16 * 60,
            endMin: b.end !== null ? b.end : 17 * 60,
            done: Boolean(b.done),
            domino: Boolean(b.domino || b.isDomino)
        };
        ui.sheet = 'edit';
        ui.sheetBlockId = b.id;
        render();
    }

    function closeTopLayer() {
        if (ui.sheet) {
            if (ui.sheet === 'paste') ui.paste.preview = null;
            ui.sheet = null;
            ui.sheetBlockId = null;
            ui.form = null;
            render();
            return true;
        }
        if (ui.drawerOpen) {
            ui.drawerOpen = false;
            render();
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
                ui.needsAutoScroll = true;
                render();
                break;
            case 'pick-day':
                ui.selectedDate = day;
                ui.weekStartISO = getSaturdayOfWeekISO(day);
                render();
                break;
            case 'view-list': ui.viewMode = 'list'; ui.needsAutoScroll = false; render(); break;
            case 'view-hour': ui.viewMode = 'hour'; ui.needsAutoScroll = true; render(); break;

            /* ---------- بلاک‌ها ---------- */
            case 'add': openAddSheet(); break;
            case 'add-slot': openAddSheet(Number(el.getAttribute('data-min'))); break;
            case 'edit': openEditSheet(id); break;
            case 'toggle-done': toggleBlockDone(id); render(); break;
            case 'toggle-all': toggleAllDayDone(ui.selectedDate); render(); break;
            case 'delete-block':
                if (ui.sheetBlockId) {
                    deleteBlockToTrash(ui.sheetBlockId);
                    ui.form = null;
                    render();
                }
                break;

            /* ---------- کشو و شیت‌ها ---------- */
            case 'open-drawer': ui.drawerOpen = true; render(); break;
            case 'close-drawer': ui.drawerOpen = false; render(); break;
            case 'close-sheet':
                if (ui.sheet === 'paste') ui.paste.preview = null;
                ui.sheet = null;
                ui.sheetBlockId = null;
                ui.form = null;
                render();
                break;
            case 'tool': {
                ui.drawerOpen = false;
                ui.sheet = tool;
                if (tool === 'share') {
                    ui.shareDataUrl = '';
                    generateSharePreview();
                }
                if (tool === 'energy') { ui.energyChecked = {}; }
                render();
                break;
            }

            /* ---------- فرم ویرایش ---------- */
            case 'time-step': {
                if (!ui.form) break;
                const field = el.getAttribute('data-field');
                const delta = Number(el.getAttribute('data-delta')) || 0;
                if (field === 'start') {
                    const dur = ui.form.endMin - ui.form.startMin;
                    ui.form.startMin = Math.max(0, Math.min(1435, ui.form.startMin + delta));
                    ui.form.endMin = Math.min(1440, ui.form.startMin + dur);
                } else {
                    ui.form.endMin = Math.max(ui.form.startMin + 5, Math.min(1440, ui.form.endMin + delta));
                }
                render();
                break;
            }
            case 'form-cat': if (ui.form) { ui.form.category = el.getAttribute('data-cat'); render(); } break;
            case 'form-color': if (ui.form) { ui.form.color = normalizeHex6(el.getAttribute('data-color')); render(); } break;
            case 'fix-overlap': {
                if (!ui.form) break;
                const ov = findOverlap(ui.form.date, ui.form.startMin, ui.form.endMin, ui.sheetBlockId);
                if (ov && ov.end !== null) {
                    const dur = ui.form.endMin - ui.form.startMin;
                    ui.form.startMin = Math.min(1435, ov.end);
                    ui.form.endMin = Math.min(1440, ui.form.startMin + dur);
                    if (ui.form.endMin <= ui.form.startMin) ui.form.endMin = Math.min(1440, ui.form.startMin + 30);
                }
                render();
                break;
            }
            case 'save-block': {
                if (!ui.form) break;
                upsertBlock({
                    id: ui.sheetBlockId || undefined,
                    date: ui.form.date,
                    title: ui.form.title.trim() || 'بدون عنوان',
                    note: ui.form.note,
                    category: ui.form.category,
                    color: ui.form.color,
                    start: ui.form.startMin,
                    end: ui.form.endMin,
                    done: ui.form.done,
                    domino: ui.form.domino
                });
                ui.sheet = null;
                ui.sheetBlockId = null;
                ui.form = null;
                render();
                break;
            }

            /* ---------- پیست متن ---------- */
            case 'parse-paste': {
                const ta = document.getElementById('tl-paste-ta');
                ui.paste.raw = ta ? ta.value : ui.paste.raw;
                const parsed = parseScheduleText(ui.paste.raw);
                if (!parsed || !parsed.blocks.length) { showToast('متنی با فرمت ساعت پیدا نشد'); break; }
                if (parsed.detectedTarget && (ui.paste.target === 'selected' || !ui.paste.target)) ui.paste.target = parsed.detectedTarget;
                if (parsed.detectedApplyMode) ui.paste.apply = parsed.detectedApplyMode;
                ui.paste.preview = { blocks: parsed.blocks, apply: ui.paste.apply, target: ui.paste.target };
                render();
                break;
            }
            case 'apply-paste':
                if (ui.paste.preview) {
                    ui.paste.preview.apply = ui.paste.apply;
                    ui.paste.preview.target = ui.paste.target;
                }
                applyPastePreview();
                render();
                break;
            case 'paste-all': {
                if (!ui.paste.preview) break;
                const on = el.getAttribute('data-on') === '1';
                ui.paste.preview.blocks.forEach(b => { b.selected = on; });
                render();
                break;
            }

            /* ---------- کپی روز ---------- */
            case 'exec-copy': {
                const targetDate = resolveTargetDateFromMode(ui.copy.target);
                copyDay(ui.selectedDate, targetDate, ui.copy.apply);
                ui.sheet = null;
                render();
                break;
            }

            /* ---------- جابه‌جایی گروهی ---------- */
            case 'shift-dir': ui.shift.dir = el.getAttribute('data-dir'); render(); break;
            case 'shift-min': ui.shift.mins = Number(el.getAttribute('data-min')); render(); break;
            case 'exec-shift': {
                const customEl = document.getElementById('tl-shift-custom');
                let mins = Number(ui.shift.mins) || 15;
                if (customEl && customEl.value) mins = Number(customEl.value) || mins;
                applyBatchShift(ui.selectedDate, ui.shift.dir === 'later' ? mins : -mins);
                ui.sheet = null;
                render();
                break;
            }

            /* ---------- تعادل انرژی و تایمر ---------- */
            case 'send-timer': {
                const ids = Object.keys(ui.energyChecked);
                if (sendBlocksToStudyTimer(ids)) {
                    ui.sheet = null;
                }
                render();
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
                render();
                break;
            }
            case 'carry-tomorrow':
                carryUndoneToTomorrow(ui.selectedDate);
                ui.sheet = null;
                render();
                break;

            /* ---------- اشتراک‌گذاری ---------- */
            case 'share-scope':
                ui.shareScope = el.getAttribute('data-scope');
                generateSharePreview();
                render();
                break;
            case 'share-send': shareOrDownloadColorfulImage(false); break;
            case 'share-download': shareOrDownloadColorfulImage(true); break;
            case 'share-copytext': copyPlainTextSchedule(); break;

            /* ---------- پشتیبان و سطل ---------- */
            case 'restore-trash': restoreFromTrash(id); render(); break;
            case 'restore-autobackup': {
                const backup = localStorage.getItem(BACKUP_KEY);
                if (backup) {
                    ui.store = saveStore(normalizeStore(JSON.parse(backup)), { backup: false });
                    showToast('بکاپ خودکار بازگردانی شد ✓');
                    render();
                }
                break;
            }
            case 'export-json': {
                const blob = new Blob([JSON.stringify(ui.store, null, 2)], { type: 'application/json' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = `tilo-timeblock-${getTehranTodayISO()}.json`;
                a.click();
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
                'close', 'go-today', 'pick-day', 'view-list', 'view-hour', 'add', 'add-slot',
                'edit', 'toggle-done', 'toggle-all', 'delete-block', 'open-drawer', 'close-drawer',
                'close-sheet', 'tool', 'time-step', 'form-cat', 'form-color', 'fix-overlap',
                'save-block', 'parse-paste', 'apply-paste', 'paste-all', 'exec-copy',
                'shift-dir', 'shift-min', 'exec-shift', 'send-timer', 'save-review',
                'carry-tomorrow', 'share-scope', 'share-send', 'share-download', 'share-copytext',
                'restore-trash', 'restore-autobackup', 'export-json'
            ]);
            if (clickActs.has(act)) {
                e.preventDefault();
                e.stopPropagation();
                handleAction(act, target);
            }
        });

        // تغییر مقادیر فرم بدون رندر مجدد (حفظ فوکوس)
        root.addEventListener('input', e => {
            const target = e.target.closest('[data-act]');
            if (!target) return;
            const act = target.getAttribute('data-act');
            if (act === 'form-title' && ui.form) ui.form.title = target.value;
            else if (act === 'form-note' && ui.form) ui.form.note = target.value;
            else if (act === 'form-color-input' && ui.form) {
                ui.form.color = normalizeHex6(target.value);
            }
        });

        root.addEventListener('change', e => {
            const target = e.target.closest('[data-act]');
            if (!target) return;
            const act = target.getAttribute('data-act');
            switch (act) {
                case 'form-done': if (ui.form) ui.form.done = target.checked; break;
                case 'form-domino': if (ui.form) ui.form.domino = target.checked; break;
                case 'paste-target': ui.paste.target = target.value; break;
                case 'paste-mode': ui.paste.apply = target.value; break;
                case 'paste-chk': {
                    const idx = Number(target.getAttribute('data-idx'));
                    if (ui.paste.preview && ui.paste.preview.blocks[idx]) ui.paste.preview.blocks[idx].selected = target.checked;
                    break;
                }
                case 'copy-target': ui.copy.target = target.value; break;
                case 'copy-mode': ui.copy.apply = target.value; break;
                case 'timer-chk':
                    if (target.checked) ui.energyChecked[target.getAttribute('data-id')] = true;
                    else delete ui.energyChecked[target.getAttribute('data-id')];
                    break;
                case 'form-color-input': {
                    if (ui.form) { ui.form.color = normalizeHex6(target.value); rememberCustomColor(ui.form.color); render(); }
                    break;
                }
                case 'import-json': {
                    const file = target.files && target.files[0];
                    if (!file) break;
                    const reader = new FileReader();
                    reader.onload = () => {
                        try {
                            ui.store = saveStore(normalizeStore(JSON.parse(String(reader.result))), { backup: true });
                            showToast('پشتیبان بازیابی شد ✓');
                            render();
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
        }
        if (!ui.open) {
            lockPageScroll();
            ui.open = true;
            ui.needsAutoScroll = true;
            try { document.body.classList.add('tltb-planner-open'); } catch (_) {}
        }
        render();
    }

    function closePlanner() {
        if (!ui.open) return;
        ui.open = false;
        ui.drawerOpen = false;
        ui.sheet = null;
        ui.sheetBlockId = null;
        ui.form = null;
        render();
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
            if (ui.open) render();
            return res;
        },
        sendBlocksToStudyTimer,
        parseScheduleText,
        getStore: () => loadStore(),
        getTodayBlocks: () => getBlocksForDate(getTehranTodayISO()),
        refresh: () => {
            ui.store = loadStore();
            if (ui.open) render();
        }
    };

    window.tiloMartellPlanner = publicApi;
    window.tiloMartell = publicApi;

    window.addEventListener('tilo:planner-updated', () => {
        ui.store = loadStore();
        if (ui.open && !ui.sheet && !ui.drawerOpen) render();
    });

    setInterval(() => {
        if (ui.open && !ui.sheet && !ui.drawerOpen && ui.selectedDate === getTehranTodayISO() && ui.viewMode === 'hour') {
            render();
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
            if (!document.getElementById('tilo-martell-launcher')
                && !document.getElementById('tltb-floating-launcher')
                && !document.getElementById('tltb-launcher-btn')) {
                mountLauncher();
            }
        }, 2500);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
