/**
 * tilo | ماژول تقویم و تایم‌بلاک زندگی (v53 — بازطراحی کامل با ۴ نمای روز، هفته، ماه و برنامه‌ها)
 * کلید اصلی (بدون تغییر): tilo_martell_planner
 * کلید بکاپ خودکار: tilo_martell_planner_ai_backup
 * کلید رنگ‌های سفارشی اخیر: tilo_martell_custom_colors (حداکثر ۱۲ رنگ)
 * منطقه زمانی: Asia/Tehran | شروع هفته: شنبه | رابط کاربری ۱۰۰٪ فارسی و RTL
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
    const MAX_CUSTOM_COLORS = 12;

    const HOUR_HEIGHT_PX = 64;
    const PX_PER_MIN = HOUR_HEIGHT_PX / 60;
    const WEEK_HOUR_HEIGHT_PX = 56;
    const WEEK_PX_PER_MIN = WEEK_HOUR_HEIGHT_PX / 60;
    const MIN_EVENT_HEIGHT_PX = 26;
    const DEFAULT_DAY_START_MIN = 5 * 60;  // 05:00
    const DEFAULT_DAY_END_MIN = 23 * 60;   // 23:00

    const WEEKDAYS_FA = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
    const WEEKDAYS_SHORT_FA = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
    const WEEKDAY_KEYS = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];
    const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);
    const BASE_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

    const QUICK_START_PRESETS = [
        { label: '06:00', h: 6, m: 0 },
        { label: '07:15', h: 7, m: 15 },
        { label: '15:30', h: 15, m: 30 },
        { label: '17:00', h: 17, m: 0 },
        { label: '21:00', h: 21, m: 0 }
    ];

    const COLOR_PRESETS = [
        '#2f855a',
        '#0f766e',
        '#2563eb',
        '#6366f1',
        '#d97706',
        '#dc2626',
        '#7c3aed',
        '#52606d'
    ];

    const CATEGORIES = {
        deep: {
            id: 'deep',
            label: 'کار عمیق و تخصصی',
            short: 'عمیق',
            studyRelevant: true,
            defaultColor: '#2f855a',
            palette: ['#2f855a', '#0f766e', '#2563eb', '#1e7e5a']
        },
        general: {
            id: 'general',
            label: 'نیمه‌عمیق و عمومی',
            short: 'عمومی',
            studyRelevant: true,
            defaultColor: '#2563eb',
            palette: ['#2563eb', '#6366f1', '#0284c7', '#4f46e5']
        },
        recovery: {
            id: 'recovery',
            label: 'استراحت و بازیابی',
            short: 'استراحت',
            studyRelevant: false,
            defaultColor: '#52606d',
            palette: ['#52606d']
        },
        growth: {
            id: 'growth',
            label: 'رشد فردی',
            short: 'رشد فردی',
            studyRelevant: true,
            defaultColor: '#d97706',
            palette: ['#d97706', '#ca8a04', '#ea580c']
        },
        health: {
            id: 'health',
            label: 'ورزش و سلامت',
            short: 'سلامت',
            studyRelevant: false,
            defaultColor: '#dc2626',
            palette: ['#dc2626', '#e11d48', '#be185d']
        }
    };

    const TOOLS_TABS = [
        { id: 'paste', label: 'پیست برنامه' },
        { id: 'delay', label: 'جابه‌جایی زمان' },
        { id: 'routine', label: 'کپی روز' },
        { id: 'energy', label: 'تعادل انرژی' },
        { id: 'review', label: 'بازبینی شب' },
        { id: 'backup', label: 'سطل و پشتیبان' }
    ];

    /* ==================== آیکن‌های SVG یکدست و مینیمال ==================== */

    const ICONS = {
        close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
        prev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
        next: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
        more: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
        plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
        chevDown: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
        check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
        calendar: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
        trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
        clock: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
    };

    /* ==================== ابزارهای رنگ، خوانایی، تاریخ شمسی و زمان تهران ==================== */

    function hexToRgb(hex) {
        const clean = String(hex || '#2f855a').replace('#', '').trim();
        let r = 47, g = 133, b = 90;
        if (clean.length === 3) {
            r = parseInt(clean[0] + clean[0], 16);
            g = parseInt(clean[1] + clean[1], 16);
            b = parseInt(clean[2] + clean[2], 16);
        } else if (clean.length >= 6) {
            r = parseInt(clean.slice(0, 2), 16);
            g = parseInt(clean.slice(2, 4), 16);
            b = parseInt(clean.slice(4, 6), 16);
        }
        if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return { r: 47, g: 133, b: 90 };
        return { r, g, b };
    }

    function hexToRgba(hex, alpha = 0.2) {
        const { r, g, b } = hexToRgb(hex);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function isValidHex(color) {
        return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(String(color || '').trim());
    }

    function normalizeHex6(color) {
        const c = String(color || '').trim();
        if (/^#[0-9a-fA-F]{6}$/.test(c)) return c.toLowerCase();
        if (/^#[0-9a-fA-F]{3}$/.test(c)) {
            return `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`.toLowerCase();
        }
        return '#2f855a';
    }

    function isDayTheme() {
        return Boolean(document.body && document.body.classList.contains('tilo-theme-day'));
    }

    function getContrastTextForSolid(hex) {
        const { r, g, b } = hexToRgb(normalizeHex6(hex));
        const toLin = v => {
            const c = v / 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        };
        const lum = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
        return lum > 0.42 ? '#111613' : '#ffffff';
    }

    function getEventCardColors(hex) {
        const safe = normalizeHex6(hex);
        const { r, g, b } = hexToRgb(safe);
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        if (isDayTheme()) {
            return {
                bg: hexToRgba(safe, lum > 0.72 ? 0.28 : 0.13),
                stripe: safe,
                text: '#16201a',
                subText: '#495b50'
            };
        }
        return {
            bg: hexToRgba(safe, lum < 0.25 ? 0.30 : 0.18),
            stripe: safe,
            text: '#ebf1ed',
            subText: '#a8b8af'
        };
    }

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

    function getPersianCalendarParts(iso) {
        try {
            const parts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
                timeZone: 'Asia/Tehran',
                year: 'numeric',
                month: 'numeric',
                day: 'numeric'
            }).formatToParts(parseISOToUTCNoon(iso));
            const get = type => Number(toEnDigits(parts.find(p => p.type === type)?.value || 0));
            return { year: get('year'), month: get('month'), day: get('day') };
        } catch (_) {
            const dt = parseISOToUTCNoon(iso);
            return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1, day: dt.getUTCDate() };
        }
    }

    function getPersianMonthStartISO(iso) {
        let cursor = iso;
        for (let i = 0; i < 32; i++) {
            if (getPersianCalendarParts(cursor).day === 1) return cursor;
            cursor = addDaysISO(cursor, -1);
        }
        return iso;
    }

    function shiftPersianMonthISO(iso, deltaMonths) {
        let cursor = getPersianMonthStartISO(iso);
        const targetDay = getPersianCalendarParts(iso).day;
        const steps = Math.abs(deltaMonths);
        const dir = deltaMonths >= 0 ? 1 : -1;
        for (let i = 0; i < steps; i++) {
            const probe = addDaysISO(cursor, dir > 0 ? 32 : -1);
            cursor = getPersianMonthStartISO(probe);
        }
        const newMonthParts = getPersianCalendarParts(cursor);
        let candidate = addDaysISO(cursor, Math.max(0, targetDay - 1));
        for (let i = 0; i < 3; i++) {
            const p = getPersianCalendarParts(candidate);
            if (p.year === newMonthParts.year && p.month === newMonthParts.month) return candidate;
            candidate = addDaysISO(candidate, -1);
        }
        return cursor;
    }

    function getPersianDateInfo(iso) {
        try {
            const dt = parseISOToUTCNoon(iso);
            const weekday = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
                timeZone: 'Asia/Tehran',
                weekday: 'long'
            }).format(dt);
            const dayNumFa = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
                timeZone: 'Asia/Tehran',
                day: 'numeric'
            }).format(dt);
            const monthName = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
                timeZone: 'Asia/Tehran',
                month: 'long'
            }).format(dt);
            const yearFa = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
                timeZone: 'Asia/Tehran',
                year: 'numeric'
            }).format(dt);
            return {
                weekday,
                dayNum: dayNumFa,
                monthName,
                yearFa,
                monthYear: `${monthName} ${yearFa}`,
                shortDate: `${dayNumFa} ${monthName}`,
                fullDate: `${dayNumFa} ${monthName} ${yearFa}`
            };
        } catch (_) {
            return { weekday: 'روز', dayNum: '', monthName: '', yearFa: '', monthYear: iso, shortDate: iso, fullDate: iso };
        }
    }

    function minutesToHHMM(mins) {
        if (mins === null || mins === undefined || Number.isNaN(Number(mins))) return '';
        const clamped = Math.max(0, Math.min(1440, Math.round(Number(mins))));
        return `${pad2(Math.floor(clamped / 60))}:${pad2(clamped % 60)}`;
    }

    function minutesToTimeParts(mins) {
        const clamped = Math.max(0, Math.min(1439, Math.round(Number(mins) || 0)));
        return { h: Math.floor(clamped / 60), m: clamped % 60 };
    }

    function parseTextTimeToMinutes(input) {
        const raw = toEnDigits(String(input || '')).trim().replace(/[٫.,،]/g, ':');
        if (!raw) return null;
        let h = null;
        let m = 0;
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
        if (m === 0) return '۰ دقیقه';
        const h = Math.floor(m / 60);
        const rem = m % 60;
        if (h > 0 && rem > 0) return `${toFaDigits(h)} ساعت و ${toFaDigits(rem)} دقیقه`;
        if (h > 0) return `${toFaDigits(h)} ساعت`;
        return `${toFaDigits(rem)} دقیقه`;
    }

    function formatCompactDurationFa(mins) {
        const m = Math.max(0, Math.round(Number(mins) || 0));
        if (m <= 0) return '';
        const h = Math.floor(m / 60);
        const rem = m % 60;
        if (h > 0 && rem > 0) return `${toFaDigits(h)}س ${toFaDigits(rem)}د`;
        if (h > 0) return `${toFaDigits(h)} ساعت`;
        return `${toFaDigits(m)} دقیقه`;
    }

    function generateId(prefix = 'blk') {
        return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    }

    function isBlockDomino(b) {
        return Boolean(b && (b.domino || b.isDomino));
    }

    /* ==================== قفل استاندارد اسکرول صفحه اصلی (بدون پرش) ==================== */

    const bodyScrollLock = { locked: false, windowY: 0, mainTop: 0, prev: null };

    function lockBackgroundScroll() {
        if (bodyScrollLock.locked) return;
        bodyScrollLock.locked = true;
        bodyScrollLock.windowY = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
        const mainEl = document.querySelector('main');
        bodyScrollLock.mainTop = mainEl ? mainEl.scrollTop : 0;

        const bs = document.body.style;
        bodyScrollLock.prev = {
            position: bs.position,
            top: bs.top,
            left: bs.left,
            right: bs.right,
            width: bs.width,
            overflow: bs.overflow
        };
        bs.position = 'fixed';
        bs.top = `-${bodyScrollLock.windowY}px`;
        bs.left = '0';
        bs.right = '0';
        bs.width = '100%';
        bs.overflow = 'hidden';
    }

    function unlockBackgroundScroll() {
        if (!bodyScrollLock.locked) return;
        bodyScrollLock.locked = false;

        const bs = document.body.style;
        const prev = bodyScrollLock.prev || {};
        bs.position = prev.position || '';
        bs.top = prev.top || '';
        bs.left = prev.left || '';
        bs.right = prev.right || '';
        bs.width = prev.width || '';
        bs.overflow = prev.overflow || '';

        const y = bodyScrollLock.windowY;
        try {
            window.scrollTo({ top: y, left: 0, behavior: 'instant' });
        } catch (_) {
            window.scrollTo(0, y);
        }
        const mainEl = document.querySelector('main');
        if (mainEl) mainEl.scrollTop = bodyScrollLock.mainTop;
    }

    /* ==================== مدیریت رنگ‌های سفارشی و ذخیره‌سازی ==================== */

    function loadCustomColors() {
        try {
            const raw = localStorage.getItem(CUSTOM_COLORS_KEY);
            if (!raw) return [];
            const arr = JSON.parse(raw);
            if (!Array.isArray(arr)) return [];
            const presetsLower = new Set(COLOR_PRESETS.map(c => c.toLowerCase()));
            const unique = [];
            arr.forEach(c => {
                if (!isValidHex(c)) return;
                const norm = normalizeHex6(c);
                if (!presetsLower.has(norm) && !unique.includes(norm)) unique.push(norm);
            });
            return unique.slice(0, MAX_CUSTOM_COLORS);
        } catch (_) {
            return [];
        }
    }

    function rememberCustomColor(hex) {
        if (!isValidHex(hex)) return;
        const norm = normalizeHex6(hex);
        if (COLOR_PRESETS.map(c => c.toLowerCase()).includes(norm)) return;
        const next = [norm, ...uiState.customColors.filter(c => c !== norm)].slice(0, MAX_CUSTOM_COLORS);
        uiState.customColors = next;
        try {
            localStorage.setItem(CUSTOM_COLORS_KEY, JSON.stringify(next));
        } catch (_) {}
    }

    function normalizeBlock(raw, index = 0) {
        const catKey = CATEGORIES[raw?.category] ? raw.category : 'deep';
        const catObj = CATEGORIES[catKey];
        let start = raw?.start !== null && raw?.start !== undefined && raw?.start !== '' ? Number(raw.start) : null;
        let end = raw?.end !== null && raw?.end !== undefined && raw?.end !== '' ? Number(raw.end) : null;

        if (start !== null && (Number.isNaN(start) || start < 0 || start > 1440)) start = null;
        if (end !== null && (Number.isNaN(end) || end < 0 || end > 1440)) end = null;
        if (start !== null && end !== null && end <= start) end = Math.min(1440, start + 30);
        if (start === null || end === null) {
            start = null;
            end = null;
        }

        const color = isValidHex(raw?.color)
            ? normalizeHex6(raw.color)
            : catObj.palette[index % catObj.palette.length];
        const domFlag = Boolean(raw?.domino || raw?.isDomino);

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
            domino: domFlag,
            isDomino: domFlag
        };
    }

    function enforceSingleDominoPerDay(blocks, preferredDominoId = null) {
        const seenDates = new Set();
        if (preferredDominoId) {
            const target = blocks.find(b => b.id === preferredDominoId && isBlockDomino(b));
            if (target) {
                seenDates.add(target.date);
                blocks.forEach(b => {
                    if (b.date === target.date && b.id !== target.id) {
                        b.domino = false;
                        b.isDomino = false;
                    }
                });
            }
        }
        blocks.forEach(b => {
            if (!isBlockDomino(b)) return;
            if (seenDates.has(b.date)) {
                b.domino = false;
                b.isDomino = false;
            } else {
                b.domino = true;
                b.isDomino = true;
                seenDates.add(b.date);
            }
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
        const trash = Array.isArray(parsed.trash)
            ? parsed.trash.map((b, i) => normalizeBlock(b, i))
            : [];
        const finalized = parsed.finalized && typeof parsed.finalized === 'object' && !Array.isArray(parsed.finalized)
            ? parsed.finalized
            : {};

        return {
            version: SCHEMA_VERSION,
            updatedAt: Number(parsed.updatedAt) || Date.now(),
            blocks,
            trash,
            finalized
        };
    }

    function loadStore() {
        try {
            return normalizeStore(localStorage.getItem(STORAGE_KEY));
        } catch (_) {
            return normalizeStore(null);
        }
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
            showToast('خطا در ذخیره حافظه مرورگر');
            return store;
        }
    }

    function saveNightReviewToNotes(dateISO, noteText, doneCount, totalCount) {
        const info = getPersianDateInfo(dateISO);
        const title = `بازبینی شب — ${info.weekday} ${info.shortDate}`;
        const cleanText = String(noteText || '').trim();
        const body = cleanText || `جمع‌بندی روز: ${toFaDigits(doneCount)} از ${toFaDigits(totalCount)} برنامه انجام شد.`;
        const noteId = `night_review_${dateISO}`;
        const nowTs = Date.now();

        const notePayload = {
            id: noteId,
            source: 'tilo_martell_review',
            date: dateISO,
            dateStr: info.fullDate,
            title,
            text: body,
            content: body,
            note: body,
            updatedAt: nowTs,
            createdAt: nowTs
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
            const existingIdx = notesArr.findIndex(n => n && (n.id === noteId || n.title === title));
            if (existingIdx !== -1) {
                notesArr[existingIdx] = {
                    ...notesArr[existingIdx],
                    ...notePayload,
                    createdAt: notesArr[existingIdx].createdAt || nowTs
                };
            } else {
                notesArr.unshift(notePayload);
            }
            const serialized = JSON.stringify(notesArr);
            localStorage.setItem(TILO_NOTES_KEY, serialized);

            if (window.TiloPlus && window.TiloPlus.vueState && Array.isArray(window.TiloPlus.vueState.notes)) {
                const vIdx = window.TiloPlus.vueState.notes.findIndex(n => n && (n.id === noteId || n.title === title));
                if (vIdx !== -1) window.TiloPlus.vueState.notes[vIdx] = notesArr[existingIdx !== -1 ? existingIdx : 0];
                else window.TiloPlus.vueState.notes.unshift(notePayload);
            }

            window.dispatchEvent(new CustomEvent('tilo:notes-updated', { detail: notePayload }));
            window.dispatchEvent(new StorageEvent('storage', { key: TILO_NOTES_KEY, newValue: serialized }));
        } catch (_) {}
    }

    /* ==================== وضعیت تقویم (State) ==================== */

    const uiState = {
        isOpen: false,
        store: loadStore(),
        customColors: loadCustomColors(),
        selectedDate: getTehranTodayISO(),
        weekStartISO: getSaturdayOfWeekISO(getTehranTodayISO()),
        viewMode: 'day', // 'day' | 'week' | 'month' | 'agenda'
        needsAutoScroll: true,
        datePickerOpen: false,
        datePickerMonthISO: getPersianMonthStartISO(getTehranTodayISO()),
        datePickerTarget: 'nav', // 'nav' | 'form'
        sheetOpen: false,
        toolsOpen: false,
        activeTool: 'paste',
        editingBlockId: null,
        submitting: false,
        form: {
            date: getTehranTodayISO(),
            title: '',
            note: '',
            category: 'deep',
            color: '#2f855a',
            hasTime: true,
            startH: 16,
            startM: 0,
            endH: 17,
            endM: 0,
            done: false,
            domino: false
        },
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
        }, 2600);
    }

    /* ==================== پارسر آفلاین پیست برنامه ==================== */

    function inferCategoryFromText(text) {
        const t = String(text || '').toLowerCase();
        if (/استراحت|ریکاوری|ناهار|شام|صبحانه|خواب|چرت|میان.?وعده|نفس/.test(t)) return 'recovery';
        if (/ورزش|سلامت|باشگاه|دویدن|پیاده.?روی|تمرین بدنی|یوگا|کشش/.test(t)) return 'health';
        if (/رشد فردی|کتاب|پادکست|زبان|مهارت|طراحی|برنامه.?نویسی|مدیتیشن|ژورنال|بازبینی/.test(t)) return 'growth';
        if (/عمومی|نیمه.?عمیق|مدرسه|فارسی|ادبیات|عربی|دینی|دین و زندگی|زبان انگلیسی|هویت|مرور|خلاصه/.test(t)) return 'general';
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

        let detectedTarget = null;
        let detectedApplyMode = null;
        let startIdx = 0;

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

            let start = null;
            let end = null;
            const warnings = [];

            const timeRangeMatch = line.match(/(\d{1,2}(?::\d{1,2})?)\s*(?:تا|الی|-|–|—|to)\s*(\d{1,2}(?::\d{1,2})?)/i);
            if (timeRangeMatch) {
                const parsedStart = parseTextTimeToMinutes(timeRangeMatch[1]);
                const parsedEnd = parseTextTimeToMinutes(timeRangeMatch[2]);
                if (parsedStart === null || parsedEnd === null) {
                    warnings.push(`ساعت نامعتبر (${timeRangeMatch[0]})`);
                } else if (parsedEnd <= parsedStart) {
                    start = parsedStart;
                    end = parsedEnd;
                    warnings.push('ساعت پایان از شروع کوچک‌تر یا مساوی است');
                } else {
                    start = parsedStart;
                    end = parsedEnd;
                }
                line = line.replace(timeRangeMatch[0], '').replace(/^\s*\|\s*/, '').trim();
            } else if (/:/.test(line.split('|')[0] || '') && !/^(?:عنوان|کار|مبحث|دسته|توضیح|title|category|note)\s*:/i.test(line.split('|')[0].trim())) {
                warnings.push('فرمت بازه ساعت نامعتبر است');
            }

            const segments = line.split('|').map(s => s.trim()).filter(Boolean);
            let title = '';
            let rawCat = '';
            let note = '';
            let isDomino = false;

            segments.forEach(seg => {
                if (/^(?:سنگ بزرگ|domino|⭐)+$/i.test(seg)) { isDomino = true; return; }
                if (/سنگ بزرگ|domino|⭐/i.test(seg)) isDomino = true;
                if (/^(?:عنوان|کار|مبحث|title)\s*:/i.test(seg)) {
                    title = seg.replace(/^(?:عنوان|کار|مبحث|title)\s*:/i, '').trim();
                } else if (/^(?:دسته|دسته‌بندی|نوع|category)\s*:/i.test(seg)) {
                    rawCat = seg.replace(/^(?:دسته|دسته‌بندی|نوع|category)\s*:/i, '').trim();
                } else if (/^(?:توضیح|توضیحات|یادداشت|نکته|note)\s*:/i.test(seg)) {
                    note = seg.replace(/^(?:توضیح|توضیحات|یادداشت|نکته|note)\s*:/i, '').trim();
                } else if (!title) {
                    title = seg;
                } else if (!note) {
                    note = seg;
                }
            });

            title = title.replace(/⭐/g, '').trim();
            if (!title) warnings.push('عنوان برنامه خالی است');

            const category = parseCategoryLabel(rawCat, `${title} ${note}`);
            const catObj = CATEGORIES[category];
            const color = category === 'recovery'
                ? catObj.defaultColor
                : catObj.palette[catCounters[category] % catObj.palette.length];
            catCounters[category]++;

            parsedBlocks.push({
                id: generateId('blk'),
                title,
                note,
                category,
                color,
                start,
                end,
                done: false,
                domino: isDomino,
                isDomino: isDomino,
                selected: true,
                warnings,
                hasError: warnings.length > 0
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
        if (includeSelectedOption) {
            html += `<option value="selected" ${selectedMode === 'selected' ? 'selected' : ''}>روز فعلی (${selInfo.weekday} ${selInfo.shortDate})</option>`;
        }
        html += `<option value="today" ${selectedMode === 'today' ? 'selected' : ''}>امروز (${todayInfo.weekday} ${todayInfo.shortDate})</option>`;
        html += `<option value="tomorrow" ${selectedMode === 'tomorrow' ? 'selected' : ''}>فردا (${tomInfo.weekday} ${tomInfo.shortDate})</option>`;

        WEEKDAY_KEYS.forEach((key, idx) => {
            const iso = addDaysISO(uiState.weekStartISO, idx);
            const info = getPersianDateInfo(iso);
            html += `<option value="${key}" ${selectedMode === key ? 'selected' : ''}>${WEEKDAYS_FA[idx]} (${info.shortDate})</option>`;
        });
        return html;
    }

    /* ==================== عملیات اصلی روی برنامه‌ها و محاسبه هم‌پوشانی ==================== */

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

    function computeOverlapLayout(timed) {
        if (!timed.length) return [];
        const sorted = timed
            .slice()
            .sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));

        const result = [];
        let cluster = [];
        let clusterEnd = -1;

        const flushCluster = () => {
            if (!cluster.length) return;
            const colEnds = [];
            const placed = cluster.map(b => {
                let col = colEnds.findIndex(endT => endT <= b.start);
                if (col === -1) {
                    col = colEnds.length;
                    colEnds.push(b.end);
                } else {
                    colEnds[col] = b.end;
                }
                return { b, col, cols: 1 };
            });
            const totalCols = Math.max(1, colEnds.length);
            placed.forEach(p => {
                p.cols = totalCols;
                result.push(p);
            });
            cluster = [];
            clusterEnd = -1;
        };

        sorted.forEach(b => {
            if (!cluster.length || b.start < clusterEnd) {
                cluster.push(b);
                clusterEnd = Math.max(clusterEnd, b.end);
            } else {
                flushCluster();
                cluster.push(b);
                clusterEnd = b.end;
            }
        });
        flushCluster();
        return result;
    }

    function upsertBlock(blockData) {
        const existing = blockData.id ? uiState.store.blocks.find(b => b.id === blockData.id) : null;
        const isEdit = Boolean(existing);
        const domVal = Boolean(blockData.domino || blockData.isDomino);
        const normalized = normalizeBlock({
            ...(existing || {}),
            ...blockData,
            domino: domVal,
            isDomino: domVal,
            id: isEdit ? blockData.id : generateId('blk')
        });

        rememberCustomColor(normalized.color);

        let nextBlocks = [...uiState.store.blocks];
        if (isEdit) nextBlocks = nextBlocks.map(b => (b.id === normalized.id ? normalized : b));
        else nextBlocks.push(normalized);

        if (isBlockDomino(normalized)) nextBlocks = enforceSingleDominoPerDay(nextBlocks, normalized.id);

        uiState.store.blocks = nextBlocks;
        uiState.store = saveStore(uiState.store, { backup: false });
        showToast(isEdit ? 'تغییرات ذخیره شد' : 'برنامه اضافه شد');
    }

    function toggleBlockDomino(blockId) {
        const target = uiState.store.blocks.find(b => b.id === blockId);
        if (!target) return false;
        const willBeDomino = !isBlockDomino(target);
        uiState.store.blocks.forEach(b => {
            if (b.date === target.date) {
                const flag = willBeDomino ? (b.id === target.id) : false;
                b.domino = flag;
                b.isDomino = flag;
            }
        });
        uiState.store = saveStore(uiState.store);
        showToast(willBeDomino ? `«${target.title}» سنگ بزرگ روز شد` : 'سنگ بزرگ برداشته شد');
        return willBeDomino;
    }

    function toggleBlockDone(blockId) {
        const blk = uiState.store.blocks.find(b => b.id === blockId);
        if (!blk) return;
        blk.done = !blk.done;
        uiState.store = saveStore(uiState.store);
        if (blk.done) {
            try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {}
            showToast(isBlockDomino(blk) ? 'سنگ بزرگ امروز انجام شد' : 'انجام شد');
        }
    }

    function deleteBlockToTrash(blockId) {
        const idx = uiState.store.blocks.findIndex(b => b.id === blockId);
        if (idx === -1) return;
        const [removed] = uiState.store.blocks.splice(idx, 1);
        uiState.store.trash.unshift(removed);
        uiState.store.trash = uiState.store.trash.slice(0, 40);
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
        showToast('برنامه بازگردانی شد');
    }

    function moveBlockOrder(blockId, direction) {
        const blk = uiState.store.blocks.find(b => b.id === blockId);
        if (!blk) return false;
        const dayBlocks = getBlocksForDate(blk.date);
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
            const durFirst = first.end - first.start;
            const durSecond = second.end - second.start;

            second.start = baseStart;
            second.end = Math.min(1440, baseStart + durSecond);
            first.start = Math.min(1440 - durFirst, second.end + gap);
            first.end = Math.min(1440, first.start + durFirst);
        }

        const storeIdxA = uiState.store.blocks.findIndex(b => b.id === curr.id);
        const storeIdxB = uiState.store.blocks.findIndex(b => b.id === adj.id);
        if (storeIdxA !== -1 && storeIdxB !== -1) {
            const temp = uiState.store.blocks[storeIdxA];
            uiState.store.blocks[storeIdxA] = uiState.store.blocks[storeIdxB];
            uiState.store.blocks[storeIdxB] = temp;
        }

        uiState.store = saveStore(uiState.store);
        showToast(direction < 0 ? 'به بالا منتقل شد' : 'به پایین منتقل شد');
        return true;
    }

    function applyBatchShift(dateISO, deltaMins) {
        const delta = Number(deltaMins) || 0;
        if (delta === 0) { showToast('مقدار دقیقه را وارد کنید'); return 0; }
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
            const absMin = toFaDigits(Math.abs(delta));
            showToast(delta > 0 ? `${toFaDigits(shiftedCount)} برنامه ${absMin} دقیقه عقب افتاد` : `${toFaDigits(shiftedCount)} برنامه ${absMin} دقیقه جلو افتاد`);
        } else {
            showToast('برنامه زمان‌دار انجام‌نشده‌ای برای جابه‌جایی نیست');
        }
        return shiftedCount;
    }

    function sendBlocksToStudyTimer(blockIds) {
        const selected = uiState.store.blocks.filter(b => blockIds.includes(b.id));
        if (!selected.length) { showToast('حداقل یک برنامه انتخاب کنید'); return false; }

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
            const dur = (b.start !== null && b.end !== null && b.end > b.start)
                ? Math.max(15, Math.round(b.end - b.start))
                : 60;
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
                    topic: b.title, description: b.note || 'ارسال‌شده از تقویم زندگی',
                    type: isNonStudy ? 'کار شخصی / غیردرسی' : (b.category === 'deep' ? 'تست و مطالعه تخصصی' : 'مطالعه و مرور'),
                    category: b.category, plannedTime: dur, realTime: 0, status: 'pending',
                    tests: { correct: 0, wrong: 0, unanswered: 0, total: 0 }
                }
            };
        });

        payloads.forEach(item => {
            try { window.dispatchEvent(new CustomEvent('tilo:queue-part', { detail: item.eventDetail })); } catch (_) {}
        });
        try {
            window.dispatchEvent(new CustomEvent('tilo:send-to-timer', { detail: { blocks: payloads.map(p => p.eventDetail) } }));
        } catch (_) {}

        let queueUpdated = false;
        const afterBridgeList = readPartsList();
        if (afterBridgeList.length > beforeCount) {
            queueUpdated = true;
        } else {
            try {
                const newParts = payloads.map(p => p.storagePart);
                const serialized = JSON.stringify([...newParts, ...afterBridgeList]);
                localStorage.setItem(TILO_PARTS_KEY, serialized);
                if (window.TiloPlus && window.TiloPlus.vueState && Array.isArray(window.TiloPlus.vueState.parts)) {
                    window.TiloPlus.vueState.parts.unshift(...newParts);
                }
                if (window.TiloPlus && typeof window.TiloPlus.reloadParts === 'function') {
                    window.TiloPlus.reloadParts();
                }
                try { window.dispatchEvent(new StorageEvent('storage', { key: TILO_PARTS_KEY, newValue: serialized })); } catch (_) {}
                if (readPartsList().length > beforeCount) queueUpdated = true;
            } catch (err) {
                console.warn('tilo-martell: failed writing sp_pro_parts', err);
            }
        }

        if (queueUpdated) {
            uiState.selectedForTimer = {};
            showToast(`${toFaDigits(selected.length)} برنامه به صف تایمر اضافه شد`);
            return true;
        }
        showToast('خطا در ارسال به صف تایمر؛ دوباره تلاش کنید');
        return false;
    }

    function navigatePeriod(delta) {
        if (uiState.viewMode === 'month') {
            uiState.selectedDate = shiftPersianMonthISO(uiState.selectedDate, delta);
        } else if (uiState.viewMode === 'week') {
            uiState.selectedDate = addDaysISO(uiState.selectedDate, delta * 7);
        } else if (uiState.viewMode === 'agenda') {
            uiState.selectedDate = addDaysISO(uiState.selectedDate, delta * 14);
        } else {
            uiState.selectedDate = addDaysISO(uiState.selectedDate, delta);
        }
        uiState.weekStartISO = getSaturdayOfWeekISO(uiState.selectedDate);
        uiState.needsAutoScroll = true;
    }

    /* ==================== استایل‌های CSS (سیستم طراحی یکپارچه Tilo + الهام Google Calendar) ==================== */

    function injectStyles() {
        if (document.getElementById('tltb-styles')) return;
        const style = document.createElement('style');
        style.id = 'tltb-styles';
        style.textContent = `
            html body > #tltb-floating-launcher {
                position: fixed !important; right: 16px;
                bottom: calc(88px + env(safe-area-inset-bottom, 0px));
                z-index: 99980; display: inline-flex;
            }
            @media (min-width: 768px) {
                html body > #tltb-floating-launcher { bottom: 22px; right: 22px; }
            }
            #tltb-launcher-btn {
                display: inline-flex; align-items: center; gap: 7px; min-height: 46px;
                background: #2b5a46; color: #fff; border: 1px solid rgba(255,255,255,.14);
                border-radius: 14px; padding: 8px 14px; font-family: Vazirmatn, Tahoma, sans-serif;
                font-size: 13px; font-weight: 700; cursor: pointer;
                box-shadow: 0 4px 14px rgba(0,0,0,.26); direction: rtl; touch-action: manipulation;
            }
            #tltb-launcher-btn:active { transform: scale(.97); }

            /* پنجره اصلی تقویم */
            html body > #tltb-overlay {
                --c-bg: #121514;
                --c-surface: #181c1a;
                --c-inset: #202623;
                --c-border: rgba(255,255,255,.08);
                --c-border-strong: rgba(255,255,255,.16);
                --c-grid: rgba(255,255,255,.085);
                --c-grid-half: rgba(255,255,255,.04);
                --c-accent: #82cca3;
                --c-accent-solid: #2d6a4f;
                --c-accent-soft: rgba(45,106,79,.24);
                --c-text: #eaf0ec;
                --c-muted: #93a39a;
                --c-now: #f28b82;
                --c-danger: #f28b82;
                --c-danger-soft: rgba(242,139,130,.14);
                --c-warn: #f6c453;
                --c-warn-soft: rgba(246,196,83,.14);
                --c-ease: cubic-bezier(.2,0,0,1);

                position: fixed !important; inset: 0 !important; z-index: 2147483000 !important;
                background: var(--c-bg); color: var(--c-text);
                font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                direction: rtl; display: none !important; flex-direction: column;
                overflow: hidden; overscroll-behavior: contain;
            }
            html body > #tltb-overlay.open { display: flex !important; animation: tltbFade 180ms var(--c-ease) both; }
            body.tilo-theme-day #tltb-overlay {
                --c-bg: #ffffff;
                --c-surface: #f7f9f8;
                --c-inset: #edf1ef;
                --c-border: #dce2de;
                --c-border-strong: #b9c5be;
                --c-grid: #e4e9e6;
                --c-grid-half: #f1f4f2;
                --c-accent: #226045;
                --c-accent-solid: #226045;
                --c-accent-soft: #e3f1ea;
                --c-text: #16211b;
                --c-muted: #58695f;
                --c-now: #e0463c;
                --c-danger: #c53030;
                --c-danger-soft: #fdecec;
                --c-warn: #9c6500;
                --c-warn-soft: #fef6e0;
            }
            #tltb-overlay *, #tltb-overlay *::before, #tltb-overlay *::after { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
            #tltb-overlay button, #tltb-overlay input, #tltb-overlay select, #tltb-overlay textarea { font-family: inherit; }
            .tltb-num { font-variant-numeric: tabular-nums; direction: ltr; unicode-bidi: isolate; }
            @keyframes tltbFade { from { opacity: 0; } to { opacity: 1; } }
            @keyframes tltbRise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }

            /* نوار بالایی تقویم */
            .tltb-topbar {
                background: var(--c-surface); border-bottom: 1px solid var(--c-border);
                padding: calc(10px + env(safe-area-inset-top, 0px)) 12px 8px;
                display: flex; flex-direction: column; gap: 8px; flex-shrink: 0;
            }
            .tltb-top-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 40px; }
            .tltb-title-trigger {
                display: inline-flex; align-items: center; gap: 6px; min-height: 40px;
                padding: 4px 8px; margin-right: -8px; border: none; border-radius: 10px;
                background: transparent; color: var(--c-text); font-size: 16.5px; font-weight: 800;
                cursor: pointer; min-width: 0; touch-action: manipulation;
            }
            .tltb-title-trigger:active { background: var(--c-inset); }
            .tltb-title-trigger span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            .tltb-top-actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }

            .tltb-icon-btn {
                width: 38px; height: 38px; border-radius: 10px; border: 1px solid transparent;
                background: transparent; color: var(--c-text); display: inline-flex;
                align-items: center; justify-content: center; cursor: pointer; touch-action: manipulation;
            }
            .tltb-icon-btn:active { background: var(--c-inset); }
            .tltb-icon-btn.bordered { border-color: var(--c-border-strong); background: var(--c-inset); }

            .tltb-btn {
                display: inline-flex; align-items: center; justify-content: center; gap: 6px;
                min-height: 42px; padding: 0 14px; border-radius: 10px;
                border: 1px solid var(--c-border-strong); background: var(--c-inset);
                color: var(--c-text); font-size: 13px; font-weight: 700; cursor: pointer;
                white-space: nowrap; touch-action: manipulation;
                transition: transform 140ms var(--c-ease), background-color 140ms;
            }
            .tltb-btn:active:not(:disabled) { transform: scale(.97); }
            .tltb-btn:disabled { opacity: .42; cursor: not-allowed; }
            .tltb-btn.is-primary { background: var(--c-accent-solid); border-color: var(--c-accent-solid); color: #fff; }
            .tltb-btn.is-active { background: var(--c-accent-soft); border-color: var(--c-accent); color: var(--c-accent); }
            .tltb-btn.is-ghost { background: transparent; border-color: var(--c-border-strong); color: var(--c-muted); }
            .tltb-btn.is-danger { background: var(--c-danger-soft); border-color: var(--c-danger); color: var(--c-danger); }
            .tltb-btn.is-sm { min-height: 36px; padding: 0 11px; font-size: 12px; border-radius: 9px; }

            /* نوار ناوبری بازه + سوییچ ۴ نما */
            .tltb-controls-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
            .tltb-nav-arrows { display: inline-flex; align-items: center; gap: 4px; }
            .tltb-view-tabs {
                display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
                gap: 2px; padding: 3px; border-radius: 11px;
                background: var(--c-inset); border: 1px solid var(--c-border); flex: 1; max-width: 340px;
            }
            .tltb-view-tab {
                min-height: 34px; border: none; border-radius: 8px; background: transparent;
                color: var(--c-muted); font-size: 12px; font-weight: 700; cursor: pointer;
                padding: 0 6px; white-space: nowrap; touch-action: manipulation;
            }
            .tltb-view-tab.active { background: var(--c-accent-solid); color: #fff; }

            /* نوار روزهای هفته (در نمای روز) */
            .tltb-week-strip { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 2px; padding-top: 2px; }
            .tltb-day-pill {
                min-height: 48px; padding: 3px 2px; border: none; border-radius: 10px;
                background: transparent; color: var(--c-text); display: flex; flex-direction: column;
                align-items: center; justify-content: center; gap: 3px; cursor: pointer; touch-action: manipulation;
            }
            .tltb-day-pill .d-name { font-size: 10.5px; font-weight: 600; color: var(--c-muted); line-height: 1; }
            .tltb-day-pill .d-num {
                width: 27px; height: 27px; border-radius: 50%; display: inline-flex;
                align-items: center; justify-content: center; font-size: 13px; font-weight: 700;
            }
            .tltb-day-pill .d-dot { width: 4px; height: 4px; border-radius: 50%; background: transparent; }
            .tltb-day-pill.has-blocks .d-dot { background: var(--c-accent); }
            .tltb-day-pill.is-today .d-num { border: 1.5px solid var(--c-accent); color: var(--c-accent); }
            .tltb-day-pill.selected .d-num { background: var(--c-accent-solid); border-color: var(--c-accent-solid); color: #fff; }
            .tltb-day-pill.selected .d-name { color: var(--c-accent); font-weight: 700; }

            /* نوار وضعیت روز انتخاب‌شده */
            .tltb-status-bar {
                display: flex; align-items: center; justify-content: space-between; gap: 8px;
                padding: 7px 14px; background: var(--c-bg); border-bottom: 1px solid var(--c-border);
                font-size: 12px; color: var(--c-muted); flex-shrink: 0;
            }
            .tltb-status-bar strong { color: var(--c-text); font-weight: 700; }

            /* نوار برنامه‌های بدون ساعت در نمای روز */
            .tltb-allday-bar {
                display: flex; align-items: flex-start; gap: 8px; padding: 6px 12px;
                background: var(--c-surface); border-bottom: 1px solid var(--c-border);
                direction: ltr; flex-shrink: 0;
            }
            .tltb-allday-lbl { width: 46px; flex-shrink: 0; font-size: 10px; color: var(--c-muted); text-align: center; padding-top: 5px; direction: rtl; }
            .tltb-allday-list { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; direction: rtl; }
            .tltb-allday-pill {
                width: 100%; border: none; border-radius: 7px; padding: 5px 10px;
                font-size: 12px; font-weight: 700; text-align: right; cursor: pointer;
                white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
            }
            .tltb-allday-pill.is-done { opacity: .45; text-decoration: line-through; }

            /* بدنه اسکرول‌پذیر */
            .tltb-scroll-area {
                flex: 1 1 0; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
                -webkit-overflow-scrolling: touch; background: var(--c-bg);
            }
            .tltb-scroll-area.pad-grid { padding: 0 0 calc(88px + env(safe-area-inset-bottom, 0px)); }
            .tltb-scroll-area.pad-std { padding: 12px 12px calc(88px + env(safe-area-inset-bottom, 0px)); }
            .tltb-container { max-width: 960px; margin: 0 auto; width: 100%; }

            /* ==================== ۱. نمای روز (Day Time Grid) ==================== */
            .tltb-day-grid-wrap { padding: 12px 0 18px; }
            .tltb-day-grid {
                position: relative; display: grid; grid-template-columns: 54px minmax(0, 1fr);
                direction: ltr; user-select: none;
            }
            .tltb-day-axis { position: relative; height: 100%; }
            .tltb-axis-hour {
                position: absolute; right: 8px; transform: translateY(-50%);
                font-size: 10.5px; font-weight: 600; color: var(--c-muted);
                font-variant-numeric: tabular-nums; direction: ltr; line-height: 1; white-space: nowrap;
            }
            .tltb-day-canvas {
                position: relative; height: 100%; border-left: 1px solid var(--c-grid); margin-right: 8px;
            }
            .tltb-grid-line { position: absolute; left: 0; right: 0; height: 1px; background: var(--c-grid); pointer-events: none; z-index: 0; }
            .tltb-grid-line.is-half { background: transparent; border-top: 1px dashed var(--c-grid-half); }
            .tltb-slot-hit {
                position: absolute; left: 0; right: 0; border: none; background: transparent;
                padding: 0; margin: 0; z-index: 1; cursor: pointer; touch-action: manipulation;
            }
            .tltb-slot-hit:active { background: var(--c-accent-soft); }

            .tltb-grid-event {
                position: absolute; z-index: 3; border: none; border-radius: 8px;
                padding: 4px 8px; text-align: right; direction: rtl; overflow: hidden;
                cursor: pointer; display: flex; flex-direction: column; justify-content: flex-start;
                gap: 1px; touch-action: manipulation; transition: filter 120ms var(--c-ease), opacity 140ms;
            }
            .tltb-grid-event.is-compact { padding: 2px 7px; justify-content: center; }
            .tltb-grid-event:active { filter: brightness(1.08); }
            .tltb-grid-event.is-done { opacity: .44; }
            .tltb-grid-event.is-done .tltb-ge-title { text-decoration: line-through; }
            .tltb-grid-event.is-rock { box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.55); }
            .tltb-ge-title { display: block; width: 100%; font-size: 12.5px; font-weight: 700; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .tltb-ge-time { display: block; font-size: 10.5px; font-weight: 500; opacity: .88; direction: ltr; unicode-bidi: isolate; text-align: right; font-variant-numeric: tabular-nums; }

            .tltb-now-bar { position: absolute; left: 0; right: 0; height: 2px; background: var(--c-now); z-index: 6; pointer-events: none; }
            .tltb-now-bar i { position: absolute; left: -5px; top: -4px; width: 10px; height: 10px; border-radius: 50%; background: var(--c-now); }

            /* ==================== ۲. نمای هفته (Week Time Grid — واکنش‌گرا) ==================== */
            .tltb-week-scroll {
                overflow-x: auto; overflow-y: visible; -webkit-overflow-scrolling: touch;
                border: 1px solid var(--c-border); border-radius: 14px; background: var(--c-surface);
            }
            .tltb-week-matrix {
                display: grid; grid-template-columns: 48px repeat(7, minmax(112px, 1fr));
                direction: ltr; min-width: 832px;
            }
            @media (min-width: 900px) {
                .tltb-week-matrix { min-width: 0; grid-template-columns: 52px repeat(7, minmax(0, 1fr)); }
            }
            .tltb-wk-corner {
                position: sticky; top: 0; left: 0; z-index: 9;
                background: var(--c-surface); border-bottom: 1px solid var(--c-border); border-right: 1px solid var(--c-border);
            }
            .tltb-wk-head {
                position: sticky; top: 0; z-index: 7; background: var(--c-surface);
                border-bottom: 1px solid var(--c-border); border-right: 1px solid var(--c-border);
                padding: 8px 4px; display: flex; flex-direction: column; align-items: center; gap: 3px;
                cursor: pointer; border-top: none; border-left: none; color: var(--c-text); direction: rtl;
            }
            .tltb-wk-head:last-of-type { border-right: none; }
            .tltb-wk-head span { font-size: 11px; color: var(--c-muted); font-weight: 700; }
            .tltb-wk-head strong {
                width: 26px; height: 26px; border-radius: 50%; display: inline-flex;
                align-items: center; justify-content: center; font-size: 13px; font-weight: 800;
            }
            .tltb-wk-head.is-today strong { border: 1.5px solid var(--c-accent); color: var(--c-accent); }
            .tltb-wk-head.is-selected strong { background: var(--c-accent-solid); color: #fff; border-color: var(--c-accent-solid); }
            .tltb-wk-head small { font-size: 10px; color: var(--c-muted); }

            .tltb-wk-axis {
                position: sticky; left: 0; z-index: 5; background: var(--c-surface);
                border-right: 1px solid var(--c-border);
            }
            .tltb-wk-col { position: relative; border-right: 1px solid var(--c-grid); background: var(--c-bg); }
            .tltb-wk-col:last-child { border-right: none; }
            .tltb-wk-col.is-today { background: color-mix(in srgb, var(--c-accent-soft) 24%, var(--c-bg)); }
            .tltb-wk-hint { text-align: center; font-size: 11px; color: var(--c-muted); margin-top: 8px; }
            @media (min-width: 900px) { .tltb-wk-hint { display: none; } }

            /* ==================== ۳. نمای ماه (Jalali Month Grid) ==================== */
            .tltb-month-card {
                border: 1px solid var(--c-border); border-radius: 14px; overflow: hidden; background: var(--c-surface);
            }
            .tltb-month-head {
                display: grid; grid-template-columns: repeat(7, minmax(0, 1fr));
                background: var(--c-inset); border-bottom: 1px solid var(--c-border);
            }
            .tltb-month-head div { text-align: center; padding: 9px 2px; font-size: 11.5px; font-weight: 700; color: var(--c-muted); }
            .tltb-month-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
            .tltb-month-cell {
                min-width: 0; min-height: 92px; padding: 5px 4px; background: var(--c-bg);
                border-left: 1px solid var(--c-border); border-bottom: 1px solid var(--c-border);
                display: flex; flex-direction: column; gap: 3px; cursor: pointer;
            }
            @media (min-width: 768px) { .tltb-month-cell { min-height: 116px; padding: 6px; } }
            .tltb-month-cell:nth-child(7n) { border-left: none; }
            .tltb-month-cell.is-out { opacity: .42; background: var(--c-surface); }
            .tltb-month-cell.is-selected { box-shadow: inset 0 0 0 1.5px var(--c-accent); }
            .tltb-month-num {
                width: 24px; height: 24px; border-radius: 50%; display: inline-flex;
                align-items: center; justify-content: center; font-size: 11.5px; font-weight: 700; color: var(--c-text);
            }
            .tltb-month-cell.is-today .tltb-month-num { background: var(--c-accent-solid); color: #fff; }
            .tltb-m-ev {
                width: 100%; border: none; border-radius: 5px; padding: 2px 5px;
                font-size: 10px; font-weight: 700; text-align: right; cursor: pointer;
                white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block;
            }
            .tltb-m-ev.is-done { opacity: .45; text-decoration: line-through; }
            .tltb-m-more { font-size: 10px; font-weight: 700; color: var(--c-accent); padding: 0 3px; }

            /* ==================== ۴. نمای برنامه‌ها (Agenda) ==================== */
            .tltb-agenda-list { display: flex; flex-direction: column; gap: 14px; }
            .tltb-agenda-group {
                display: grid; grid-template-columns: 62px minmax(0, 1fr); gap: 10px;
                padding-bottom: 12px; border-bottom: 1px solid var(--c-border);
            }
            .tltb-agenda-group:last-child { border-bottom: none; }
            .tltb-ag-date {
                border: none; background: transparent; color: var(--c-text); cursor: pointer;
                display: flex; flex-direction: column; align-items: center; padding: 4px 2px; gap: 2px; align-self: start;
            }
            .tltb-ag-date span { font-size: 11px; color: var(--c-muted); font-weight: 700; }
            .tltb-ag-date strong {
                width: 34px; height: 34px; border-radius: 50%; display: inline-flex;
                align-items: center; justify-content: center; font-size: 15px; font-weight: 800;
            }
            .tltb-ag-date.is-today strong { background: var(--c-accent-solid); color: #fff; }
            .tltb-ag-date small { font-size: 10px; color: var(--c-muted); }
            .tltb-ag-items { display: flex; flex-direction: column; gap: 6px; min-width: 0; }

            .tltb-ev-row {
                display: grid; grid-template-columns: 42px minmax(0, 1fr) auto; align-items: center; gap: 6px;
                min-height: 54px; padding: 8px 6px 8px 10px; border-radius: 10px;
                background: var(--ev-bg); color: var(--ev-fg); border-right: 4px solid var(--ev-accent);
                cursor: pointer; touch-action: manipulation;
            }
            .tltb-ev-row.is-done { opacity: .48; }
            .tltb-ev-row.is-done .tltb-ev-title { text-decoration: line-through; }
            .tltb-ev-chk {
                width: 42px; height: 42px; border: none; background: transparent;
                display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 0;
            }
            .tltb-ev-chk-box {
                width: 21px; height: 21px; border-radius: 50%; border: 2px solid var(--ev-accent);
                display: flex; align-items: center; justify-content: center; color: #fff;
            }
            .tltb-ev-chk-box.on { background: var(--ev-accent); }
            .tltb-ev-main { min-width: 0; }
            .tltb-ev-title { font-size: 13.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .tltb-ev-sub { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 11.5px; opacity: .82; margin-top: 2px; }
            .tltb-ev-badge { font-size: 10.5px; font-weight: 700; padding: 2px 7px; border-radius: 999px; background: rgba(0,0,0,.14); }
            body.tilo-theme-day .tltb-ev-badge { background: rgba(0,0,0,.07); }

            .tltb-empty {
                text-align: center; padding: 36px 18px; border: 1px dashed var(--c-border-strong);
                border-radius: 14px; background: var(--c-surface); display: flex; flex-direction: column; align-items: center; gap: 10px;
            }

            /* دکمه شناور افزودن برنامه */
            .tltb-fab-add {
                position: fixed; left: 18px; bottom: calc(18px + env(safe-area-inset-bottom, 0px));
                z-index: 2147483020; height: 52px; padding: 0 18px; border-radius: 16px; border: none;
                background: var(--c-accent-solid); color: #fff; font-size: 13.5px; font-weight: 700;
                display: inline-flex; align-items: center; gap: 7px; cursor: pointer;
                box-shadow: 0 4px 16px rgba(0,0,0,.32); touch-action: manipulation;
                transition: transform 140ms var(--c-ease);
            }
            .tltb-fab-add:active { transform: scale(.96); }
            #tltb-overlay.is-sheet-open .tltb-fab-add { visibility: hidden; pointer-events: none; }

            /* ==================== Bottom Sheet ها (فرم رویداد، ابزارها، انتخابگر تاریخ RTL) ==================== */
            .tltb-backdrop {
                position: fixed; inset: 0; z-index: 2147483200; background: rgba(0,0,0,.64);
                display: flex; align-items: flex-end; justify-content: center;
                animation: tltbFade 140ms var(--c-ease) both;
            }
            @media (min-width: 640px) { .tltb-backdrop { align-items: center; padding: 16px; } }
            .tltb-sheet {
                background: var(--c-surface); border: 1px solid var(--c-border-strong);
                border-radius: 20px 20px 0 0; width: 100%; max-width: 500px; max-height: 92dvh;
                display: flex; flex-direction: column; overflow: hidden;
                animation: tltbRise 210ms var(--c-ease) both;
            }
            @media (min-width: 640px) { .tltb-sheet { border-radius: 18px; } }
            .tltb-sheet-handle { width: 36px; height: 4px; border-radius: 99px; background: var(--c-border-strong); margin: 8px auto 0; flex-shrink: 0; }
            .tltb-sheet-head {
                display: flex; align-items: center; justify-content: space-between;
                padding: 10px 16px; border-bottom: 1px solid var(--c-border); flex-shrink: 0;
            }
            .tltb-sheet-body {
                flex: 1 1 auto; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
                padding: 14px 16px 18px; display: flex; flex-direction: column; gap: 12px;
            }
            .tltb-sheet-foot {
                padding: 10px 16px calc(10px + env(safe-area-inset-bottom, 0px));
                border-top: 1px solid var(--c-border); background: var(--c-surface); flex-shrink: 0;
            }

            /* انتخابگر تاریخ شمسی RTL */
            .tltb-dp-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
            .tltb-dp-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
            .tltb-dp-wd { text-align: center; font-size: 11px; color: var(--c-muted); font-weight: 700; padding: 4px 0; }
            .tltb-dp-day {
                min-height: 38px; border-radius: 10px; border: 1px solid transparent;
                background: transparent; color: var(--c-text); font-size: 13px; font-weight: 700;
                cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
            }
            .tltb-dp-day.is-out { opacity: .35; }
            .tltb-dp-day.is-today { border-color: var(--c-accent); color: var(--c-accent); }
            .tltb-dp-day.is-sel { background: var(--c-accent-solid); color: #fff; border-color: var(--c-accent-solid); }

            /* فرم رویداد و کارت‌های ابزار */
            .tltb-card-box {
                background: var(--c-inset); border: 1px solid var(--c-border);
                border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 10px;
            }
            .tltb-label { display: block; font-size: 12px; font-weight: 700; color: var(--c-muted); margin-bottom: 6px; }
            .tltb-input, .tltb-select, .tltb-textarea {
                width: 100%; min-height: 44px; background: var(--c-bg); color: var(--c-text);
                border: 1px solid var(--c-border-strong); border-radius: 10px; padding: 9px 12px;
                font-size: 16px; outline: none;
            }
            .tltb-textarea { min-height: 76px; line-height: 1.7; resize: vertical; }
            .tltb-input:focus, .tltb-select:focus, .tltb-textarea:focus { border-color: var(--c-accent); }

            .tltb-time-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
            .tltb-time-box { display: flex; align-items: center; gap: 4px; direction: ltr; }
            .tltb-time-box select { min-height: 42px; text-align: center; padding: 6px 4px; font-variant-numeric: tabular-nums; font-weight: 700; }
            .tltb-chips { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }

            .tltb-color-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
            .tltb-color-dot {
                width: 28px; height: 28px; border-radius: 50%; border: 2px solid transparent;
                cursor: pointer; padding: 0; position: relative;
            }
            .tltb-color-dot.active { border-color: var(--c-text); transform: scale(1.1); box-shadow: 0 0 0 2px var(--c-inset), 0 0 0 4px var(--c-accent); }
            .tltb-color-custom {
                display: inline-flex; align-items: center; gap: 6px; background: var(--c-bg);
                border: 1px solid var(--c-border-strong); border-radius: 999px; padding: 3px 10px 3px 4px; cursor: pointer;
            }
            .tltb-color-native { width: 22px; height: 22px; border: none; background: transparent; cursor: pointer; padding: 0; }

            .tltb-cat-pills { display: flex; flex-wrap: wrap; gap: 6px; }
            .tltb-cat-pill {
                min-height: 36px; padding: 5px 11px; border-radius: 10px;
                border: 1px solid var(--c-border-strong); background: var(--c-bg);
                color: var(--c-text); font-size: 12px; font-weight: 700; cursor: pointer;
            }
            .tltb-cat-pill.active { color: #fff; border-color: transparent; }

            .tltb-tools-nav { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; scrollbar-width: none; }
            .tltb-tools-nav::-webkit-scrollbar { display: none; }
            .tltb-tool-tab {
                flex: 0 0 auto; min-height: 36px; padding: 0 12px; border-radius: 999px;
                border: 1px solid var(--c-border-strong); background: var(--c-inset);
                color: var(--c-muted); font-size: 12px; font-weight: 700; cursor: pointer; white-space: nowrap;
            }
            .tltb-tool-tab.active { background: var(--c-accent-solid); border-color: var(--c-accent-solid); color: #fff; }

            .tltb-alert { padding: 8px 10px; border-radius: 10px; font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
            .tltb-alert.is-err { background: var(--c-danger-soft); color: var(--c-danger); border: 1px solid var(--c-danger); }
            .tltb-alert.is-warn { background: var(--c-warn-soft); color: var(--c-warn); border: 1px solid var(--c-warn); }

            .tltb-preview-item { display: flex; align-items: flex-start; gap: 8px; font-size: 12px; padding: 8px 9px; border-radius: 8px; border: 1px solid var(--c-border); border-right-width: 3.5px; cursor: pointer; }
            .tltb-preview-item.is-warn { border-color: var(--c-danger) !important; background: var(--c-danger-soft) !important; }
            .tltb-preview-item.is-unchecked { opacity: .45; }

            .tltb-energy-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
            .tltb-gauge-box { position: relative; width: 210px; height: 116px; display: flex; align-items: flex-end; justify-content: center; }
            .tltb-gauge-center { position: absolute; bottom: 8px; left: 0; right: 0; text-align: center; pointer-events: none; }
            .tltb-gauge-total { font-size: 16px; font-weight: 800; color: var(--c-accent); }
            .tltb-gauge-sub { font-size: 10.5px; color: var(--c-muted); margin-top: 2px; }
            .tltb-energy-status { width: 100%; text-align: center; font-size: 12px; font-weight: 700; padding: 8px 10px; border-radius: 10px; background: var(--c-bg); border: 1px solid var(--c-border); }
            .tltb-energy-legend { width: 100%; display: flex; flex-direction: column; gap: 7px; }
            .tltb-energy-row { display: flex; flex-direction: column; gap: 3px; font-size: 12px; }
            .tltb-energy-row-head { display: flex; align-items: center; justify-content: space-between; }

            html body > #tltb-toast {
                position: fixed !important; top: calc(14px + env(safe-area-inset-top, 0px));
                left: 50%; transform: translateX(-50%); z-index: 2147483600 !important;
                background: #1d2521; color: #ebf1ed; border: 1px solid rgba(130,204,163,.35);
                padding: 8px 16px; border-radius: 999px; font-family: Vazirmatn, Tahoma, sans-serif;
                font-size: 12.5px; font-weight: 700; box-shadow: 0 6px 20px rgba(0,0,0,.35);
                pointer-events: none; max-width: 92vw; text-align: center; display: block !important;
            }

            @media (prefers-reduced-motion: reduce) {
                #tltb-overlay, #tltb-overlay *, #tltb-launcher-btn {
                    animation: none !important; transition-duration: 0.01ms !important;
                }
            }
        `;
        document.head.appendChild(style);
    }

    /* ==================== رندر نوار بالا، وضعیت و انتخابگر تاریخ شمسی ==================== */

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

    function renderTopBar() {
        const todayISO = getTehranTodayISO();
        const selInfo = getPersianDateInfo(uiState.selectedDate);
        const isToday = uiState.selectedDate === todayISO;

        const headingText = uiState.viewMode === 'month'
            ? selInfo.monthYear
            : uiState.viewMode === 'week'
                ? `هفته ${selInfo.shortDate} · ${selInfo.yearFa}`
                : `${selInfo.weekday}، ${selInfo.shortDate}`;

        const viewTabs = [
            { id: 'day', label: 'روز' },
            { id: 'week', label: 'هفته' },
            { id: 'month', label: 'ماه' },
            { id: 'agenda', label: 'برنامه‌ها' }
        ];

        const weekStripHtml = uiState.viewMode === 'day'
            ? `<div class="tltb-week-strip">${WEEKDAYS_SHORT_FA.map((shortName, idx) => {
                const dateISO = addDaysISO(uiState.weekStartISO, idx);
                const info = getPersianDateInfo(dateISO);
                const hasBlocks = uiState.store.blocks.some(b => b.date === dateISO);
                const cls = [
                    'tltb-day-pill',
                    hasBlocks ? 'has-blocks' : '',
                    dateISO === uiState.selectedDate ? 'selected' : '',
                    dateISO === todayISO ? 'is-today' : ''
                ].filter(Boolean).join(' ');
                return `<button type="button" class="${cls}" data-act="select-date" data-date="${dateISO}" aria-label="${WEEKDAYS_FA[idx]} ${info.shortDate}">
                    <span class="d-name">${shortName}</span>
                    <span class="d-num">${info.dayNum}</span>
                    <span class="d-dot"></span>
                </button>`;
            }).join('')}</div>`
            : '';

        return `
            <header class="tltb-topbar">
                <div class="tltb-top-row">
                    <button type="button" class="tltb-title-trigger" data-act="open-dp" data-target="nav" aria-label="انتخاب تاریخ">
                        <span>${headingText}</span>
                        ${ICONS.chevDown}
                    </button>
                    <div class="tltb-top-actions">
                        <button type="button" class="tltb-btn is-sm ${isToday ? 'is-ghost' : 'is-active'}" data-act="jump-today">امروز</button>
                        <button type="button" class="tltb-icon-btn" data-act="open-tools" data-tool="${escapeHtml(uiState.activeTool)}" aria-label="ابزارها" title="ابزارها">${ICONS.more}</button>
                        <button type="button" class="tltb-icon-btn" data-act="close-planner" aria-label="بستن تقویم" title="بستن">${ICONS.close}</button>
                    </div>
                </div>

                <div class="tltb-controls-row">
                    <div class="tltb-nav-arrows">
                        <button type="button" class="tltb-icon-btn bordered" data-act="nav-period" data-delta="-1" aria-label="بازه قبلی" title="قبلی">${ICONS.prev}</button>
                        <button type="button" class="tltb-icon-btn bordered" data-act="nav-period" data-delta="1" aria-label="بازه بعدی" title="بعدی">${ICONS.next}</button>
                    </div>
                    <div class="tltb-view-tabs" role="tablist" aria-label="نمای تقویم">
                        ${viewTabs.map(t => `<button type="button" role="tab" class="tltb-view-tab ${uiState.viewMode === t.id ? 'active' : ''}" data-act="set-view" data-view="${t.id}" aria-selected="${uiState.viewMode === t.id}">${t.label}</button>`).join('')}
                    </div>
                </div>

                ${weekStripHtml}
            </header>
        `;
    }

    function renderStatusStrip(dayBlocks) {
        const selInfo = getPersianDateInfo(uiState.selectedDate);
        const doneCount = dayBlocks.filter(b => b.done).length;
        const totalMins = dayBlocks.reduce((acc, b) => (b.start !== null && b.end !== null && b.end > b.start ? acc + (b.end - b.start) : acc), 0);

        return `
            <div class="tltb-status-bar">
                <span>${selInfo.weekday} ${selInfo.fullDate}</span>
                <span>
                    <strong>${toFaDigits(doneCount)} از ${toFaDigits(dayBlocks.length)}</strong> انجام شد
                    ${totalMins > 0 ? ` · ${formatDurationFa(totalMins)}` : ''}
                </span>
            </div>
        `;
    }

    /* ==================== نمای ۱: روز (Day Time Grid) ==================== */

    function getTimeRange(blocksList, includeNow, nowMins) {
        let rangeStart = DEFAULT_DAY_START_MIN;
        let rangeEnd = DEFAULT_DAY_END_MIN;
        const timed = blocksList.filter(b => b.start !== null && b.end !== null && b.end > b.start);

        if (timed.length) {
            rangeStart = Math.max(0, Math.min(rangeStart, Math.floor(Math.min(...timed.map(b => b.start)) / 60) * 60));
            rangeEnd = Math.min(24 * 60, Math.max(rangeEnd, Math.ceil(Math.max(...timed.map(b => b.end)) / 60) * 60));
        }
        if (includeNow) {
            rangeStart = Math.min(rangeStart, Math.max(0, Math.floor(nowMins / 60) * 60));
            rangeEnd = Math.max(rangeEnd, Math.min(24 * 60, Math.ceil((nowMins + 60) / 60) * 60));
        }
        if (rangeEnd - rangeStart < 8 * 60) rangeEnd = Math.min(24 * 60, rangeStart + 8 * 60);
        return { rangeStart, rangeEnd };
    }

    function renderAllDayBar(untimed) {
        if (!untimed.length) return '';
        return `
            <div class="tltb-allday-bar">
                <span class="tltb-allday-lbl">بدون ساعت</span>
                <div class="tltb-allday-list">
                    ${untimed.map(b => {
                        const color = normalizeHex6(b.color);
                        const fg = getContrastTextForSolid(color);
                        return `<button type="button" class="tltb-allday-pill ${b.done ? 'is-done' : ''}" data-act="edit-block" data-id="${b.id}" style="background:${color}; color:${fg};">${escapeHtml(b.title)}</button>`;
                    }).join('')}
                </div>
            </div>
        `;
    }

    function renderDayGrid(dayBlocks) {
        const timed = dayBlocks.filter(b => b.start !== null && b.end !== null && b.end > b.start);
        const isToday = uiState.selectedDate === getTehranTodayISO();
        const nowMins = getTehranNowMinutes();
        const { rangeStart, rangeEnd } = getTimeRange(timed, isToday, nowMins);
        const totalHeight = Math.round((rangeEnd - rangeStart) * PX_PER_MIN);

        let axisHtml = '';
        let linesHtml = '';
        let hitsHtml = '';

        for (let m = rangeStart; m <= rangeEnd; m += 60) {
            const top = Math.round((m - rangeStart) * PX_PER_MIN);
            if (m < rangeEnd) {
                axisHtml += `<div class="tltb-axis-hour" style="top:${top}px">${minutesToHHMM(m)}</div>`;
                linesHtml += `<div class="tltb-grid-line" style="top:${top}px"></div>`;
                linesHtml += `<div class="tltb-grid-line is-half" style="top:${top + HOUR_HEIGHT_PX / 2}px"></div>`;

                const halfStart = m + 30;
                hitsHtml += `<button type="button" class="tltb-slot-hit" style="top:${top}px; height:${HOUR_HEIGHT_PX / 2}px" data-act="add-slot" data-date="${uiState.selectedDate}" data-start="${m}" data-end="${Math.min(1440, m + 60)}" aria-label="افزودن برنامه در ساعت ${minutesToHHMM(m)}"></button>`;
                hitsHtml += `<button type="button" class="tltb-slot-hit" style="top:${top + HOUR_HEIGHT_PX / 2}px; height:${HOUR_HEIGHT_PX / 2}px" data-act="add-slot" data-date="${uiState.selectedDate}" data-start="${halfStart}" data-end="${Math.min(1440, halfStart + 60)}" aria-label="افزودن برنامه در ساعت ${minutesToHHMM(halfStart)}"></button>`;
            } else {
                linesHtml += `<div class="tltb-grid-line" style="top:${top}px"></div>`;
            }
        }

        const eventsHtml = computeOverlapLayout(timed).map(item => {
            const b = item.b;
            const top = Math.round((b.start - rangeStart) * PX_PER_MIN) + 1;
            const height = Math.max(MIN_EVENT_HEIGHT_PX, Math.round((b.end - b.start) * PX_PER_MIN) - 2);
            const widthPct = 100 / item.cols;
            const leftPct = item.col * widthPct;
            const color = normalizeHex6(b.color);
            const fg = getContrastTextForSolid(color);
            const isCompact = height < 40;

            return `<button type="button"
                class="tltb-grid-event ${isCompact ? 'is-compact' : ''} ${b.done ? 'is-done' : ''} ${isBlockDomino(b) ? 'is-rock' : ''}"
                data-act="edit-block" data-id="${b.id}"
                style="top:${top}px; height:${height}px; left:calc(${leftPct}% + 2px); width:calc(${widthPct}% - 4px); background:${color}; color:${fg};">
                <span class="tltb-ge-title">${escapeHtml(b.title)}</span>
                ${!isCompact ? `<span class="tltb-ge-time">${minutesToHHMM(b.start)} – ${minutesToHHMM(b.end)}</span>` : ''}
            </button>`;
        }).join('');

        const nowHtml = (isToday && nowMins >= rangeStart && nowMins <= rangeEnd)
            ? `<div class="tltb-now-bar" style="top:${Math.round((nowMins - rangeStart) * PX_PER_MIN)}px"><i></i></div>`
            : '';

        return `
            <div class="tltb-day-grid-wrap">
                <div class="tltb-day-grid" style="height:${totalHeight}px" data-range-start="${rangeStart}" data-px-min="${PX_PER_MIN}">
                    <div class="tltb-day-axis">${axisHtml}</div>
                    <div class="tltb-day-canvas">
                        ${linesHtml}
                        ${hitsHtml}
                        ${eventsHtml}
                        ${nowHtml}
                    </div>
                </div>
            </div>
        `;
    }

    /* ==================== نمای ۲: هفته (Week Time Grid — شنبه تا جمعه) ==================== */

    function renderWeekGrid() {
        const todayISO = getTehranTodayISO();
        const nowMins = getTehranNowMinutes();
        const weekDates = WEEKDAYS_FA.map((_, idx) => addDaysISO(uiState.weekStartISO, idx));
        const allWeekBlocks = weekDates.flatMap(d => getBlocksForDate(d));
        const hasTodayInWeek = weekDates.includes(todayISO);
        const { rangeStart, rangeEnd } = getTimeRange(allWeekBlocks, hasTodayInWeek, nowMins);
        const totalHeight = Math.round((rangeEnd - rangeStart) * WEEK_PX_PER_MIN);

        let axisHtml = '';
        let linesHtml = '';
        for (let m = rangeStart; m <= rangeEnd; m += 60) {
            const top = Math.round((m - rangeStart) * WEEK_PX_PER_MIN);
            if (m < rangeEnd) {
                axisHtml += `<div class="tltb-axis-hour" style="top:${top}px">${minutesToHHMM(m)}</div>`;
                linesHtml += `<div class="tltb-grid-line" style="top:${top}px"></div>`;
            } else {
                linesHtml += `<div class="tltb-grid-line" style="top:${top}px"></div>`;
            }
        }

        const headersHtml = weekDates.map((dateISO, idx) => {
            const info = getPersianDateInfo(dateISO);
            const count = getBlocksForDate(dateISO).length;
            const cls = [
                'tltb-wk-head',
                dateISO === todayISO ? 'is-today' : '',
                dateISO === uiState.selectedDate ? 'is-selected' : ''
            ].filter(Boolean).join(' ');
            return `<button type="button" class="${cls}" data-act="jump-day" data-date="${dateISO}">
                <span>${WEEKDAYS_FA[idx]}</span>
                <strong>${info.dayNum}</strong>
                <small>${count > 0 ? `${toFaDigits(count)} برنامه` : 'خالی'}</small>
            </button>`;
        }).join('');

        const colsHtml = weekDates.map(dateISO => {
            const blocks = getBlocksForDate(dateISO);
            const timed = blocks.filter(b => b.start !== null && b.end !== null && b.end > b.start);

            let hits = '';
            for (let m = rangeStart; m < rangeEnd; m += 60) {
                const top = Math.round((m - rangeStart) * WEEK_PX_PER_MIN);
                hits += `<button type="button" class="tltb-slot-hit" style="top:${top}px; height:${WEEK_HOUR_HEIGHT_PX}px" data-act="add-slot" data-date="${dateISO}" data-start="${m}" data-end="${Math.min(1440, m + 60)}" aria-label="افزودن برنامه"></button>`;
            }

            const evs = computeOverlapLayout(timed).map(item => {
                const b = item.b;
                const top = Math.round((b.start - rangeStart) * WEEK_PX_PER_MIN) + 1;
                const height = Math.max(22, Math.round((b.end - b.start) * WEEK_PX_PER_MIN) - 2);
                const widthPct = 100 / item.cols;
                const leftPct = item.col * widthPct;
                const color = normalizeHex6(b.color);
                const fg = getContrastTextForSolid(color);
                return `<button type="button"
                    class="tltb-grid-event is-compact ${b.done ? 'is-done' : ''}"
                    data-act="edit-block" data-id="${b.id}"
                    style="top:${top}px; height:${height}px; left:calc(${leftPct}% + 1.5px); width:calc(${widthPct}% - 3px); background:${color}; color:${fg};">
                    <span class="tltb-ge-title" style="font-size:11px;">${escapeHtml(b.title)}</span>
                </button>`;
            }).join('');

            const nowLine = (dateISO === todayISO && nowMins >= rangeStart && nowMins <= rangeEnd)
                ? `<div class="tltb-now-bar" style="top:${Math.round((nowMins - rangeStart) * WEEK_PX_PER_MIN)}px"><i></i></div>`
                : '';

            return `<div class="tltb-wk-col ${dateISO === todayISO ? 'is-today' : ''}" style="height:${totalHeight}px">
                ${linesHtml}
                ${hits}
                ${evs}
                ${nowLine}
            </div>`;
        }).join('');

        return `
            <div class="tltb-week-scroll">
                <div class="tltb-week-matrix" data-range-start="${rangeStart}" data-px-min="${WEEK_PX_PER_MIN}">
                    <div class="tltb-wk-corner"></div>
                    ${headersHtml}
                    <div class="tltb-wk-axis" style="height:${totalHeight}px">${axisHtml}</div>
                    ${colsHtml}
                </div>
            </div>
            <div class="tltb-wk-hint">برای دیدن تمام روزهای هفته به چپ و راست بکشید · روی نام هر روز بزنید تا نمای روز باز شود</div>
        `;
    }

    /* ==================== نمای ۳: ماه (Jalali Month Grid) ==================== */

    function renderMonthGrid() {
        const monthStart = getPersianMonthStartISO(uiState.selectedDate);
        const gridStart = getSaturdayOfWeekISO(monthStart);
        const monthParts = getPersianCalendarParts(monthStart);
        const todayISO = getTehranTodayISO();
        const cells = [];

        for (let i = 0; i < 42; i++) {
            const dateISO = addDaysISO(gridStart, i);
            const info = getPersianDateInfo(dateISO);
            const parts = getPersianCalendarParts(dateISO);
            const inMonth = parts.year === monthParts.year && parts.month === monthParts.month;
            const blocks = getBlocksForDate(dateISO);
            const visible = blocks.slice(0, 3);
            const extra = Math.max(0, blocks.length - visible.length);

            const cls = [
                'tltb-month-cell',
                inMonth ? '' : 'is-out',
                dateISO === todayISO ? 'is-today' : '',
                dateISO === uiState.selectedDate ? 'is-selected' : ''
            ].filter(Boolean).join(' ');

            cells.push(`
                <div class="${cls}" data-act="jump-day" data-date="${dateISO}">
                    <span class="tltb-month-num">${info.dayNum}</span>
                    ${visible.map(b => {
                        const color = normalizeHex6(b.color);
                        const fg = getContrastTextForSolid(color);
                        return `<button type="button" class="tltb-m-ev ${b.done ? 'is-done' : ''}" data-act="edit-block" data-id="${b.id}" style="background:${color}; color:${fg};">${escapeHtml(b.title)}</button>`;
                    }).join('')}
                    ${extra > 0 ? `<span class="tltb-m-more">+${toFaDigits(extra)} مورد دیگر</span>` : ''}
                </div>
            `);
        }

        return `
            <div class="tltb-month-card">
                <div class="tltb-month-head">${WEEKDAYS_FA.map(d => `<div>${d}</div>`).join('')}</div>
                <div class="tltb-month-grid">${cells.join('')}</div>
            </div>
        `;
    }

    /* ==================== نمای ۴: برنامه‌ها (Agenda — گروه‌بندی روزبه‌روز) ==================== */

    function renderAgendaView() {
        const startISO = uiState.selectedDate;
        const endISO = addDaysISO(startISO, 30);
        const todayISO = getTehranTodayISO();
        const grouped = new Map();

        uiState.store.blocks
            .filter(b => b.date >= startISO && b.date < endISO)
            .sort((a, b) => a.date.localeCompare(b.date) || ((a.start ?? 1441) - (b.start ?? 1441)))
            .forEach(b => {
                if (!grouped.has(b.date)) grouped.set(b.date, []);
                grouped.get(b.date).push(b);
            });

        const dates = Array.from(grouped.keys());
        if (!dates.length) {
            const info = getPersianDateInfo(startISO);
            return `
                <div class="tltb-empty">
                    <div style="color:var(--c-accent);">${ICONS.calendar}</div>
                    <strong style="font-size:14.5px;">در ۳۰ روز آینده از ${info.shortDate} برنامه‌ای ثبت نشده است</strong>
                    <span style="font-size:12px; color:var(--c-muted);">می‌توانید برنامه جدید اضافه کنید یا متن برنامه را یک‌جا وارد کنید.</span>
                    <div style="display:flex; gap:8px; margin-top:4px; flex-wrap:wrap; justify-content:center;">
                        <button type="button" class="tltb-btn is-sm is-primary" data-act="open-add">افزودن برنامه</button>
                        <button type="button" class="tltb-btn is-sm is-ghost" data-act="open-tools" data-tool="paste">پیست برنامه</button>
                    </div>
                </div>
            `;
        }

        return `<div class="tltb-agenda-list">${dates.map(dateISO => {
            const info = getPersianDateInfo(dateISO);
            const items = grouped.get(dateISO);
            return `
                <section class="tltb-agenda-group">
                    <button type="button" class="tltb-ag-date ${dateISO === todayISO ? 'is-today' : ''}" data-act="jump-day" data-date="${dateISO}">
                        <span>${info.weekday}</span>
                        <strong>${info.dayNum}</strong>
                        <small>${info.monthName}</small>
                    </button>
                    <div class="tltb-ag-items">
                        ${items.map(b => {
                            const hasTime = b.start !== null && b.end !== null && b.end > b.start;
                            const pal = getEventCardColors(b.color);
                            const cat = CATEGORIES[b.category] || CATEGORIES.deep;
                            return `
                                <article class="tltb-ev-row ${b.done ? 'is-done' : ''}" data-act="edit-block" data-id="${b.id}" style="--ev-bg:${pal.bg}; --ev-fg:${pal.text}; --ev-accent:${pal.stripe};">
                                    <button type="button" class="tltb-ev-chk" data-act="toggle-done" data-id="${b.id}" aria-label="علامت‌گذاری انجام‌شده">
                                        <span class="tltb-ev-chk-box ${b.done ? 'on' : ''}">${b.done ? ICONS.check : ''}</span>
                                    </button>
                                    <div class="tltb-ev-main">
                                        <div class="tltb-ev-title">${escapeHtml(b.title)}</div>
                                        <div class="tltb-ev-sub">
                                            <span class="tltb-num">${hasTime ? `${minutesToHHMM(b.start)} – ${minutesToHHMM(b.end)}` : 'بدون ساعت'}</span>
                                            ${hasTime ? `<span>${formatCompactDurationFa(b.end - b.start)}</span>` : ''}
                                            <span class="tltb-ev-badge">${cat.short}</span>
                                            ${isBlockDomino(b) ? `<span class="tltb-ev-badge" style="color:var(--c-warn);">سنگ بزرگ</span>` : ''}
                                        </div>
                                    </div>
                                </article>
                            `;
                        }).join('')}
                    </div>
                </section>
            `;
        }).join('')}</div>`;
    }

    /* ==================== انتخابگر تاریخ شمسی RTL (Date Picker) ==================== */

    function renderDatePickerSheet() {
        if (!uiState.datePickerOpen) return '';
        const monthStart = getPersianMonthStartISO(uiState.datePickerMonthISO);
        const gridStart = getSaturdayOfWeekISO(monthStart);
        const monthParts = getPersianCalendarParts(monthStart);
        const monthInfo = getPersianDateInfo(monthStart);
        const todayISO = getTehranTodayISO();
        const activeISO = uiState.datePickerTarget === 'form' ? uiState.form.date : uiState.selectedDate;

        const days = [];
        for (let i = 0; i < 42; i++) {
            const iso = addDaysISO(gridStart, i);
            const parts = getPersianCalendarParts(iso);
            const info = getPersianDateInfo(iso);
            const inMonth = parts.year === monthParts.year && parts.month === monthParts.month;
            const cls = [
                'tltb-dp-day',
                inMonth ? '' : 'is-out',
                iso === todayISO ? 'is-today' : '',
                iso === activeISO ? 'is-sel' : ''
            ].filter(Boolean).join(' ');
            days.push(`<button type="button" class="${cls}" data-act="pick-dp-date" data-date="${iso}">${info.dayNum}</button>`);
        }

        return `
            <div class="tltb-backdrop" id="tltb-dp-backdrop">
                <div class="tltb-sheet" style="max-width:380px;" role="dialog" aria-label="انتخاب تاریخ شمسی">
                    <div class="tltb-sheet-handle"></div>
                    <div class="tltb-sheet-head">
                        <strong style="font-size:14.5px;">انتخاب تاریخ</strong>
                        <button type="button" class="tltb-icon-btn" data-act="close-dp" aria-label="بستن">${ICONS.close}</button>
                    </div>
                    <div class="tltb-sheet-body">
                        <div class="tltb-dp-head">
                            <button type="button" class="tltb-icon-btn bordered" data-act="dp-month" data-delta="-1" aria-label="ماه قبل">${ICONS.prev}</button>
                            <strong style="font-size:14px;">${monthInfo.monthYear}</strong>
                            <button type="button" class="tltb-icon-btn bordered" data-act="dp-month" data-delta="1" aria-label="ماه بعد">${ICONS.next}</button>
                        </div>
                        <div class="tltb-dp-grid">
                            ${WEEKDAYS_SHORT_FA.map(d => `<div class="tltb-dp-wd">${d}</div>`).join('')}
                            ${days.join('')}
                        </div>
                        <button type="button" class="tltb-btn is-sm is-active" data-act="pick-dp-date" data-date="${todayISO}">رفتن به امروز</button>
                    </div>
                </div>
            </div>
        `;
    }

    /* ==================== فرم افزودن و ویرایش برنامه (Bottom Sheet) ==================== */

    function getFormStartEndMinutes() {
        const f = uiState.form;
        return { start: f.startH * 60 + f.startM, end: f.endH * 60 + f.endM };
    }

    function openAddOrEditSheet(block = null, presetSlot = null) {
        uiState.toolsOpen = false;
        uiState.datePickerOpen = false;
        uiState.submitting = false;
        uiState.customColors = loadCustomColors();

        if (block) {
            const sp = minutesToTimeParts(block.start !== null ? block.start : 960);
            const ep = minutesToTimeParts(block.end !== null ? block.end : 1020);
            uiState.editingBlockId = block.id;
            uiState.form = {
                date: block.date || uiState.selectedDate,
                title: block.title,
                note: block.note || '',
                category: block.category,
                color: isValidHex(block.color) ? normalizeHex6(block.color) : (CATEGORIES[block.category]?.defaultColor || '#2f855a'),
                hasTime: block.start !== null && block.end !== null,
                startH: sp.h, startM: sp.m, endH: ep.h, endM: ep.m,
                done: Boolean(block.done),
                domino: isBlockDomino(block)
            };
        } else {
            const targetDate = presetSlot?.date || uiState.selectedDate;
            let defStart = 960;
            let defEnd = 1020;
            if (presetSlot && presetSlot.start !== undefined && presetSlot.end !== undefined) {
                defStart = Math.max(0, Math.min(1410, Number(presetSlot.start)));
                defEnd = Math.max(defStart + 30, Math.min(1435, Number(presetSlot.end)));
            } else {
                const existing = getBlocksForDate(targetDate).filter(b => b.end !== null);
                const lastEnd = existing.length ? existing[existing.length - 1].end : 960;
                defStart = Math.min(1375, lastEnd);
                defEnd = Math.min(1435, defStart + 60);
            }
            const sp = minutesToTimeParts(defStart);
            const ep = minutesToTimeParts(defEnd);
            uiState.editingBlockId = null;
            uiState.form = {
                date: targetDate,
                title: '',
                note: '',
                category: 'deep',
                color: CATEGORIES.deep.defaultColor,
                hasTime: true,
                startH: sp.h, startM: sp.m, endH: ep.h, endM: ep.m,
                done: false,
                domino: !getBlocksForDate(targetDate).some(isBlockDomino)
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

    function renderMinuteOptions(selectedMin) {
        const list = BASE_MINUTES.includes(selectedMin) ? BASE_MINUTES : [...BASE_MINUTES, selectedMin].sort((a, b) => a - b);
        return list.map(m => `<option value="${m}" ${m === selectedMin ? 'selected' : ''}>${pad2(m)}</option>`).join('');
    }

    function renderOverlapWarning() {
        if (!uiState.form.hasTime) return '';
        const { start, end } = getFormStartEndMinutes();
        if (end <= start) {
            return `<div class="tltb-alert is-err">ساعت پایان باید بعد از ساعت شروع باشد.</div>`;
        }
        const overlap = findOverlap(uiState.form.date, start, end, uiState.editingBlockId);
        if (!overlap) return '';
        return `
            <div class="tltb-alert is-warn">
                <span>هم‌زمان با «${escapeHtml(overlap.title)}»</span>
                <button type="button" class="tltb-btn is-sm" data-act="fix-overlap" data-end="${overlap.end}">تنظیم بعد از آن</button>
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
        const dateInfo = getPersianDateInfo(f.date);
        const dayBlocks = getBlocksForDate(f.date);
        const editIdx = isEdit ? dayBlocks.findIndex(b => b.id === uiState.editingBlockId) : -1;

        return `
            <div class="tltb-backdrop" id="tltb-sheet-backdrop">
                <div class="tltb-sheet" role="dialog" aria-label="${isEdit ? 'ویرایش برنامه' : 'افزودن برنامه'}">
                    <div class="tltb-sheet-handle"></div>
                    <div class="tltb-sheet-head">
                        <strong style="font-size:15px;">${isEdit ? 'ویرایش برنامه' : 'افزودن برنامه جدید'}</strong>
                        <button type="button" class="tltb-icon-btn" data-act="close-sheet" aria-label="بستن">${ICONS.close}</button>
                    </div>

                    <div class="tltb-sheet-body">
                        <div>
                            <label class="tltb-label" for="tltb-form-title">عنوان برنامه</label>
                            <input type="text" id="tltb-form-title" class="tltb-input" placeholder="مثلاً: تست‌زنی حسابان ۲" value="${escapeHtml(f.title)}" />
                        </div>

                        <!-- تاریخ برنامه (قابل تغییر با انتخابگر شمسی RTL) -->
                        <div class="tltb-card-box">
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                                <span style="font-size:12px; font-weight:700; color:var(--c-muted);">تاریخ</span>
                                <button type="button" class="tltb-btn is-sm is-active" data-act="open-dp" data-target="form">
                                    ${ICONS.calendar}
                                    <span>${dateInfo.weekday}، ${dateInfo.fullDate}</span>
                                </button>
                            </div>
                        </div>

                        <!-- ساعت شروع، ساعت پایان و مدت زمان -->
                        <div class="tltb-card-box">
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                                <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; cursor:pointer;">
                                    <input type="checkbox" id="tltb-form-hastime" ${f.hasTime ? 'checked' : ''} />
                                    <span>دارای ساعت مشخص</span>
                                </label>
                                ${f.hasTime ? `<span style="font-size:12px; font-weight:700; color:var(--c-accent);">مدت: ${durText}</span>` : ''}
                            </div>

                            ${f.hasTime ? `
                                <div class="tltb-time-grid">
                                    <div>
                                        <span class="tltb-label">ساعت شروع</span>
                                        <div class="tltb-time-box">
                                            <select id="tltb-form-sh" class="tltb-select" aria-label="ساعت شروع">
                                                ${HOURS_24.map(h => `<option value="${h}" ${h === f.startH ? 'selected' : ''}>${pad2(h)}</option>`).join('')}
                                            </select>
                                            <span>:</span>
                                            <select id="tltb-form-sm" class="tltb-select" aria-label="دقیقه شروع">${renderMinuteOptions(f.startM)}</select>
                                        </div>
                                    </div>
                                    <div>
                                        <span class="tltb-label">ساعت پایان</span>
                                        <div class="tltb-time-box">
                                            <select id="tltb-form-eh" class="tltb-select" aria-label="ساعت پایان">
                                                ${HOURS_24.map(h => `<option value="${h}" ${h === f.endH ? 'selected' : ''}>${pad2(h)}</option>`).join('')}
                                            </select>
                                            <span>:</span>
                                            <select id="tltb-form-em" class="tltb-select" aria-label="دقیقه پایان">${renderMinuteOptions(f.endM)}</select>
                                        </div>
                                    </div>
                                </div>

                                <div class="tltb-chips">
                                    <span style="font-size:11px; color:var(--c-muted);">شروع سریع:</span>
                                    ${QUICK_START_PRESETS.map(p => `<button type="button" class="tltb-btn is-sm is-ghost tltb-num" data-act="quick-start" data-h="${p.h}" data-m="${p.m}">${p.label}</button>`).join('')}
                                </div>

                                <div class="tltb-chips">
                                    <span style="font-size:11px; color:var(--c-muted);">مدت زمان:</span>
                                    ${[30, 45, 60, 75, 90].map(dur => `<button type="button" class="tltb-btn is-sm is-ghost" data-act="quick-dur" data-dur="${dur}">${toFaDigits(dur)} دقیقه</button>`).join('')}
                                </div>
                            ` : ''}
                        </div>

                        ${renderOverlapWarning()}

                        <!-- دسته‌بندی و رنگ -->
                        <div class="tltb-card-box">
                            <div>
                                <span class="tltb-label">دسته‌بندی</span>
                                <div class="tltb-cat-pills">
                                    ${Object.values(CATEGORIES).map(c => {
                                        const active = f.category === c.id;
                                        return `<button type="button" class="tltb-cat-pill ${active ? 'active' : ''}" style="${active ? `background:${c.defaultColor};` : ''}" data-act="pick-cat" data-cat="${c.id}">${c.short}</button>`;
                                    }).join('')}
                                </div>
                            </div>

                            <div>
                                <span class="tltb-label">رنگ برنامه</span>
                                <div class="tltb-color-row">
                                    ${COLOR_PRESETS.map(hex => `<button type="button" class="tltb-color-dot ${safeColor === hex.toLowerCase() ? 'active' : ''}" style="background:${hex};" data-act="pick-color" data-color="${hex}" aria-label="انتخاب رنگ"></button>`).join('')}
                                    ${uiState.customColors.map(hex => `<button type="button" class="tltb-color-dot ${safeColor === hex ? 'active' : ''}" style="background:${hex};" data-act="pick-color" data-color="${hex}" aria-label="رنگ سفارشی"></button>`).join('')}
                                    <label class="tltb-color-custom" title="انتخاب رنگ دلخواه">
                                        <input type="color" id="tltb-form-color-input" class="tltb-color-native" value="${escapeHtml(safeColor)}" />
                                        <span style="font-size:11.5px; font-weight:700;">دلخواه</span>
                                    </label>
                                </div>
                            </div>
                        </div>

                        <!-- وضعیت انجام و سنگ بزرگ -->
                        <div class="tltb-card-box" style="flex-direction:row; flex-wrap:wrap; gap:14px;">
                            <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; color:var(--c-accent); cursor:pointer;">
                                <input type="checkbox" id="tltb-form-domino" ${f.domino ? 'checked' : ''} />
                                <span>سنگ بزرگ روز</span>
                            </label>
                            <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; cursor:pointer;">
                                <input type="checkbox" id="tltb-form-done" ${f.done ? 'checked' : ''} />
                                <span>انجام‌شده</span>
                            </label>
                        </div>

                        <div>
                            <label class="tltb-label" for="tltb-form-note">توضیحات (اختیاری)</label>
                            <textarea id="tltb-form-note" class="tltb-textarea" rows="2" placeholder="جزئیات، صفحات کتاب یا نکته یادآوری...">${escapeHtml(f.note)}</textarea>
                        </div>

                        ${isEdit ? `
                            <div class="tltb-chips">
                                <button type="button" class="tltb-btn is-sm is-ghost" data-act="sheet-move" data-dir="-1" ${editIdx <= 0 ? 'disabled' : ''}>بالا</button>
                                <button type="button" class="tltb-btn is-sm is-ghost" data-act="sheet-move" data-dir="1" ${editIdx === -1 || editIdx >= dayBlocks.length - 1 ? 'disabled' : ''}>پایین</button>
                                ${f.hasTime ? `<button type="button" class="tltb-btn is-sm is-ghost" data-act="sheet-nudge" data-delta="-15">۱۵د جلوتر</button>` : ''}
                                ${f.hasTime ? `<button type="button" class="tltb-btn is-sm is-ghost" data-act="sheet-nudge" data-delta="15">۱۵د عقب‌تر</button>` : ''}
                                <button type="button" class="tltb-btn is-sm is-active" data-act="send-timer-one" data-id="${uiState.editingBlockId}">${ICONS.clock} ارسال به تایمر</button>
                            </div>
                        ` : ''}
                    </div>

                    <div class="tltb-sheet-foot">
                        <div style="display:flex; gap:8px;">
                            <button type="button" class="tltb-btn is-primary" style="flex:1; border-radius:999px;" data-act="submit-form" ${uiState.submitting ? 'disabled' : ''}>
                                ${isEdit ? 'ذخیره تغییرات' : 'ذخیره برنامه'}
                            </button>
                            ${isEdit ? `<button type="button" class="tltb-btn is-danger" data-act="del-block" data-id="${uiState.editingBlockId}">${ICONS.trash} حذف</button>` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /* ==================== کشوی ابزارها (پیست، جابه‌جایی، کپی روز، انرژی، بازبینی، سطل) ==================== */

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

        const radius = 76;
        const arcLen = Math.PI * radius;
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

        let statusText = 'هنوز برنامه زمان‌داری برای تحلیل انرژی ثبت نشده است.';
        if (totalMins > 0) {
            if (studyMins >= 180 && recPct < 10) statusText = 'استراحت کم است؛ بین پارت‌های سنگین کمی بازیابی بگذارید.';
            else if (deepPct > 70 && totalMins >= 240) statusText = 'فشار کار عمیق بالاست؛ یک بازه تنفس اضافه کنید.';
            else if (studyMins === 0) statusText = 'پارت مطالعاتی زمان‌داری برای این روز ثبت نشده است.';
            else if (recPct >= 10 && studyMins >= 120) statusText = 'تعادل مطالعه و استراحت این روز پایدار است.';
            else statusText = 'ترکیب انرژی متعادل است.';
        }

        const legendRows = Object.values(CATEGORIES).map(c => {
            const mins = minsByCat[c.id] || 0;
            const pct = totalMins > 0 ? Math.round((mins / totalMins) * 100) : 0;
            return `
                <div class="tltb-energy-row">
                    <div class="tltb-energy-row-head">
                        <span style="display:inline-flex; align-items:center; gap:6px; font-weight:700;">
                            <span style="width:9px; height:9px; border-radius:50%; background:${c.defaultColor};"></span>
                            <span>${c.short}</span>
                        </span>
                        <span style="color:var(--c-muted); font-size:11.5px;">
                            <strong style="color:var(--c-text);">${formatDurationFa(mins)}</strong> · ${toFaDigits(pct)}٪
                        </span>
                    </div>
                    <div style="height:6px; background:var(--c-bg); border-radius:99px; overflow:hidden;">
                        <div style="height:100%; width:${pct}%; background:${c.defaultColor}; border-radius:99px;"></div>
                    </div>
                </div>
            `;
        }).join('');

        return `
            <div class="tltb-energy-wrap">
                <div class="tltb-gauge-box">
                    <svg viewBox="0 0 200 112" width="210" height="116" aria-label="نمودار تعادل انرژی">
                        <path d="M 24 98 A 76 76 0 0 1 176 98" fill="none" stroke="var(--c-border-strong)" stroke-width="15" stroke-linecap="round" />
                        ${segmentsSvg}
                    </svg>
                    <div class="tltb-gauge-center">
                        <div class="tltb-gauge-total">${formatCompactDurationFa(totalMins) || '۰ دقیقه'}</div>
                        <div class="tltb-gauge-sub">مجموع (${toFaDigits(totalMins)} دقیقه)</div>
                    </div>
                </div>
                <div class="tltb-energy-status">${statusText}</div>
                <div class="tltb-energy-legend">${legendRows}</div>
            </div>
        `;
    }

    function renderToolsSheet(dayBlocks) {
        if (!uiState.toolsOpen) return '';
        const selInfo = getPersianDateInfo(uiState.selectedDate);
        const studyBlocks = dayBlocks.filter(b => CATEGORIES[b.category]?.studyRelevant);
        const reviewData = uiState.store.finalized[uiState.selectedDate] || { note: '' };

        let tabContent = '';

        if (uiState.activeTool === 'paste') {
            let previewHtml = '';
            if (uiState.pastePreview && Array.isArray(uiState.pastePreview.blocks)) {
                const items = uiState.pastePreview.blocks;
                const checkedCount = items.filter(b => b.selected).length;
                const targetInfo = getPersianDateInfo(resolveTargetDateFromMode(uiState.pasteTargetMode));
                const modeText = uiState.pasteApplyMode === 'replace' ? 'جایگزینی' : 'افزودن';

                previewHtml = `
                    <div class="tltb-card-box" style="background:var(--c-bg);">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span style="font-size:12px; font-weight:700; color:var(--c-accent);">
                                پیش‌نمایش (${toFaDigits(checkedCount)} از ${toFaDigits(items.length)}) · ${targetInfo.weekday} ${targetInfo.shortDate}
                            </span>
                            <div style="display:flex; gap:6px;">
                                <button type="button" class="tltb-btn is-sm is-ghost" data-act="paste-all" data-val="1">انتخاب همه</button>
                                <button type="button" class="tltb-btn is-sm is-ghost" data-act="paste-all" data-val="0">هیچ‌کدام</button>
                            </div>
                        </div>
                        ${items.map((b, idx) => {
                            const tLabel = (b.start !== null && b.end !== null) ? `${minutesToHHMM(b.start)}–${minutesToHHMM(b.end)}` : 'بدون ساعت';
                            return `
                                <label class="tltb-preview-item ${b.hasError ? 'is-warn' : ''} ${!b.selected ? 'is-unchecked' : ''}" style="border-right-color:${b.color}; background:${b.hasError ? '' : hexToRgba(b.color, 0.14)};">
                                    <input type="checkbox" data-paste-chk="${idx}" ${b.selected ? 'checked' : ''} style="margin-top:3px;" />
                                    <div style="flex:1; min-width:0;">
                                        <div><strong class="tltb-num">${tLabel}</strong> · ${escapeHtml(b.title || '(بدون عنوان)')}</div>
                                        ${b.warnings && b.warnings.length ? `<div style="font-size:11px; color:var(--c-danger); margin-top:2px;">${escapeHtml(b.warnings.join(' · '))}</div>` : ''}
                                    </div>
                                </label>
                            `;
                        }).join('')}
                        <button type="button" class="tltb-btn is-primary" style="width:100%;" data-act="apply-paste">
                            اعمال ${toFaDigits(checkedCount)} برنامه (${modeText} همراه با پشتیبان خودکار)
                        </button>
                    </div>
                `;
            }

            tabContent = `
                <div class="tltb-card-box">
                    <label class="tltb-label" for="tltb-paste-textarea">متن برنامه را اینجا بچسبانید</label>
                    <textarea id="tltb-paste-textarea" class="tltb-textarea" rows="5" placeholder="شنبه جایگزین&#10;07:15 تا 08:45 | حسابان ۲ | دسته: عمیق | سنگ بزرگ&#10;09:00 تا 10:15 | فیزیک ۳ | تست فصل ۲">${escapeHtml(uiState.pasteRaw)}</textarea>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                        <div>
                            <label class="tltb-label" for="tltb-paste-target">روز هدف</label>
                            <select id="tltb-paste-target" class="tltb-select">${getDaySelectorOptionsHtml(uiState.pasteTargetMode, true)}</select>
                        </div>
                        <div>
                            <label class="tltb-label" for="tltb-paste-mode">روش اعمال</label>
                            <select id="tltb-paste-mode" class="tltb-select">
                                <option value="replace" ${uiState.pasteApplyMode === 'replace' ? 'selected' : ''}>جایگزینی همان روز</option>
                                <option value="append" ${uiState.pasteApplyMode === 'append' ? 'selected' : ''}>افزودن به همان روز</option>
                            </select>
                        </div>
                    </div>
                    <button type="button" class="tltb-btn is-primary" style="width:100%;" data-act="preview-paste">بررسی و پیش‌نمایش</button>
                    ${previewHtml}
                </div>
            `;
        } else if (uiState.activeTool === 'delay') {
            tabContent = `
                <div class="tltb-card-box">
                    <span class="tltb-label" style="margin:0;">جابه‌جایی برنامه‌های انجام‌نشده ${selInfo.weekday} (${selInfo.shortDate})</span>
                    <div class="tltb-chips">
                        ${[-30, -15, 15, 30, 45, 60].map(m => `<button type="button" class="tltb-btn is-sm" data-act="exec-delay" data-delta="${m}">${m > 0 ? `${toFaDigits(m)} دقیقه عقب` : `${toFaDigits(Math.abs(m))} دقیقه جلو`}</button>`).join('')}
                    </div>
                    <div style="display:flex; gap:8px; align-items:center;">
                        <input type="number" id="tltb-custom-delay-input" class="tltb-input tltb-num" style="max-width:104px; text-align:center;" min="1" max="600" value="${escapeHtml(uiState.customDelayInput)}" />
                        <button type="button" class="tltb-btn is-primary" style="flex:1;" data-act="exec-custom-delay" data-sign="1">عقب انداختن</button>
                        <button type="button" class="tltb-btn is-ghost" style="flex:1;" data-act="exec-custom-delay" data-sign="-1">جلو انداختن</button>
                    </div>
                </div>
            `;
        } else if (uiState.activeTool === 'routine') {
            tabContent = `
                <div class="tltb-card-box">
                    <span class="tltb-label" style="margin:0;">روز مبدأ: ${selInfo.weekday} (${selInfo.shortDate}) · ${toFaDigits(dayBlocks.length)} برنامه</span>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                        <div>
                            <label class="tltb-label" for="tltb-routine-target">روز مقصد</label>
                            <select id="tltb-routine-target" class="tltb-select">${getDaySelectorOptionsHtml(uiState.routineTarget, false)}</select>
                        </div>
                        <div>
                            <label class="tltb-label" for="tltb-routine-mode">روش کپی</label>
                            <select id="tltb-routine-mode" class="tltb-select">
                                <option value="append" ${uiState.routineMode === 'append' ? 'selected' : ''}>افزودن به مقصد</option>
                                <option value="replace" ${uiState.routineMode === 'replace' ? 'selected' : ''}>جایگزینی مقصد</option>
                            </select>
                        </div>
                    </div>
                    <button type="button" class="tltb-btn is-primary" style="width:100%;" data-act="exec-routine">کپی برنامه به روز مقصد</button>
                </div>
            `;
        } else if (uiState.activeTool === 'energy') {
            tabContent = `
                <div class="tltb-card-box">
                    <span class="tltb-label" style="margin:0;">تعادل انرژی ${selInfo.weekday}</span>
                    ${renderEnergyChartHtml(dayBlocks)}
                </div>
                ${studyBlocks.length ? `
                    <div class="tltb-card-box">
                        <span class="tltb-label" style="margin:0;">ارسال گروهی به صف تایمر مطالعه</span>
                        <div style="display:flex; flex-direction:column; gap:6px;">
                            ${studyBlocks.map(b => `
                                <label style="display:flex; align-items:center; gap:8px; padding:8px 10px; border-radius:10px; background:var(--c-bg); border:1px solid var(--c-border); font-size:12.5px; cursor:pointer;">
                                    <input type="checkbox" data-timer-chk="${b.id}" ${uiState.selectedForTimer[b.id] ? 'checked' : ''} />
                                    <span style="flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(b.title)}</span>
                                    <span style="font-size:11px; color:var(--c-muted);">${b.start !== null ? formatCompactDurationFa(b.end - b.start) : '۶۰ دقیقه'}</span>
                                </label>
                            `).join('')}
                        </div>
                        <button type="button" class="tltb-btn is-primary" style="width:100%;" data-act="send-timer-multi">ارسال انتخاب‌شده‌ها به تایمر</button>
                    </div>
                ` : ''}
            `;
        } else if (uiState.activeTool === 'review') {
            tabContent = `
                <div class="tltb-card-box">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span class="tltb-label" style="margin:0;">بازبینی شب ${selInfo.weekday}</span>
                        <span style="font-size:12px; color:var(--c-muted);"><strong style="color:var(--c-accent);">${toFaDigits(dayBlocks.filter(b => b.done).length)}</strong> از ${toFaDigits(dayBlocks.length)}</span>
                    </div>
                    <textarea id="tltb-review-note" class="tltb-textarea" rows="3" placeholder="جمع‌بندی کوتاه امشب (در دفترچه یادداشت نیز ذخیره می‌شود)...">${escapeHtml(reviewData.note || '')}</textarea>
                    <button type="button" class="tltb-btn is-primary" style="width:100%;" data-act="save-review">ذخیره بازبینی در یادداشت‌ها</button>
                    ${dayBlocks.some(b => !b.done) ? `<button type="button" class="tltb-btn is-ghost" style="width:100%;" data-act="carry-tomorrow">انتقال برنامه‌های ناتمام به فردا</button>` : ''}
                </div>
            `;
        } else {
            tabContent = `
                <div class="tltb-card-box">
                    <span class="tltb-label" style="margin:0;">پشتیبان‌گیری فایل</span>
                    <div style="display:flex; flex-wrap:wrap; gap:8px;">
                        <button type="button" class="tltb-btn is-sm" data-act="export-json">دانلود پشتیبان</button>
                        <label class="tltb-btn is-sm" style="cursor:pointer;">
                            بازیابی از فایل
                            <input type="file" id="tltb-import-file" accept=".json" style="display:none;" />
                        </label>
                        ${localStorage.getItem(BACKUP_KEY) ? `<button type="button" class="tltb-btn is-sm is-ghost" data-act="restore-backup">بازگردانی بکاپ خودکار</button>` : ''}
                    </div>
                </div>
                <div class="tltb-card-box">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span class="tltb-label" style="margin:0;">سطل بازیابی (${toFaDigits(uiState.store.trash.length)})</span>
                        ${uiState.store.trash.length ? `<button type="button" class="tltb-btn is-sm is-danger" data-act="empty-trash">خالی کردن سطل</button>` : ''}
                    </div>
                    ${uiState.store.trash.length
                        ? `<div style="display:flex; flex-direction:column; gap:6px;">
                            ${uiState.store.trash.slice(0, 15).map(t => `
                                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 10px; border-radius:10px; background:var(--c-bg); border:1px solid var(--c-border); font-size:12px;">
                                    <span style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                                        ${escapeHtml(t.title)}
                                        <span style="font-size:10.5px; color:var(--c-muted);">(${getPersianDateInfo(t.date).shortDate})</span>
                                    </span>
                                    <button type="button" class="tltb-btn is-sm is-active" data-act="restore-trash" data-id="${t.id}">بازگردانی</button>
                                </div>
                            `).join('')}
                           </div>`
                        : `<div style="font-size:12px; color:var(--c-muted); text-align:center; padding:10px;">سطل بازیابی خالی است.</div>`
                    }
                </div>
            `;
        }

        return `
            <div class="tltb-backdrop" id="tltb-tools-backdrop">
                <div class="tltb-sheet" role="dialog" aria-label="ابزارهای تقویم">
                    <div class="tltb-sheet-handle"></div>
                    <div class="tltb-sheet-head">
                        <strong style="font-size:15px;">ابزارهای برنامه‌ریزی</strong>
                        <button type="button" class="tltb-icon-btn" data-act="close-tools" aria-label="بستن">${ICONS.close}</button>
                    </div>
                    <div class="tltb-sheet-body">
                        <div class="tltb-tools-nav" role="tablist" aria-label="تب‌های ابزار">
                            ${TOOLS_TABS.map(tab => `<button type="button" role="tab" class="tltb-tool-tab ${uiState.activeTool === tab.id ? 'active' : ''}" data-act="pick-tool" data-tool="${tab.id}" aria-selected="${uiState.activeTool === tab.id}">${tab.label}</button>`).join('')}
                        </div>
                        ${tabContent}
                    </div>
                </div>
            </div>
        `;
    }

    /* ==================== رندر کل صفحه و اسکرول خودکار به ساعت فعلی ==================== */

    function autoScrollGrid(overlay, smooth = true) {
        if (!uiState.needsAutoScroll) return;
        if (uiState.viewMode !== 'day' && uiState.viewMode !== 'week') return;

        const scrollArea = overlay.querySelector('.tltb-scroll-area');
        const targetGrid = overlay.querySelector('[data-range-start]');
        if (!scrollArea || !targetGrid) return;

        const rangeStart = Number(targetGrid.getAttribute('data-range-start') || DEFAULT_DAY_START_MIN);
        const pxPerMin = Number(targetGrid.getAttribute('data-px-min') || PX_PER_MIN);
        const isToday = uiState.selectedDate === getTehranTodayISO();
        let targetMins = isToday ? getTehranNowMinutes() : 8 * 60;

        if (!isToday) {
            const timed = getBlocksForDate(uiState.selectedDate).filter(b => b.start !== null && b.end !== null);
            if (timed.length) targetMins = timed[0].start;
        }

        const top = Math.max(0, Math.round((targetMins - rangeStart) * pxPerMin) - 130);
        uiState.needsAutoScroll = false;

        requestAnimationFrame(() => {
            try { scrollArea.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' }); }
            catch (_) { scrollArea.scrollTop = top; }
        });
    }

    function ensureOverlay() {
        let overlay = document.getElementById('tltb-overlay');
        if (!overlay) {
            overlay = document.createElement('section');
            overlay.id = 'tltb-overlay';
            overlay.setAttribute('aria-label', 'تقویم Tilo');
            bindDelegatedEvents(overlay);
            document.body.appendChild(overlay);
        }
        return overlay;
    }

    function renderOverlay() {
        const overlay = ensureOverlay();
        const prevScroll = overlay.querySelector('.tltb-scroll-area');
        const savedScrollTop = prevScroll ? prevScroll.scrollTop : 0;

        overlay.classList.toggle('open', uiState.isOpen);
        overlay.classList.toggle('is-sheet-open', uiState.isOpen && (uiState.toolsOpen || uiState.sheetOpen || uiState.datePickerOpen));
        if (!uiState.isOpen) return;

        const dayBlocks = getBlocksForDate(uiState.selectedDate);
        const untimedBlocks = dayBlocks.filter(b => b.start === null || b.end === null);
        const isDay = uiState.viewMode === 'day';

        let bodyHtml = '';
        if (uiState.viewMode === 'day') bodyHtml = renderDayGrid(dayBlocks);
        else if (uiState.viewMode === 'week') bodyHtml = renderWeekGrid();
        else if (uiState.viewMode === 'month') bodyHtml = renderMonthGrid();
        else bodyHtml = renderAgendaView();

        overlay.innerHTML = `
            ${renderTopBar()}
            ${renderStatusStrip(dayBlocks)}
            ${isDay ? renderAllDayBar(untimedBlocks) : ''}

            <div class="tltb-scroll-area ${isDay ? 'pad-grid' : 'pad-std'}">
                <div class="tltb-container">${bodyHtml}</div>
            </div>

            <button type="button" class="tltb-fab-add" data-act="open-add" aria-label="افزودن برنامه">
                ${ICONS.plus}
                <span>افزودن برنامه</span>
            </button>

            ${renderAddEditSheet()}
            ${renderToolsSheet(dayBlocks)}
            ${renderDatePickerSheet()}
        `;

        if (uiState.needsAutoScroll && (uiState.viewMode === 'day' || uiState.viewMode === 'week')) {
            autoScrollGrid(overlay, true);
        } else {
            const newScroll = overlay.querySelector('.tltb-scroll-area');
            if (newScroll && savedScrollTop > 0) newScroll.scrollTop = savedScrollTop;
        }
    }

    /* ==================== رویدادها با Event Delegation (یک‌بار ثبت، بدون تداخل و نشت) ==================== */

    function bindDelegatedEvents(overlay) {
        overlay.addEventListener('click', e => {
            e.stopPropagation();

            // بستن با کلیک روی پس‌زمینه تیره
            if (e.target.id === 'tltb-sheet-backdrop') { uiState.sheetOpen = false; renderOverlay(); return; }
            if (e.target.id === 'tltb-tools-backdrop') { uiState.toolsOpen = false; renderOverlay(); return; }
            if (e.target.id === 'tltb-dp-backdrop') { uiState.datePickerOpen = false; renderOverlay(); return; }

            const target = e.target.closest('[data-act]');
            if (!target || !overlay.contains(target)) return;
            if (target.tagName === 'BUTTON') e.preventDefault();

            const act = target.getAttribute('data-act');

            switch (act) {
                case 'close-planner':
                    closePlanner();
                    break;
                case 'jump-today': {
                    const today = getTehranTodayISO();
                    uiState.selectedDate = today;
                    uiState.weekStartISO = getSaturdayOfWeekISO(today);
                    uiState.needsAutoScroll = true;
                    renderOverlay();
                    break;
                }
                case 'nav-period':
                    navigatePeriod(Number(target.getAttribute('data-delta')) || 1);
                    renderOverlay();
                    break;
                case 'set-view': {
                    const v = target.getAttribute('data-view');
                    if (['day', 'week', 'month', 'agenda'].includes(v)) {
                        uiState.viewMode = v;
                        if (v === 'day' || v === 'week') uiState.needsAutoScroll = true;
                        renderOverlay();
                    }
                    break;
                }
                case 'select-date': {
                    uiState.selectedDate = target.getAttribute('data-date');
                    uiState.weekStartISO = getSaturdayOfWeekISO(uiState.selectedDate);
                    uiState.needsAutoScroll = true;
                    renderOverlay();
                    break;
                }
                case 'jump-day': {
                    uiState.selectedDate = target.getAttribute('data-date');
                    uiState.weekStartISO = getSaturdayOfWeekISO(uiState.selectedDate);
                    uiState.viewMode = 'day';
                    uiState.needsAutoScroll = true;
                    renderOverlay();
                    break;
                }
                case 'open-dp': {
                    uiState.datePickerTarget = target.getAttribute('data-target') || 'nav';
                    const base = uiState.datePickerTarget === 'form' ? uiState.form.date : uiState.selectedDate;
                    uiState.datePickerMonthISO = getPersianMonthStartISO(base);
                    uiState.datePickerOpen = true;
                    renderOverlay();
                    break;
                }
                case 'close-dp':
                    uiState.datePickerOpen = false;
                    renderOverlay();
                    break;
                case 'dp-month':
                    uiState.datePickerMonthISO = shiftPersianMonthISO(uiState.datePickerMonthISO, Number(target.getAttribute('data-delta')) || 1);
                    renderOverlay();
                    break;
                case 'pick-dp-date': {
                    const picked = target.getAttribute('data-date');
                    if (uiState.datePickerTarget === 'form') {
                        uiState.form.date = picked;
                    } else {
                        uiState.selectedDate = picked;
                        uiState.weekStartISO = getSaturdayOfWeekISO(picked);
                        uiState.needsAutoScroll = true;
                    }
                    uiState.datePickerOpen = false;
                    renderOverlay();
                    break;
                }
                case 'open-add':
                    openAddOrEditSheet(null);
                    break;
                case 'add-slot':
                    openAddOrEditSheet(null, {
                        date: target.getAttribute('data-date') || uiState.selectedDate,
                        start: Number(target.getAttribute('data-start')),
                        end: Number(target.getAttribute('data-end'))
                    });
                    break;
                case 'edit-block': {
                    const blk = uiState.store.blocks.find(b => b.id === target.getAttribute('data-id'));
                    if (blk) openAddOrEditSheet(blk);
                    break;
                }
                case 'toggle-done':
                    toggleBlockDone(target.getAttribute('data-id'));
                    renderOverlay();
                    break;
                case 'close-sheet':
                    uiState.sheetOpen = false;
                    renderOverlay();
                    break;
                case 'open-tools':
                    uiState.activeTool = target.getAttribute('data-tool') || 'paste';
                    uiState.sheetOpen = false;
                    uiState.datePickerOpen = false;
                    uiState.toolsOpen = true;
                    renderOverlay();
                    break;
                case 'close-tools':
                    uiState.toolsOpen = false;
                    renderOverlay();
                    break;
                case 'pick-tool':
                    uiState.activeTool = target.getAttribute('data-tool') || 'paste';
                    renderOverlay();
                    break;
                case 'pick-cat': {
                    const catId = target.getAttribute('data-cat');
                    if (CATEGORIES[catId]) {
                        uiState.form.category = catId;
                        uiState.form.color = CATEGORIES[catId].defaultColor;
                        renderOverlay();
                    }
                    break;
                }
                case 'pick-color':
                    uiState.form.color = normalizeHex6(target.getAttribute('data-color'));
                    renderOverlay();
                    break;
                case 'quick-start': {
                    const h = Number(target.getAttribute('data-h'));
                    const m = Number(target.getAttribute('data-m'));
                    const prev = getFormStartEndMinutes();
                    const dur = prev.end > prev.start ? (prev.end - prev.start) : 60;
                    const ep = minutesToTimeParts(Math.min(1435, h * 60 + m + dur));
                    uiState.form.startH = h; uiState.form.startM = m;
                    uiState.form.endH = ep.h; uiState.form.endM = ep.m;
                    renderOverlay();
                    break;
                }
                case 'quick-dur': {
                    const dur = Number(target.getAttribute('data-dur')) || 60;
                    const ep = minutesToTimeParts(Math.min(1435, uiState.form.startH * 60 + uiState.form.startM + dur));
                    uiState.form.endH = ep.h; uiState.form.endM = ep.m;
                    renderOverlay();
                    break;
                }
                case 'fix-overlap': {
                    const newStart = Number(target.getAttribute('data-end'));
                    const prev = getFormStartEndMinutes();
                    const dur = Math.max(15, prev.end > prev.start ? prev.end - prev.start : 60);
                    const sp = minutesToTimeParts(Math.min(1435 - Math.min(dur, 1435), newStart));
                    const ep = minutesToTimeParts(Math.min(1435, sp.h * 60 + sp.m + dur));
                    uiState.form.startH = sp.h; uiState.form.startM = sp.m;
                    uiState.form.endH = ep.h; uiState.form.endM = ep.m;
                    renderOverlay();
                    break;
                }
                case 'sheet-move': {
                    if (!uiState.editingBlockId) break;
                    if (moveBlockOrder(uiState.editingBlockId, Number(target.getAttribute('data-dir')))) {
                        const updated = uiState.store.blocks.find(b => b.id === uiState.editingBlockId);
                        if (updated) openAddOrEditSheet(updated);
                    }
                    break;
                }
                case 'sheet-nudge': {
                    const delta = Number(target.getAttribute('data-delta')) || 0;
                    const prev = getFormStartEndMinutes();
                    const dur = Math.max(15, prev.end > prev.start ? prev.end - prev.start : 60);
                    const nextStart = Math.max(0, Math.min(1435 - dur, prev.start + delta));
                    const sp = minutesToTimeParts(nextStart);
                    const ep = minutesToTimeParts(Math.min(1435, nextStart + dur));
                    uiState.form.startH = sp.h; uiState.form.startM = sp.m;
                    uiState.form.endH = ep.h; uiState.form.endM = ep.m;
                    renderOverlay();
                    break;
                }
                case 'send-timer-one':
                    sendBlocksToStudyTimer([target.getAttribute('data-id')]);
                    break;
                case 'del-block':
                    if (!window.confirm('این برنامه به سطل بازیابی منتقل شود؟')) break;
                    deleteBlockToTrash(target.getAttribute('data-id'));
                    uiState.sheetOpen = false;
                    renderOverlay();
                    break;
                case 'submit-form': {
                    if (uiState.submitting) break;
                    const title = uiState.form.title.trim();
                    if (!title) { showToast('عنوان برنامه را وارد کنید'); break; }
                    let start = null, end = null;
                    if (uiState.form.hasTime) {
                        const res = getFormStartEndMinutes();
                        start = res.start; end = res.end;
                        if (end <= start) { showToast('ساعت پایان باید بعد از ساعت شروع باشد'); break; }
                    }
                    uiState.submitting = true;
                    upsertBlock({
                        id: uiState.editingBlockId,
                        date: uiState.form.date || uiState.selectedDate,
                        title,
                        note: uiState.form.note,
                        category: uiState.form.category,
                        color: normalizeHex6(uiState.form.color),
                        start, end,
                        done: uiState.form.done,
                        domino: uiState.form.domino,
                        isDomino: uiState.form.domino
                    });
                    uiState.selectedDate = uiState.form.date || uiState.selectedDate;
                    uiState.weekStartISO = getSaturdayOfWeekISO(uiState.selectedDate);
                    uiState.sheetOpen = false;
                    uiState.submitting = false;
                    renderOverlay();
                    break;
                }
                case 'preview-paste': {
                    const parsed = parseScheduleText(uiState.pasteRaw);
                    if (!parsed || !parsed.blocks.length) { showToast('برنامه‌ای در متن پیدا نشد'); break; }
                    if (parsed.detectedTarget) uiState.pasteTargetMode = parsed.detectedTarget;
                    if (parsed.detectedApplyMode) uiState.pasteApplyMode = parsed.detectedApplyMode;
                    uiState.pastePreview = parsed;
                    renderOverlay();
                    break;
                }
                case 'paste-all': {
                    const val = target.getAttribute('data-val') === '1';
                    uiState.pastePreview?.blocks?.forEach(b => { b.selected = val; });
                    renderOverlay();
                    break;
                }
                case 'apply-paste': {
                    if (!uiState.pastePreview?.blocks?.length) break;
                    const chosen = uiState.pastePreview.blocks.filter(b => b.selected);
                    if (!chosen.length) { showToast('هیچ برنامه‌ای انتخاب نشده است'); break; }
                    if (chosen.some(b => !b.title || (b.start !== null && b.end !== null && b.end <= b.start))) {
                        showToast('تیک موارد خطادار را بردارید یا متن را اصلاح کنید');
                        break;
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
                    uiState.toolsOpen = false;
                    uiState.needsAutoScroll = true;
                    renderOverlay();
                    showToast(`${toFaDigits(newBlocks.length)} برنامه ذخیره شد`);
                    break;
                }
                case 'exec-delay':
                    if (applyBatchShift(uiState.selectedDate, Number(target.getAttribute('data-delta'))) > 0) uiState.toolsOpen = false;
                    renderOverlay();
                    break;
                case 'exec-custom-delay': {
                    const sign = Number(target.getAttribute('data-sign')) || 1;
                    const val = Math.abs(parseInt(toEnDigits(uiState.customDelayInput), 10) || 0);
                    if (!val) { showToast('مقدار دقیقه را وارد کنید'); break; }
                    if (applyBatchShift(uiState.selectedDate, sign * val) > 0) uiState.toolsOpen = false;
                    renderOverlay();
                    break;
                }
                case 'exec-routine': {
                    const srcBlocks = getBlocksForDate(uiState.selectedDate);
                    if (!srcBlocks.length) { showToast('روز مبدأ خالی است'); break; }
                    const targetDate = resolveTargetDateFromMode(uiState.routineTarget);
                    if (targetDate === uiState.selectedDate) { showToast('مبدأ و مقصد یکسان هستند'); break; }
                    if (uiState.routineMode === 'replace' && !window.confirm('برنامه فعلی روز مقصد جایگزین شود؟')) break;
                    const cloned = srcBlocks.map(b => ({ ...b, id: generateId('blk'), date: targetDate, done: false }));
                    let nextAll = [...uiState.store.blocks];
                    if (uiState.routineMode === 'replace') nextAll = nextAll.filter(b => b.date !== targetDate);
                    uiState.store.blocks = enforceSingleDominoPerDay([...nextAll, ...cloned]);
                    uiState.store = saveStore(uiState.store, { backup: true });
                    uiState.toolsOpen = false;
                    renderOverlay();
                    showToast(`کپی شد به ${getPersianDateInfo(targetDate).weekday}`);
                    break;
                }
                case 'send-timer-multi':
                    if (sendBlocksToStudyTimer(Object.keys(uiState.selectedForTimer))) uiState.toolsOpen = false;
                    renderOverlay();
                    break;
                case 'save-review': {
                    const note = overlay.querySelector('#tltb-review-note')?.value || '';
                    const dayBlocks = getBlocksForDate(uiState.selectedDate);
                    uiState.store.finalized[uiState.selectedDate] = { note: note.trim(), completedAt: Date.now() };
                    uiState.store = saveStore(uiState.store);
                    saveNightReviewToNotes(uiState.selectedDate, note, dayBlocks.filter(b => b.done).length, dayBlocks.length);
                    showToast('بازبینی شب ذخیره شد');
                    break;
                }
                case 'carry-tomorrow': {
                    const undone = getBlocksForDate(uiState.selectedDate).filter(b => !b.done);
                    if (!undone.length) break;
                    const tomorrow = addDaysISO(uiState.selectedDate, 1);
                    const moved = undone.map(b => ({ ...b, id: generateId('blk'), date: tomorrow, domino: false, isDomino: false }));
                    uiState.store.blocks.push(...moved);
                    uiState.store = saveStore(uiState.store, { backup: true });
                    uiState.toolsOpen = false;
                    renderOverlay();
                    showToast(`${toFaDigits(moved.length)} برنامه ناتمام به فردا منتقل شد`);
                    break;
                }
                case 'export-json': {
                    const blob = new Blob([JSON.stringify(uiState.store, null, 2)], { type: 'application/json' });
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = `tilo-timeblock-${getTehranTodayISO()}.json`;
                    a.click();
                    break;
                }
                case 'restore-backup': {
                    const raw = localStorage.getItem(BACKUP_KEY);
                    if (!raw || !window.confirm('آخرین پشتیبان خودکار بازگردانی شود؟')) break;
                    uiState.store = saveStore(raw, { backup: false });
                    renderOverlay();
                    showToast('پشتیبان خودکار بازگردانی شد');
                    break;
                }
                case 'restore-trash':
                    restoreFromTrash(target.getAttribute('data-id'));
                    renderOverlay();
                    break;
                case 'empty-trash':
                    if (!window.confirm('کل سطل بازیابی برای همیشه پاک شود؟')) break;
                    uiState.store.trash = [];
                    uiState.store = saveStore(uiState.store);
                    renderOverlay();
                    showToast('سطل بازیابی خالی شد');
                    break;
            }
        });

        overlay.addEventListener('input', e => {
            e.stopPropagation();
            const id = e.target.id;
            if (id === 'tltb-form-title') uiState.form.title = e.target.value;
            else if (id === 'tltb-form-note') uiState.form.note = e.target.value;
            else if (id === 'tltb-paste-textarea') uiState.pasteRaw = e.target.value;
            else if (id === 'tltb-custom-delay-input') uiState.customDelayInput = e.target.value;
            else if (id === 'tltb-form-color-input') uiState.form.color = normalizeHex6(e.target.value);
        });

        overlay.addEventListener('change', e => {
            e.stopPropagation();
            const el = e.target;
            const id = el.id;

            if (id === 'tltb-form-hastime') { uiState.form.hasTime = el.checked; renderOverlay(); return; }
            if (id === 'tltb-form-domino') { uiState.form.domino = el.checked; return; }
            if (id === 'tltb-form-done') { uiState.form.done = el.checked; return; }
            if (id === 'tltb-form-sh') { uiState.form.startH = Number(el.value); renderOverlay(); return; }
            if (id === 'tltb-form-sm') { uiState.form.startM = Number(el.value); renderOverlay(); return; }
            if (id === 'tltb-form-eh') { uiState.form.endH = Number(el.value); renderOverlay(); return; }
            if (id === 'tltb-form-em') { uiState.form.endM = Number(el.value); renderOverlay(); return; }
            if (id === 'tltb-form-color-input') {
                const hex = normalizeHex6(el.value);
                uiState.form.color = hex;
                rememberCustomColor(hex);
                renderOverlay();
                return;
            }
            if (id === 'tltb-paste-target') { uiState.pasteTargetMode = el.value; renderOverlay(); return; }
            if (id === 'tltb-paste-mode') { uiState.pasteApplyMode = el.value; renderOverlay(); return; }
            if (id === 'tltb-routine-target') { uiState.routineTarget = el.value; return; }
            if (id === 'tltb-routine-mode') { uiState.routineMode = el.value; return; }

            if (id === 'tltb-import-file') {
                const file = el.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = ev => {
                    try {
                        uiState.store = saveStore(JSON.parse(ev.target.result), { backup: true });
                        renderOverlay();
                        showToast('فایل پشتیبان بازیابی شد');
                    } catch (_) {
                        showToast('فایل پشتیبان معتبر نیست');
                    }
                };
                reader.readAsText(file);
                return;
            }

            if (el.hasAttribute('data-paste-chk')) {
                const idx = Number(el.getAttribute('data-paste-chk'));
                if (uiState.pastePreview?.blocks?.[idx]) {
                    uiState.pastePreview.blocks[idx].selected = el.checked;
                    renderOverlay();
                }
                return;
            }
            if (el.hasAttribute('data-timer-chk')) {
                const bid = el.getAttribute('data-timer-chk');
                if (el.checked) uiState.selectedForTimer[bid] = true;
                else delete uiState.selectedForTimer[bid];
            }
        });
    }

    /* ==================== باز و بسته کردن، اتصال لانچر و API عمومی ==================== */

    function openPlanner(dateISO = null) {
        uiState.store = loadStore();
        uiState.customColors = loadCustomColors();
        if (dateISO && /^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
            uiState.selectedDate = dateISO;
            uiState.weekStartISO = getSaturdayOfWeekISO(dateISO);
        }
        if (!uiState.isOpen) {
            lockBackgroundScroll();
            uiState.isOpen = true;
            uiState.toolsOpen = false;
            uiState.sheetOpen = false;
            uiState.datePickerOpen = false;
            uiState.needsAutoScroll = true;
            try { document.body.classList.add('tltb-planner-open'); } catch (_) {}
        }
        renderOverlay();
    }

    function closePlanner() {
        if (!uiState.isOpen) return;
        uiState.isOpen = false;
        uiState.sheetOpen = false;
        uiState.toolsOpen = false;
        uiState.datePickerOpen = false;
        renderOverlay();
        unlockBackgroundScroll();
        try { document.body.classList.remove('tltb-planner-open'); } catch (_) {}
    }

    function togglePlanner() {
        if (uiState.isOpen) closePlanner();
        else openPlanner();
    }

    function openTools(tabId = 'paste') {
        if (!uiState.isOpen) openPlanner();
        uiState.activeTool = tabId;
        uiState.sheetOpen = false;
        uiState.datePickerOpen = false;
        uiState.toolsOpen = true;
        renderOverlay();
    }

    function mountLauncher() {
        injectStyles();
        if (!document.getElementById('tltb-fab-hide-style')) {
            const s = document.createElement('style');
            s.id = 'tltb-fab-hide-style';
            s.textContent = 'body.tltb-planner-open #tn2-fab,body.tltb-planner-open #tilo-martell-launcher,body.tltb-planner-open #tltb-floating-launcher,body.tltb-planner-open #tltb-launcher-btn,body.tltb-planner-open nav.soft-card{display:none!important;pointer-events:none!important}';
            document.head.appendChild(s);
        }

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
                btn.textContent = 'تقویم زندگی';
                btn.addEventListener('click', e => { e.preventDefault(); openPlanner(); });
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
            btn.textContent = 'تقویم';
            btn.addEventListener('click', e => { e.preventDefault(); openPlanner(); });
            wrap.appendChild(btn);
            document.body.appendChild(wrap);
        }
    }

    const publicApi = {
        open: openPlanner,
        close: closePlanner,
        toggle: togglePlanner,
        openTools,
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
        if (uiState.isOpen && !uiState.sheetOpen) renderOverlay();
    });

    setInterval(() => {
        if (uiState.isOpen && !uiState.sheetOpen && !uiState.toolsOpen && !uiState.datePickerOpen && (uiState.viewMode === 'day' || uiState.viewMode === 'week')) {
            renderOverlay();
        }
    }, 60000);

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && uiState.isOpen) {
            e.preventDefault();
            if (uiState.datePickerOpen) { uiState.datePickerOpen = false; renderOverlay(); }
            else if (uiState.sheetOpen) { uiState.sheetOpen = false; renderOverlay(); }
            else if (uiState.toolsOpen) { uiState.toolsOpen = false; renderOverlay(); }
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
