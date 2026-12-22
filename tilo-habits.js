/**
 * tilo-habits.js (v5-fixed — Atomic Habits Audit, Text Importer, Custom HEX Colors, Behavior Report & Zero-Lock Fix)
 * ماژول مستقل عادت‌ها، کارهای روزانه و لیست کارها برای وب‌اپ فارسی tilo
 * کلید ذخیره‌سازی اختصاصی: tilo_habits_v1 (کاملاً جدا از tilo_martell_planner)
 * منطقه زمانی: Asia/Tehran | شروع هفته: شنبه (۰ = شنبه ... ۶ = جمعه)
 */
(function () {
    'use strict';

    if (window.__TILO_HABITS_LOADED__) return;
    window.__TILO_HABITS_LOADED__ = true;

    const STORAGE_KEY = 'tilo_habits_v1';
    const CUSTOM_COLORS_KEY = 'tilo_habits_colors_v1';
    const SCHEMA_VERSION = 4;
    const MAX_UNDO = 30;
    const WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
    const WEEKDAYS_FULL = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
    const TAB_ORDER = ['habits', 'dailies', 'todos'];

    // پالت ۱۰ رنگ پیشنهادی هماهنگ با طراحی Tilo
    const TILO_HABIT_COLORS = [
        { hex: '#5F987C', name: 'سبز مریم‌گلی' },
        { hex: '#6489B8', name: 'آبی آرام' },
        { hex: '#9276B8', name: 'بنفش ملایم' },
        { hex: '#D99158', name: 'نارنجی گرم' },
        { hex: '#C6A64B', name: 'زرد طلایی' },
        { hex: '#C7839A', name: 'صورتی ملایم' },
        { hex: '#55A6A0', name: 'فیروزه‌ای' },
        { hex: '#C87575', name: 'قرمز ملایم' },
        { hex: '#84909D', name: 'خاکستری' },
        { hex: '#38745B', name: 'سبز تیره' }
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
        completed: { id: 'completed', label: 'تکمیل‌شده' },
        archived: { id: 'archived', label: 'آرشیوشده' }
    };

    const SKIP_REASONS = [
        { id: 'forgot', label: 'فراموش کردم', advice: 'نشانه (Cue) عادت را واضح‌تر کن یا آن را به یک عادت تثبیت‌شده قبلی بچسبان (Habit Stacking).' },
        { id: 'bad_time', label: 'زمان مناسبی انتخاب نکرده بودم', advice: 'ساعت یا جایگاه اجرای عادت در روز را به زمانی خلوت‌تر و قابل‌پیش‌بینی‌تر منتقل کن.' },
        { id: 'too_hard', label: 'عادت بیش از حد سخت بود', advice: 'در دوره بعدی مدت زمان را کمتر کن و در روزهای شلوغ فقط روی نسخه حداقلی (۲ دقیقه‌ای) تمرکز کن.' },
        { id: 'no_cue', label: 'نشانه مناسبی نداشتم', advice: 'یک نشانه محیطی مشخص (مثل گذاشتن کتاب روی میز یا یادآور ثابت) تعریف کن.' },
        { id: 'tired', label: 'خسته بودم', advice: 'عادت را به زمان‌هایی با انرژی بالاتر (مثل صبح یا بعد از استراحت کوتاه) منتقل کن.' },
        { id: 'low_motivation', label: 'انگیزه یا پاداش کافی نداشتم', advice: 'جمله هویتی را مرور کن و یک پاداش فوری و دلپذیر بلافاصله بعد از انجام عادت بگذار.' },
        { id: 'other', label: 'مانع دیگری وجود داشت', advice: 'محیط را ساده‌تر کن تا اصطکاک شروع عادت به حداقل برسد و یادداشت روزانه موانع را بنویس.' }
    ];

    const PRIORITIES = {
        high: { id: 'high', label: 'زیاد', rank: 0 },
        medium: { id: 'medium', label: 'متوسط', rank: 1 },
        low: { id: 'low', label: 'کم', rank: 2 }
    };

    const ICONS = {
        check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
        plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
        close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>',
        search: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>',
        filter: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M6 12h12M10 18h4"/></svg>',
        undo: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
        habitsNav: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><line x1="12" y1="4" x2="12" y2="20"/><path d="M6.5 12h3M8 10.5v3M14.5 12h3"/></svg>',
        dailiesNav: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M8 14h2M14 14h2M8 17.5h2M14 17.5h2"/></svg>',
        todosNav: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.2l2.4 2.4 4.8-5.1"/></svg>',
        calNav: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 9h18"/><path d="M7.5 13h9M7.5 16.5h5"/></svg>',
        trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
        edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
        paste: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/></svg>'
    };

    /* ==================== ابزارهای تاریخ، رنگ و رشته ==================== */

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
    function normFa(str) {
        return String(str ?? '')
            .replace(/[\u200c\u200d\u200e\u200f\u0640]/g, '')
            .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\s+/g, ' ').trim().toLowerCase();
    }
    function generateId(prefix) {
        return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    }
    function coerceHexInput(val) {
        const s = String(val || '').trim();
        if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(s)) return s;
        if (/^([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(s)) return `#${s}`;
        return '';
    }
    function isValidHex(color) {
        return Boolean(coerceHexInput(color));
    }
    function normalizeHex6(color, fallback) {
        const c = coerceHexInput(color);
        if (/^#[0-9a-fA-F]{6}$/.test(c)) return c.toUpperCase();
        if (/^#[0-9a-fA-F]{3}$/.test(c)) return `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`.toUpperCase();
        return (fallback || '#5F987C').toUpperCase();
    }
    function getContrastColor(hex) {
        const safe = normalizeHex6(hex);
        const r = parseInt(safe.slice(1, 3), 16);
        const g = parseInt(safe.slice(3, 5), 16);
        const b = parseInt(safe.slice(5, 7), 16);
        return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.68 ? '#18211C' : '#FFFFFF';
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
    function diffDaysISO(fromISO, toISO) {
        return Math.round((parseISOToUTCNoon(toISO).getTime() - parseISOToUTCNoon(fromISO).getTime()) / 86400000);
    }
    function getTehranDayIndex(iso) {
        return (parseISOToUTCNoon(iso).getUTCDay() + 1) % 7; // شنبه=0 ... جمعه=6
    }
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
            const presets = new Set(TILO_HABIT_COLORS.map(c => c.hex.toUpperCase()));
            return arr.filter(isValidHex).map(c => normalizeHex6(c)).filter((c, i, a) => !presets.has(c) && a.indexOf(c) === i).slice(0, 8);
        } catch (_) { return []; }
    }
    function rememberCustomColor(hex) {
        if (!isValidHex(hex)) return;
        const norm = normalizeHex6(hex);
        if (TILO_HABIT_COLORS.some(c => c.hex.toUpperCase() === norm)) return;
        const next = [norm, ...uiState.customColors.filter(c => c !== norm)].slice(0, 8);
        uiState.customColors = next;
        try { window.localStorage.setItem(CUSTOM_COLORS_KEY, JSON.stringify(next)); } catch (_) {}
    }

    /* ==================== پارسر محلی ورود عادت از متن ChatGPT ==================== */

    function parseDaysFromText(val) {
        const t = normFa(val);
        if (!t) return [0, 1, 2, 3, 4, 5, 6];
        if (t.includes('هر روز') || t.includes('روزانه') || t.includes('همه روز')) return [0, 1, 2, 3, 4, 5, 6];
        if (t.includes('شنبه تا چهارشنبه')) return [0, 1, 2, 3, 4];
        if (t.includes('شنبه تا پنجشنبه')) return [0, 1, 2, 3, 4, 5];
        if (t.includes('آخر هفته')) return [5, 6];

        const found = new Set();
        const tokens = t.split(/[،,\/\-\|\s]+/).filter(Boolean);
        tokens.forEach(tok => {
            if (tok === 'ش' || tok === 'شنبه') found.add(0);
            else if (tok === 'ی' || tok.includes('یک')) found.add(1);
            else if (tok === 'د' || tok.includes('دو')) found.add(2);
            else if (tok === 'س' || tok.includes('سه')) found.add(3);
            else if (tok === 'چ' || tok.includes('چهار')) found.add(4);
            else if (tok === 'پ' || tok.includes('پنج')) found.add(5);
            else if (tok === 'ج' || tok.includes('جمع')) found.add(6);
        });
        if (!found.size) {
            if (t.includes('یکشنبه') || t.includes('یک شنبه')) found.add(1);
            if (t.includes('دوشنبه') || t.includes('دو شنبه')) found.add(2);
            if (t.includes('سهشنبه') || t.includes('سه شنبه')) found.add(3);
            if (t.includes('چهارشنبه') || t.includes('چهار شنبه')) found.add(4);
            if (t.includes('پنجشنبه') || t.includes('پنج شنبه')) found.add(5);
            if (t.includes('جمعه')) found.add(6);
            if (/(?:^|\s|،|,)شنبه(?:\s|$|،|,)/.test(t)) found.add(0);
        }
        return found.size ? Array.from(found).sort((a, b) => a - b) : [0, 1, 2, 3, 4, 5, 6];
    }

    function parseCategoryFromText(val) {
        const t = normFa(val);
        if (!t) return 'routine';
        if (t.includes('مطالعه') || t.includes('درس') || t.includes('کتاب') || t.includes('یادگیری') || t.includes('زبان')) return 'study';
        if (t.includes('سلامت') || t.includes('ورزش') || t.includes('تغذیه') || t.includes('خواب') || t.includes('آب')) return 'health';
        if (t.includes('تمرکز') || t.includes('ذهن') || t.includes('مدیتیشن') || t.includes('آرامش')) return 'mind';
        if (t.includes('کار') || t.includes('شغل') || t.includes('بهره') || t.includes('پروژه')) return 'work';
        if (t.includes('روتین') || t.includes('روزانه') || t.includes('عادت')) return 'routine';
        return 'other';
    }

    function parseColorFromText(val) {
        const raw = String(val || '').trim();
        const hexMatch = raw.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/);
        if (hexMatch) return normalizeHex6(hexMatch[0]);
        const t = normFa(raw);
        for (const c of TILO_HABIT_COLORS) {
            if (t.includes(normFa(c.name))) return c.hex;
        }
        if (t.includes('سبز')) return '#5F987C';
        if (t.includes('آبی')) return '#6489B8';
        if (t.includes('بنفش')) return '#9276B8';
        if (t.includes('نارنجی')) return '#D99158';
        if (t.includes('زرد') || t.includes('طلایی')) return '#C6A64B';
        if (t.includes('صورتی')) return '#C7839A';
        if (t.includes('فیروزه')) return '#55A6A0';
        if (t.includes('قرمز')) return '#C87575';
        if (t.includes('خاکستری')) return '#84909D';
        return '#5F987C';
    }

    function parseHabitText(rawText) {
        const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
        const extracted = {
            title: '', note: '', identity: '', category: 'routine',
            cueTime: '', days: [0, 1, 2, 3, 4, 5, 6], durationMins: 0,
            minVersion: '', trialDays: 0, color: '#5F987C',
            cue: '', craving: '', response: '', reward: '',
            foundFields: 0
        };

        const fieldRules = [
            { field: 'title', exact: ['نام عادت', 'عنوان عادت', 'عادت', 'نام', 'عنوان', 'habit', 'name', 'title'], partial: ['نام عادت', 'عنوان عادت'] },
            { field: 'note', exact: ['توضیحات و هدف', 'توضیحات', 'توضیح', 'هدف عادت', 'هدف', 'description', 'goal', 'note'], partial: ['توضیحات', 'هدف عادت', 'هدف'] },
            { field: 'identity', exact: ['هویت موردنظر', 'هویت مورد نظر', 'هویت', 'identity'], partial: ['هویت', 'identity'] },
            { field: 'category', exact: ['دسته‌بندی', 'دسته بندی', 'دسته', 'category'], partial: ['دستهبندی', 'دسته بندی', 'category'] },
            { field: 'minVersion', exact: ['نسخه حداقلی عادت', 'نسخه حداقلی', 'حداقلی', 'حداقل', 'minimum', 'min'], partial: ['نسخه حداقلی', 'حداقلی', 'minimum'] },
            { field: 'cue', exact: ['نشانه شروع عادت', 'نشانه شروع', 'نشانه cue', 'cue', 'نشانه'], partial: ['نشانه شروع', 'cue'] },
            { field: 'craving', exact: ['دلیل و اشتیاق', 'اشتیاق craving', 'اشتیاق', 'انگیزه', 'craving'], partial: ['اشتیاق', 'انگیزه', 'craving'] },
            { field: 'response', exact: ['رفتار واقعی', 'پاسخ response', 'پاسخ', 'رفتار', 'response'], partial: ['رفتار واقعی', 'پاسخ', 'response'] },
            { field: 'reward', exact: ['پاداش reward', 'پاداش', 'جایزه', 'reward'], partial: ['پاداش', 'جایزه', 'reward'] },
            { field: 'cueTime', exact: ['زمان یا نشانه اجرای عادت', 'زمان یا نشانه', 'زمان اجرا', 'زمان', 'ساعت', 'time'], partial: ['زمان اجرا', 'زمان یا نشانه', 'ساعت'] },
            { field: 'days', exact: ['تکرار', 'روزهای هفته', 'روزهای فعال', 'روزها', 'repeat', 'days'], partial: ['تکرار', 'روزهای هفته', 'روزهای فعال'] },
            { field: 'durationMins', exact: ['مدت زمان موردنیاز', 'مدت زمان', 'مدت', 'دقیقه', 'duration'], partial: ['مدت زمان', 'duration'] },
            { field: 'trialDays', exact: ['مدت دوره آزمایشی', 'دوره آزمایشی', 'آزمایشی', 'دوره', 'trial'], partial: ['دوره آزمایشی', 'آزمایشی', 'trial'] },
            { field: 'color', exact: ['کد رنگ', 'رنگ پیشنهادی', 'رنگ', 'color', 'hex'], partial: ['کد رنگ', 'رنگ', 'color'] }
        ];

        function matchField(keyNorm) {
            for (const r of fieldRules) {
                if (r.exact.some(lbl => keyNorm === normFa(lbl))) return r.field;
            }
            for (const r of fieldRules) {
                if (r.partial.some(lbl => keyNorm.includes(normFa(lbl)))) return r.field;
            }
            if (keyNorm.includes('نشانه')) return 'cue';
            return null;
        }

        lines.forEach(line => {
            const clean = line.replace(/^[\-\*•\s\d۰-۹\.\)]+/, '').trim();
            if (!clean) return;
            const sepIdx = clean.indexOf(':') !== -1 ? clean.indexOf(':') : clean.indexOf('：');
            if (sepIdx === -1) return;

            const keyRaw = normFa(clean.slice(0, sepIdx).replace(/[\(\)\[\]\*_\x60]/g, ' '));
            const valRaw = clean.slice(sepIdx + 1).replace(/^\*+|\*+$/g, '').trim();
            if (!keyRaw || !valRaw) return;

            const field = matchField(keyRaw);
            if (!field) return;

            if (field === 'category') extracted.category = parseCategoryFromText(valRaw);
            else if (field === 'days') extracted.days = parseDaysFromText(valRaw);
            else if (field === 'color') extracted.color = parseColorFromText(valRaw);
            else if (field === 'durationMins') {
                const m = toEnDigits(valRaw).match(/\d+/);
                extracted.durationMins = m ? Math.min(600, parseInt(m[0], 10)) : 0;
            } else if (field === 'trialDays') {
                const m = toEnDigits(valRaw).match(/\d+/);
                extracted.trialDays = m ? Math.min(365, parseInt(m[0], 10)) : 0;
            } else {
                extracted[field] = valRaw;
            }
            extracted.foundFields++;
        });

        if (!extracted.cueTime && extracted.cue) extracted.cueTime = extracted.cue;
        if (!extracted.cue && extracted.cueTime) extracted.cue = extracted.cueTime;
        return extracted;
    }

    const CHATGPT_TEMPLATE = `نام عادت: مطالعه کتاب غیردرسی
توضیحات و هدف: افزایش دانش و تمرکز عمیق روزانه
هویت موردنظر: من فردی کتاب‌خوان و متمرکز هستم
دسته‌بندی: مطالعه و یادگیری
نشانه (Cue): بعد از ناهار، روی میز مطالعه
اشتیاق (Craving): حس پیشرفت و آرامش ذهنی
پاسخ (Response): خواندن ۱۰ صفحه با تمرکز
پاداش (Reward): یک فنجان چای یا قهوه بعد از اتمام
زمان: ساعت ۱۴:۳۰
تکرار: هر روز
نسخه حداقلی: فقط ۲ صفحه کتاب
مدت زمان: ۱۵ دقیقه
دوره آزمایشی: ۳۰ روز
رنگ: #5F987C`;

    /* ==================== محاسبه آمار واقعی (همراه با Best Streak و گزارش) ==================== */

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

        let fullCount = 0;
        let minCount = 0;
        let skippedCount = 0;
        let missedCount = 0;
        let scheduledPast = 0;
        let bestStreak = 0;
        let runningStreak = 0;
        const reasonCounts = {};

        for (let i = maxSpan; i >= 0; i--) {
            const iso = addDaysISO(todayISO, -i);
            const entry = logs[iso];
            const st = entry && typeof entry === 'object' ? entry.status : '';
            if (st === 'full') fullCount++;
            else if (st === 'min') minCount++;
            else if (st === 'skip') {
                skippedCount++;
                const r = entry.reason || '';
                if (r) reasonCounts[r] = (reasonCounts[r] || 0) + 1;
            }

            if (isScheduledOnDate(habit, iso)) {
                if (st === 'full' || st === 'min') {
                    runningStreak++;
                    if (runningStreak > bestStreak) bestStreak = runningStreak;
                    scheduledPast++;
                } else if (iso < todayISO || st === 'skip') {
                    runningStreak = 0;
                    missedCount++;
                    scheduledPast++;
                }
            }
        }

        let streak = 0;
        let cursor = todayISO;
        const todayEntry = logs[todayISO];
        const todayDone = todayEntry && (todayEntry.status === 'full' || todayEntry.status === 'min');
        if (todayDone) { streak = 1; cursor = addDaysISO(todayISO, -1); }
        else cursor = addDaysISO(todayISO, -1);

        for (let i = 0; i < 365; i++) {
            if (startISO && cursor < startISO) break;
            if (isScheduledOnDate(habit, cursor)) {
                const e = logs[cursor];
                if (e && (e.status === 'full' || e.status === 'min')) streak++;
                else break;
            }
            cursor = addDaysISO(cursor, -1);
        }
        if (streak > bestStreak) bestStreak = streak;

        const completedTotal = fullCount + minCount;
        const adherence = scheduledPast > 0
            ? Math.min(100, Math.round((completedTotal / scheduledPast) * 100))
            : (completedTotal > 0 ? 100 : 0);

        const trialDays = Math.max(0, Math.floor(Number(habit.trialDays) || 0));
        const trialProgress = trialDays > 0 ? Math.min(trialDays, completedTotal) : 0;
        const trialPct = trialDays > 0 ? Math.round((trialProgress / trialDays) * 100) : 0;

        let topReason = null;
        let topReasonCount = 0;
        Object.keys(reasonCounts).forEach(rk => {
            if (reasonCounts[rk] > topReasonCount) {
                topReasonCount = reasonCounts[rk];
                topReason = SKIP_REASONS.find(x => x.id === rk) || SKIP_REASONS[SKIP_REASONS.length - 1];
            }
        });

        let advice = 'ادامه بده! هر روز ثبت صادقانه، شناخت بهتری از الگوی رفتاری‌ات می‌سازد.';
        if (topReason) advice = topReason.advice;
        else if (missedCount > completedTotal && scheduledPast >= 3) advice = 'تعداد روزهای ازدست‌رفته زیاد است؛ پیشنهاد می‌شود نسخه حداقلی را ساده‌تر کنی و مدت را نصف کنی.';
        else if (adherence >= 80 && completedTotal >= 5) advice = 'پایبندی عالی است! می‌توانی در دوره بعد به آرامی مدت یا عمق عادت را کمی افزایش دهی.';
        else if (minCount > fullCount && completedTotal >= 3) advice = 'نسخه حداقلی زنجیره‌ات را عالی حفظ کرده؛ برای روزهای عادی یک نشانه زمانی مشخص‌تر تنظیم کن.';

        return {
            fullCount, minCount, skippedCount, missedCount,
            streak, bestStreak, adherence, scheduledPast,
            trialDays, trialProgress, trialPct,
            topReason, topReasonCount, advice
        };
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

    /* ==================== نرمال‌سازی داده (سازگار کامل با نسخه‌های قبلی) ==================== */

    function normalizeLogs(rawLogs) {
        const out = {};
        if (!rawLogs || typeof rawLogs !== 'object' || Array.isArray(rawLogs)) return out;
        Object.keys(rawLogs).forEach(k => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) return;
            const v = rawLogs[k];
            if (v && typeof v === 'object') {
                const st = ['full', 'min', 'skip'].includes(v.status) ? v.status : '';
                const note = String(v.note || '').trim().slice(0, 240);
                const reason = SKIP_REASONS.some(r => r.id === v.reason) ? v.reason : '';
                if (st || note || reason) out[k] = { status: st, note, reason, at: Number(v.at) || Date.now() };
            }
        });
        return out;
    }

    function normalizeHabit(raw, todayISO) {
        const h = raw && typeof raw === 'object' ? raw : {};
        const lastDate = /^\d{4}-\d{2}-\d{2}$/.test(String(h.lastDate || '')) ? h.lastDate : '';
        const sameDay = lastDate === todayISO;
        let days = Array.isArray(h.days) ? h.days.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6) : [0, 1, 2, 3, 4, 5, 6];
        days = Array.from(new Set(days)).sort((a, b) => a - b);
        if (!days.length) days = [0, 1, 2, 3, 4, 5, 6];

        const logs = normalizeLogs(h.logs);
        if (sameDay && Number(h.countToday) > 0 && !logs[todayISO]) {
            logs[todayISO] = { status: 'full', note: '', reason: '', at: Date.now() };
        }
        if (h.doneDates && typeof h.doneDates === 'object' && !Array.isArray(h.doneDates)) {
            Object.keys(h.doneDates).forEach(k => {
                if (/^\d{4}-\d{2}-\d{2}$/.test(k) && h.doneDates[k] && !logs[k]) {
                    logs[k] = { status: 'full', note: '', reason: '', at: Date.now() };
                }
            });
        }
        const startDate = /^\d{4}-\d{2}-\d{2}$/.test(String(h.startDate || '')) ? h.startDate : (lastDate || todayISO);
        const loop = h.loop && typeof h.loop === 'object' ? h.loop : {};
        const status = HABIT_STATUSES[h.status] ? h.status : 'active';
        const category = HABIT_CATEGORIES.some(c => c.id === h.category) ? h.category : 'routine';

        return Object.assign({}, h, {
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
            color: normalizeHex6(h.color, '#5F987C'),
            lastDate: sameDay ? todayISO : lastDate,
            createdAt: Number(h.createdAt) || Date.now()
        });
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
        const item = Object.assign({}, d, {
            id: String(d.id || generateId('dl')),
            title: String(d.title || '').trim() || 'کار روزانه بدون عنوان',
            note: String(d.note || '').trim(),
            color: normalizeHex6(d.color, '#6489B8'),
            days,
            doneDates: cleanDone,
            streak: 0,
            createdAt: Number(d.createdAt) || Date.now()
        });
        item.streak = computeDailyStreak(item, todayISO);
        return item;
    }

    function normalizeTodo(raw) {
        const t = raw && typeof raw === 'object' ? raw : {};
        const done = Boolean(t.done);
        const prio = PRIORITIES[t.priority] ? t.priority : 'medium';
        return Object.assign({}, t, {
            id: String(t.id || generateId('td')),
            title: String(t.title || '').trim() || 'کار بدون عنوان',
            note: String(t.note || '').trim(),
            color: normalizeHex6(t.color, '#9276B8'),
            priority: prio,
            dueDate: /^\d{4}-\d{2}-\d{2}$/.test(String(t.dueDate || '')) ? t.dueDate : '',
            done,
            doneAt: done ? (Number(t.doneAt) || Date.now()) : null,
            createdAt: Number(t.createdAt) || Date.now()
        });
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
        catch (_) { showToast('فضای ذخیره مرورگر پر شده یا در دسترس نیست', false); }
        scheduleCalendarSync();
        return normalized;
    }

    /* ==================== Undo و قفل ایمن اسکرول ==================== */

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
        if (uiState.sheetMode === 'detail') renderDetailSheet();
        return true;
    }

    const scrollLock = { lockedByUs: false, y: 0, mainTop: 0, prev: null };

    function lockBodyScroll() {
        if (scrollLock.lockedByUs) return;
        const body = document.body;
        if (!body) return;
        if (body.classList.contains('tltb-planner-open')) return;
        if (body.style.position === 'fixed' && body.dataset.thbScrollLocked !== '1') return;

        scrollLock.lockedByUs = true;
        scrollLock.y = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
        const mainEl = document.querySelector('main');
        scrollLock.mainTop = mainEl ? mainEl.scrollTop : 0;
        const bs = body.style;
        scrollLock.prev = { position: bs.position, top: bs.top, left: bs.left, right: bs.right, width: bs.width, overflow: bs.overflow };
        body.dataset.thbScrollLocked = '1';
        bs.position = 'fixed'; bs.top = `-${scrollLock.y}px`; bs.left = '0'; bs.right = '0'; bs.width = '100%'; bs.overflow = 'hidden';
    }

    function unlockBodyScroll() {
        const body = document.body;
        if (!body) return;
        const wasOurs = scrollLock.lockedByUs || body.dataset.thbScrollLocked === '1';
        if (!wasOurs) return;

        const bs = body.style;
        const p = scrollLock.prev;
        const savedY = scrollLock.lockedByUs ? scrollLock.y : Math.abs(parseInt(bs.top || '0', 10) || 0);
        const savedMainTop = scrollLock.mainTop;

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
            try { window.scrollTo({ top: savedY, left: 0, behavior: 'instant' }); } catch (_) { window.scrollTo(0, savedY); }
        }
        const mainEl = document.querySelector('main');
        if (mainEl && savedMainTop > 0) mainEl.scrollTop = savedMainTop;
    }

    function forceCleanup() {
        uiState.isOpen = false;
        uiState.sheetMode = null;
        uiState.editingId = null;

        const ov = document.getElementById('thb-overlay');
        if (ov) ov.classList.remove('is-open', 'is-mounted', 'is-visible', 'open');

        const bd = document.getElementById('thb-sheet-backdrop');
        if (bd) {
            bd.classList.remove('is-open');
            bd.setAttribute('aria-hidden', 'true');
        }
        if (document.body) document.body.classList.remove('thb-open');
        unlockBodyScroll();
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
        filterHabits: 'active', // 'active' | 'paused' | 'completed' | 'archived' | 'all'
        filterDailies: 'due',
        filterTodos: 'active',
        calStripExpanded: false,
        sheetMode: null, // null | 'form' | 'detail' | 'import'
        editingType: 'habits',
        editingId: null,
        detailHabitId: null,
        detailRange: 'week',
        detailSelectedDate: getTehranTodayISO(),
        formAdvancedOpen: false,
        importText: '',
        form: {},
        toastMsg: '',
        toastCanUndo: false,
        toastTimer: null
    };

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
                if (e.target.closest('[data-thb-undo]')) { e.preventDefault(); e.stopPropagation(); performUndo(); }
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

            #tltb-overlay #thb-cal-fab {
                position: absolute !important; right: 14px;
                bottom: calc(18px + env(safe-area-inset-bottom, 0px));
                z-index: 2147483015 !important; height: 44px; padding: 0 13px; border-radius: 13px;
                border: 1px solid rgba(95,152,124,.6); background: #1B2520; color: #E9EFEB;
                font-family: Vazirmatn, Tahoma, system-ui, sans-serif; font-size: 12.5px; font-weight: 800;
                display: inline-flex !important; align-items: center; justify-content: center; gap: 7px;
                cursor: pointer; direction: rtl; box-shadow: 0 4px 14px rgba(0,0,0,.32);
                touch-action: manipulation; transition: transform 150ms ease, opacity 160ms ease;
            }
            #tltb-overlay #thb-cal-fab.is-hidden, #tltb-overlay.is-sheet-open #thb-cal-fab { opacity: 0 !important; pointer-events: none !important; }
            #tltb-overlay #thb-cal-fab .thb-fab-diamond { width: 10px; height: 10px; border-radius: 3px; background: #5F987C; transform: rotate(45deg); }
            #tltb-overlay #thb-cal-fab .thb-fab-cnt { min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: rgba(95,152,124,.28); color: #A1CFB6; font-size: 10.5px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; }
            body.tilo-theme-day #tltb-overlay #thb-cal-fab { background: #FFFEFB; color: #223027; border-color: #5F987C; }

            #thb-cal-strip { background: #15201B; border-bottom: 1px solid rgba(255,255,255,.08); color: #E9EFEB; padding: 6px 12px 0; display: flex; flex-direction: column; flex-shrink: 0; direction: rtl; font-family: Vazirmatn, Tahoma, sans-serif; }
            body.tilo-theme-day #thb-cal-strip { background: #ECEEE8; border-bottom-color: #D4DDD5; color: #223027; }
            .thb-cs-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 6px; }
            .thb-cs-toggle { border: none; background: transparent; color: inherit; font-size: 11.5px; font-weight: 800; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; padding: 2px 0; }
            .thb-cs-badge { font-size: 10.5px; padding: 1px 7px; border-radius: 999px; background: rgba(95,152,124,.24); color: #A1CFB6; font-weight: 800; }
            body.tilo-theme-day .thb-cs-badge { background: #E2EDE5; color: #35634E; }
            .thb-cs-open { border: 1px solid rgba(95,152,124,.5); background: rgba(95,152,124,.15); color: #A1CFB6; border-radius: 8px; padding: 3px 9px; font-size: 10.5px; font-weight: 800; cursor: pointer; }
            body.tilo-theme-day .thb-cs-open { color: #35634E; }
            .thb-cs-collapse { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 200ms ease, opacity 160ms ease; }
            #thb-cal-strip.is-exp .thb-cs-collapse { grid-template-rows: 1fr; opacity: 1; }
            .thb-cs-collapse-in { overflow: hidden; }
            .thb-cs-row { display: flex; gap: 6px; overflow-x: auto; padding: 0 0 8px; scrollbar-width: none; }
            .thb-cs-row::-webkit-scrollbar { display: none; }
            .thb-cs-chip { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 6px; padding: 5px 9px; border-radius: 8px; border: 1px solid rgba(255,255,255,.08); background: #1B2520; color: #E9EFEB; font-size: 11px; font-weight: 700; cursor: pointer; white-space: nowrap; }
            body.tilo-theme-day .thb-cs-chip { background: #fff; color: #223027; border-color: #D4DDD5; }
            .thb-cs-chip.is-full { opacity: .62; text-decoration: line-through; }
            .thb-cs-chip.is-min { border-color: #D99158 !important; }
            .thb-cs-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
            .thb-cs-prog { height: 2px; background: rgba(95,152,124,.15); margin: 0 -12px; width: calc(100% + 24px); }
            .thb-cs-prog-bar { height: 100%; background: #5F987C; transition: width 260ms ease; }

            /* ضدباگ لایه نامرئی: فقط یک کلاس is-open و هیچ تأخیر setTimeout در بستن */
            html body > #thb-overlay {
                --hb-bg: var(--t-bg, #111916); --hb-header: var(--t-card, #1B2520); --hb-nav: var(--t-card, #1B2520);
                --hb-card: var(--t-card, #1B2520); --hb-field: var(--t-inset, #15201B);
                --hb-text: var(--t-text, #E9EFEB); --hb-muted: var(--t-muted, #9EB0A5);
                --hb-border: var(--t-border, #304137); --hb-field-border: var(--t-field-border, #55685D);
                --hb-accent: var(--t-accent, #A1CFB6); --hb-solid: var(--t-accent-solid, #35634E);
                --hb-danger: var(--t-danger, #FFB4AA); --hb-danger-soft: var(--t-danger-soft, #3C2522);
                position: fixed !important; inset: 0 !important; z-index: 2147483060 !important;
                background: var(--hb-bg); color: var(--hb-text);
                font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                direction: rtl;
                display: none !important;
                pointer-events: none !important;
                opacity: 0;
                flex-direction: column; overflow: hidden;
            }
            html body > #thb-overlay.is-open {
                display: flex !important;
                pointer-events: auto !important;
                opacity: 1;
            }
            #thb-overlay *, #thb-overlay *::before, #thb-overlay *::after { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
            #thb-overlay button, #thb-overlay input, #thb-overlay textarea, #thb-overlay select { font-family: inherit; }

            @keyframes thbFadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
            #thb-overlay.is-open .thb-body { animation: thbFadeIn 170ms cubic-bezier(.2,0,0,1) both; }

            .thb-header { background: var(--hb-header); padding: calc(10px + env(safe-area-inset-top, 0px)) 14px 8px; border-bottom: 1px solid var(--hb-border); flex-shrink: 0; }
            .thb-header-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; max-width: 720px; width: 100%; margin: 0 auto; min-height: 40px; }
            .thb-h-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
            .thb-h-right { display: flex; align-items: center; gap: 2px; }
            .thb-title { margin: 0; font-size: 16.5px; font-weight: 800; }
            .thb-subtitle { margin: 1px 0 0; font-size: 11px; color: var(--hb-muted); }
            .thb-icon-btn { width: 38px; height: 38px; border-radius: 10px; border: none; background: transparent; color: var(--hb-text); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; touch-action: manipulation; }
            .thb-icon-btn:disabled { opacity: .3; }
            .thb-icon-btn.is-active { background: var(--hb-field); color: var(--hb-accent); }

            .thb-slide-panel { display: grid; grid-template-rows: 0fr; opacity: 0; max-width: 720px; width: 100%; margin: 0 auto; transition: grid-template-rows 200ms ease, opacity 160ms ease; }
            .thb-slide-panel.is-open { grid-template-rows: 1fr; opacity: 1; }
            .thb-slide-inner { overflow: hidden; }
            .thb-search-in { width: 100%; min-height: 40px; padding: 8px 12px; margin-top: 8px; border-radius: 10px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-text); font-size: 14px; outline: none; }
            .thb-filter-row { display: flex; gap: 6px; overflow-x: auto; padding: 8px 0 2px; scrollbar-width: none; }
            .thb-filter-row::-webkit-scrollbar { display: none; }
            .thb-fchip { flex: 0 0 auto; min-height: 31px; padding: 0 11px; border-radius: 999px; border: 1px solid var(--hb-border); background: var(--hb-field); color: var(--hb-muted); font-size: 11.5px; font-weight: 700; cursor: pointer; white-space: nowrap; }
            .thb-fchip.active { background: var(--hb-solid); border-color: var(--hb-solid); color: #fff; }

            .thb-body { flex: 1 1 0; min-height: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 10px 12px 44px; }
            .thb-container { max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }

            .thb-atomic-card { background: var(--hb-card); border-radius: 14px; overflow: hidden; border: 1px solid var(--hb-border); border-right: 4px solid var(--c, #5F987C); display: flex; flex-direction: column; }
            .thb-atomic-card.is-paused, .thb-atomic-card.is-archived { opacity: .66; }
            .thb-ac-top { display: flex; align-items: flex-start; gap: 10px; padding: 12px 12px 8px; cursor: pointer; }
            .thb-ac-icon { width: 38px; height: 38px; border-radius: 11px; background: var(--hb-field); display: inline-flex; align-items: center; justify-content: center; font-size: 19px; flex-shrink: 0; }
            .thb-ac-main { flex: 1; min-width: 0; }
            .thb-ac-title { font-size: 14.5px; font-weight: 800; color: var(--hb-text); display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
            .thb-ac-identity { font-size: 11.5px; color: var(--c, #5F987C); margin-top: 2px; font-weight: 700; }
            .thb-ac-meta { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
            .thb-pill { display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 6px; font-size: 10.5px; font-weight: 700; background: var(--hb-field); color: var(--hb-muted); }

            .thb-ac-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; padding: 0 12px 8px; }
            .thb-st-box { background: var(--hb-field); border-radius: 8px; padding: 5px 8px; text-align: center; }
            .thb-st-box strong { display: block; font-size: 12.5px; font-weight: 800; color: var(--hb-text); font-variant-numeric: tabular-nums; }
            .thb-st-box span { display: block; font-size: 10px; color: var(--hb-muted); }

            .thb-ac-actions { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; padding: 8px 12px 11px; border-top: 1px solid var(--hb-border); }
            .thb-log-btn { min-height: 36px; border-radius: 9px; border: 1px solid var(--hb-border); background: var(--hb-field); color: var(--hb-muted); font-size: 11.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 4px; touch-action: manipulation; }
            .thb-log-btn.is-full.active { background: rgba(95,152,124,.22); border-color: #5F987C; color: #5F987C; }
            .thb-log-btn.is-min.active { background: rgba(217,145,88,.22); border-color: #D99158; color: #D99158; }
            .thb-log-btn.is-skip.active { background: rgba(132,144,157,.24); border-color: #84909D; color: var(--hb-text); }
            .thb-skip-inline { padding: 0 12px 10px; }
            .thb-trial-bar { height: 3px; background: rgba(128,128,128,.14); width: 100%; }
            .thb-trial-fill { height: 100%; background: var(--c, #5F987C); }

            .thb-card { display: flex; align-items: stretch; min-height: 60px; border-radius: 10px; background: var(--hb-card); overflow: hidden; border: 1px solid var(--hb-border); }
            .thb-card.is-gray { opacity: .62; }
            .thb-card.is-gray .thb-item-title { text-decoration: line-through; color: var(--hb-muted); }
            .thb-chk-strip { width: 48px; border: none; background: var(--strip-color, #6489B8); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }
            .thb-card.is-gray .thb-chk-strip { background: var(--hb-field) !important; }
            .thb-chk-square { width: 24px; height: 24px; border-radius: 6px; background: rgba(255,255,255,.28); color: transparent; display: inline-flex; align-items: center; justify-content: center; }
            .thb-card.is-gray .thb-chk-square { background: var(--hb-solid); color: #fff; }
            .thb-card-main { flex: 1; min-width: 0; padding: 10px 12px; display: flex; flex-direction: column; justify-content: center; gap: 3px; cursor: pointer; }
            .thb-item-title { font-size: 14px; font-weight: 700; color: var(--hb-text); }
            .thb-item-note { font-size: 11.5px; color: var(--hb-muted); }

            .thb-empty { text-align: center; padding: 30px 16px; border-radius: 14px; background: var(--hb-card); color: var(--hb-muted); border: 1px dashed var(--hb-border); }
            .thb-empty strong { display: block; font-size: 14px; color: var(--hb-text); margin-bottom: 6px; }
            .thb-empty p { margin: 0; font-size: 12px; line-height: 1.65; }

            .thb-bottom-nav { position: relative; background: var(--hb-nav); border-top: 1px solid var(--hb-border); padding: 6px 6px calc(6px + env(safe-area-inset-bottom, 0px)); display: grid; grid-template-columns: 1fr 1fr 68px 1fr 1fr; align-items: center; flex-shrink: 0; }
            .thb-nav-item { min-height: 50px; border: none; background: transparent; color: var(--hb-muted); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font-size: 11px; font-weight: 700; cursor: pointer; position: relative; touch-action: manipulation; }
            .thb-nav-item.active { color: var(--hb-accent); }
            .thb-nav-badge { position: absolute; top: 4px; left: calc(50% - 22px); min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px; background: var(--hb-solid); color: #fff; font-size: 10px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; }
            .thb-nav-badge.is-zero { display: none; }
            .thb-diamond-slot { display: flex; align-items: center; justify-content: center; position: relative; height: 50px; }
            .thb-diamond-fab { position: absolute; top: -22px; width: 50px; height: 50px; border-radius: 12px; border: none; background: var(--hb-solid); color: #fff; transform: rotate(45deg); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 6px 18px rgba(0,0,0,.3); touch-action: manipulation; }
            .thb-diamond-fab > svg { transform: rotate(-45deg); width: 24px; height: 24px; }

            .thb-sheet-backdrop {
                position: fixed; inset: 0; z-index: 2147483180; background: rgba(8,14,11,.74);
                display: none; align-items: flex-end; justify-content: center;
                pointer-events: none;
            }
            .thb-sheet-backdrop.is-open { display: flex; pointer-events: auto; }
            @media (min-width: 640px) { .thb-sheet-backdrop { align-items: center; padding: 16px; } }
            .thb-sheet { width: 100%; max-width: 540px; max-height: 92dvh; background: var(--hb-card); border: 1px solid var(--hb-border); border-radius: 20px 20px 0 0; display: flex; flex-direction: column; overflow: hidden; animation: thbFadeIn 170ms cubic-bezier(.2,0,0,1) both; }
            @media (min-width: 640px) { .thb-sheet { border-radius: 18px; } }
            .thb-sheet-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid var(--hb-border); flex-shrink: 0; }
            .thb-sheet-body { flex: 1 1 auto; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 14px 16px 18px; display: flex; flex-direction: column; gap: 12px; }
            .thb-sheet-foot { padding: 10px 16px calc(10px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--hb-border); display: flex; gap: 8px; flex-shrink: 0; }

            .thb-label { display: block; font-size: 11.5px; font-weight: 700; color: var(--hb-muted); margin-bottom: 5px; }
            .thb-input, .thb-textarea, .thb-select { width: 100%; min-height: 42px; padding: 9px 11px; border-radius: 10px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-text); font-size: 14px; outline: none; }
            .thb-textarea { min-height: 68px; resize: vertical; line-height: 1.55; }
            .thb-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
            .thb-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 4px; border-radius: 10px; background: var(--hb-field); border: 1px solid var(--hb-border); }
            .thb-seg.cols2 { grid-template-columns: 1fr 1fr; }
            .thb-seg-btn { min-height: 34px; border: none; border-radius: 7px; background: transparent; color: var(--hb-muted); font-size: 12px; font-weight: 700; cursor: pointer; }
            .thb-seg-btn.active { background: var(--hb-solid); color: #fff; }
            .thb-days-row { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
            .thb-day-btn { min-height: 38px; border-radius: 9px; border: 1px solid var(--hb-border); background: var(--hb-field); color: var(--hb-muted); font-size: 12px; font-weight: 800; cursor: pointer; }
            .thb-day-btn.active { background: var(--hb-solid); border-color: var(--hb-solid); color: #fff; }

            .thb-color-row { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; }
            .thb-c-dot { width: 28px; height: 28px; border-radius: 8px; border: 2px solid transparent; cursor: pointer; }
            .thb-c-dot.active { border-color: var(--hb-text); box-shadow: 0 0 0 2px var(--hb-solid); }
            .thb-color-custom-row { display: flex; align-items: center; gap: 8px; margin-top: 7px; flex-wrap: wrap; }
            .thb-color-native { width: 42px; height: 38px; padding: 2px; border-radius: 8px; border: 1px solid var(--hb-field-border); background: var(--hb-field); cursor: pointer; }
            .thb-color-preview { padding: 6px 12px; border-radius: 8px; font-size: 11.5px; font-weight: 800; white-space: nowrap; }
            .thb-ic-btn { width: 34px; height: 34px; border-radius: 9px; border: 1px solid var(--hb-border); background: var(--hb-field); font-size: 17px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
            .thb-ic-btn.active { border-color: var(--hb-accent); background: rgba(95,152,124,.22); }

            .thb-loop-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
            .thb-loop-card { background: var(--hb-field); border: 1px solid var(--hb-border); border-radius: 10px; padding: 9px 10px; }
            .thb-loop-card strong { display: block; font-size: 11px; color: var(--hb-accent); margin-bottom: 3px; }
            .thb-loop-card span { display: block; font-size: 12px; color: var(--hb-text); line-height: 1.45; }

            .thb-report-box { background: var(--hb-field); border: 1px solid var(--hb-border); border-radius: 12px; padding: 11px 12px; display: flex; flex-direction: column; gap: 6px; font-size: 12px; line-height: 1.6; }
            .thb-report-box strong { color: var(--hb-accent); }

            .thb-cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; }
            .thb-cal-cell { min-height: 36px; border-radius: 8px; border: 1px solid var(--hb-border); background: var(--hb-field); color: var(--hb-muted); font-size: 11px; font-weight: 700; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; }
            .thb-cal-cell.is-full { background: rgba(95,152,124,.25); border-color: #5F987C; color: #5F987C; }
            .thb-cal-cell.is-min { background: rgba(217,145,88,.25); border-color: #D99158; color: #D99158; }
            .thb-cal-cell.is-skip { background: rgba(132,144,157,.24); border-color: #84909D; color: var(--hb-text); }
            .thb-cal-cell.is-missed { background: rgba(200,117,117,.14); border-color: rgba(200,117,117,.45); color: #C87575; }
            .thb-cal-cell.is-selected { box-shadow: 0 0 0 2px var(--hb-accent); }

            .thb-adv-toggle { width: 100%; border: 1px dashed var(--hb-field-border); background: transparent; color: var(--hb-text); border-radius: 10px; padding: 9px 12px; font-size: 12px; font-weight: 800; cursor: pointer; display: flex; justify-content: space-between; align-items: center; }
            .thb-primary-btn { flex: 1; min-height: 44px; border-radius: 11px; border: none; background: var(--hb-solid); color: #fff; font-size: 13.5px; font-weight: 800; cursor: pointer; }
            .thb-danger-btn { min-height: 44px; padding: 0 13px; border-radius: 11px; border: 1px solid var(--hb-danger); background: var(--hb-danger-soft); color: var(--hb-danger); font-size: 12.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; }
            .thb-ghost-btn { min-height: 36px; padding: 0 11px; border-radius: 9px; border: 1px solid var(--hb-field-border); background: var(--hb-field); color: var(--hb-text); font-size: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; }

            html body > #thb-toast { position: fixed !important; bottom: calc(78px + env(safe-area-inset-bottom, 0px)); left: 50%; z-index: 2147483640 !important; background: #1B2520; color: #E9EFEB; border: 1px solid #304137; padding: 8px 12px; border-radius: 12px; font-family: Vazirmatn, Tahoma, sans-serif; font-size: 12.5px; font-weight: 700; display: flex !important; align-items: center; gap: 10px; max-width: 92vw; direction: rtl; opacity: 0; transform: translate(-50%, 12px); pointer-events: none; transition: opacity 180ms ease, transform 200ms ease; }
            html body > #thb-toast.is-show { opacity: 1; transform: translate(-50%, 0); pointer-events: auto; }
            .thb-toast-undo { border: none; background: rgba(95,152,124,.28); color: #A1CFB6; border-radius: 8px; padding: 4px 9px; font-size: 11.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; }
            @media (prefers-reduced-motion: reduce) { #thb-overlay *, #thb-toast, #thb-cal-fab, #thb-cal-strip * { animation: none !important; transition: none !important; } }
            @media print { #thb-overlay, #thb-toast, #thb-cal-fab, #thb-cal-strip { display: none !important; } }
        `;
        document.head.appendChild(style);
    }

    /* ==================== رندر لیست‌ها ==================== */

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
            return `<div class="thb-empty"><strong>عادتی در این بخش نیست</strong><p>از دکمه + پایین، یک عادت جدید بساز یا با «ساخت عادت از متن» از ChatGPT وارد کن.</p></div>`;
        }
        return list.map(h => {
            const st = computeHabitStats(h, todayISO);
            const todayLog = h.logs?.[todayISO] || {};
            const todayStatus = todayLog.status || '';
            const cat = HABIT_CATEGORIES.find(c => c.id === h.category) || HABIT_CATEGORIES[4];
            const statusLabel = HABIT_STATUSES[h.status]?.label || 'فعال';
            return `<article class="thb-atomic-card is-${h.status || 'active'}" style="--c:${h.color};">
                <div class="thb-ac-top" data-act="open-detail" data-id="${h.id}">
                    <span class="thb-ac-icon">${escapeHtml(h.icon || cat.icon)}</span>
                    <div class="thb-ac-main">
                        <div class="thb-ac-title"><span>${escapeHtml(h.title)}</span>${h.status !== 'active' ? `<span class="thb-pill">${statusLabel}</span>` : ''}</div>
                        ${h.identity ? `<div class="thb-ac-identity">هویت: ${escapeHtml(h.identity)}</div>` : ''}
                        <div class="thb-ac-meta">
                            <span class="thb-pill">${escapeHtml(cat.label)}</span>
                            <span class="thb-pill">${formatDaysLabel(h.days)}</span>
                            ${h.durationMins > 0 ? `<span class="thb-pill">${toFaDigits(h.durationMins)} دقیقه</span>` : ''}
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
                ${todayStatus === 'skip' ? `<div class="thb-skip-inline">
                    <select class="thb-select" data-inline-reason-id="${h.id}" style="min-height:34px;font-size:12px;padding:5px 9px;">
                        <option value="">علت انجام‌نشدن امروز (اختیاری)...</option>
                        ${SKIP_REASONS.map(r => `<option value="${r.id}" ${todayLog.reason === r.id ? 'selected' : ''}>${r.label}</option>`).join('')}
                    </select>
                </div>` : ''}
                ${st.trialDays > 0 ? `<div class="thb-trial-bar"><div class="thb-trial-fill" style="width:${st.trialPct}%"></div></div>` : ''}
            </article>`;
        }).join('');
    }

    function renderDailiesListHtml(todayISO) {
        const todayIdx = getTehranDayIndex(todayISO);
        if (!uiState.store.dailies.length) return `<div class="thb-empty"><strong>کار روزانه‌ای تعریف نشده</strong><p>کارهای تکراری را با دکمه + بساز.</p></div>`;
        let list = uiState.store.dailies.filter(matchesSearch);
        if (uiState.filterDailies === 'due') list = list.filter(d => d.days.includes(todayIdx));
        else if (uiState.filterDailies === 'left') list = list.filter(d => d.days.includes(todayIdx) && !d.doneDates[todayISO]);
        else if (uiState.filterDailies === 'done') list = list.filter(d => Boolean(d.doneDates[todayISO]));
        if (!list.length) return `<div class="thb-empty"><strong>موردی نیست</strong><p>فیلتر بالا را تغییر بده.</p></div>`;
        return list.map(d => {
            const done = Boolean(d.doneDates[todayISO]);
            return `<article class="thb-card ${done ? 'is-gray' : ''}">
                <button type="button" class="thb-chk-strip" data-act="toggle-daily" data-id="${d.id}" style="--strip-color:${d.color};" aria-label="${done ? 'برداشتن تیک' : 'ثبت انجام'}"><span class="thb-chk-square">${done ? ICONS.check : ''}</span></button>
                <div class="thb-card-main" data-act="edit-item" data-type="dailies" data-id="${d.id}">
                    <span class="thb-item-title">${escapeHtml(d.title)}</span>
                    <span class="thb-item-note">${formatDaysLabel(d.days)} · زنجیره ${toFaDigits(d.streak || 0)}</span>
                </div>
            </article>`;
        }).join('');
    }

    function renderTodosListHtml() {
        if (!uiState.store.todos.length) return `<div class="thb-empty"><strong>لیست کارها خالی است</strong><p>کارهای یک‌باره را با دکمه + ثبت کن.</p></div>`;
        let list = uiState.store.todos.filter(matchesSearch);
        if (uiState.filterTodos === 'active') list = list.filter(t => !t.done);
        else if (uiState.filterTodos === 'done') list = list.filter(t => t.done);
        else if (uiState.filterTodos === 'high') list = list.filter(t => !t.done && t.priority === 'high');
        list = list.slice().sort((a, b) => (a.done !== b.done ? (a.done ? 1 : -1) : ((PRIORITIES[a.priority]?.rank ?? 1) - (PRIORITIES[b.priority]?.rank ?? 1))));
        if (!list.length) return `<div class="thb-empty"><strong>موردی نیست</strong><p>فیلتر بالا را تغییر بده.</p></div>`;
        return list.map(t => {
            const p = PRIORITIES[t.priority] || PRIORITIES.medium;
            return `<article class="thb-card ${t.done ? 'is-gray' : ''}">
                <button type="button" class="thb-chk-strip" data-act="toggle-todo" data-id="${t.id}" style="--strip-color:${t.color};" aria-label="${t.done ? 'برگرداندن کار' : 'تکمیل کار'}"><span class="thb-chk-square">${t.done ? ICONS.check : ''}</span></button>
                <div class="thb-card-main" data-act="edit-item" data-type="todos" data-id="${t.id}">
                    <span class="thb-item-title">${escapeHtml(t.title)}</span>
                    <span class="thb-item-note">اولویت ${p.label}${t.dueDate ? ` · ${escapeHtml(t.dueDate)}` : ''}</span>
                </div>
            </article>`;
        }).join('');
    }

    /* ==================== عملیات ثبت، جزئیات، گزارش و ورود از متن ==================== */

    function logHabitForDate(habitId, iso, status, note, reason) {
        const h = uiState.store.habits.find(x => x.id === habitId);
        if (!h) return;
        pushUndoSnapshot('ثبت وضعیت عادت');
        if (!h.logs || typeof h.logs !== 'object') h.logs = {};
        const prev = h.logs[iso] || {};
        const nextStatus = status === undefined ? (prev.status || '') : (prev.status === status && note === undefined && reason === undefined ? '' : status);
        const nextNote = note === undefined ? (prev.note || '') : String(note || '').trim().slice(0, 240);
        const nextReason = reason === undefined ? (nextStatus === 'skip' ? (prev.reason || '') : '') : reason;

        if (!nextStatus && !nextNote && !nextReason) delete h.logs[iso];
        else h.logs[iso] = { status: nextStatus, note: nextNote, reason: nextReason, at: Date.now() };

        if (iso === getTehranTodayISO()) h.lastDate = iso;
        uiState.store = saveStore(uiState.store);

        const label = nextStatus === 'full' ? 'انجام کامل ثبت شد'
            : (nextStatus === 'min' ? 'انجام حداقلی ثبت شد — زنجیره حفظ شد'
                : (nextStatus === 'skip' ? 'ثبت شد: انجام نشد (شروع دوباره فردا)' : 'ثبت روز برداشته شد'));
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
        if (bd) { bd.setAttribute('aria-hidden', 'false'); bd.classList.add('is-open'); }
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
        const selEntry = (h.logs && h.logs[selISO]) || { status: '', note: '', reason: '' };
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
                ${h.note ? `<div style="font-size:12px;color:var(--hb-muted);line-height:1.55;">${escapeHtml(h.note)}</div>` : ''}
                <div class="thb-ac-stats" style="padding:0;">
                    <div class="thb-st-box"><strong>${toFaDigits(st.streak)} روز</strong><span>زنجیره فعلی</span></div>
                    <div class="thb-st-box"><strong>${toFaDigits(st.bestStreak)} روز</strong><span>بیشترین زنجیره</span></div>
                    <div class="thb-st-box"><strong>${toFaDigits(st.adherence)}%</strong><span>پایبندی واقعی</span></div>
                </div>
                <div class="thb-ac-stats" style="padding:0;">
                    <div class="thb-st-box"><strong>${toFaDigits(st.fullCount)}</strong><span>انجام کامل</span></div>
                    <div class="thb-st-box"><strong>${toFaDigits(st.minCount)}</strong><span>انجام حداقلی</span></div>
                    <div class="thb-st-box"><strong>${toFaDigits(st.missedCount)}</strong><span>انجام‌نشده</span></div>
                </div>

                <div class="thb-report-box">
                    <strong>گزارش و تحلیل دوره ${st.trialDays > 0 ? `(${toFaDigits(st.trialProgress)}/${toFaDigits(st.trialDays)} روز)` : ''}</strong>
                    <div>${st.topReason ? `مهم‌ترین مانع ثبت‌شده: <b>${escapeHtml(st.topReason.label)}</b> (${toFaDigits(st.topReasonCount)} بار)` : 'هنوز مانع تکرارشونده‌ای ثبت نشده است.'}</div>
                    <div style="color:var(--hb-muted);">پیشنهاد دوره بعد: ${escapeHtml(st.advice)}</div>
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
                        <span class="thb-label" style="margin:0;">تقویم عملکرد و تاریخچه</span>
                        <div class="thb-seg cols2" style="width:140px;padding:2px;">
                            <button type="button" class="thb-seg-btn ${uiState.detailRange === 'week' ? 'active' : ''}" data-act="detail-range" data-val="week" style="min-height:28px;font-size:11px;">۷ روز</button>
                            <button type="button" class="thb-seg-btn ${uiState.detailRange === 'month' ? 'active' : ''}" data-act="detail-range" data-val="month" style="min-height:28px;font-size:11px;">۲۸ روز</button>
                        </div>
                    </div>
                    <div class="thb-cal-grid">${calCells.join('')}</div>
                </div>

                <div style="background:var(--hb-field);border:1px solid var(--hb-border);border-radius:11px;padding:10px;display:flex;flex-direction:column;gap:8px;">
                    <div style="font-size:12px;font-weight:800;">ثبت / اصلاح روز ${getShortFaDate(selISO)}</div>
                    <div class="thb-ac-actions" style="padding:0;border:none;">
                        <button type="button" class="thb-log-btn is-full ${selEntry.status === 'full' ? 'active' : ''}" data-act="detail-log" data-status="full">✓ کامل</button>
                        <button type="button" class="thb-log-btn is-min ${selEntry.status === 'min' ? 'active' : ''}" data-act="detail-log" data-status="min">◐ حداقلی</button>
                        <button type="button" class="thb-log-btn is-skip ${selEntry.status === 'skip' ? 'active' : ''}" data-act="detail-log" data-status="skip">— انجام‌نشد</button>
                    </div>
                    ${selEntry.status === 'skip' ? `
                        <select id="thb-detail-reason-in" class="thb-select">
                            <option value="">علت انجام‌نشدن را انتخاب کن...</option>
                            ${SKIP_REASONS.map(r => `<option value="${r.id}" ${selEntry.reason === r.id ? 'selected' : ''}>${r.label}</option>`).join('')}
                        </select>
                    ` : ''}
                    <div style="display:flex;gap:6px;">
                        <input type="text" id="thb-detail-note-in" class="thb-input" placeholder="یادداشت این روز..." value="${escapeHtml(selEntry.note || '')}" style="min-height:38px;" />
                        <button type="button" class="thb-ghost-btn" data-act="save-detail-note">ذخیره</button>
                    </div>
                </div>
            </div>`;
    }

    function openImportSheet() {
        uiState.sheetMode = 'import';
        const sheet = document.getElementById('thb-sheet');
        if (!sheet) return;
        sheet.innerHTML = `
            <div class="thb-sheet-head">
                <strong style="font-size:15px;">ساخت عادت از متن</strong>
                <button type="button" class="thb-icon-btn" data-act="close-sheet" aria-label="بستن">${ICONS.close}</button>
            </div>
            <div class="thb-sheet-body">
                <div style="font-size:12px;color:var(--hb-muted);line-height:1.6;">
                    متن طراحی‌شده توسط ChatGPT را این‌جا Paste کن تا فیلدها به‌صورت محلی و بدون نیاز به اینترنت استخراج شوند.
                </div>
                <textarea id="thb-import-ta" class="thb-textarea" style="min-height:185px;" placeholder="نام عادت: ...\nهویت موردنظر: ...\nنشانه (Cue): ...">${escapeHtml(uiState.importText)}</textarea>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="thb-ghost-btn" data-act="fill-template">درج قالب نمونه ChatGPT</button>
                    <button type="button" class="thb-ghost-btn" data-act="copy-template">کپی قالب استاندارد</button>
                </div>
            </div>
            <div class="thb-sheet-foot">
                <button type="button" class="thb-ghost-btn" data-act="back-to-form">بازگشت</button>
                <button type="button" class="thb-primary-btn" data-act="parse-import">تحلیل و استخراج اطلاعات</button>
            </div>`;
        const bd = document.getElementById('thb-sheet-backdrop');
        if (bd) { bd.setAttribute('aria-hidden', 'false'); bd.classList.add('is-open'); }
    }

    function openFormSheet(type, item = null, prefill = null) {
        uiState.sheetMode = 'form';
        uiState.editingType = type || uiState.activeTab;
        uiState.editingId = item ? item.id : null;
        uiState.customColors = loadCustomColors();
        const todayISO = getTehranTodayISO();

        if (item) {
            uiState.formAdvancedOpen = Boolean(item.loop?.craving || item.loop?.reward || item.durationMins || item.trialDays);
            uiState.form = {
                title: item.title || '', note: item.note || '', identity: item.identity || '',
                category: item.category || 'routine', icon: item.icon || '🌱',
                color: normalizeHex6(item.color, '#5F987C'), cueTime: item.cueTime || '',
                days: Array.isArray(item.days) ? item.days.slice() : [0, 1, 2, 3, 4, 5, 6],
                durationMins: Number(item.durationMins) || 0, minVersion: item.minVersion || '',
                startDate: item.startDate || todayISO, trialDays: Number(item.trialDays) || 0,
                status: item.status || 'active',
                cue: item.loop?.cue || '', craving: item.loop?.craving || '',
                response: item.loop?.response || '', reward: item.loop?.reward || '',
                priority: item.priority || 'medium', dueDate: item.dueDate || ''
            };
        } else if (prefill) {
            uiState.formAdvancedOpen = true;
            uiState.form = {
                title: prefill.title || '', note: prefill.note || '', identity: prefill.identity || '',
                category: prefill.category || 'routine', icon: '🌱',
                color: normalizeHex6(prefill.color, '#5F987C'), cueTime: prefill.cueTime || '',
                days: Array.isArray(prefill.days) ? prefill.days.slice() : [0, 1, 2, 3, 4, 5, 6],
                durationMins: Number(prefill.durationMins) || 0, minVersion: prefill.minVersion || '',
                startDate: todayISO, trialDays: Number(prefill.trialDays) || 21, status: 'active',
                cue: prefill.cue || '', craving: prefill.craving || '',
                response: prefill.response || '', reward: prefill.reward || '',
                priority: 'medium', dueDate: ''
            };
        } else {
            uiState.formAdvancedOpen = false;
            uiState.form = {
                title: '', note: '', identity: '', category: 'routine', icon: '🌱',
                color: uiState.editingType === 'todos' ? '#9276B8' : (uiState.editingType === 'dailies' ? '#6489B8' : '#5F987C'),
                cueTime: '', days: [0, 1, 2, 3, 4, 5, 6], durationMins: 10,
                minVersion: '', startDate: todayISO, trialDays: 21, status: 'active',
                cue: '', craving: '', response: '', reward: '', priority: 'medium', dueDate: ''
            };
        }
        renderFormSheet();
        const bd = document.getElementById('thb-sheet-backdrop');
        if (bd) { bd.setAttribute('aria-hidden', 'false'); bd.classList.add('is-open'); }
    }

    function updateColorPreviewUI(hex) {
        const safe = normalizeHex6(hex);
        const fg = getContrastColor(safe);
        const pv = document.getElementById('thb-color-preview');
        const hx = document.getElementById('thb-f-color-hex');
        const nv = document.getElementById('thb-f-color-native');
        if (pv) { pv.style.background = safe; pv.style.color = fg; pv.textContent = `پیش‌نمایش ${safe}`; }
        if (hx && document.activeElement !== hx) hx.value = safe;
        if (nv && nv.value.toUpperCase() !== safe) nv.value = safe;
        document.querySelectorAll('#thb-sheet .thb-c-dot').forEach(d => {
            d.classList.toggle('active', d.getAttribute('data-color').toUpperCase() === safe);
        });
    }

    function renderFormSheet() {
        const sheet = document.getElementById('thb-sheet');
        if (!sheet) return;
        const isEdit = Boolean(uiState.editingId);
        const type = uiState.editingType;
        const f = uiState.form;
        const safeCol = normalizeHex6(f.color, '#5F987C');
        const pvFg = getContrastColor(safeCol);

        let fieldsHtml = '';
        if (type === 'habits') {
            fieldsHtml = `
                <div><label class="thb-label" for="thb-f-identity">هویت موردنظر</label><input type="text" id="thb-f-identity" class="thb-input" value="${escapeHtml(f.identity)}" placeholder="من فردی هستم که..." /></div>
                <div class="thb-grid-2">
                    <div><label class="thb-label" for="thb-f-cat">دسته‌بندی</label><select id="thb-f-cat" class="thb-select">${HABIT_CATEGORIES.map(c => `<option value="${c.id}" ${f.category === c.id ? 'selected' : ''}>${c.icon} ${c.label}</option>`).join('')}</select></div>
                    <div><label class="thb-label" for="thb-f-status">وضعیت</label><select id="thb-f-status" class="thb-select">${Object.values(HABIT_STATUSES).map(s => `<option value="${s.id}" ${f.status === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}</select></div>
                </div>
                <div><span class="thb-label">آیکون</span><div class="thb-color-row">${HABIT_ICONS.map(ic => `<button type="button" class="thb-ic-btn ${f.icon === ic ? 'active' : ''}" data-act="pick-icon" data-icon="${ic}">${ic}</button>`).join('')}</div></div>
                <div class="thb-grid-2">
                    <div><label class="thb-label" for="thb-f-cueTime">زمان / نشانه اجرا</label><input type="text" id="thb-f-cueTime" class="thb-input" value="${escapeHtml(f.cueTime)}" placeholder="بعد از صبحانه" /></div>
                    <div><label class="thb-label" for="thb-f-min">نسخه حداقلی</label><input type="text" id="thb-f-min" class="thb-input" value="${escapeHtml(f.minVersion)}" placeholder="فقط ۲ صفحه" /></div>
                </div>
                <div><span class="thb-label">روزهای تکرار</span><div class="thb-days-row">${WEEKDAYS_SHORT.map((lbl, idx) => `<button type="button" class="thb-day-btn ${f.days.includes(idx) ? 'active' : ''}" data-act="toggle-day" data-day="${idx}" title="${WEEKDAYS_FULL[idx]}">${lbl}</button>`).join('')}</div></div>
                <button type="button" class="thb-adv-toggle" data-act="toggle-adv"><span>چرخه ۴ مرحله‌ای Atomic Habits و دوره آزمایشی</span><span>${uiState.formAdvancedOpen ? '▴' : '▾'}</span></button>
                ${uiState.formAdvancedOpen ? `
                    <div class="thb-grid-2">
                        <div><label class="thb-label" for="thb-f-dur">مدت زمان (دقیقه)</label><input type="number" id="thb-f-dur" class="thb-input" min="0" value="${f.durationMins || 0}" /></div>
                        <div><label class="thb-label" for="thb-f-trial">دوره آزمایشی (روز)</label><input type="number" id="thb-f-trial" class="thb-input" min="0" value="${f.trialDays || 0}" /></div>
                    </div>
                    <div><label class="thb-label" for="thb-f-start">تاریخ شروع</label><input type="date" id="thb-f-start" class="thb-input" dir="ltr" value="${escapeHtml(f.startDate || getTehranTodayISO())}" /></div>
                    <div><label class="thb-label" for="thb-f-cue">۱. Cue (نشانه شروع)</label><input type="text" id="thb-f-cue" class="thb-input" value="${escapeHtml(f.cue)}" /></div>
                    <div><label class="thb-label" for="thb-f-craving">۲. Craving (دلیل و اشتیاق)</label><input type="text" id="thb-f-craving" class="thb-input" value="${escapeHtml(f.craving)}" /></div>
                    <div><label class="thb-label" for="thb-f-response">۳. Response (رفتار واقعی)</label><input type="text" id="thb-f-response" class="thb-input" value="${escapeHtml(f.response)}" /></div>
                    <div><label class="thb-label" for="thb-f-reward">۴. Reward (پاداش)</label><input type="text" id="thb-f-reward" class="thb-input" value="${escapeHtml(f.reward)}" /></div>
                ` : ''}`;
        } else if (type === 'dailies') {
            fieldsHtml = `<div><span class="thb-label">روزهای تکرار</span><div class="thb-days-row">${WEEKDAYS_SHORT.map((lbl, idx) => `<button type="button" class="thb-day-btn ${f.days.includes(idx) ? 'active' : ''}" data-act="toggle-day" data-day="${idx}" title="${WEEKDAYS_FULL[idx]}">${lbl}</button>`).join('')}</div></div>`;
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
                <div style="display:flex;gap:4px;">
                    ${!isEdit && type === 'habits' ? `<button type="button" class="thb-ghost-btn" data-act="open-import">${ICONS.paste} ساخت از متن</button>` : ''}
                    <button type="button" class="thb-icon-btn" data-act="close-sheet" aria-label="بستن">${ICONS.close}</button>
                </div>
            </div>
            <div class="thb-sheet-body">
                ${!isEdit ? `<div class="thb-seg">
                    <button type="button" class="thb-seg-btn ${type === 'habits' ? 'active' : ''}" data-act="set-form-type" data-val="habits">عادت</button>
                    <button type="button" class="thb-seg-btn ${type === 'dailies' ? 'active' : ''}" data-act="set-form-type" data-val="dailies">روزانه</button>
                    <button type="button" class="thb-seg-btn ${type === 'todos' ? 'active' : ''}" data-act="set-form-type" data-val="todos">کار</button>
                </div>` : ''}
                <div><label class="thb-label" for="thb-f-title">نام</label><input type="text" id="thb-f-title" class="thb-input" value="${escapeHtml(f.title)}" placeholder="مثلاً: مطالعه کتاب" /></div>
                <div>
                    <span class="thb-label">رنگ (پالت پیشنهادی + دلخواه)</span>
                    <div class="thb-color-row">
                        ${TILO_HABIT_COLORS.map(c => `<button type="button" class="thb-c-dot ${safeCol === c.hex ? 'active' : ''}" style="background:${c.hex};" data-act="pick-color" data-color="${c.hex}" title="${c.name}" aria-label="${c.name}"></button>`).join('')}
                        ${uiState.customColors.map(hex => `<button type="button" class="thb-c-dot ${safeCol === hex ? 'active' : ''}" style="background:${hex};" data-act="pick-color" data-color="${hex}" title="سفارشی" aria-label="رنگ سفارشی"></button>`).join('')}
                    </div>
                    <div class="thb-color-custom-row">
                        <input type="color" id="thb-f-color-native" class="thb-color-native" value="${safeCol}" aria-label="انتخابگر رنگ" />
                        <input type="text" id="thb-f-color-hex" class="thb-input" dir="ltr" value="${safeCol}" maxlength="7" style="max-width:110px;min-height:38px;" aria-label="کد هگز رنگ" />
                        <span id="thb-color-preview" class="thb-color-preview" style="background:${safeCol};color:${pvFg};">پیش‌نمایش ${safeCol}</span>
                    </div>
                </div>
                ${fieldsHtml}
                <div><label class="thb-label" for="thb-f-note">توضیحات و هدف (اختیاری)</label><textarea id="thb-f-note" class="thb-textarea">${escapeHtml(f.note)}</textarea></div>
            </div>
            <div class="thb-sheet-foot">
                <button type="button" class="thb-primary-btn" data-act="submit-form">${isEdit ? 'ذخیره تغییرات' : 'افزودن'}</button>
                ${isEdit ? `<button type="button" class="thb-danger-btn" data-act="delete-item">${ICONS.trash} حذف</button>` : ''}
            </div>`;
    }

    function submitForm() {
        const f = uiState.form;
        const title = String(f.title || '').trim();
        if (!title) {
            showToast('نام را وارد کن', false);
            const inp = document.getElementById('thb-f-title');
            if (inp) inp.focus();
            return;
        }
        const type = uiState.editingType;
        const isEdit = Boolean(uiState.editingId);
        const todayISO = getTehranTodayISO();
        const safeCol = normalizeHex6(f.color, '#5F987C');
        rememberCustomColor(safeCol);
        pushUndoSnapshot(isEdit ? 'ویرایش' : 'افزودن');

        if (type === 'habits') {
            const payload = {
                title, note: String(f.note || '').trim(), identity: String(f.identity || '').trim(),
                category: f.category || 'routine', icon: f.icon || '🌱', color: safeCol,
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
                uiState.store.habits.unshift(Object.assign({ id: generateId('hb'), logs: {}, createdAt: Date.now() }, payload));
            }
        } else if (type === 'dailies') {
            const days = Array.isArray(f.days) && f.days.length ? f.days.slice().sort((a, b) => a - b) : [0, 1, 2, 3, 4, 5, 6];
            if (isEdit) {
                const t = uiState.store.dailies.find(d => d.id === uiState.editingId);
                if (t) Object.assign(t, { title, note: f.note || '', color: safeCol, days });
            } else {
                uiState.store.dailies.unshift({ id: generateId('dl'), title, note: f.note || '', color: safeCol, days, doneDates: {}, streak: 0, createdAt: Date.now() });
            }
        } else {
            if (isEdit) {
                const t = uiState.store.todos.find(x => x.id === uiState.editingId);
                if (t) Object.assign(t, { title, note: f.note || '', color: safeCol, priority: f.priority || 'medium', dueDate: f.dueDate || '' });
            } else {
                uiState.store.todos.unshift({ id: generateId('td'), title, note: f.note || '', color: safeCol, priority: f.priority || 'medium', dueDate: f.dueDate || '', done: false, doneAt: null, createdAt: Date.now() });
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

    /* ==================== اسکلت اصلی و رویدادها ==================== */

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

        const bd = ov.querySelector('#thb-badge-dailies'), bt = ov.querySelector('#thb-badge-todos');
        bd.textContent = toFaDigits(dailiesLeft); bd.classList.toggle('is-zero', dailiesLeft === 0);
        bt.textContent = toFaDigits(todosLeft); bt.classList.toggle('is-zero', todosLeft === 0);

        const row = ov.querySelector('#thb-filter-row');
        let chips = [], cur = '', act = '';
        if (uiState.activeTab === 'habits') { cur = uiState.filterHabits; act = 'set-f-h'; chips = [['active', 'فعال'], ['paused', 'متوقف‌شده'], ['completed', 'تکمیل‌شده'], ['archived', 'آرشیوشده'], ['all', 'همه']]; }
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
            if (e.target.id === 'thb-sheet-backdrop') { closeSheet(); return; }
            const el = e.target.closest('[data-act]');
            if (!el || !ov.contains(el)) return;
            e.preventDefault(); e.stopPropagation();
            const act = el.getAttribute('data-act');

            if (act === 'close') close();
            else if (act === 'go-calendar') {
                close();
                if (!document.getElementById('tltb-overlay')?.classList.contains('open')) {
                    if (window.tiloMartellPlanner && typeof window.tiloMartellPlanner.open === 'function') window.tiloMartellPlanner.open();
                    else if (window.tiloMartell && typeof window.tiloMartell.open === 'function') window.tiloMartell.open();
                }
            }
            else if (act === 'undo') performUndo();
            else if (act === 'toggle-search') { uiState.searchOpen = !uiState.searchOpen; updateHeaderAndNav(); }
            else if (act === 'toggle-filter') { uiState.filterOpen = !uiState.filterOpen; updateHeaderAndNav(); }
            else if (act === 'set-f-h') { uiState.filterHabits = el.getAttribute('data-val'); updateHeaderAndNav(); renderActiveList(); }
            else if (act === 'set-f-d') { uiState.filterDailies = el.getAttribute('data-val'); updateHeaderAndNav(); renderActiveList(); }
            else if (act === 'set-f-t') { uiState.filterTodos = el.getAttribute('data-val'); updateHeaderAndNav(); renderActiveList(); }
            else if (act === 'set-tab') { uiState.activeTab = el.getAttribute('data-tab'); updateHeaderAndNav(); renderActiveList(); }
            else if (act === 'open-add') openFormSheet(uiState.activeTab, null);
            else if (act === 'open-import') openImportSheet();
            else if (act === 'back-to-form') openFormSheet('habits', null);
            else if (act === 'fill-template') {
                uiState.importText = CHATGPT_TEMPLATE;
                const ta = ov.querySelector('#thb-import-ta');
                if (ta) ta.value = CHATGPT_TEMPLATE;
            }
            else if (act === 'copy-template') {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(CHATGPT_TEMPLATE).then(() => showToast('قالب استاندارد کپی شد', false)).catch(() => showToast('برای کپی، روی «درج قالب نمونه» بزن', false));
                } else {
                    showToast('برای کپی، روی «درج قالب نمونه» بزن', false);
                }
            }
            else if (act === 'parse-import') {
                const raw = ov.querySelector('#thb-import-ta')?.value || '';
                uiState.importText = raw;
                const parsed = parseHabitText(raw);
                if (!parsed.foundFields && !parsed.title) {
                    showToast('ساختاری تشخیص داده نشد؛ از قالب استاندارد استفاده کن', false);
                    return;
                }
                openFormSheet('habits', null, parsed);
                showToast(`${toFaDigits(parsed.foundFields)} فیلد استخراج شد — قبل از ذخیره بررسی کن`, false);
            }
            else if (act === 'close-sheet') closeSheet();
            else if (act === 'log-habit') logHabitForDate(el.getAttribute('data-id'), getTehranTodayISO(), el.getAttribute('data-status'));
            else if (act === 'open-detail') openHabitDetail(el.getAttribute('data-id'));
            else if (act === 'detail-range') { uiState.detailRange = el.getAttribute('data-val'); renderDetailSheet(); }
            else if (act === 'pick-detail-date') { uiState.detailSelectedDate = el.getAttribute('data-date'); renderDetailSheet(); }
            else if (act === 'detail-log') logHabitForDate(uiState.detailHabitId, uiState.detailSelectedDate, el.getAttribute('data-status'));
            else if (act === 'save-detail-note') {
                const noteVal = (ov.querySelector('#thb-detail-note-in')?.value || '').trim();
                const reasonEl = ov.querySelector('#thb-detail-reason-in');
                const reasonVal = reasonEl ? reasonEl.value : undefined;
                logHabitForDate(uiState.detailHabitId, uiState.detailSelectedDate, undefined, noteVal, reasonVal);
            }
            else if (act === 'edit-detail-habit') {
                const h = uiState.store.habits.find(x => x.id === uiState.detailHabitId);
                if (h) openFormSheet('habits', h);
            }
            else if (act === 'toggle-daily') {
                const todayISO = getTehranTodayISO();
                const d = uiState.store.dailies.find(x => x.id === el.getAttribute('data-id'));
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
            else if (act === 'pick-color') { uiState.form.color = el.getAttribute('data-color'); updateColorPreviewUI(uiState.form.color); }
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
            const id = e.target.id;
            if (id === 'thb-search-in') { uiState.searchQuery = e.target.value; renderActiveList(); }
            else if (id === 'thb-import-ta') uiState.importText = e.target.value;
            else if (id === 'thb-f-color-native') { uiState.form.color = normalizeHex6(e.target.value); updateColorPreviewUI(uiState.form.color); }
            else if (id === 'thb-f-color-hex') {
                const v = e.target.value.trim();
                if (isValidHex(v)) { uiState.form.color = normalizeHex6(v); updateColorPreviewUI(uiState.form.color); }
            }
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
            const inlineId = e.target.getAttribute && e.target.getAttribute('data-inline-reason-id');
            if (inlineId) {
                logHabitForDate(inlineId, getTehranTodayISO(), 'skip', undefined, e.target.value);
                return;
            }
            if (e.target.id === 'thb-f-cat') uiState.form.category = e.target.value;
            else if (e.target.id === 'thb-f-status') uiState.form.status = e.target.value;
            else if (e.target.id === 'thb-detail-reason-in') {
                logHabitForDate(uiState.detailHabitId, uiState.detailSelectedDate, 'skip', undefined, e.target.value);
            }
        });

        ov.addEventListener('keydown', e => {
            if (e.key === 'Enter' && e.target.id === 'thb-f-title') {
                e.preventDefault();
                submitForm();
            } else if (e.key === 'Enter' && e.target.id === 'thb-detail-note-in') {
                e.preventDefault();
                const noteVal = (e.target.value || '').trim();
                const reasonEl = ov.querySelector('#thb-detail-reason-in');
                logHabitForDate(uiState.detailHabitId, uiState.detailSelectedDate, undefined, noteVal, reasonEl ? reasonEl.value : undefined);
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
        const hasModalOpen = calOverlay.classList.contains('is-sheet-open') ||
            Boolean(calOverlay.querySelector('#tltb-sheet-backdrop, #tltb-tools-backdrop, #tltb-share-backdrop, #tltb-dp-backdrop'));
        fab.classList.toggle('is-hidden', hasModalOpen);
    }

    function syncCalendarIntegration() {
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
            calFab.type = 'button'; calFab.id = 'thb-cal-fab';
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
            strip = document.createElement('section'); strip.id = 'thb-cal-strip';
            strip.setAttribute('aria-label', 'عادت‌های امروز');
            strip.addEventListener('click', e => {
                e.stopPropagation();
                const b = e.target.closest('[data-cs-act]');
                if (!b) return;
                e.preventDefault();
                const act = b.getAttribute('data-cs-act');
                if (act === 'toggle-exp') { uiState.calStripExpanded = !uiState.calStripExpanded; strip.classList.toggle('is-exp', uiState.calStripExpanded); }
                else if (act === 'open-full') open('habits');
                else if (act === 'log-h') logHabitForDate(b.getAttribute('data-id'), todayISO, 'full');
            });
            calOverlay.insertBefore(strip, scrollArea);
        }
        strip.classList.toggle('is-exp', Boolean(uiState.calStripExpanded && dueHabits.length));

        const sig = `${todayISO}|${doneHabits}/${dueHabits.length}|${pct}|` +
            dueHabits.map(h => `${h.id}:${h.logs?.[todayISO]?.status || ''}:${h.color}:${h.icon}:${h.title}`).join(',');
        if (strip.dataset.sig === sig) return;
        strip.dataset.sig = sig;

        const savedScroll = strip.querySelector('.thb-cs-row')?.scrollLeft || 0;
        const chips = dueHabits.map(h => {
            const st = h.logs?.[todayISO]?.status || '';
            const cls = st === 'full' ? 'is-full' : (st === 'min' ? 'is-min' : '');
            return `<button type="button" class="thb-cs-chip ${cls}" data-cs-act="log-h" data-id="${h.id}"><span class="thb-cs-dot" style="background:${h.color};"></span><span>${escapeHtml(h.icon || '🌱')} ${escapeHtml(h.title)}</span></button>`;
        }).join('');

        strip.innerHTML = `<div class="thb-cs-head">
            <button type="button" class="thb-cs-toggle" data-cs-act="toggle-exp"><span>عادت‌های امروز <span class="thb-cs-badge">${toFaDigits(doneHabits)}/${toFaDigits(dueHabits.length)}</span></span>${dueHabits.length ? '<span>▾</span>' : ''}</button>
            <button type="button" class="thb-cs-open" data-cs-act="open-full">باز کردن عادت‌ها</button>
        </div>${dueHabits.length ? `<div class="thb-cs-collapse"><div class="thb-cs-collapse-in"><div class="thb-cs-row">${chips}</div></div></div>` : ''}<div class="thb-cs-prog"><div class="thb-cs-prog-bar" style="width:${pct}%"></div></div>`;

        const newRow = strip.querySelector('.thb-cs-row');
        if (newRow && savedScroll) newRow.scrollLeft = savedScroll;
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

    /* ==================== API عمومی و راه‌اندازی ==================== */

    function open(initialTab) {
        try {
            injectStyles();
            uiState.store = loadStore();
            if (TAB_ORDER.includes(initialTab)) uiState.activeTab = initialTab;
            const ov = ensureOverlay();
            if (!uiState.isOpen) {
                lockBodyScroll();
                uiState.isOpen = true;
                uiState.sheetMode = null;
                if (document.body) document.body.classList.add('thb-open');
                ov.classList.add('is-open');
            }
            updateHeaderAndNav();
            renderActiveList();
        } catch (err) {
            console.error('[tilo-habits] open error:', err);
            forceCleanup();
        }
    }

    function close() {
        try {
            uiState.isOpen = false;
            closeSheet();
            const ov = document.getElementById('thb-overlay');
            if (ov) ov.classList.remove('is-open', 'is-mounted', 'is-visible');
            if (document.body) document.body.classList.remove('thb-open');
        } finally {
            unlockBodyScroll();
            scheduleCalendarSync();
        }
    }

    function toggle() { if (uiState.isOpen) close(); else open('habits'); }

    window.tiloHabits = { open, close, toggle, undo: performUndo, parseHabitText, forceCleanup };

    function boot() {
        try {
            injectStyles();
            forceCleanup();
            uiState.store = loadStore();
            syncCalendarIntegration();
        } catch (err) {
            console.error('[tilo-habits] boot error:', err);
            forceCleanup();
        }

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

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && uiState.isOpen) {
                e.preventDefault();
                if (uiState.sheetMode) closeSheet();
                else close();
            }
        });

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                uiState.store = loadStore();
                if (uiState.isOpen) { updateHeaderAndNav(); renderActiveList(); }
                scheduleCalendarSync();
            }
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
