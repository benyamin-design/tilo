/**
 * tilo | ماژول «برنامه / تایم‌بلاک» — نسخه v63
 * ---------------------------------------------------------------
 * - کلید داده بدون تغییر: localStorage → tilo_martell_planner
 * - منطقه زمانی مرجع: Asia/Tehran | شروع هفته: شنبه | RTL فارسی | موبایل‌اول + دسکتاپ
 * - ساختار بلاک‌ها حفظ شده: id/date/title/note/category/color/start/end/done/domino/isDomino + فیلدهای اضافه
 * - API: window.tiloMartellPlanner و window.tiloMartell (open/close/toggle/…)
 * - سه‌نما (لیست شیشه‌ای رنگی / محور ساعتی / ماه)، چرخ ساعت لمسی، جابه‌جایی ↑/↓ و ±15،
 *   تأخیر/جلو گروهی واقعی، ارسال تصویر PNG رنگی (تیره/روشن)، اتصال به tilo-notify.js
 * - اعداد نمایشی (ساعت/دقیقه/تاریخ عددی/شمارنده‌ها) انگلیسی؛ IIFE خالص؛ گارد بارگذاری تکراری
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
            // رنگ تیره‌تر برای کنتراست >= 4.5:1 روی شیشه روشن در تم روز
            const nr = Math.round(r * 0.56);
            const ng = Math.round(g * 0.56);
            const nb = Math.round(b * 0.56);
            return `rgb(${nr}, ${ng}, ${nb})`;
        }
        // رنگ روشن‌تر برای کنتراست >= 4.5:1 روی شیشه تیره در تم شب
        const nr = Math.round(r + (255 - r) * 0.34);
        const ng = Math.round(g + (255 - g) * 0.34);
        const nb = Math.round(b + (255 - b) * 0.34);
        return `rgb(${nr}, ${ng}, ${nb})`;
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

    function getJalaliParts(iso) {
        try {
            const dt = parseISOToUTCNoon(iso);
            const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
                timeZone: 'Asia/Tehran', year: 'numeric', month: 'numeric', day: 'numeric'
            }).formatToParts(dt);
            const num = t => Number((parts.find(p => p.type === t) || {}).value || 0);
            return { year: num('year'), month: num('month'), day: num('day') };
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
            if (window.TiloNotify && typeof window.TiloNotify.open === 'function') {
                window.TiloNotify.open();
                return true;
            }
            if (window.tiloNotify && typeof window.tiloNotify.open === 'function') {
                window.tiloNotify.open();
                return true;
            }
            const btn = document.getElementById('tnf-open-btn');
            if (btn) {
                btn.click();
                return true;
            }
        } catch (err) {
            console.warn('tilo-martell: openNotifyBridge failed', err);
        }
        showToast('ماژول نوتیف روی این صفحه فعال نیست');
        return false;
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
        monthAnchor: getTehranTodayISO(),
        viewMode: 'list',          // 'list' | 'hour' | 'month'
        drawerOpen: false,
        sheet: null,               // 'edit' | 'paste' | 'copy' | 'shift' | 'energy' | 'review' | 'share' | 'backup'
        sheetBlockId: null,
        openCardMenuId: null,      // منوی اکشن جمع‌وجور هر کارت در نمای لیست
        expandedNotes: {},         // باز/بستن متن کامل یادداشت کارت
        form: null,
        paste: { raw: '', target: 'selected', apply: 'replace', preview: null },
        copy: { target: 'tomorrow', apply: 'append' },
        shift: { delta: 30, customMins: '20', includeDone: false },
        energyChecked: {},
        shareScope: 'day',         // 'day' | 'week'
        shareTheme: 'dark',        // 'dark' | 'light'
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
        }, 2700);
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

    /* ==================== عملیات بلاک‌ها ==================== */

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

    // جابه‌جایی تکی ±15 دقیقه برای هر بلاک زمان‌دار (حتی گذشته یا انجام‌شده)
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

    // جابه‌جایی ترتیب دو بلاک مجاور ↑/↓ (با جابه‌جایی ساعت برای زمان‌دارها و ترتیب آرایه برای بدون‌ساعت‌ها)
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

    // تأخیر / جلو انداختن گروهی (اصلاح‌شده: بدون شرط گذشته‌بودن، با گزینه شامل انجام‌شده‌ها)
    function applyBatchShift(dateISO, deltaMins, includeDone) {
        const delta = Math.round(Number(deltaMins) || 0);
        if (delta === 0) {
            showToast('مقدار دقیقه معتبر وارد کنید');
            return 0;
        }
        const dayBlocks = getBlocksForDate(dateISO);
        const timedBlocks = dayBlocks.filter(b => b.start !== null && b.end !== null && b.end > b.start);
        if (!timedBlocks.length) {
            showToast('هیچ بلاک زمان‌داری در این روز ثبت نشده است');
            return 0;
        }
        const eligible = timedBlocks.filter(b => includeDone || !b.done);
        if (!eligible.length) {
            showToast('همه بلاک‌های زمان‌دار انجام شده‌اند؛ تیک «شامل انجام‌شده‌ها» را بزنید');
            return 0;
        }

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
        while (out.length > 1 && ctx.measureText(out + '…').width > maxW) {
            out = out.slice(0, -1);
        }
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
        if (!allBlocks.length) {
            H += 120;
        } else {
            daysList.forEach(day => {
                if (scope === 'week') H += 40;
                day.blocks.forEach(b => {
                    H += (b.note ? 86 : 68) + 10;
                });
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

        // پس‌زمینه و نوار بالایی
        ctx.fillStyle = palette.bg;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(0, 0, W, 6);

        // بج tilo در چپ هدر
        drawRoundRect(ctx, PAD, 28, 84, 34, 10);
        ctx.fillStyle = palette.accentSoft;
        ctx.fill();
        ctx.direction = 'ltr';
        ctx.textAlign = 'center';
        ctx.fillStyle = palette.accent;
        ctx.font = `800 16px ${FONT}`;
        ctx.fillText('tilo', PAD + 42, 46);

        // عنوان تاریخ در راست هدر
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
        const summaryStr = `${doneCount}/${allBlocks.length} انجام‌شده  ·  مجموع: ${fmtDurShort(totalMins)}`;
        ctx.fillText(summaryStr, W - PAD, 82);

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
                    const cardH = b.note ? 86 : 68;
                    const c = normalizeHex6(b.color);
                    const cat = CATEGORIES[b.category] || CATEGORIES.deep;
                    const hasTime = b.start !== null && b.end !== null && b.end > b.start;
                    const timeStr = hasTime ? `${minutesToHHMM(b.start)} – ${minutesToHHMM(b.end)}` : 'بدون ساعت';
                    const durStr = hasTime ? fmtDurShort(b.end - b.start) : '';

                    // کارت شیشه‌ای رنگی با حاشیه و نوار کناری
                    drawRoundRect(ctx, PAD, y, W - PAD * 2, cardH, 16);
                    ctx.fillStyle = isLight ? hexToRgba(c, 0.14) : hexToRgba(c, 0.22);
                    ctx.fill();
                    ctx.strokeStyle = hexToRgba(c, isLight ? 0.42 : 0.48);
                    ctx.lineWidth = 1.4;
                    ctx.stroke();

                    drawRoundRect(ctx, W - PAD - 7, y + 2, 7, cardH - 4, 3.5);
                    ctx.fillStyle = c;
                    ctx.fill();

                    // دایره انجام
                    const chkX = W - PAD - 32;
                    const chkY = y + cardH / 2;
                    ctx.beginPath();
                    ctx.arc(chkX, chkY, 12, 0, Math.PI * 2);
                    if (b.done) {
                        ctx.fillStyle = c;
                        ctx.fill();
                        ctx.direction = 'ltr';
                        ctx.textAlign = 'center';
                        ctx.fillStyle = getContrastText(c);
                        ctx.font = `800 13px ${FONT}`;
                        ctx.fillText('✓', chkX, chkY + 1);
                    } else {
                        ctx.strokeStyle = c;
                        ctx.lineWidth = 2;
                        ctx.stroke();
                    }

                    // عنوان و متا
                    const titleRight = W - PAD - 56;
                    const maxTitleW = W - PAD * 2 - 224;
                    ctx.direction = 'rtl';
                    ctx.textAlign = 'right';
                    ctx.fillStyle = b.done ? palette.muted : palette.text;
                    ctx.font = `800 15.5px ${FONT}`;
                    const domPrefix = b.domino ? '⭐ ' : '';
                    const trimmedTitle = trimCanvasText(ctx, domPrefix + (b.title || 'بدون عنوان'), maxTitleW);
                    ctx.fillText(trimmedTitle, titleRight, y + 24);

                    if (b.done) {
                        const tw = ctx.measureText(trimmedTitle).width;
                        ctx.strokeStyle = palette.muted;
                        ctx.lineWidth = 1.2;
                        ctx.beginPath();
                        ctx.moveTo(titleRight, y + 24);
                        ctx.lineTo(titleRight - tw, y + 24);
                        ctx.stroke();
                    }

                    ctx.fillStyle = palette.muted;
                    ctx.font = `600 12px ${FONT}`;
                    ctx.fillText(`${cat.icon} ${cat.short}${durStr ? '  ·  ' + durStr : ''}`, titleRight, y + 48);

                    if (b.note) {
                        ctx.fillStyle = palette.muted;
                        ctx.font = `500 11.5px ${FONT}`;
                        ctx.fillText(trimCanvasText(ctx, b.note, W - PAD * 2 - 84), titleRight, y + 70);
                    }

                    // کپسول ساعت (LTR انگلیسی) در سمت چپ
                    const badgeW = 132;
                    const badgeH = 30;
                    const badgeX = PAD + 14;
                    const badgeY = y + (b.note ? 16 : 19);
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

        // فوتر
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
            } catch (_) {
                resolve(null);
            }
        });
    }

    function generateSharePreview() {
        try {
            const canvas = buildShareCanvas(ui.shareScope, ui.shareTheme);
            ui.shareDataUrl = canvas.toDataURL('image/png');
        } catch (err) {
            console.warn('tilo-martell: canvas preview failed', err);
            ui.shareDataUrl = '';
            showToast('ساخت پیش‌نمایش تصویر با خطا مواجه شد');
        }
    }

    function isMobileDevice() {
        try {
            return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') || window.innerWidth < 768;
        } catch (_) { return false; }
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

    /* ==================== استایل‌ها (Glassmorphism + مقاومت CSS + روز/شب) ==================== */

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
                --tl-card-2: var(--t-card-hover, #202c26);
                --tl-inset: var(--t-inset, #15201b);
                --tl-text: var(--t-text, #edf4ef);
                --tl-muted: var(--t-muted, #9fb2a7);
                --tl-border: var(--t-border, #304137);
                --tl-field-border: var(--t-field-border, #55685d);
                --tl-accent: var(--t-accent, #a1cfb6);
                --tl-accent-solid: var(--t-accent-solid, #35634e);
                --tl-accent-soft: var(--t-accent-soft, rgba(110, 231, 183, 0.14));
                --tl-on-accent: var(--t-on-accent, #ffffff);
                --tl-danger: var(--t-danger, #ffb4aa);
                --tl-warning: var(--t-warning, #e5c58c);
                --tl-now: #f28b82;
                --tl-glass-base: rgba(24, 34, 29, 0.62);
                --tl-glass-highlight: rgba(255, 255, 255, 0.12);
                --tl-glass-shadow: 0 8px 24px rgba(0, 0, 0, 0.26);
                --tl-glass-blur: 10px;
            }
            body.tilo-theme-day #tltb-root {
                --tl-now: #d93025;
                --tl-text: var(--t-text, #1a2720);
                --tl-muted: var(--t-muted, #4d6055);
                --tl-glass-base: rgba(255, 255, 255, 0.72);
                --tl-glass-highlight: rgba(255, 255, 255, 0.85);
                --tl-glass-shadow: 0 6px 20px rgba(18, 36, 26, 0.08);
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
                font-family: Vazirmatn, Tahoma, sans-serif;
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

            /* ---------- ریشه اورلی (مقاوم در برابر body > div:not(#app) { display:none!important }) ---------- */
            html body > #tltb-root {
                position: fixed !important;
                inset: 0 !important;
                z-index: 2147483000 !important;
                display: none !important;
                font-family: var(--tl-font);
                direction: rtl;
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
                background:
                    radial-gradient(circle at 85% 6%, color-mix(in srgb, var(--tl-accent) 10%, transparent), transparent 44%),
                    radial-gradient(circle at 12% 38%, rgba(56, 189, 248, 0.06), transparent 42%),
                    var(--tl-bg);
                color: var(--tl-text);
                overflow: hidden;
                padding-bottom: env(safe-area-inset-bottom, 0px);
            }
            @supports not (background: color-mix(in srgb, red 10%, blue)) {
                .tl-panel { background: var(--tl-bg); }
            }

            /* ---------- هدر ---------- */
            .tl-head {
                flex: none;
                display: flex;
                align-items: flex-start;
                gap: 8px;
                padding: 14px 16px 8px;
                padding-top: calc(14px + env(safe-area-inset-top, 0px));
            }
            .tl-head-title { flex: 1; min-width: 0; direction: rtl; text-align: right; }
            .tl-head-title b {
                display: block;
                font-size: 19.5px;
                font-weight: 800;
                line-height: 1.35;
                letter-spacing: -0.2px;
            }
            .tl-head-title span {
                display: block;
                font-size: 12px;
                color: var(--tl-muted);
                font-weight: 600;
                margin-top: 2px;
                font-variant-numeric: tabular-nums;
            }
            .tl-head-actions { flex: none; display: flex; align-items: center; gap: 6px; }
            .tl-iconbtn {
                flex: none;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 44px;
                height: 44px;
                border-radius: 13px;
                border: 1px solid var(--tl-border);
                background: var(--tl-card);
                color: var(--tl-text);
                font-size: 17px;
                cursor: pointer;
                font-family: var(--tl-font);
                font-weight: 700;
                line-height: 1;
                touch-action: manipulation;
            }
            .tl-iconbtn:active { transform: scale(0.95); }
            .tl-iconbtn.is-ghost { border-color: transparent; background: transparent; color: var(--tl-muted); font-size: 19px; }
            .tl-today-btn {
                flex: none;
                display: inline-flex;
                align-items: center;
                height: 44px;
                padding: 0 13px;
                border-radius: 13px;
                border: 1px solid transparent;
                background: var(--tl-accent-soft);
                color: var(--tl-accent);
                font-family: var(--tl-font);
                font-size: 12.5px;
                font-weight: 800;
                cursor: pointer;
                touch-action: manipulation;
            }

            /* ---------- سوییچ نما ---------- */
            .tl-viewbar {
                flex: none;
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 4px;
                margin: 0 16px 10px;
                padding: 4px;
                background: var(--tl-inset);
                border: 1px solid var(--tl-border);
                border-radius: 14px;
            }
            .tl-seg {
                min-height: 38px;
                border: none;
                border-radius: 10px;
                background: transparent;
                color: var(--tl-muted);
                font-family: var(--tl-font);
                font-size: 12.5px;
                font-weight: 700;
                cursor: pointer;
                touch-action: manipulation;
            }
            .tl-seg.is-on {
                background: var(--tl-card);
                color: var(--tl-text);
                box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);
            }

            /* ---------- نوار هفته ---------- */
            .tl-week {
                flex: none;
                display: grid;
                grid-template-columns: repeat(7, 1fr);
                gap: 5px;
                padding: 0 16px 10px;
            }
            .tl-week-day {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: 2px;
                height: 54px;
                border-radius: 14px;
                border: 1px solid transparent;
                background: transparent;
                color: var(--tl-muted);
                cursor: pointer;
                font-family: var(--tl-font);
                touch-action: manipulation;
            }
            .tl-week-day b {
                font-size: 15px;
                font-weight: 800;
                color: var(--tl-text);
                font-variant-numeric: tabular-nums;
                line-height: 1.2;
            }
            .tl-week-day i {
                font-style: normal;
                font-size: 10px;
                font-weight: 700;
                opacity: 0.85;
                line-height: 1.2;
            }
            .tl-week-day .tl-dot {
                width: 5px;
                height: 5px;
                border-radius: 50%;
                background: transparent;
                margin-top: 1px;
            }
            .tl-week-day.has-plan .tl-dot { background: var(--tl-accent); }
            .tl-week-day.is-selected { background: var(--tl-accent-solid); }
            .tl-week-day.is-selected b,
            .tl-week-day.is-selected i { color: var(--tl-on-accent); }
            .tl-week-day.is-selected .tl-dot { background: var(--tl-on-accent); }
            .tl-week-day.is-today:not(.is-selected) { border-color: var(--tl-accent); }
            .tl-week-day.is-today:not(.is-selected) b { color: var(--tl-accent); }

            /* ---------- خلاصه روز ---------- */
            .tl-summary {
                flex: none;
                margin: 0 16px 10px;
                padding: 11px 14px;
                background: var(--tl-card);
                border: 1px solid var(--tl-border);
                border-radius: 16px;
            }
            .tl-summary-row {
                display: flex;
                align-items: center;
                gap: 8px;
                font-size: 12.5px;
                color: var(--tl-muted);
                font-weight: 600;
            }
            .tl-summary-row b { color: var(--tl-text); font-weight: 800; font-variant-numeric: tabular-nums; }
            .tl-summary-dur { font-variant-numeric: tabular-nums; }
            .tl-allbtn {
                margin-inline-start: auto;
                flex: none;
                display: inline-flex;
                align-items: center;
                gap: 5px;
                min-height: 32px;
                padding: 0 10px;
                border-radius: 10px;
                border: 1px solid var(--tl-border);
                background: var(--tl-inset);
                color: var(--tl-muted);
                font-family: var(--tl-font);
                font-size: 11px;
                font-weight: 700;
                cursor: pointer;
                touch-action: manipulation;
            }
            .tl-allbtn.is-done { color: var(--tl-accent); border-color: var(--tl-accent); }
            .tl-progress {
                height: 5px;
                border-radius: 99px;
                background: var(--tl-inset);
                margin-top: 9px;
                overflow: hidden;
            }
            .tl-progress span {
                display: block;
                height: 100%;
                border-radius: 99px;
                background: var(--tl-accent);
                transition: width 0.2s ease;
            }

            /* ---------- بدنه ---------- */
            .tl-body {
                flex: 1;
                overflow-y: auto;
                overscroll-behavior: contain;
                -webkit-overflow-scrolling: touch;
                padding: 2px 16px 124px;
            }
            .tl-empty {
                text-align: center;
                padding: 44px 20px;
                color: var(--tl-muted);
                font-size: 13px;
                line-height: 2;
            }
            .tl-empty b { display: block; font-size: 15px; color: var(--tl-text); font-weight: 800; margin-bottom: 4px; }

            /* ==================== کارت بلاک لیست (Glassmorphism شیشه‌ای رنگی و خوانا) ==================== */
            .tl-card {
                position: relative;
                display: flex;
                flex-direction: column;
                margin-bottom: 11px;
                border-radius: 18px;
                background: var(--tone-bg, var(--tl-glass-base));
                border: 1px solid var(--tone-bd, rgba(255, 255, 255, 0.14));
                box-shadow: inset 0 1px 0 var(--tl-glass-highlight), var(--tl-glass-shadow);
                -webkit-backdrop-filter: blur(var(--tl-glass-blur)) saturate(140%);
                backdrop-filter: blur(var(--tl-glass-blur)) saturate(140%);
                color: var(--tl-text);
                overflow: hidden;
            }
            .tl-card[data-tone] {
                background:
                    linear-gradient(135deg, color-mix(in srgb, var(--tone) 24%, var(--tl-glass-base)), color-mix(in srgb, var(--tone) 12%, var(--tl-glass-base)));
                border-color: color-mix(in srgb, var(--tone) 36%, rgba(255, 255, 255, 0.18));
            }
            body.tilo-theme-day .tl-card[data-tone] {
                background:
                    linear-gradient(135deg, color-mix(in srgb, var(--tone) 16%, rgba(255, 255, 255, 0.84)), color-mix(in srgb, var(--tone) 8%, rgba(255, 255, 255, 0.78)));
                border-color: color-mix(in srgb, var(--tone) 34%, rgba(255, 255, 255, 0.7));
            }
            @supports not (backdrop-filter: blur(1px)) {
                .tl-card, .tl-card[data-tone] {
                    -webkit-backdrop-filter: none;
                    backdrop-filter: none;
                    background: var(--tone-fallback, var(--tl-card));
                }
            }
            @supports not (background: color-mix(in srgb, red 10%, blue)) {
                .tl-card[data-tone] {
                    background: var(--tone-bg, var(--tl-card));
                    border-color: var(--tone-bd, var(--tl-border));
                }
            }
            .tl-card[data-tone]::before {
                content: '';
                position: absolute;
                top: 12px;
                bottom: 12px;
                right: 0;
                width: 3.5px;
                border-radius: 3px 0 0 3px;
                background: var(--tone);
                opacity: 0.95;
                pointer-events: none;
            }
            .tl-card-row {
                display: flex;
                align-items: flex-start;
                gap: 11px;
                padding: 13px 15px 13px 11px;
                min-width: 0;
            }
            .tl-check {
                flex: none;
                width: 36px;
                height: 36px;
                margin-top: 2px;
                border-radius: 50%;
                border: 2px solid var(--tone, var(--tl-accent));
                background: var(--tone-bg-soft, rgba(255, 255, 255, 0.06));
                color: transparent;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 15px;
                font-weight: 900;
                padding: 0;
                line-height: 1;
                touch-action: manipulation;
            }
            .tl-card.is-done .tl-check {
                background: var(--tone, var(--tl-accent));
                color: var(--tone-fg, #ffffff);
            }
            .tl-card-main {
                flex: 1;
                min-width: 0;
                cursor: pointer;
                text-align: right;
            }
            .tl-time {
                display: flex;
                align-items: center;
                gap: 8px;
                flex-wrap: wrap;
                font-size: 12.5px;
                font-weight: 800;
                color: var(--tone-ink, var(--tone, var(--tl-accent)));
                line-height: 1.4;
            }
            .tl-time-range {
                direction: ltr;
                unicode-bidi: isolate;
                font-variant-numeric: tabular-nums;
                letter-spacing: 0.2px;
            }
            .tl-time .tl-dur {
                font-size: 11px;
                font-weight: 700;
                color: var(--tl-muted);
                direction: ltr;
                unicode-bidi: isolate;
                font-variant-numeric: tabular-nums;
                padding: 1px 7px;
                border-radius: 99px;
                background: rgba(128, 128, 128, 0.14);
            }
            .tl-title {
                margin-top: 4px;
                font-size: 15.5px;
                font-weight: 800;
                line-height: 1.48;
                color: var(--tl-text);
                overflow: hidden;
                text-overflow: ellipsis;
                display: -webkit-box;
                -webkit-line-clamp: 2;
                -webkit-box-orient: vertical;
            }
            .tl-note {
                margin-top: 4px;
                font-size: 12px;
                color: var(--tl-muted);
                line-height: 1.65;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .tl-note.is-expanded {
                white-space: normal;
                background: rgba(0, 0, 0, 0.12);
                padding: 6px 9px;
                border-radius: 10px;
            }
            body.tilo-theme-day .tl-note.is-expanded {
                background: rgba(0, 0, 0, 0.045);
            }
            .tl-meta {
                display: flex;
                align-items: center;
                gap: 6px;
                margin-top: 8px;
                flex-wrap: wrap;
            }
            .tl-chip {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                height: 23px;
                padding: 0 9px;
                border-radius: 99px;
                font-size: 10.5px;
                font-weight: 800;
                background: rgba(0, 0, 0, 0.16);
                color: var(--tl-muted);
                border: 1px solid rgba(255, 255, 255, 0.1);
            }
            body.tilo-theme-day .tl-chip {
                background: rgba(255, 255, 255, 0.65);
                border-color: rgba(0, 0, 0, 0.08);
            }
            .tl-chip.tone {
                color: var(--tone-ink, var(--tone, var(--tl-accent)));
                border-color: var(--tone-bd, var(--tl-border));
            }
            .tl-chip.domino {
                color: #b45309;
                background: rgba(245, 158, 11, 0.16);
                border-color: rgba(245, 158, 11, 0.36);
            }
            body:not(.tilo-theme-day) .tl-chip.domino { color: #fcd34d; }

            .tl-card-side {
                flex: none;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 4px;
            }
            .tl-mini-btn {
                width: 36px;
                height: 36px;
                border-radius: 11px;
                border: 1px solid rgba(255, 255, 255, 0.1);
                background: rgba(0, 0, 0, 0.14);
                color: var(--tl-muted);
                font-size: 14px;
                font-weight: 800;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                padding: 0;
                touch-action: manipulation;
            }
            body.tilo-theme-day .tl-mini-btn {
                background: rgba(255, 255, 255, 0.65);
                border-color: rgba(0, 0, 0, 0.08);
            }
            .tl-mini-btn.is-on {
                color: var(--tone-ink, var(--tl-accent));
                border-color: var(--tone, var(--tl-accent));
                background: var(--tone-bg-soft, var(--tl-accent-soft));
            }
            .tl-mini-btn.is-star {
                color: #f59e0b;
                border-color: rgba(245, 158, 11, 0.42);
                background: rgba(245, 158, 11, 0.14);
            }

            /* ردیف اکشن جمع‌وجور زیر کارت (↑/↓، -15/+15، ویرایش، تایمر، حذف) */
            .tl-card-actions {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
                padding: 9px 12px;
                border-top: 1px solid rgba(255, 255, 255, 0.1);
                background: rgba(0, 0, 0, 0.18);
            }
            body.tilo-theme-day .tl-card-actions {
                border-top-color: rgba(0, 0, 0, 0.07);
                background: rgba(255, 255, 255, 0.52);
            }
            .tl-act-grp {
                display: flex;
                align-items: center;
                gap: 5px;
                flex-wrap: wrap;
            }
            .tl-act-btn {
                min-width: 34px;
                min-height: 34px;
                padding: 0 9px;
                border-radius: 10px;
                border: 1px solid var(--tl-border);
                background: var(--tl-card);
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
            }
            .tl-act-btn.ltr { direction: ltr; unicode-bidi: isolate; }
            .tl-act-btn.accent { color: var(--tl-accent); border-color: var(--tl-accent); background: var(--tl-accent-soft); }
            .tl-act-btn.danger { color: var(--tl-danger); border-color: color-mix(in srgb, var(--tl-danger) 45%, transparent); }
            .tl-act-btn:disabled { opacity: 0.34; cursor: default; }

            .tl-card.is-done .tl-title { color: var(--tl-muted); text-decoration: line-through; text-decoration-thickness: 1.5px; }
            .tl-card.is-done { opacity: 0.7; }

            /* ---------- محور ساعتی ---------- */
            .tl-hr-hint {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 0 2px 10px;
                font-size: 11.5px;
                color: var(--tl-muted);
                font-weight: 600;
            }
            .tl-hint-btn {
                flex: none;
                min-height: 32px;
                padding: 0 10px;
                border-radius: 10px;
                border: 1px solid var(--tl-border);
                background: var(--tl-card);
                color: var(--tl-accent);
                font-family: var(--tl-font);
                font-size: 11px;
                font-weight: 800;
                cursor: pointer;
            }
            .tl-untimed { margin-bottom: 12px; }
            .tl-untimed-label {
                font-size: 11px;
                font-weight: 800;
                color: var(--tl-muted);
                margin: 0 2px 6px;
            }
            .tl-hr-day {
                position: relative;
                display: grid;
                grid-template-columns: 52px minmax(0, 1fr);
                direction: ltr;
                user-select: none;
                margin-top: 4px;
            }
            .tl-hr-axis { position: relative; height: 100%; }
            .tl-hr-label {
                position: absolute;
                right: 8px;
                transform: translateY(-50%);
                font-size: 11px;
                font-weight: 700;
                color: var(--tl-muted);
                font-variant-numeric: tabular-nums;
                line-height: 1;
                direction: ltr;
            }
            .tl-hr-canvas {
                position: relative;
                height: 100%;
                border-left: 1px solid color-mix(in srgb, var(--tl-border) 75%, transparent);
            }
            @supports not (border-left: 1px solid color-mix(in srgb, red 10%, blue)) {
                .tl-hr-canvas { border-left: 1px solid var(--tl-border); }
            }
            .tl-hr-line {
                position: absolute;
                left: 0;
                right: 0;
                height: 1px;
                background: color-mix(in srgb, var(--tl-border) 55%, transparent);
                pointer-events: none;
                z-index: 0;
            }
            .tl-hr-line.is-half {
                background: transparent;
                border-top: 1px dashed color-mix(in srgb, var(--tl-border) 35%, transparent);
            }
            @supports not (background: color-mix(in srgb, red 10%, blue)) {
                .tl-hr-line { background: var(--tl-border); }
                .tl-hr-line.is-half { background: transparent; border-top: 1px dashed var(--tl-border); }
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
            .tl-hr-hit:hover { background: color-mix(in srgb, var(--tl-accent) 8%, transparent); }
            .tl-hr-hit:active { background: color-mix(in srgb, var(--tl-accent) 18%, transparent); }
            .tl-hr-event {
                position: absolute;
                z-index: 3;
                border-radius: 11px;
                overflow: hidden;
                display: flex;
                align-items: stretch;
                direction: rtl;
                cursor: pointer;
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18);
                transition: opacity 0.15s ease, filter 0.14s ease;
            }
            .tl-hr-event:active { filter: brightness(1.07); }
            .tl-hr-event.is-done { opacity: 0.54; }
            .tl-hr-event.is-done .tl-hr-title { text-decoration: line-through; }
            .tl-hr-event.is-domino { box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.65), 0 2px 8px rgba(0, 0, 0, 0.18); }
            .tl-hr-check {
                width: 34px;
                flex: none;
                border: none;
                background: rgba(0, 0, 0, 0.15);
                color: inherit;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                padding: 0;
                touch-action: manipulation;
            }
            .tl-hr-checkbox {
                width: 17px;
                height: 17px;
                border-radius: 5px;
                border: 1.8px solid currentColor;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 10.5px;
                font-weight: 900;
                line-height: 1;
            }
            .tl-hr-checkbox.on { background: currentColor; }
            .tl-hr-checkbox i { font-style: normal; color: transparent; }
            .tl-hr-checkbox.on i { color: #0e1613; }
            .tl-hr-body {
                flex: 1;
                min-width: 0;
                padding: 4px 8px;
                display: flex;
                flex-direction: column;
                justify-content: center;
                gap: 1px;
                text-align: right;
            }
            .tl-hr-title {
                font-size: 12.5px;
                font-weight: 800;
                line-height: 1.3;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .tl-hr-time {
                font-size: 10.5px;
                font-weight: 700;
                opacity: 0.92;
                direction: ltr;
                unicode-bidi: isolate;
                text-align: right;
                font-variant-numeric: tabular-nums;
            }
            .tl-hr-nudges {
                flex: none;
                display: flex;
                flex-direction: column;
                justify-content: center;
                gap: 2px;
                padding: 2px 4px;
                background: rgba(0, 0, 0, 0.14);
            }
            .tl-hr-nbtn {
                border: none;
                background: rgba(255, 255, 255, 0.16);
                color: inherit;
                border-radius: 5px;
                font-size: 9.5px;
                font-weight: 800;
                padding: 2px 4px;
                line-height: 1.1;
                cursor: pointer;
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
                z-index: 6;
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
                letter-spacing: 0.2px;
            }

            /* ---------- نمای ماه ---------- */
            .tl-month-nav {
                flex: none;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 0 16px 10px;
            }
            .tl-month-nav .tl-iconbtn { width: 40px; height: 40px; font-size: 18px; }
            .tl-month-title { font-size: 15.5px; font-weight: 800; font-variant-numeric: tabular-nums; }
            .tl-month-dow {
                flex: none;
                display: grid;
                grid-template-columns: repeat(7, 1fr);
                gap: 4px;
                padding: 0 16px 6px;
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
                padding: 0 16px;
            }
            .tl-month-cell {
                position: relative;
                min-height: 52px;
                border-radius: 12px;
                border: 1px solid transparent;
                background: transparent;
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
            }
            .tl-month-cell b { font-size: 13.5px; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1.2; }
            .tl-month-cell.is-out { opacity: 0.32; }
            .tl-month-cell.is-today:not(.is-selected) { border-color: var(--tl-accent); }
            .tl-month-cell.is-today:not(.is-selected) b { color: var(--tl-accent); }
            .tl-month-cell.is-selected { background: var(--tl-accent-solid); color: var(--tl-on-accent); }
            .tl-month-dots { display: flex; align-items: center; gap: 3px; height: 5px; }
            .tl-month-dots i { display: block; width: 5px; height: 5px; border-radius: 50%; }
            .tl-month-cell.is-selected .tl-month-dots i { box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.55); }

            /* ---------- CTA پایین ---------- */
            .tl-cta {
                flex: none;
                position: absolute;
                bottom: 0;
                left: 0;
                right: 0;
                padding: 14px 16px calc(14px + env(safe-area-inset-bottom, 0px));
                background: linear-gradient(180deg, transparent, var(--tl-bg) 42%);
                pointer-events: none;
            }
            .tl-cta button {
                pointer-events: auto;
                width: 100%;
                height: 52px;
                border: none;
                border-radius: 16px;
                background: var(--tl-accent-solid);
                color: var(--tl-on-accent);
                font-family: var(--tl-font);
                font-size: 15px;
                font-weight: 800;
                cursor: pointer;
                box-shadow: 0 10px 24px rgba(0, 0, 0, 0.3);
                touch-action: manipulation;
            }
            .tl-cta button:active { transform: scale(0.985); }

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
                background: rgba(0, 0, 0, 0.45);
                pointer-events: auto;
            }
            .tl-sheet {
                position: relative;
                width: 100%;
                max-width: 640px;
                max-height: 89%;
                display: flex;
                flex-direction: column;
                background: var(--tl-card);
                border: 1px solid var(--tl-border);
                border-radius: 22px 22px 0 0;
                padding-bottom: env(safe-area-inset-bottom, 0px);
                overflow: hidden;
                box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.3);
            }
            .tl-sheet-head {
                flex: none;
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 12px 16px 10px;
                border-bottom: 1px solid var(--tl-border);
            }
            .tl-sheet-head h3 { margin: 0; flex: 1; font-size: 15px; font-weight: 800; text-align: right; }
            .tl-sheet-body {
                flex: 1;
                overflow-y: auto;
                overscroll-behavior: contain;
                -webkit-overflow-scrolling: touch;
                padding: 12px 16px 16px;
                display: flex;
                flex-direction: column;
                gap: 12px;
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
                gap: 12px;
                width: 100%;
                min-height: 52px;
                padding: 10px 12px;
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
            .tl-field { display: flex; flex-direction: column; gap: 6px; }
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
            .tl-textarea { resize: vertical; min-height: 84px; line-height: 1.85; }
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
                font-size: 15px;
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
                min-height: 38px;
                padding: 0 12px;
                border-radius: 12px;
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
            .tl-chipbtn.ltr { direction: ltr; unicode-bidi: isolate; }
            .tl-chipbtn.is-on { background: var(--tl-accent-soft); border-color: var(--tl-accent); color: var(--tl-accent); }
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
                min-height: 44px;
                padding: 9px 12px;
                border: 1px solid var(--tl-border);
                background: var(--tl-inset);
                border-radius: 12px;
                cursor: pointer;
                font-size: 12.5px;
                font-weight: 700;
            }
            .tl-checkrow input { width: 18px; height: 18px; accent-color: var(--tl-accent-solid); flex: none; }
            .tl-checkrow-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }

            .tl-notify-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 10px 12px;
                border-radius: 12px;
                border: 1px solid var(--tl-border);
                background: var(--tl-inset);
                font-size: 12px;
            }
            .tl-notify-row b { display: block; font-weight: 800; color: var(--tl-text); }
            .tl-notify-row span { display: block; font-size: 11px; color: var(--tl-muted); margin-top: 2px; }

            .tl-banner {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 9px 12px;
                border-radius: 12px;
                font-size: 11.5px;
                font-weight: 700;
                line-height: 1.65;
            }
            .tl-banner.warn { background: var(--t-warning-soft, rgba(229, 197, 140, 0.14)); color: var(--tl-warning); }
            .tl-banner.danger { background: var(--t-danger-soft, rgba(255, 180, 170, 0.14)); color: var(--tl-danger); }
            .tl-banner.info { background: var(--tl-accent-soft); color: var(--tl-accent); }
            .tl-muted-note { font-size: 11.2px; color: var(--tl-muted); line-height: 1.85; font-weight: 600; }

            .tl-btn {
                flex: 1;
                min-height: 46px;
                padding: 0 14px;
                border: none;
                border-radius: 14px;
                background: var(--tl-accent-solid);
                color: var(--tl-on-accent);
                font-family: var(--tl-font);
                font-size: 13.5px;
                font-weight: 800;
                cursor: pointer;
                touch-action: manipulation;
                font-variant-numeric: tabular-nums;
            }
            .tl-btn:active { transform: scale(0.985); }
            .tl-btn.ghost { flex: none; background: transparent; color: var(--tl-text); border: 1px solid var(--tl-border); }
            .tl-btn.danger-ghost {
                flex: none;
                background: transparent;
                color: var(--tl-danger);
                border: 1px solid var(--tl-danger);
            }

            /* ---------- چرخ ساعت لمسی ---------- */
            .tl-time-panel {
                background: var(--tl-inset);
                border: 1px solid var(--tl-border);
                border-radius: 16px;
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
                font-size: 20px;
                font-weight: 900;
                font-variant-numeric: tabular-nums;
                direction: ltr;
                unicode-bidi: isolate;
                color: var(--tl-text);
                letter-spacing: 0.5px;
            }
            .tl-time-summary .tl-time-dur {
                font-size: 11.5px;
                font-weight: 700;
                color: var(--tl-accent);
                font-variant-numeric: tabular-nums;
            }
            .tl-wheel-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
            .tl-wheel-card {
                background: var(--tl-card);
                border: 1px solid var(--tl-border);
                border-radius: 14px;
                padding: 6px 6px 8px;
                min-width: 0;
            }
            .tl-wheel-title {
                font-size: 11px;
                font-weight: 800;
                color: var(--tl-muted);
                text-align: center;
                margin-bottom: 4px;
            }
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
            .tl-wheel-item.active {
                color: var(--tl-accent);
                opacity: 1;
                font-size: 15.5px;
                font-weight: 900;
            }
            .tl-dur-chips { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; margin-top: 10px; }
            .tl-dur-chips .tl-chipbtn { min-height: 32px; padding: 0 10px; font-size: 11px; direction: ltr; }

            /* ---------- پیش‌نمایش پیست، انرژی، سطل، اشتراک ---------- */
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
            .tl-preview-item .tl-pv-head b { font-weight: 800; font-variant-numeric: tabular-nums; direction: ltr; unicode-bidi: isolate; }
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
            .tl-energy-row .tl-er-head { display: flex; justify-content: space-between; font-variant-numeric: tabular-nums; }
            .tl-energy-row .tl-er-head strong { color: var(--tl-text); }
            .tl-energy-track { height: 5px; border-radius: 99px; background: var(--tl-inset); overflow: hidden; }
            .tl-energy-track div { height: 100%; border-radius: 99px; }

            .tl-tr-item {
                display: flex;
                align-items: center;
                gap: 8px;
                min-height: 44px;
                padding: 8px 10px;
                border: 1px solid var(--tl-border);
                border-radius: 12px;
                background: var(--tl-inset);
                font-size: 12px;
                font-weight: 700;
            }
            .tl-tr-item input { accent-color: var(--tl-accent-solid); width: 18px; height: 18px; flex: none; }
            .tl-tr-item span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            .tl-tr-item em { font-style: normal; color: var(--tl-muted); font-size: 10.5px; font-variant-numeric: tabular-nums; direction: ltr; }

            .tl-share-controls {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                flex-wrap: wrap;
            }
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
                .tl-sheet { animation: tl-sheet-up 0.2s cubic-bezier(0.2, 0, 0, 1); }
                @keyframes tl-sheet-up {
                    from { transform: translateY(20px); opacity: 0.45; }
                    to { transform: translateY(0); opacity: 1; }
                }
                .tl-backdrop { animation: tl-fade 0.18s ease; }
                @keyframes tl-fade { from { opacity: 0; } to { opacity: 1; } }
                .tl-card, .tl-seg, .tl-week-day, .tl-month-cell { transition: background-color 0.14s ease, border-color 0.14s ease, transform 0.12s ease; }
            }

            /* ---------- اسکرول‌بار خلوت ---------- */
            .tl-body::-webkit-scrollbar, .tl-sheet-body::-webkit-scrollbar { width: 4px; }
            .tl-body::-webkit-scrollbar-thumb, .tl-sheet-body::-webkit-scrollbar-thumb {
                background: var(--tl-border);
                border-radius: 99px;
            }

            /* ---------- دسکتاپ / ویندوز (≥768px) ---------- */
            @media (min-width: 768px) {
                #tltb-root { --tl-glass-blur: 14px; }
                .tl-scrim { backdrop-filter: blur(3px); }
                .tl-panel {
                    inset: 20px auto 20px 50%;
                    transform: translateX(-50%);
                    width: min(780px, calc(100vw - 48px));
                    border-radius: 24px;
                    border: 1px solid var(--tl-border);
                    box-shadow: 0 30px 80px rgba(0, 0, 0, 0.45);
                }
                .tl-head { padding: 20px 24px 10px; }
                .tl-head-title b { font-size: 22px; }
                .tl-head-title span { font-size: 12.5px; }
                .tl-viewbar { margin: 0 22px 12px; }
                .tl-week { padding: 0 22px 12px; gap: 8px; }
                .tl-week-day { height: 58px; }
                .tl-summary { margin: 0 22px 12px; padding: 13px 16px; }
                .tl-body { padding: 2px 22px 124px; }
                .tl-card-row { padding: 14px 16px 14px 12px; }
                .tl-title { font-size: 16px; }
                .tl-hr-day { grid-template-columns: 60px minmax(0, 1fr); }
                .tl-hr-label { right: 10px; }
                .tl-hr-now-pill { left: -52px; }
                .tl-month-nav, .tl-month-dow, .tl-month-grid { padding-left: 22px; padding-right: 22px; }
                .tl-month-cell { min-height: 66px; }
                .tl-month-cell b { font-size: 14.5px; }
                .tl-cta { padding: 16px 22px 20px; }
                .tl-sheet { border-radius: 22px; margin-bottom: 22px; max-height: 85%; }
                .tl-sheetwrap { padding: 16px; }
            }
        `;
        document.head.appendChild(style);
    }

    /* ==================== DOM پایه ==================== */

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

    /* ==================== سازنده‌های HTML بخش اصلی ==================== */

    function renderHeaderHtml() {
        const info = getPersianDateInfo(ui.selectedDate);
        const isToday = ui.selectedDate === getTehranTodayISO();
        const todayBtn = isToday
            ? ''
            : `<button type="button" class="tl-today-btn" data-act="go-today">امروز</button>`;
        const notifyBtn = hasNotifyBridge()
            ? `<button type="button" class="tl-iconbtn" data-act="open-notify" aria-label="یادآور و نوتیف" title="تنظیم نوتیف و یادآور">🔔</button>`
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
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close" aria-label="بستن">✕</button>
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
        if (!total) return '';
        const done = dayBlocks.filter(b => b.done).length;
        const totalMins = dayBlocks.reduce((acc, b) => {
            return acc + (b.start !== null && b.end !== null && b.end > b.start ? b.end - b.start : 0);
        }, 0);
        const pct = Math.round((done / total) * 100);
        const allDone = done === total;
        return `
            <div class="tl-summary">
                <div class="tl-summary-row">
                    <span><b>${done}</b> از <b>${total}</b> انجام شد</span>
                    <span class="tl-summary-dur">· مجموع ${fmtDurShort(totalMins)}</span>
                    <button type="button" class="tl-allbtn ${allDone ? 'is-done' : ''}" data-act="toggle-all">
                        ${allDone ? 'برداشتن همه' : 'همه انجام شد'}
                    </button>
                </div>
                <div class="tl-progress"><span style="width:${pct}%"></span></div>
            </div>
        `;
    }

    function renderBlockCardHtml(b, idx, totalCount) {
        const cat = CATEGORIES[b.category] || CATEGORIES.deep;
        const timed = b.start !== null && b.end !== null;
        const dur = timed ? b.end - b.start : 0;
        const timeText = timed ? `${minutesToHHMM(b.start)} – ${minutesToHHMM(b.end)}` : 'بدون ساعت';
        const fg = getContrastText(b.color);
        const isDay = isLightTheme();
        const toneInk = mixWithDarkOrLight(b.color, isDay);
        const toneBg = hexToRgba(b.color, isDay ? 0.14 : 0.2);
        const toneBgSoft = hexToRgba(b.color, isDay ? 0.1 : 0.15);
        const toneBd = hexToRgba(b.color, isDay ? 0.36 : 0.42);
        const toneFallback = isDay ? '#f8faf8' : '#1b2621';
        const menuOpen = ui.openCardMenuId === b.id;
        const noteExpanded = Boolean(ui.expandedNotes[b.id]);

        const canMoveUp = typeof idx === 'number' && idx > 0;
        const canMoveDown = typeof idx === 'number' && typeof totalCount === 'number' && idx < totalCount - 1;

        const actionsBar = menuOpen ? `
            <div class="tl-card-actions">
                <div class="tl-act-grp">
                    <button type="button" class="tl-act-btn accent" data-act="edit" data-id="${b.id}">✎ ویرایش</button>
                    <button type="button" class="tl-act-btn" data-act="move-block" data-id="${b.id}" data-dir="-1" ${canMoveUp ? '' : 'disabled'} aria-label="بالا">↑</button>
                    <button type="button" class="tl-act-btn" data-act="move-block" data-id="${b.id}" data-dir="1" ${canMoveDown ? '' : 'disabled'} aria-label="پایین">↓</button>
                    ${timed ? `<button type="button" class="tl-act-btn ltr" data-act="nudge-block" data-id="${b.id}" data-delta="-15">-15m</button>` : ''}
                    ${timed ? `<button type="button" class="tl-act-btn ltr" data-act="nudge-block" data-id="${b.id}" data-delta="15">+15m</button>` : ''}
                </div>
                <div class="tl-act-grp">
                    ${b.note ? `<button type="button" class="tl-act-btn" data-act="toggle-note" data-id="${b.id}">${noteExpanded ? 'بستن متن' : '📝 متن'}</button>` : ''}
                    <button type="button" class="tl-act-btn" data-act="send-single-timer" data-id="${b.id}">⏱ تایمر</button>
                    <button type="button" class="tl-act-btn danger" data-act="delete-card" data-id="${b.id}" aria-label="حذف">🗑</button>
                </div>
            </div>
        ` : '';

        return `
            <article class="tl-card ${b.done ? 'is-done' : ''}" data-tone
                style="--tone:${b.color}; --tone-fg:${fg}; --tone-ink:${toneInk}; --tone-bg:${toneBg}; --tone-bg-soft:${toneBgSoft}; --tone-bd:${toneBd}; --tone-fallback:${toneFallback};"
                data-id="${b.id}">
                <div class="tl-card-row">
                    <button type="button" class="tl-check" data-act="toggle-done" data-id="${b.id}" aria-label="انجام شد">✓</button>
                    <div class="tl-card-main" data-act="edit" data-id="${b.id}" role="button">
                        <div class="tl-time">
                            <span class="tl-time-range">${timeText}</span>
                            ${timed ? `<span class="tl-dur">${fmtDurShort(dur)}</span>` : ''}
                        </div>
                        <div class="tl-title">${escapeHtml(b.title)}</div>
                        ${b.note ? `<div class="tl-note ${noteExpanded ? 'is-expanded' : ''}">${escapeHtml(b.note)}</div>` : ''}
                        <div class="tl-meta">
                            <span class="tl-chip tone">${cat.icon} ${cat.short}</span>
                            ${b.domino ? '<span class="tl-chip domino">⭐ سنگ بزرگ</span>' : ''}
                        </div>
                    </div>
                    <div class="tl-card-side">
                        <button type="button" class="tl-mini-btn ${menuOpen ? 'is-on' : ''}" data-act="toggle-card-menu" data-id="${b.id}" aria-label="اکشن‌های کارت" title="جابه‌جایی و ابزارهای کارت">⋯</button>
                        <button type="button" class="tl-mini-btn ${b.domino ? 'is-star' : ''}" data-act="toggle-domino" data-id="${b.id}" aria-label="سنگ بزرگ" title="سنگ بزرگ روز">${b.domino ? '⭐' : '☆'}</button>
                    </div>
                </div>
                ${actionsBar}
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

        const layout = computeOverlapLayout(timed);
        const eventsHtml = layout.map(item => {
            const b = item.b;
            const top = Math.round((b.start - rangeStart) * pxPerMin) + 1;
            const height = Math.max(28, Math.round((b.end - b.start) * pxPerMin) - 3);
            const widthPct = 100 / item.cols;
            const rightPct = item.col * widthPct;
            const color = normalizeHex6(b.color);
            const fg = getContrastText(color);
            const showTime = height >= 44;
            const showNudges = height >= 52 && item.cols <= 2;
            return `
                <div class="tl-hr-event ${b.done ? 'is-done' : ''} ${b.domino ? 'is-domino' : ''}"
                     data-act="edit" data-id="${b.id}" role="button"
                     style="top:${top}px; height:${height}px; right:calc(${rightPct}% + 2px); width:calc(${widthPct}% - 4px); background:${color}; color:${fg};">
                    <button type="button" class="tl-hr-check" data-act="toggle-done" data-id="${b.id}" aria-label="انجام شد">
                        <span class="tl-hr-checkbox ${b.done ? 'on' : ''}"><i>${b.done ? '✓' : ''}</i></span>
                    </button>
                    <div class="tl-hr-body">
                        <span class="tl-hr-title">${b.domino ? '⭐ ' : ''}${escapeHtml(b.title)}</span>
                        ${showTime ? `<span class="tl-hr-time">${minutesToHHMM(b.start)} – ${minutesToHHMM(b.end)}</span>` : ''}
                    </div>
                    ${showNudges ? `
                        <div class="tl-hr-nudges">
                            <button type="button" class="tl-hr-nbtn" data-act="nudge-block" data-id="${b.id}" data-delta="-15" aria-label="15 دقیقه جلو">-15</button>
                            <button type="button" class="tl-hr-nbtn" data-act="nudge-block" data-id="${b.id}" data-delta="15" aria-label="15 دقیقه عقب">+15</button>
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');

        const nowHtml = (isToday && nowMins >= rangeStart && nowMins <= rangeEnd)
            ? `<div class="tl-hr-now" style="top:${Math.round((nowMins - rangeStart) * pxPerMin)}px"><span class="tl-hr-now-dot"></span><span class="tl-hr-now-pill">${minutesToHHMM(nowMins)}</span></div>`
            : '';

        const hintBar = `
            <div class="tl-hr-hint">
                <span>روی هر ساعت خالی بزن تا سریع اضافه شود</span>
                ${!dayBlocks.length ? '<button type="button" class="tl-hint-btn" data-act="tool" data-tool="paste">پیست از متن</button>' : ''}
            </div>
        `;

        const untimedHtml = untimed.length ? `
            <div class="tl-untimed">
                <div class="tl-untimed-label">بدون ساعت (${untimed.length})</div>
                ${untimed.map((b, i) => renderBlockCardHtml(b, timed.length + i, dayBlocks.length)).join('')}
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
                dayNum: jp ? String(jp.day) : '',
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
                    <span class="tl-summary-dur">· مجموع <b>${totalBlocks}</b> بلاک</span>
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

    function renderPanelHtml() {
        const isMonth = ui.viewMode === 'month';
        let topArea, summary, body;
        if (isMonth) {
            const monthInfo = buildMonthInfo(ui.monthAnchor);
            topArea = renderMonthNavHtml() + renderMonthDowHtml();
            summary = renderMonthSummaryHtml(monthInfo);
            body = renderMonthBodyHtml(monthInfo);
        } else {
            const dayBlocks = getBlocksForDate(ui.selectedDate);
            topArea = renderWeekStripHtml();
            summary = renderSummaryHtml();
            body = ui.viewMode === 'hour' ? renderHourBodyHtml(dayBlocks) : renderListBodyHtml(dayBlocks);
        }
        return `
            <div class="tl-scrim" data-act="close"></div>
            <div class="tl-panel">
                ${renderHeaderHtml()}
                ${renderViewbarHtml()}
                ${topArea}
                ${summary}
                <div class="tl-body" id="tl-body">${body}</div>
                <div class="tl-cta">
                    <button type="button" data-act="add">+ افزودن بلاک</button>
                </div>
            </div>
        `;
    }

    /* ==================== کشوی ابزارها (⋯) ==================== */

    function renderDrawerHtml() {
        if (!ui.drawerOpen) return '';
        const notifyOk = hasNotifyBridge();
        const rows = TOOLS.filter(t => !t.requiresNotify || notifyOk).map(t => `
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
                <div class="tl-sheet-head">
                    <h3>پیست برنامه از متن</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <textarea id="tl-paste-ta" class="tl-textarea" rows="5"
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
                <div class="tl-sheet-head">
                    <h3>کپی روز به روز دیگر</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet">✕</button>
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
        const delta = Number(ui.shift.delta) || 30;
        const deltaLabel = delta > 0 ? `+${delta}m` : `${delta}m`;

        let statusKind = 'info';
        let statusMsg = `${eligible.length} بلاک زمان‌دار از ${timed.length} بلاک این روز جابه‌جا می‌شود.`;
        if (!dayBlocks.length) {
            statusKind = 'warn';
            statusMsg = 'هیچ بلاکی در این روز ثبت نشده است.';
        } else if (!timed.length) {
            statusKind = 'warn';
            statusMsg = 'همه بلاک‌های این روز بدون ساعت هستند؛ جابه‌جایی فقط روی بلاک‌های زمان‌دار اعمال می‌شود.';
        } else if (!eligible.length) {
            statusKind = 'warn';
            statusMsg = 'همه بلاک‌های زمان‌دار این روز انجام شده‌اند؛ برای جابه‌جایی آن‌ها تیک «شامل انجام‌شده‌ها» را بزنید.';
        }

        const chips = SHIFT_CHIPS.map(m => {
            const lbl = m > 0 ? `+${m}m` : `${m}m`;
            return `<button type="button" class="tl-chipbtn ltr ${delta === m ? 'is-on' : ''}" data-act="shift-chip" data-delta="${m}">${lbl}</button>`;
        }).join('');

        return `
            <div class="tl-sheet">
                <div class="tl-sheet-head">
                    <h3>تأخیر / جلو انداختن</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div class="tl-field">
                        <label>انتخاب سریع (دقیقه)</label>
                        <div class="tl-chiprow">${chips}</div>
                    </div>

                    <div class="tl-field">
                        <label>مقدار دلخواه و اعمال فوری</label>
                        <div class="tl-chiprow">
                            <input id="tl-shift-custom" class="tl-numinput" type="number" min="1" max="720" step="5" value="${escapeHtml(ui.shift.customMins)}" data-act="shift-custom" />
                            <button type="button" class="tl-chipbtn is-on" data-act="exec-shift-custom" data-sign="1">عقب (+)</button>
                            <button type="button" class="tl-chipbtn" data-act="exec-shift-custom" data-sign="-1">جلو (−)</button>
                        </div>
                    </div>

                    <label class="tl-checkrow">
                        <input type="checkbox" data-act="shift-include-done" ${ui.shift.includeDone ? 'checked' : ''} />
                        <span>شامل بلاک‌های انجام‌شده نیز بشود</span>
                    </label>

                    <div class="tl-banner ${statusKind}">${statusMsg}</div>
                    <div class="tl-muted-note">همه بلاک‌های زمان‌دار واجد شرایط این روز (صرف‌نظر از ساعت فعلی) با حفظ مدت‌زمان در بازه 00:00 تا 24:00 جابه‌جا می‌شوند.</div>
                </div>
                <div class="tl-sheet-foot">
                    <button type="button" class="tl-btn" data-act="exec-shift">اعمال جابه‌جایی (${deltaLabel})</button>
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
                        <span><strong>${mins}</strong> دقیقه · ${pct}%</span>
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
                    <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:700; font-variant-numeric:tabular-nums;">
                        <span>انجام‌شده: <strong style="color:var(--tl-accent);">${done}</strong></span>
                        <span>باقی‌مانده: <strong style="color:var(--tl-warning);">${rest}</strong></span>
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
                <div class="tl-sheet-head">
                    <h3>اشتراک‌گذاری برنامه</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet">✕</button>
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
            <div style="display:flex; flex-direction:column; gap:6px;">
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

    /* ==================== باتم‌شیت افزودن/ویرایش + چرخ ساعت ==================== */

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
        const overlap = f.hasTime ? findOverlap(f.date, f.startMin, f.endMin, ui.sheetBlockId) : null;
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
            <button type="button" class="tl-chipbtn ${dur === m ? 'is-on' : ''}" data-act="form-dur" data-min="${m}">${fmtDurShort(m)}</button>
        `).join('');

        const notifyRowHtml = hasNotifyBridge() ? `
            <div class="tl-notify-row">
                <div>
                    <b>🔔 یادآور و نوتیف خودکار</b>
                    <span>بلاک‌های زمان‌دار خودکار با یادآور و تقویم گوشی همگام می‌شوند</span>
                </div>
                <button type="button" class="tl-chipbtn is-on" data-act="open-notify">تنظیم نوتیف</button>
            </div>
        ` : '';

        const quickEditActions = isEdit ? `
            <div class="tl-chiprow">
                ${f.hasTime ? `<button type="button" class="tl-chipbtn ltr" data-act="form-nudge" data-delta="-15">-15m</button>` : ''}
                ${f.hasTime ? `<button type="button" class="tl-chipbtn ltr" data-act="form-nudge" data-delta="15">+15m</button>` : ''}
                <button type="button" class="tl-chipbtn" data-act="send-single-timer" data-id="${ui.sheetBlockId}">⏱ ارسال به تایمر</button>
            </div>
        ` : '';

        return `
            <div class="tl-sheet">
                <div class="tl-sheet-head">
                    <h3>${isEdit ? 'ویرایش تایم‌بلاک' : 'تایم‌بلاک جدید'}</h3>
                    <button type="button" class="tl-iconbtn is-ghost" data-act="close-sheet">✕</button>
                </div>
                <div class="tl-sheet-body">
                    <div class="tl-field">
                        <label>عنوان</label>
                        <input id="tl-f-title" class="tl-input" type="text" value="${escapeHtml(f.title)}" placeholder="مثلاً حسابان — فصل 3" data-act="form-title" />
                    </div>

                    <label class="tl-checkrow">
                        <input type="checkbox" data-act="form-hastime" ${f.hasTime ? 'checked' : ''} />
                        <span>دارای ساعت مشخص</span>
                    </label>

                    ${f.hasTime ? `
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
                        <div id="tl-overlap-slot">${overlapHtml}</div>
                    ` : ''}

                    ${quickEditActions}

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

                    <div class="tl-checkrow-grid">
                        <label class="tl-checkrow"><input type="checkbox" data-act="form-done" ${f.done ? 'checked' : ''} /> انجام شد</label>
                        <label class="tl-checkrow"><input type="checkbox" data-act="form-domino" ${f.domino ? 'checked' : ''} /> ⭐ سنگ بزرگ</label>
                    </div>

                    ${notifyRowHtml}
                </div>
                <div class="tl-sheet-foot">
                    ${isEdit ? '<button type="button" class="tl-btn danger-ghost" data-act="delete-block">حذف</button>' : ''}
                    <button type="button" class="tl-btn" data-act="save-block">ذخیره</button>
                </div>
            </div>
        `;
    }

    /* ==================== چرخ ساعت: منطق ==================== */

    function syncWheelPositions(root, smooth) {
        if (!ui.form || !ui.form.hasTime) return;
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
            const col = root.querySelector(`[data-wheel-col="${key}"]`);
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

    function updateWheelSummary(root) {
        if (!ui.form || !ui.form.hasTime) return;
        const f = ui.form;
        const rangeEl = root.querySelector('#tl-wheel-range');
        if (rangeEl) rangeEl.textContent = `${minutesToHHMM(f.startMin)} – ${minutesToHHMM(f.endMin)}`;
        const durEl = root.querySelector('#tl-wheel-dur');
        if (durEl) durEl.textContent = fmtDurFa(Math.max(0, f.endMin - f.startMin));
        const slot = root.querySelector('#tl-overlap-slot');
        if (slot) {
            const overlap = findOverlap(f.date, f.startMin, f.endMin, ui.sheetBlockId);
            slot.innerHTML = overlap ? `
                <div class="tl-banner danger">
                    <span>تداخل با «${escapeHtml(overlap.title)}» (${minutesToHHMM(overlap.start)} – ${minutesToHHMM(overlap.end)})</span>
                    <button type="button" class="tl-chipbtn" data-act="fix-overlap" style="margin-inline-start:auto;">جدا کردن خودکار</button>
                </div>` : '';
        }
    }

    function bindWheelColumns(root) {
        root.querySelectorAll('.tl-wheel-col').forEach(col => {
            const key = col.getAttribute('data-wheel-col');
            const isHour = key.endsWith('-h');
            const kind = key.indexOf('start') === 0 ? 'start' : 'end';
            const count = isHour ? WHEEL_HOURS.length : WHEEL_MINUTES.length;

            const applyScroll = () => {
                const idx = Math.max(0, Math.min(count - 1, Math.round(col.scrollTop / WHEEL_ITEM_HEIGHT)));
                col.querySelectorAll('.tl-wheel-item').forEach((item, i) => item.classList.toggle('active', i === idx));
                const clamped = setFormWheelValue(kind, isHour, isHour ? WHEEL_HOURS[idx] : WHEEL_MINUTES[idx]);
                updateWheelSummary(root);
                if (clamped) syncWheelPositions(root, true);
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
                    updateWheelSummary(root);
                    if (clamped) syncWheelPositions(root, true);
                });
            });
        });
    }

    /* ==================== رندر کل (با حفظ دقیق اسکرول بدنه) ==================== */

    function render() {
        const root = getRootEl();
        getToastEl();

        if (!ui.open) {
            root.classList.remove('is-open');
            root.innerHTML = '';
            return;
        }
        root.classList.add('is-open');

        const prevBody = document.getElementById('tl-body');
        const prevScrollTop = prevBody ? prevBody.scrollTop : 0;
        const sameCtx = ui._lastView === ui.viewMode && ui._lastDate === ui.selectedDate;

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

        ui._lastView = ui.viewMode;
        ui._lastDate = ui.selectedDate;

        if (ui.sheet === 'edit' && ui.form && ui.form.hasTime) {
            syncWheelPositions(root, false);
            bindWheelColumns(root);
        }

        const newBody = document.getElementById('tl-body');
        if (ui.viewMode === 'hour' && ui.needsAutoScroll) {
            ui.needsAutoScroll = false;
            const day = root.querySelector('.tl-hr-day');
            if (day && newBody) {
                const dayRect = day.getBoundingClientRect();
                const bodyRect = newBody.getBoundingClientRect();
                const dayTop = dayRect.top - bodyRect.top + newBody.scrollTop;
                const rangeStart = Number(day.getAttribute('data-range-start')) || DEFAULT_START_MIN;
                const isToday = ui.selectedDate === getTehranTodayISO();
                const focusMin = isToday ? getTehranNowMinutes() : rangeStart + 120;
                const target = dayTop + ((focusMin - rangeStart) / 60 * HOUR_HEIGHT_PX) - 130;
                newBody.scrollTop = Math.max(0, target);
            }
        } else if (sameCtx && newBody) {
            newBody.scrollTop = prevScrollTop;
        }
    }

    /* ==================== کنش‌ها ==================== */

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
        render();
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
        render();
    }

    function closeTopLayer() {
        const notifyWrap = document.getElementById('tnf-sheet-wrap');
        if (notifyWrap && notifyWrap.classList.contains('open')) {
            try {
                if (window.TiloNotify && typeof window.TiloNotify.close === 'function') window.TiloNotify.close();
                else notifyWrap.classList.remove('open');
            } catch (_) {}
            return true;
        }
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
                ui.monthAnchor = ui.selectedDate;
                ui.openCardMenuId = null;
                ui.needsAutoScroll = ui.viewMode === 'hour';
                render();
                break;
            case 'pick-day':
                ui.selectedDate = day;
                ui.weekStartISO = getSaturdayOfWeekISO(day);
                ui.monthAnchor = day;
                ui.openCardMenuId = null;
                if (ui.viewMode === 'month') ui.viewMode = 'list';
                ui.needsAutoScroll = ui.viewMode === 'hour';
                render();
                break;
            case 'view-list': ui.viewMode = 'list'; ui.needsAutoScroll = false; render(); break;
            case 'view-hour': ui.viewMode = 'hour'; ui.needsAutoScroll = true; render(); break;
            case 'view-month': ui.viewMode = 'month'; ui.monthAnchor = ui.selectedDate; render(); break;
            case 'month-prev': {
                const bounds = getJalaliMonthBounds(ui.monthAnchor);
                if (bounds) ui.monthAnchor = addDaysISO(bounds.first, -1);
                render();
                break;
            }
            case 'month-next': {
                const bounds = getJalaliMonthBounds(ui.monthAnchor);
                if (bounds) ui.monthAnchor = addDaysISO(bounds.last, 1);
                render();
                break;
            }

            /* ---------- نوتیف و یادآور ---------- */
            case 'open-notify':
                openNotifyBridge();
                break;

            /* ---------- بلاک‌ها و اکشن‌های کارت ---------- */
            case 'add': openAddSheet(); break;
            case 'add-slot': openAddSheet(Number(el.getAttribute('data-min'))); break;
            case 'edit': openEditSheet(id); break;
            case 'toggle-done': toggleBlockDone(id); render(); break;
            case 'toggle-domino': toggleBlockDomino(id); render(); break;
            case 'toggle-all': toggleAllDayDone(ui.selectedDate); render(); break;
            case 'toggle-card-menu':
                ui.openCardMenuId = ui.openCardMenuId === id ? null : id;
                render();
                break;
            case 'toggle-note':
                ui.expandedNotes[id] = !ui.expandedNotes[id];
                render();
                break;
            case 'move-block': {
                const dir = Number(el.getAttribute('data-dir')) || 0;
                if (moveBlockOrder(id, dir)) render();
                break;
            }
            case 'nudge-block': {
                const delta = Number(el.getAttribute('data-delta')) || 0;
                if (nudgeBlockTime(id, delta)) render();
                break;
            }
            case 'send-single-timer':
                sendBlocksToStudyTimer([id]);
                break;
            case 'delete-card':
                deleteBlockToTrash(id);
                render();
                break;
            case 'delete-block':
                if (ui.sheetBlockId) {
                    deleteBlockToTrash(ui.sheetBlockId);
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
                if (tool === 'notify') {
                    render();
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
                render();
                break;
            }

            /* ---------- فرم ویرایش ---------- */
            case 'form-cat':
                if (ui.form) {
                    ui.form.category = el.getAttribute('data-cat');
                    render();
                }
                break;
            case 'form-color':
                if (ui.form) {
                    ui.form.color = normalizeHex6(el.getAttribute('data-color'));
                    render();
                }
                break;
            case 'form-dur': {
                if (!ui.form) break;
                const dur = Number(el.getAttribute('data-min')) || 60;
                ui.form.endMin = Math.min(1440, ui.form.startMin + dur);
                if (ui.form.endMin <= ui.form.startMin) ui.form.startMin = Math.max(0, ui.form.endMin - dur);
                render();
                break;
            }
            case 'form-nudge': {
                if (!ui.form || !ui.form.hasTime) break;
                const delta = Number(el.getAttribute('data-delta')) || 0;
                const dur = Math.max(5, ui.form.endMin - ui.form.startMin);
                const nextStart = Math.max(0, Math.min(1440 - dur, ui.form.startMin + delta));
                ui.form.startMin = nextStart;
                ui.form.endMin = nextStart + dur;
                render();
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
                    start: ui.form.hasTime ? ui.form.startMin : null,
                    end: ui.form.hasTime ? ui.form.endMin : null,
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

            /* ---------- تأخیر / جلو انداختن گروهی ---------- */
            case 'shift-chip': {
                const delta = Number(el.getAttribute('data-delta')) || 15;
                ui.shift.delta = delta;
                ui.shift.customMins = String(Math.abs(delta));
                render();
                break;
            }
            case 'exec-shift': {
                const shifted = applyBatchShift(ui.selectedDate, ui.shift.delta, ui.shift.includeDone);
                if (shifted > 0) ui.sheet = null;
                render();
                break;
            }
            case 'exec-shift-custom': {
                const sign = Number(el.getAttribute('data-sign')) || 1;
                const customEl = document.getElementById('tl-shift-custom');
                const rawVal = customEl ? customEl.value : ui.shift.customMins;
                const mins = Math.abs(parseInt(toEnDigits(rawVal), 10) || 0);
                if (!mins) { showToast('مقدار دقیقه معتبر وارد کنید'); break; }
                const clamped = Math.max(1, Math.min(720, mins));
                ui.shift.customMins = String(clamped);
                ui.shift.delta = sign * clamped;
                const shifted = applyBatchShift(ui.selectedDate, sign * clamped, ui.shift.includeDone);
                if (shifted > 0) ui.sheet = null;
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
            case 'share-theme':
                ui.shareTheme = el.getAttribute('data-theme');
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
        const clickActs = new Set([
            'close', 'go-today', 'pick-day', 'view-list', 'view-hour', 'view-month',
            'month-prev', 'month-next', 'open-notify',
            'add', 'add-slot', 'edit', 'toggle-done', 'toggle-domino', 'toggle-all',
            'toggle-card-menu', 'toggle-note', 'move-block', 'nudge-block', 'send-single-timer',
            'delete-card', 'delete-block', 'open-drawer', 'close-drawer', 'close-sheet', 'tool',
            'form-cat', 'form-color', 'form-dur', 'form-nudge', 'fix-overlap', 'save-block',
            'parse-paste', 'apply-paste', 'paste-all', 'exec-copy',
            'shift-chip', 'exec-shift', 'exec-shift-custom', 'send-timer', 'save-review',
            'carry-tomorrow', 'share-scope', 'share-theme', 'share-send', 'share-download',
            'share-copytext', 'restore-trash', 'restore-autobackup', 'export-json'
        ]);

        root.addEventListener('click', e => {
            const target = e.target.closest('[data-act]');
            if (!target || !root.contains(target)) return;
            const act = target.getAttribute('data-act');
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
            else if (act === 'shift-custom') {
                ui.shift.customMins = target.value;
            }
        });

        root.addEventListener('change', e => {
            const target = e.target.closest('[data-act]');
            if (!target) return;
            const act = target.getAttribute('data-act');
            switch (act) {
                case 'form-hastime':
                    if (ui.form) { ui.form.hasTime = target.checked; render(); }
                    break;
                case 'form-done': if (ui.form) ui.form.done = target.checked; break;
                case 'form-domino': if (ui.form) ui.form.domino = target.checked; break;
                case 'shift-include-done':
                    ui.shift.includeDone = target.checked;
                    render();
                    break;
                case 'paste-target': ui.paste.target = target.value; break;
                case 'paste-mode': ui.paste.apply = target.value; break;
                case 'paste-chk': {
                    const idx = Number(target.getAttribute('data-idx'));
                    if (ui.paste.preview && ui.paste.preview.blocks[idx]) {
                        ui.paste.preview.blocks[idx].selected = target.checked;
                        render();
                    }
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
            ui.monthAnchor = dateISO;
        }
        if (!ui.open) {
            lockPageScroll();
            ui.open = true;
            ui.needsAutoScroll = ui.viewMode === 'hour';
            ui._lastView = null;
            ui._lastDate = null;
            try { document.body.classList.add('tltb-planner-open'); } catch (_) {}
        }
        render();
    }

    function closePlanner() {
        if (!ui.open) {
            unlockPageScroll();
            return;
        }
        ui.open = false;
        ui.drawerOpen = false;
        ui.sheet = null;
        ui.sheetBlockId = null;
        ui.openCardMenuId = null;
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
