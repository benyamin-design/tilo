۱) تحقیق رفتار واقعی Google Calendar موبایل (نمای Day)
 * ارتفاع هر ساعت: در Google Calendar موبایل (Android/iOS) هر ساعت ارتفاع ثابتی حدود 60 تا 64 پیکسل دارد (64px یعنی حدود 1.06px به ازای هر دقیقه) و خطوط افقی تمام‌عرض کم‌کنتراست بین ساعت‌ها قرار می‌گیرند تا چشم در اسکرول سریع خسته نشود.
 * رفتار بلوک کوتاه در برابر بلند: رویدادها مستطیل‌های رنگی توپُر با گوشه گرد 8px و بدون سایه‌اند که ارتفاعشان دقیقاً متناسب با مدت زمان است (با حداقل ارتفاع حدود 24px)؛ در بلوک‌های کوتاه (< 38px) فقط عنوان تک‌خطی با ellipsis نشان داده می‌شود و در بلوک‌های بلندتر، ساعت شروع–پایان زیر عنوان اضافه می‌شود؛ بین دو رویداد پشت‌سرهم فاصله‌ای حدود 2px می‌افتد.
 * نمایش هم‌پوشانی (Overlap): رویدادهایی که بازه زمانی مشترک دارند به صورت خوشه‌ای (Connected Component) دسته‌بندی شده و عرض بوم به تعداد ستون‌های هم‌زمان تقسیم می‌شود تا با فاصله افقی 2–3px کنار هم بنشینند و هیچ رویدادی زیر دیگری پنهان نشود.
 * تفاوت Day با Schedule/Agenda: نمای Day مقیاس زمانی واقعی دارد (جای خالی بین کارها و خط صورتی/مرجانی «الان» را نشان می‌دهد و رویدادهای بدون ساعت بالا در نوار All-day جمع می‌شوند)، اما نمای Schedule/Agenda (دستورکار) فهرست فشرده پشت‌سرهم فقط از کارهای ثبت‌شده بدون فضای خالی است و برای تیک زدن سریع مناسب‌تر است.
۲) فایل کامل tilo-martell.js (در ۲ بخش پیوسته — بخش ۲ را دقیقاً زیر بخش ۱ بچسبانید)
بخش ۱ از ۲
/**
 * tilo | ماژول تایم‌بلاک زندگی (Google Calendar Mobile Day Grid + Agenda + Week — v47)
 * کلید اصلی (مقدس، بدون تغییر): tilo_martell_planner
 * کلید بکاپ خودکار: tilo_martell_planner_ai_backup
 * کلید رنگ‌های سفارشی اخیر: tilo_martell_custom_colors (حداکثر ۱۲ رنگ)
 * منطقه زمانی: Asia/Tehran | شروع هفته: شنبه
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
    const MIN_EVENT_HEIGHT_PX = 24;
    const DEFAULT_DAY_START_MIN = 5 * 60;  // 05:00
    const DEFAULT_DAY_END_MIN = 23 * 60;   // 23:00

    const WEEKDAYS_FA = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
    const WEEKDAYS_SHORT_FA = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
    const WEEKDAY_KEYS = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];
    const WHEEL_HOURS = Array.from({ length: 24 }, (_, i) => i);
    const WHEEL_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
    const WHEEL_ITEM_HEIGHT = 38;

    const QUICK_START_PRESETS = [
        { label: '06:00', h: 6, m: 0 },
        { label: '07:15', h: 7, m: 15 },
        { label: '15:30', h: 15, m: 30 },
        { label: '17:00', h: 17, m: 0 },
        { label: '21:00', h: 21, m: 0 }
    ];

    const COLOR_PRESETS = [
        '#33b679',
        '#0b8043',
        '#039be5',
        '#7986cb',
        '#f6bf26',
        '#e67c73',
        '#8e24aa',
        '#616161'
    ];

    const CATEGORIES = {
        deep: {
            id: 'deep',
            label: 'کار عمیق / تخصصی',
            short: 'عمیق',
            studyRelevant: true,
            defaultColor: '#33b679',
            palette: ['#33b679', '#0b8043', '#039be5', '#4285f4']
        },
        general: {
            id: 'general',
            label: 'نیمه‌عمیق / عمومی',
            short: 'عمومی',
            studyRelevant: true,
            defaultColor: '#039be5',
            palette: ['#039be5', '#7986cb', '#3f51b5', '#4285f4']
        },
        recovery: {
            id: 'recovery',
            label: 'ریکاوری و استراحت',
            short: 'استراحت',
            studyRelevant: false,
            defaultColor: '#616161',
            palette: ['#616161']
        },
        growth: {
            id: 'growth',
            label: 'رشد فردی',
            short: 'رشد فردی',
            studyRelevant: true,
            defaultColor: '#f6bf26',
            palette: ['#f6bf26', '#f4511e', '#e4c441']
        },
        health: {
            id: 'health',
            label: 'ورزش و سلامت',
            short: 'سلامت',
            studyRelevant: false,
            defaultColor: '#e67c73',
            palette: ['#e67c73', '#d50000', '#ad1457']
        }
    };

    const TOOLS_TABS = [
        { id: 'paste', label: 'پیست' },
        { id: 'delay', label: 'جابه‌جایی' },
        { id: 'routine', label: 'کپی روز' },
        { id: 'energy', label: 'انرژی' },
        { id: 'review', label: 'بازبینی' },
        { id: 'backup', label: 'سطل' }
    ];

    /* ==================== ابزارهای رنگ، خوانایی، تاریخ و زمان (Asia/Tehran) ==================== */

    function hexToRgb(hex) {
        const clean = String(hex || '#33b679').replace('#', '').trim();
        let r = 51, g = 182, b = 121;
        if (clean.length === 3) {
            r = parseInt(clean[0] + clean[0], 16);
            g = parseInt(clean[1] + clean[1], 16);
            b = parseInt(clean[2] + clean[2], 16);
        } else if (clean.length >= 6) {
            r = parseInt(clean.slice(0, 2), 16);
            g = parseInt(clean.slice(2, 4), 16);
            b = parseInt(clean.slice(4, 6), 16);
        }
        if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return { r: 51, g: 182, b: 121 };
        return { r, g, b };
    }

    function hexToRgba(hex, alpha = 0.22) {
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
        return '#33b679';
    }

    function isDayTheme() {
        return Boolean(document.body && document.body.classList.contains('tilo-theme-day'));
    }

    // محاسبه کنتراست متن روی بلوک رنگی توپُر (WCAG luminance)
    function getContrastTextForSolid(hex) {
        const { r, g, b } = hexToRgb(normalizeHex6(hex));
        const toLinear = v => {
            const c = v / 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        };
        const lum = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
        return lum > 0.42 ? '#121316' : '#ffffff';
    }

    function getEventCardColors(hex) {
        const safe = normalizeHex6(hex);
        const { r, g, b } = hexToRgb(safe);
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        if (isDayTheme()) {
            return {
                bg: hexToRgba(safe, lum > 0.72 ? 0.30 : 0.16),
                stripe: safe,
                text: '#1f1f1f',
                subText: '#444746'
            };
        }
        return {
            bg: hexToRgba(safe, lum < 0.25 ? 0.34 : 0.20),
            stripe: safe,
            text: '#e8eaed',
            subText: '#bdc1c6'
        };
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
            const weekday = new Intl.DateTimeFormat('fa-IR', {
                timeZone: 'Asia/Tehran',
                weekday: 'long'
            }).format(dt);
            const dayNum = toEnDigits(new Intl.DateTimeFormat('fa-IR', {
                timeZone: 'Asia/Tehran',
                day: 'numeric'
            }).format(dt));
            const monthName = new Intl.DateTimeFormat('fa-IR', {
                timeZone: 'Asia/Tehran',
                month: 'long'
            }).format(dt);
            const fullDate = toEnDigits(new Intl.DateTimeFormat('fa-IR', {
                timeZone: 'Asia/Tehran',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            }).format(dt));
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
        if (m === 0) return '0 دقیقه';
        const h = Math.floor(m / 60);
        const rem = m % 60;
        if (h > 0 && rem > 0) return `${h} ساعت و ${rem} دقیقه`;
        if (h > 0) return `${h} ساعت`;
        return `${rem} دقیقه`;
    }

    function formatCompactDuration(mins) {
        const m = Math.max(0, Math.round(Number(mins) || 0));
        return m > 0 ? `${m}د` : '';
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

    function isBlockDomino(b) {
        return Boolean(b && (b.domino || b.isDomino));
    }

    /* ==================== قفل استاندارد اسکرول بدنه (بدون پرش روی موبایل) ==================== */

    const bodyScrollLock = {
        locked: false,
        windowY: 0,
        mainTop: 0,
        prev: null
    };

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

    /* ==================== رنگ‌های سفارشی اخیر ==================== */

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
        const presetsLower = COLOR_PRESETS.map(c => c.toLowerCase());
        if (presetsLower.includes(norm)) return;

        const next = [norm, ...uiState.customColors.filter(c => c !== norm)].slice(0, MAX_CUSTOM_COLORS);
        uiState.customColors = next;
        try {
            localStorage.setItem(CUSTOM_COLORS_KEY, JSON.stringify(next));
        } catch (_) {}
    }

    /* ==================== مدیریت داده اصلی (حفظ کامل اسکیمای v2) ==================== */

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
                window.dispatchEvent(new StorageEvent('storage', {
                    key: STORAGE_KEY,
                    newValue: serialized
                }));
            } catch (_) {}

            return normalized;
        } catch (err) {
            console.warn('tilo-martell: saveStore failed', err);
            showToast('خطا در ذخیره حافظه مرورگر');
            return store;
        }
    }

    /* ==================== ذخیره بازبینی شب در دفترچه یادداشت tilo ==================== */

    function saveNightReviewToNotes(dateISO, noteText, doneCount, totalCount) {
        const info = getPersianDateInfo(dateISO);
        const title = `بازبینی شب — ${info.weekday} ${info.shortDate}`;
        const cleanText = String(noteText || '').trim();
        const body = cleanText || `جمع‌بندی روز: ${doneCount} از ${totalCount} تایم‌بلاک انجام شد.`;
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

    /* ==================== وضعیت برنامه (State) ==================== */

    const uiState = {
        isOpen: false,
        store: loadStore(),
        customColors: loadCustomColors(),
        selectedDate: getTehranTodayISO(),
        weekStartISO: getSaturdayOfWeekISO(getTehranTodayISO()),
        viewMode: 'day',          // 'day' | 'week'
        daySubView: 'timeline',   // 'timeline' (Google Day Grid پیش‌فرض) | 'list' (دستورکار)
        needsAutoScroll: true,
        sheetOpen: false,
        toolsOpen: false,
        activeTool: 'paste',
        editingBlockId: null,
        submitting: false,
        form: {
            title: '',
            note: '',
            category: 'deep',
            color: '#33b679',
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
        }, 2500);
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

        let detectedTarget = null;
        let detectedApplyMode = null;
        let startIdx = 0;

        const firstLine = lines[0];
        const hasTimeOnFirstLine = /\d{1,2}:\d{2}/.test(firstLine);

        if (!hasTimeOnFirstLine) {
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
                    if (d.re.test(firstLine)) {
                        detectedTarget = d.key;
                        break;
                    }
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
                if (/^(?:سنگ بزرگ|domino|⭐)+$/i.test(seg)) {
                    isDomino = true;
                    return;
                }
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
            if (!title) warnings.push('عنوان پارت خالی است');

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

    /* ==================== عملیات روی بلوک‌ها ==================== */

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
        showToast(isEdit ? 'تغییرات ذخیره شد' : 'رویداد اضافه شد');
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
        showToast('بازگردانی شد');
    }

    function moveBlockOrder(blockId, direction) {
        const dayBlocks = getBlocksForDate(uiState.selectedDate);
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
        if (delta === 0) {
            showToast('مقدار دقیقه را وارد کنید');
            return 0;
        }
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
            showToast('کار زمان‌دار انجام‌نشده‌ای برای جابه‌جایی نیست');
        }
        return shiftedCount;
    }

    function sendBlocksToStudyTimer(blockIds) {
        const selected = uiState.store.blocks.filter(b => blockIds.includes(b.id));
        if (!selected.length) {
            showToast('حداقل یک پارت انتخاب کنید');
            return false;
        }

        const todayISO = getTehranTodayISO();
        const todayFa = getPersianDateInfo(todayISO).fullDate;

        const readPartsList = () => {
            try {
                const raw = localStorage.getItem(TILO_PARTS_KEY);
                const parsed = raw ? JSON.parse(raw) : [];
                return Array.isArray(parsed) ? parsed : [];
            } catch (_) {
                return [];
            }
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
                    id: b.id,
                    title: b.title,
                    topic: b.title,
                    minutes: dur,
                    plannedTime: dur,
                    note: b.note || '',
                    category: b.category,
                    isNonStudy,
                    isLife: isNonStudy
                },
                storagePart: {
                    id: Date.now() + i,
                    sourceBlockId: b.id,
                    dateISO: todayISO,
                    dateStr: todayFa,
                    isNonStudy,
                    isLife: isNonStudy,
                    subjects: isNonStudy ? [] : [catObj.short],
                    topic: b.title,
                    description: b.note || 'ارسال‌شده از تایم‌بلاک زندگی',
                    type: isNonStudy ? 'کار شخصی / غیردرسی' : (b.category === 'deep' ? 'تست و مطالعه تخصصی' : 'مطالعه و مرور'),
                    category: b.category,
                    plannedTime: dur,
                    realTime: 0,
                    status: 'pending',
                    tests: { correct: 0, wrong: 0, unanswered: 0, total: 0 }
                }
            };
        });

        payloads.forEach(item => {
            try { window.dispatchEvent(new CustomEvent('tilo:queue-part', { detail: item.eventDetail })); } catch (_) {}
        });
        try {
            window.dispatchEvent(new CustomEvent('tilo:send-to-timer', {
                detail: { blocks: payloads.map(p => p.eventDetail) }
            }));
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
                try {
                    window.dispatchEvent(new StorageEvent('storage', { key: TILO_PARTS_KEY, newValue: serialized }));
                } catch (_) {}
                if (readPartsList().length > beforeCount) queueUpdated = true;
            } catch (err) {
                console.warn('tilo-martell: failed writing sp_pro_parts', err);
            }
        }

        if (queueUpdated) {
            uiState.selectedForTimer = {};
            showToast(`${selected.length} پارت به صف تایمر اضافه شد`);
            return true;
        }
        showToast('خطا در ارسال به صف تایمر؛ دوباره تلاش کنید');
        return false;
    }

    /* ==================== استایل‌های CSS (Google Calendar Mobile Dark / Light) ==================== */

    function injectStyles() {
        if (document.getElementById('tltb-styles')) return;
        const style = document.createElement('style');
        style.id = 'tltb-styles';
        style.textContent = `
            html body > #tltb-floating-launcher {
                position: fixed !important;
                right: 16px;
                bottom: calc(88px + env(safe-area-inset-bottom, 0px));
                z-index: 99980;
                display: inline-flex;
            }
            @media (min-width: 768px) {
                html body > #tltb-floating-launcher { bottom: 22px; right: 22px; }
            }
            #tltb-launcher-btn {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                min-height: 46px;
                background: #2b5a46;
                color: #ffffff;
                border: 1px solid rgba(255, 255, 255, 0.14);
                border-radius: 14px;
                padding: 8px 14px;
                font-family: Vazirmatn, Tahoma, system-ui, sans-serif;
                font-size: 12.5px;
                font-weight: 700;
                cursor: pointer;
                box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28);
                direction: rtl;
                touch-action: manipulation;
                transition: transform 150ms cubic-bezier(0.2, 0, 0, 1);
            }
            #tltb-launcher-btn:active { transform: scale(0.97); }

            /* پنجره تمام‌صفحه با تم نزدیک به Google Calendar Dark */
            html body > #tltb-overlay {
                --m-bg: #131314;
                --m-surface: #1b1c1e;
                --m-inset: #242629;
                --m-border: rgba(255, 255, 255, 0.08);
                --m-border-strong: rgba(255, 255, 255, 0.16);
                --m-grid-line: rgba(255, 255, 255, 0.09);
                --m-grid-half: rgba(255, 255, 255, 0.045);
                --m-accent: #81c995;
                --m-accent-solid: #2f6b50;
                --m-accent-soft: rgba(129, 201, 149, 0.15);
                --m-fab-bg: #3b2d30;
                --m-fab-fg: #f6c7c3;
                --m-text: #e3e3e3;
                --m-muted: #9aa0a6;
                --m-danger: #f28b82;
                --m-danger-soft: rgba(242, 139, 130, 0.14);
                --m-warn: #fdd663;
                --m-warn-soft: rgba(253, 214, 99, 0.14);
                --m-now: #f28b82;
                --m-ease: cubic-bezier(0.2, 0, 0, 1);

                position: fixed !important;
                inset: 0 !important;
                z-index: 2147483000 !important;
                background: var(--m-bg);
                color: var(--m-text);
                font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                direction: rtl;
                display: none !important;
                flex-direction: column;
                overflow: hidden;
                overscroll-behavior: contain;
            }
            html body > #tltb-overlay.open {
                display: flex !important;
                animation: tltbFadeIn 180ms var(--m-ease) both;
            }
            body.tilo-theme-day #tltb-overlay {
                --m-bg: #ffffff;
                --m-surface: #f8f9fa;
                --m-inset: #eef1f4;
                --m-border: #dadce0;
                --m-border-strong: #bdc1c6;
                --m-grid-line: #e4e7eb;
                --m-grid-half: #f1f3f4;
                --m-accent: #1e6b48;
                --m-accent-solid: #1e6b48;
                --m-accent-soft: #e6f4ea;
                --m-fab-bg: #d3e3fd;
                --m-fab-fg: #041e49;
                --m-text: #1f1f1f;
                --m-muted: #5f6368;
                --m-danger: #d93025;
                --m-danger-soft: #fce8e6;
                --m-warn: #b06000;
                --m-warn-soft: #fef7e0;
                --m-now: #ea4335;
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
            @keyframes tltbFadeIn { from { opacity: 0; } to { opacity: 1; } }
            @keyframes tltbSheetUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }

            /* هدر خلوت گوگل‌مانند + نوار هفته */
            .tltb-topbar {
                background: var(--m-surface);
                border-bottom: 1px solid var(--m-border);
                padding: calc(10px + env(safe-area-inset-top, 0px)) 12px 6px 12px;
                display: flex;
                flex-direction: column;
                gap: 6px;
                flex-shrink: 0;
            }
            .tltb-top-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                min-height: 36px;
            }
            .tltb-date-title {
                margin: 0;
                font-size: 16.5px;
                font-weight: 700;
                color: var(--m-text);
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .tltb-top-btns {
                display: flex;
                align-items: center;
                gap: 6px;
                flex-shrink: 0;
            }

            .tltb-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                min-height: 42px;
                padding: 0 14px;
                border-radius: 10px;
                border: 1px solid var(--m-border-strong);
                background: var(--m-inset);
                color: var(--m-text);
                font-size: 13px;
                font-weight: 700;
                cursor: pointer;
                white-space: nowrap;
                touch-action: manipulation;
                transition: transform 140ms var(--m-ease), background-color 140ms;
            }
            .tltb-btn:active:not(:disabled) { transform: scale(0.97); }
            .tltb-btn:disabled { opacity: 0.42; cursor: not-allowed; }
            .tltb-btn.is-primary { background: var(--m-accent-solid); border-color: var(--m-accent-solid); color: #ffffff; }
            .tltb-btn.is-active { background: var(--m-accent-soft); border-color: var(--m-accent); color: var(--m-accent); }
            .tltb-btn.is-ghost { background: transparent; border-color: var(--m-border-strong); color: var(--m-muted); }
            .tltb-btn.is-danger { background: var(--m-danger-soft); border-color: var(--m-danger); color: var(--m-danger); }
            .tltb-btn.is-sm { min-height: 34px; padding: 0 10px; font-size: 12px; border-radius: 9px; }

            .tltb-icon-circle {
                width: 34px;
                height: 34px;
                padding: 0;
                border-radius: 50%;
                border: 1px solid transparent;
                background: transparent;
                color: var(--m-text);
                font-size: 19px;
                font-weight: 600;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                touch-action: manipulation;
            }
            .tltb-icon-circle:active { background: var(--m-inset); }

            /* نوار روزهای هفته (ش…ج) */
            .tltb-week-bar { display: flex; align-items: center; gap: 2px; }
            .tltb-week-arrow {
                width: 28px;
                height: 44px;
                border-radius: 8px;
                border: none;
                background: transparent;
                color: var(--m-muted);
                font-size: 18px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                flex-shrink: 0;
            }
            .tltb-week-arrow:active { background: var(--m-inset); }
            .tltb-days-grid { flex: 1; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 2px; }
            .tltb-day-pill {
                min-height: 48px;
                padding: 3px 2px;
                border-radius: 10px;
                border: none;
                background: transparent;
                color: var(--m-text);
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: 3px;
                cursor: pointer;
                touch-action: manipulation;
            }
            .tltb-day-pill .d-name { font-size: 10.5px; font-weight: 600; color: var(--m-muted); line-height: 1; }
            .tltb-day-pill .d-num {
                width: 26px;
                height: 26px;
                border-radius: 50%;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 13px;
                font-weight: 700;
                font-variant-numeric: tabular-nums;
            }
            .tltb-day-pill .d-dot { width: 4px; height: 4px; border-radius: 50%; background: transparent; }
            .tltb-day-pill.has-blocks .d-dot { background: var(--m-accent); }
            .tltb-day-pill.is-today .d-num { border: 1px solid var(--m-accent); color: var(--m-accent); }
            .tltb-day-pill.selected .d-num { background: var(--m-accent); color: #121316; border-color: var(--m-accent); }
            body.tilo-theme-day .tltb-day-pill.selected .d-num { color: #ffffff; }
            .tltb-day-pill.selected .d-name { color: var(--m-accent); font-weight: 700; }

            /* نوار خلاصه و تعویض نما (روز / دستورکار / هفته) */
            .tltb-summary-bar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 6px 12px;
                background: var(--m-bg);
                border-bottom: 1px solid var(--m-border);
                font-size: 11.5px;
                color: var(--m-muted);
                flex-shrink: 0;
            }
            .tltb-summary-stats { display: flex; align-items: baseline; gap: 6px; min-width: 0; }
            .tltb-summary-stats strong { color: var(--m-text); font-weight: 700; }
            .tltb-view-seg {
                display: inline-flex;
                background: var(--m-surface);
                border: 1px solid var(--m-border);
                border-radius: 999px;
                padding: 2px;
                gap: 2px;
                flex-shrink: 0;
            }
            .tltb-view-seg-btn {
                border: none;
                background: transparent;
                color: var(--m-muted);
                font-size: 11.5px;
                font-weight: 700;
                padding: 4px 11px;
                border-radius: 999px;
                cursor: pointer;
                min-height: 28px;
                touch-action: manipulation;
            }
            .tltb-view-seg-btn.active {
                background: var(--m-accent-solid);
                color: #ffffff;
            }

            /* نوار بدون ساعت / All-day (مثل Google Calendar) */
            .tltb-allday-bar {
                display: flex;
                align-items: flex-start;
                gap: 8px;
                padding: 6px 12px 6px 10px;
                background: var(--m-bg);
                border-bottom: 1px solid var(--m-border);
                direction: ltr;
                flex-shrink: 0;
            }
            .tltb-allday-lbl {
                width: 44px;
                flex-shrink: 0;
                font-size: 10px;
                color: var(--m-muted);
                text-align: center;
                padding-top: 4px;
                direction: rtl;
            }
            .tltb-allday-list {
                flex: 1;
                min-width: 0;
                display: flex;
                flex-direction: column;
                gap: 4px;
                direction: rtl;
            }
            .tltb-allday-pill {
                width: 100%;
                border: none;
                border-radius: 6px;
                padding: 4px 9px;
                font-size: 12px;
                font-weight: 700;
                text-align: right;
                cursor: pointer;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                touch-action: manipulation;
            }
            .tltb-allday-pill.is-done { opacity: 0.45; text-decoration: line-through; }

            /* بدنه اسکرول‌پذیر */
            .tltb-scroll-area {
                flex: 1 1 0;
                min-height: 0;
                overflow-y: auto;
                overscroll-behavior: contain;
                -webkit-overflow-scrolling: touch;
                background: var(--m-bg);
            }
            .tltb-scroll-area.is-grid {
                padding: 0 0 calc(88px + env(safe-area-inset-bottom, 0px)) 0;
            }
            .tltb-scroll-area.is-list {
                padding: 10px 12px calc(88px + env(safe-area-inset-bottom, 0px)) 12px;
            }
            .tltb-container {
                max-width: 760px;
                margin: 0 auto;
                width: 100%;
            }

            /* ==================== نمای روز ساعتی (Google Calendar Day Grid) ==================== */
            .tltb-gcal-wrap {
                padding-top: 10px;
                padding-bottom: 16px;
            }
            .tltb-gcal-day {
                position: relative;
                display: grid;
                grid-template-columns: 54px minmax(0, 1fr);
                direction: ltr;
                user-select: none;
            }
            .tltb-gcal-axis {
                position: relative;
                height: 100%;
            }
            .tltb-gcal-hour {
                position: absolute;
                right: 8px;
                transform: translateY(-50%);
                font-size: 10.5px;
                font-weight: 500;
                color: var(--m-muted);
                font-variant-numeric: tabular-nums;
                white-space: nowrap;
                direction: ltr;
                line-height: 1;
            }
            .tltb-gcal-canvas {
                position: relative;
                height: 100%;
                border-left: 1px solid var(--m-grid-line);
                margin-right: 6px;
            }
            .tltb-gcal-line {
                position: absolute;
                left: 0;
                right: 0;
                height: 1px;
                background: var(--m-grid-line);
                pointer-events: none;
                z-index: 0;
            }
            .tltb-gcal-line.is-half {
                background: transparent;
                border-top: 1px dashed var(--m-grid-half);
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
            .tltb-gcal-hit:active {
                background: rgba(129, 201, 149, 0.12);
            }

            /* بلوک رویداد توپُر دقیقاً به سبک Google Calendar */
            .tltb-gcal-event {
                position: absolute;
                z-index: 3;
                border: none;
                border-radius: 8px;
                padding: 4px 8px;
                text-align: right;
                direction: rtl;
                overflow: hidden;
                cursor: pointer;
                display: flex;
                flex-direction: column;
                justify-content: flex-start;
                gap: 1px;
                touch-action: manipulation;
                transition: filter 120ms var(--m-ease), opacity 140ms;
            }
            .tltb-gcal-event.is-compact {
                padding: 2px 7px;
                justify-content: center;
            }
            .tltb-gcal-event:active {
                filter: brightness(1.08);
            }
            .tltb-gcal-event.is-done {
                opacity: 0.45;
            }
            .tltb-gcal-event.is-done .tltb-gcal-ev-title {
                text-decoration: line-through;
            }
            .tltb-gcal-event.is-rock {
                box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.55);
            }
            .tltb-gcal-ev-title {
                display: block;
                width: 100%;
                font-size: 12.5px;
                font-weight: 700;
                line-height: 1.3;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .tltb-gcal-ev-time {
                display: block;
                font-size: 10.5px;
                font-weight: 500;
                opacity: 0.88;
                line-height: 1.2;
                direction: ltr;
                unicode-bidi: isolate;
                text-align: right;
                font-variant-numeric: tabular-nums;
            }

            /* خط «الان» صورتی/مرجانی با نقطه روی لبه چپ محور */
            .tltb-gcal-now {
                position: absolute;
                left: 0;
                right: 0;
                height: 2px;
                background: var(--m-now);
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
                background: var(--m-now);
            }

            /* دکمه FAB افزودن به سبک Google Calendar Material 3 */
            .tltb-fab-add {
                position: fixed;
                left: 18px;
                bottom: calc(18px + env(safe-area-inset-bottom, 0px));
                z-index: 2147483020;
                width: 56px;
                height: 56px;
                border-radius: 16px;
                border: none;
                background: var(--m-fab-bg);
                color: var(--m-fab-fg);
                font-size: 28px;
                font-weight: 400;
                line-height: 1;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                box-shadow: 0 4px 14px rgba(0, 0, 0, 0.36);
                touch-action: manipulation;
                transition: transform 140ms var(--m-ease);
            }
            .tltb-fab-add:active { transform: scale(0.95); }

            /* ==================== نمای دستورکار (Agenda/List — حفظ‌شده) ==================== */
            .tltb-block-list {
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .tltb-ev {
                display: grid;
                grid-template-columns: 42px minmax(0, 1fr) 48px;
                align-items: center;
                gap: 6px;
                min-height: 54px;
                padding: 8px 8px 8px 6px;
                border-radius: 10px;
                background: var(--ev-bg, var(--m-surface));
                color: var(--ev-fg, var(--m-text));
                border: none;
                border-right: 4px solid var(--ev-accent, var(--m-accent));
                cursor: pointer;
                touch-action: manipulation;
                transition: transform 120ms var(--m-ease), opacity 140ms;
            }
            .tltb-ev:active { transform: scale(0.985); }
            .tltb-ev.is-done { opacity: 0.46; }
            .tltb-ev.is-done .tltb-ev-title { text-decoration: line-through; }
            .tltb-ev-check {
                width: 42px;
                height: 42px;
                border: none;
                background: transparent;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 0;
                cursor: pointer;
            }
            .tltb-ev-check-inner {
                width: 21px;
                height: 21px;
                border-radius: 50%;
                border: 2px solid var(--ev-accent, var(--m-accent));
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 12px;
                font-weight: 800;
                color: #ffffff;
            }
            .tltb-ev-check-inner.on { background: var(--ev-accent, var(--m-accent)); }
            .tltb-ev-main { min-width: 0; }
            .tltb-ev-title {
                font-size: 13.5px;
                font-weight: 700;
                line-height: 1.35;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .tltb-ev-meta {
                display: flex;
                align-items: center;
                gap: 8px;
                margin-top: 2px;
                font-size: 11px;
                opacity: 0.8;
            }
            .tltb-ev-rock {
                font-size: 10px;
                font-weight: 700;
                padding: 1px 6px;
                border-radius: 999px;
                background: rgba(253, 214, 99, 0.2);
                color: var(--m-warn);
            }
            .tltb-ev-side {
                font-size: 11px;
                font-weight: 600;
                opacity: 0.65;
                text-align: center;
            }
            .tltb-now-line {
                display: flex;
                align-items: center;
                gap: 8px;
                margin: 4px 0;
                font-size: 11px;
                font-weight: 700;
                color: var(--m-now);
            }
            .tltb-now-line::after {
                content: '';
                flex: 1;
                height: 2px;
                background: var(--m-now);
                border-radius: 2px;
            }
            .tltb-now-dot {
                width: 8px;
                height: 8px;
                border-radius: 50%;
                background: var(--m-now);
            }

            /* نمای هفته */
            .tltb-week-card {
                width: 100%;
                text-align: right;
                background: var(--m-surface);
                border: 1px solid var(--m-border);
                border-radius: 12px;
                padding: 11px 13px;
                margin-bottom: 7px;
                cursor: pointer;
                display: flex;
                flex-direction: column;
                gap: 4px;
            }
            .tltb-week-card:active { transform: scale(0.985); }
            .tltb-empty {
                text-align: center;
                padding: 32px 16px;
                border: 1px dashed var(--m-border-strong);
                border-radius: 12px;
                background: var(--m-surface);
            }

            /* ==================== Bottom Sheets (افزودن/ویرایش و ابزار) ==================== */
            #tltb-overlay.is-sheet-open .tltb-fab-add {
                visibility: hidden;
                pointer-events: none;
            }
            .tltb-sheet-backdrop {
                position: fixed;
                inset: 0;
                z-index: 2147483200;
                background: rgba(0, 0, 0, 0.68);
                display: flex;
                align-items: flex-end;
                justify-content: center;
                animation: tltbFadeIn 150ms var(--m-ease) both;
            }
            @media (min-width: 640px) { .tltb-sheet-backdrop { align-items: center; padding: 16px; } }
            .tltb-sheet {
                background: var(--m-surface);
                border: 1px solid var(--m-border-strong);
                border-radius: 20px 20px 0 0;
                width: 100%;
                max-width: 500px;
                max-height: 92dvh;
                display: flex;
                flex-direction: column;
                overflow: hidden;
                animation: tltbSheetUp 220ms var(--m-ease) both;
            }
            @media (min-width: 640px) { .tltb-sheet { border-radius: 18px; } }
            .tltb-sheet-handle {
                width: 36px;
                height: 4px;
                border-radius: 99px;
                background: var(--m-border-strong);
                margin: 8px auto 0 auto;
                flex-shrink: 0;
            }
            .tltb-sheet-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 10px 16px;
                border-bottom: 1px solid var(--m-border);
                flex-shrink: 0;
            }
            .tltb-sheet-body {
                flex: 1 1 auto;
                overflow-y: auto;
                overscroll-behavior: contain;
                -webkit-overflow-scrolling: touch;
                padding: 14px 16px 18px 16px;
                display: flex;
                flex-direction: column;
                gap: 12px;
            }
            .tltb-sheet-foot {
                padding: 10px 16px calc(10px + env(safe-area-inset-bottom, 0px)) 16px;
                border-top: 1px solid var(--m-border);
                background: var(--m-surface);
                flex-shrink: 0;
            }
            .tltb-add-cta {
                width: 100%;
                min-height: 44px;
                background: var(--m-accent-solid);
                color: #ffffff;
                border: none;
                border-radius: 999px;
                padding: 10px 18px;
                font-size: 13.5px;
                font-weight: 700;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                touch-action: manipulation;
            }
            .tltb-add-cta:active { transform: scale(0.98); }
            .tltb-add-cta:disabled { opacity: 0.55; }

            .tltb-section-kicker { font-size: 11px; font-weight: 700; color: var(--m-muted); margin: 0 0 6px 0; display: block; }
            .tltb-panel-card {
                background: var(--m-inset);
                border: 1px solid var(--m-border);
                border-radius: 12px;
                padding: 12px;
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
            .tltb-label { display: block; font-size: 11.5px; font-weight: 700; color: var(--m-muted); margin-bottom: 6px; }
            .tltb-input, .tltb-select, .tltb-textarea {
                width: 100%;
                min-height: 44px;
                background: var(--m-inset);
                color: var(--m-text);
                border: 1px solid var(--m-border-strong);
                border-radius: 10px;
                padding: 9px 12px;
                font-size: 16px;
                outline: none;
            }
            .tltb-textarea { min-height: 74px; line-height: 1.7; resize: vertical; }
            .tltb-input:focus, .tltb-select:focus, .tltb-textarea:focus { border-color: var(--m-accent); }

            /* رنگ‌ها و چرخ ساعت */
            .tltb-color-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
            .tltb-color-dot {
                width: 28px;
                height: 28px;
                border-radius: 50%;
                border: 2px solid transparent;
                cursor: pointer;
                padding: 0;
                position: relative;
            }
            .tltb-color-dot.active {
                border-color: var(--m-text);
                transform: scale(1.1);
                box-shadow: 0 0 0 2px var(--m-inset), 0 0 0 4px var(--m-accent);
            }
            .tltb-color-dot.is-custom::after {
                content: '';
                position: absolute;
                bottom: -2px;
                left: -2px;
                width: 8px;
                height: 8px;
                border-radius: 50%;
                background: var(--m-surface);
                border: 1.5px solid var(--m-text);
            }
            .tltb-color-divider { width: 1px; height: 20px; background: var(--m-border-strong); margin: 0 2px; }
            .tltb-color-custom {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                background: var(--m-surface);
                border: 1px solid var(--m-border-strong);
                border-radius: 999px;
                padding: 3px 10px 3px 4px;
                cursor: pointer;
            }
            .tltb-color-native { width: 22px; height: 22px; border: none; background: transparent; cursor: pointer; padding: 0; }

            .tltb-cat-pills { display: flex; flex-wrap: wrap; gap: 6px; }
            .tltb-cat-pill {
                min-height: 36px;
                padding: 5px 10px;
                border-radius: 10px;
                border: 1px solid var(--m-border-strong);
                background: var(--m-inset);
                color: var(--m-text);
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
            }
            .tltb-cat-pill.active { color: #121316; border-color: transparent; }

            .tltb-time-summary {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 7px 10px;
                background: var(--m-surface);
                border: 1px solid var(--m-border);
                border-radius: 10px;
            }
            .tltb-time-range-big { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 15px; font-weight: 800; color: var(--m-accent); direction: ltr; }
            .tltb-wheel-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
            .tltb-wheel-card { background: var(--m-surface); border: 1px solid var(--m-border); border-radius: 10px; padding: 6px; }
            .tltb-wheel-title { font-size: 10.5px; font-weight: 700; color: var(--m-muted); text-align: center; margin-bottom: 4px; }
            .tltb-wheel-pair { position: relative; display: grid; grid-template-columns: 1fr 12px 1fr; align-items: center; height: 114px; direction: ltr; overflow: hidden; }
            .tltb-wheel-highlight {
                position: absolute;
                left: 3px;
                right: 3px;
                top: 38px;
                height: 38px;
                border-radius: 8px;
                background: var(--m-accent-soft);
                border-top: 1px solid var(--m-border-strong);
                border-bottom: 1px solid var(--m-border-strong);
                pointer-events: none;
            }
            .tltb-wheel-colon { text-align: center; font-family: ui-monospace, monospace; font-size: 15px; font-weight: 900; color: var(--m-accent); pointer-events: none; z-index: 2; }
            .tltb-wheel-col { height: 114px; overflow-y: auto; scroll-snap-type: y mandatory; scrollbar-width: none; padding: 38px 0; position: relative; z-index: 2; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; }
            .tltb-wheel-col::-webkit-scrollbar { display: none; }
            .tltb-wheel-item { height: 38px; display: flex; align-items: center; justify-content: center; scroll-snap-align: center; font-family: ui-monospace, monospace; font-size: 14px; font-weight: 700; color: var(--m-muted); opacity: 0.45; cursor: pointer; user-select: none; }
            .tltb-wheel-item.active { color: var(--m-accent); opacity: 1; font-size: 16px; font-weight: 900; }
            .tltb-chips-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }

            /* تب‌های ابزار */
            .tltb-tools-nav {
                display: flex;
                gap: 6px;
                overflow-x: auto;
                padding: 2px 0 6px 0;
                scrollbar-width: none;
            }
            .tltb-tools-nav::-webkit-scrollbar { display: none; }
            .tltb-tool-tab {
                flex: 0 0 auto;
                min-height: 36px;
                padding: 0 13px;
                border-radius: 999px;
                border: 1px solid var(--m-border-strong);
                background: var(--m-inset);
                color: var(--m-muted);
                font-size: 12px;
                font-weight: 700;
                white-space: nowrap;
                cursor: pointer;
            }
            .tltb-tool-tab.active {
                background: var(--m-accent-solid);
                border-color: var(--m-accent-solid);
                color: #ffffff;
            }
            .tltb-seg-control {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 3px;
                padding: 3px;
                border-radius: 10px;
                background: var(--m-inset);
                border: 1px solid var(--m-border);
            }
            .tltb-seg-item {
                min-height: 34px;
                border: none;
                border-radius: 8px;
                background: transparent;
                color: var(--m-muted);
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
            }
            .tltb-seg-item.active {
                background: var(--m-surface);
                color: var(--m-text);
            }
            .tltb-perm-pill {
                padding: 8px 10px;
                border-radius: 10px;
                font-size: 11.5px;
                font-weight: 700;
                background: var(--m-danger-soft);
                color: var(--m-danger);
            }

            /* پیش‌نمایش پیست و نمودار انرژی */
            .tltb-preview-box { background: var(--m-surface); border: 1px solid var(--m-border); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 7px; }
            .tltb-preview-item { display: flex; align-items: flex-start; gap: 8px; font-size: 12px; padding: 8px 9px; border-radius: 8px; border: 1px solid var(--m-border); border-right-width: 3.5px; cursor: pointer; }
            .tltb-preview-item.is-warn { border-color: var(--m-danger) !important; background: var(--m-danger-soft) !important; }
            .tltb-preview-item.is-unchecked { opacity: 0.45; }

            .tltb-energy-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
            .tltb-gauge-box { position: relative; width: 210px; height: 116px; display: flex; align-items: flex-end; justify-content: center; }
            .tltb-gauge-center { position: absolute; bottom: 8px; left: 0; right: 0; text-align: center; pointer-events: none; }
            .tltb-gauge-total { font-size: 18px; font-weight: 800; color: var(--m-accent); line-height: 1.1; }
            .tltb-gauge-sub { font-size: 10.5px; color: var(--m-muted); margin-top: 2px; }
            .tltb-energy-status { width: 100%; text-align: center; font-size: 12px; font-weight: 700; padding: 8px 10px; border-radius: 10px; background: var(--m-surface); border: 1px solid var(--m-border); }
            .tltb-energy-legend { width: 100%; display: flex; flex-direction: column; gap: 7px; }
            .tltb-energy-row { display: flex; flex-direction: column; gap: 3px; font-size: 11.5px; }
            .tltb-energy-row-head { display: flex; align-items: center; justify-content: space-between; }

            html body > #tltb-toast {
                position: fixed !important;
                top: calc(14px + env(safe-area-inset-top, 0px));
                left: 50%;
                transform: translateX(-50%);
                z-index: 2147483600 !important;
                background: #202124;
                color: #e8eaed;
                border: 1px solid rgba(255, 255, 255, 0.14);
                padding: 8px 16px;
                border-radius: 999px;
                font-family: Vazirmatn, Tahoma, sans-serif;
                font-size: 12px;
                font-weight: 700;
                box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4);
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

بخش ۲ از ۲ (دقیقاً به انتهای بخش ۱ بچسبانید)
    /* ==================== رندر Toast، هدر، نوار هفته و خلاصه ==================== */

    function renderToast() {
        let el = document.getElementById('tltb-toast');
        if (!uiState.toastMsg) {
            if (el) el.remove();
            return;
        }
        if (!el) {
            el = document.createElement('aside');
            el.id = 'tltb-toast';
            el.setAttribute('role', 'status');
            document.body.appendChild(el);
        }
        el.textContent = uiState.toastMsg;
    }

    function renderTopHeaderAndWeek() {
        const todayISO = getTehranTodayISO();
        const selInfo = getPersianDateInfo(uiState.selectedDate);
        const isTodaySelected = uiState.selectedDate === todayISO;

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
                    aria-label="${WEEKDAYS_FA[idx]} ${info.shortDate}">
                    <span class="d-name">${shortName}</span>
                    <span class="d-num">${info.dayNum}</span>
                    <span class="d-dot"></span>
                </button>
            `;
        }).join('');

        return `
            <header class="tltb-topbar">
                <div class="tltb-top-row">
                    <h2 class="tltb-date-title">${selInfo.weekday}، ${selInfo.shortDate}</h2>
                    <div class="tltb-top-btns">
                        ${!isTodaySelected ? `<button type="button" class="tltb-btn is-sm is-active" data-jump-today="1">امروز</button>` : ''}
                        <button type="button" class="tltb-icon-circle" data-open-tools="${escapeHtml(uiState.activeTool || 'paste')}" aria-label="ابزارها" title="ابزارها">⋯</button>
                        <button type="button" class="tltb-icon-circle" data-close-planner="1" aria-label="بستن">×</button>
                    </div>
                </div>
                <div class="tltb-week-bar">
                    <button type="button" class="tltb-week-arrow" data-nav-week="-7" aria-label="هفته قبل">‹</button>
                    <div class="tltb-days-grid">${daysHtml}</div>
                    <button type="button" class="tltb-week-arrow" data-nav-week="7" aria-label="هفته بعد">›</button>
                </div>
            </header>
        `;
    }

    function renderSummaryStrip(dayBlocks) {
        const doneCount = dayBlocks.filter(b => b.done).length;
        const totalMins = dayBlocks.reduce((acc, b) => {
            if (b.start !== null && b.end !== null && b.end > b.start) return acc + (b.end - b.start);
            return acc;
        }, 0);

        const isDay = uiState.viewMode === 'day' && uiState.daySubView === 'timeline';
        const isAgenda = uiState.viewMode === 'day' && uiState.daySubView === 'list';
        const isWeek = uiState.viewMode === 'week';

        return `
            <div class="tltb-summary-bar">
                <div class="tltb-summary-stats">
                    <strong><span class="tltb-num">${doneCount}</span>/<span class="tltb-num">${dayBlocks.length}</span></strong>
                    ${totalMins > 0 ? `<span>· ${formatDurationFa(totalMins)}</span>` : ''}
                </div>
                <div class="tltb-view-seg" role="tablist" aria-label="نمای تقویم">
                    <button type="button" role="tab" class="tltb-view-seg-btn ${isDay ? 'active' : ''}" data-set-view="day:timeline">روز</button>
                    <button type="button" role="tab" class="tltb-view-seg-btn ${isAgenda ? 'active' : ''}" data-set-view="day:list">دستورکار</button>
                    <button type="button" role="tab" class="tltb-view-seg-btn ${isWeek ? 'active' : ''}" data-set-view="week:list">هفته</button>
                </div>
            </div>
        `;
    }

    /* ==================== نمای روز ساعتی (Google Calendar Day Grid) ==================== */

    function getDayGridRange(timed, isToday, nowMins) {
        let rangeStart = DEFAULT_DAY_START_MIN;
        let rangeEnd = DEFAULT_DAY_END_MIN;

        if (timed.length) {
            const minStart = Math.min(...timed.map(b => b.start));
            const maxEnd = Math.max(...timed.map(b => b.end));
            rangeStart = Math.max(0, Math.min(rangeStart, Math.floor(minStart / 60) * 60));
            rangeEnd = Math.min(24 * 60, Math.max(rangeEnd, Math.ceil(maxEnd / 60) * 60));
        }
        if (isToday) {
            rangeStart = Math.min(rangeStart, Math.max(0, Math.floor(nowMins / 60) * 60));
            rangeEnd = Math.max(rangeEnd, Math.min(24 * 60, Math.ceil((nowMins + 60) / 60) * 60));
        }
        if (rangeEnd - rangeStart < 8 * 60) {
            rangeEnd = Math.min(24 * 60, rangeStart + 8 * 60);
        }
        return { rangeStart, rangeEnd };
    }

    // الگوریتم دقیق ستون‌بندی هم‌پوشانی (خوشه‌های متصل مثل Google Calendar)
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

    function renderAllDayBar(untimed) {
        if (!untimed.length) return '';
        return `
            <div class="tltb-allday-bar">
                <span class="tltb-allday-lbl">بدون ساعت</span>
                <div class="tltb-allday-list">
                    ${untimed.map(b => {
                        const color = normalizeHex6(b.color || '#33b679');
                        const fg = getContrastTextForSolid(color);
                        return `
                            <button type="button"
                                class="tltb-allday-pill ${b.done ? 'is-done' : ''}"
                                data-edit-block="${b.id}"
                                style="background:${color}; color:${fg};">
                                ${escapeHtml(b.title || 'بدون عنوان')}
                            </button>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }

    function renderGoogleDayGrid(dayBlocks) {
        const timed = dayBlocks.filter(b => b.start !== null && b.end !== null && b.end > b.start);
        const isToday = uiState.selectedDate === getTehranTodayISO();
        const nowMins = getTehranNowMinutes();
        const { rangeStart, rangeEnd } = getDayGridRange(timed, isToday, nowMins);
        const totalHeight = Math.round((rangeEnd - rangeStart) * PX_PER_MIN);

        let axisHtml = '';
        let linesHtml = '';
        let hitHtml = '';

        for (let m = rangeStart; m <= rangeEnd; m += 60) {
            const top = Math.round((m - rangeStart) * PX_PER_MIN);
            if (m < rangeEnd) {
                axisHtml += `<div class="tltb-gcal-hour" style="top:${top}px">${minutesToHHMM(m)}</div>`;
                linesHtml += `<div class="tltb-gcal-line" style="top:${top}px"></div>`;
                linesHtml += `<div class="tltb-gcal-line is-half" style="top:${top + HOUR_HEIGHT_PX / 2}px"></div>`;

                const slot1End = Math.min(1440, m + 60);
                const slot2Start = m + 30;
                const slot2End = Math.min(1440, m + 90);
                hitHtml += `<button type="button" class="tltb-gcal-hit" style="top:${top}px; height:${HOUR_HEIGHT_PX / 2}px" data-add-at-slot="${m}:${slot1End}" aria-label="افزودن در ساعت ${minutesToHHMM(m)}"></button>`;
                hitHtml += `<button type="button" class="tltb-gcal-hit" style="top:${top + HOUR_HEIGHT_PX / 2}px; height:${HOUR_HEIGHT_PX / 2}px" data-add-at-slot="${slot2Start}:${slot2End}" aria-label="افزودن در ساعت ${minutesToHHMM(slot2Start)}"></button>`;
            } else {
                linesHtml += `<div class="tltb-gcal-line" style="top:${top}px"></div>`;
            }
        }

        const layout = computeOverlapLayout(timed);
        let eventsHtml = '';

        layout.forEach(item => {
            const b = item.b;
            const top = Math.round((b.start - rangeStart) * PX_PER_MIN) + 1;
            const rawHeight = Math.round((b.end - b.start) * PX_PER_MIN) - 2;
            const height = Math.max(MIN_EVENT_HEIGHT_PX, rawHeight);
            const widthPct = 100 / item.cols;
            const leftPct = item.col * widthPct;
            const color = normalizeHex6(b.color || '#33b679');
            const fg = getContrastTextForSolid(color);
            const isCompact = height < 38;
            const showTime = height >= 38;
            const domFlag = isBlockDomino(b);

            eventsHtml += `
                <button type="button"
                    class="tltb-gcal-event ${isCompact ? 'is-compact' : ''} ${b.done ? 'is-done' : ''} ${domFlag ? 'is-rock' : ''}"
                    data-edit-block="${b.id}"
                    style="top:${top}px; height:${height}px; left:calc(${leftPct}% + 2px); width:calc(${widthPct}% - 4px); background:${color}; color:${fg};">
                    <span class="tltb-gcal-ev-title">${escapeHtml(b.title || 'بدون عنوان')}</span>
                    ${showTime ? `<span class="tltb-gcal-ev-time">${minutesToHHMM(b.start)} – ${minutesToHHMM(b.end)}</span>` : ''}
                </button>
            `;
        });

        let nowHtml = '';
        if (isToday && nowMins >= rangeStart && nowMins <= rangeEnd) {
            const nowTop = Math.round((nowMins - rangeStart) * PX_PER_MIN);
            nowHtml = `<div class="tltb-gcal-now" style="top:${nowTop}px"><span class="tltb-gcal-now-dot"></span></div>`;
        }

        return `
            <div class="tltb-gcal-wrap">
                <div class="tltb-gcal-day" style="height:${totalHeight}px" data-range-start="${rangeStart}">
                    <div class="tltb-gcal-axis">${axisHtml}</div>
                    <div class="tltb-gcal-canvas">
                        ${linesHtml}
                        ${hitHtml}
                        ${eventsHtml}
                        ${nowHtml}
                    </div>
                </div>
            </div>
        `;
    }

    function autoScrollDayGrid(overlay, smooth = true) {
        if (!uiState.needsAutoScroll) return;
        if (uiState.viewMode !== 'day' || uiState.daySubView !== 'timeline') return;

        const scrollArea = overlay.querySelector('.tltb-scroll-area');
        const gridEl = overlay.querySelector('.tltb-gcal-day');
        if (!scrollArea || !gridEl) return;

        const rangeStart = Number(gridEl.getAttribute('data-range-start') || DEFAULT_DAY_START_MIN);
        const isToday = uiState.selectedDate === getTehranTodayISO();
        let targetMins = null;

        if (isToday) {
            targetMins = getTehranNowMinutes();
        } else {
            const timed = getBlocksForDate(uiState.selectedDate).filter(b => b.start !== null && b.end !== null);
            targetMins = timed.length ? timed[0].start : 8 * 60;
        }

        const rawTop = Math.round((targetMins - rangeStart) * PX_PER_MIN) - 140;
        const targetTop = Math.max(0, rawTop);

        uiState.needsAutoScroll = false;
        requestAnimationFrame(() => {
            try {
                scrollArea.scrollTo({ top: targetTop, behavior: smooth ? 'smooth' : 'auto' });
            } catch (_) {
                scrollArea.scrollTop = targetTop;
            }
        });
    }

    /* ==================== نمای دستورکار (Agenda/List — حفظ‌شده) ==================== */

    function renderBlockCard(b) {
        const hasTime = b.start !== null && b.end !== null && b.end > b.start;
        const startLbl = hasTime ? minutesToHHMM(b.start) : '—';
        const endLbl = hasTime ? minutesToHHMM(b.end) : '';
        const durMin = hasTime ? (b.end - b.start) : 0;
        const pal = getEventCardColors(b.color);
        const domFlag = isBlockDomino(b);

        return `
            <article class="tltb-ev ${b.done ? 'is-done' : ''}"
                 data-edit-block="${b.id}"
                 style="--ev-bg:${pal.bg}; --ev-fg:${pal.text}; --ev-accent:${pal.stripe};">
                <button type="button" class="tltb-ev-check" data-toggle-done="${b.id}" aria-label="انجام شد">
                    <span class="tltb-ev-check-inner ${b.done ? 'on' : ''}">${b.done ? '✓' : ''}</span>
                </button>
                <div class="tltb-ev-main">
                    <div class="tltb-ev-title">${escapeHtml(b.title || 'بدون عنوان')}</div>
                    <div class="tltb-ev-meta">
                        ${hasTime ? `<span class="tltb-num">${startLbl} – ${endLbl}</span>` : '<span>بدون ساعت</span>'}
                        ${durMin ? `<span>${durMin}د</span>` : ''}
                        ${domFlag ? '<span class="tltb-ev-rock">سنگ بزرگ</span>' : ''}
                    </div>
                </div>
                <div class="tltb-ev-side tltb-num">${startLbl}</div>
            </article>
        `;
    }

    function renderEmptyAgendaState() {
        const info = getPersianDateInfo(uiState.selectedDate);
        return `
            <div class="tltb-empty">
                <div style="font-size:14px; font-weight:700; color:var(--m-text); margin-bottom:4px;">
                    برنامه ${info.weekday} (${info.shortDate}) خالی است
                </div>
                <p style="margin:0 0 14px 0; font-size:12px; color:var(--m-muted);">
                    رویداد جدید بساز یا متن برنامه را پیست کن.
                </p>
                <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap;">
                    <button type="button" class="tltb-btn is-sm is-primary" data-open-add="1">+ افزودن</button>
                    <button type="button" class="tltb-btn is-sm is-ghost" data-open-tools="paste">پیست متن</button>
                </div>
            </div>
        `;
    }

    function renderAgendaList(dayBlocks) {
        if (!dayBlocks.length) return renderEmptyAgendaState();
        const isToday = uiState.selectedDate === getTehranTodayISO();
        const nowMins = getTehranNowMinutes();
        const timed = dayBlocks.filter(b => b.start !== null && b.end !== null);
        const untimed = dayBlocks.filter(b => b.start === null || b.end === null);

        let html = '<div class="tltb-block-list">';
        let nowInserted = false;

        timed.forEach(b => {
            if (isToday && !nowInserted && nowMins < b.end) {
                nowInserted = true;
                html += `<div class="tltb-now-line"><span class="tltb-now-dot"></span><span class="tltb-num">${minutesToHHMM(nowMins)}</span></div>`;
            }
            html += renderBlockCard(b);
        });

        if (isToday && timed.length > 0 && !nowInserted) {
            html += `<div class="tltb-now-line"><span class="tltb-now-dot"></span><span class="tltb-num">${minutesToHHMM(nowMins)}</span></div>`;
        }

        if (untimed.length) {
            if (timed.length) html += `<div class="tltb-section-kicker" style="margin:8px 2px 2px 0;">بدون ساعت</div>`;
            html += untimed.map(renderBlockCard).join('');
        }

        html += '</div>';
        return html;
    }

    function renderWeekOverview() {
        return WEEKDAYS_FA.map((dayName, idx) => {
            const dateISO = addDaysISO(uiState.weekStartISO, idx);
            const info = getPersianDateInfo(dateISO);
            const blocks = getBlocksForDate(dateISO);
            const domino = blocks.find(isBlockDomino);
            const doneCount = blocks.filter(b => b.done).length;
            const totalMins = blocks.reduce((acc, b) => (b.start !== null && b.end !== null ? acc + (b.end - b.start) : acc), 0);

            return `
                <button type="button" class="tltb-week-card" data-jump-day="${dateISO}">
                    <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
                        <strong style="font-size:13.5px; color:var(--m-accent);">${dayName} · ${info.shortDate}</strong>
                        <span style="font-size:11.5px; color:var(--m-muted);"><span class="tltb-num">${doneCount}/${blocks.length}</span> · ${formatDurationFa(totalMins)}</span>
                    </div>
                    <div style="font-size:12px; color:var(--m-text); opacity:0.85; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        ${domino
                            ? `سنگ بزرگ: ${escapeHtml(domino.title)}`
                            : (blocks.length ? blocks.slice(0, 2).map(b => escapeHtml(b.title)).join(' · ') : 'بدون برنامه')}
                    </div>
                </button>
            `;
        }).join('');
    }

    /* ==================== نمودار تعادل انرژی و کشوی ابزارها ==================== */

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
            const frac = totalMins > 0 ? (minsByCat[c.id] / totalMins) : 0;
            const rawLen = frac * arcLen;
            const drawLen = Math.max(2, rawLen - gapSize);
            const path = `
                <path d="M 24 98 A 76 76 0 0 1 176 98"
                      fill="none" stroke="${c.defaultColor}" stroke-width="15"
                      stroke-dasharray="${drawLen.toFixed(2)} ${(arcLen * 2).toFixed(2)}"
                      stroke-dashoffset="${(-offset).toFixed(2)}" />
            `;
            offset += rawLen;
            return path;
        }).join('');

        const studyMins = minsByCat.deep + minsByCat.general;
        const deepPct = totalMins > 0 ? Math.round((minsByCat.deep / totalMins) * 100) : 0;
        const recPct = totalMins > 0 ? Math.round((minsByCat.recovery / totalMins) * 100) : 0;

        let statusText = 'هنوز تایم‌بلاک زمان‌داری ثبت نشده است.';
        if (totalMins > 0) {
            if (studyMins >= 180 && recPct < 10) statusText = 'استراحت کم است؛ بین پارت‌های سنگین کمی ریکاوری بگذار.';
            else if (deepPct > 70 && totalMins >= 240) statusText = 'فشار کار عمیق بالاست؛ یک بازه تنفس اضافه کن.';
            else if (studyMins === 0) statusText = 'پارت مطالعاتی زمان‌داری برای این روز ثبت نشده.';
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
                            <span style="width:9px; height:9px; border-radius:50%; background:${c.defaultColor}; display:inline-block;"></span>
                            <span>${c.short}</span>
                        </span>
                        <span class="tltb-num" style="color:var(--m-muted);">
                            <strong style="color:var(--m-text);">${mins}m</strong> · ${pct}%
                        </span>
                    </div>
                    <div style="height:6px; background:var(--m-surface); border-radius:99px; overflow:hidden;">
                        <div style="height:100%; width:${pct}%; background:${c.defaultColor}; border-radius:99px;"></div>
                    </div>
                </div>
            `;
        }).join('');

        return `
            <div class="tltb-energy-wrap">
                <div class="tltb-gauge-box">
                    <svg viewBox="0 0 200 112" width="210" height="116" aria-label="نمودار تعادل انرژی">
                        <path d="M 24 98 A 76 76 0 0 1 176 98" fill="none" stroke="var(--m-border-strong)" stroke-width="15" stroke-linecap="round" />
                        ${segmentsSvg}
                    </svg>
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
                const modeText = uiState.pasteApplyMode === 'replace' ? 'جایگزینی' : 'اضافه کردن';

                previewHtml = `
                    <div class="tltb-preview-box">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span style="font-size:11.5px; font-weight:700; color:var(--m-accent);">
                                پیش‌نمایش (${checkedCount}/${items.length}) · ${targetInfo.weekday} ${targetInfo.shortDate}
                            </span>
                            <div style="display:flex; gap:6px;">
                                <button type="button" class="tltb-btn is-sm is-ghost" data-paste-select-all="1">همه</button>
                                <button type="button" class="tltb-btn is-sm is-ghost" data-paste-select-all="0">هیچ‌کدام</button>
                            </div>
                        </div>
                        ${items.map((b, idx) => {
                            const tLabel = (b.start !== null && b.end !== null) ? `${minutesToHHMM(b.start)}–${minutesToHHMM(b.end)}` : 'بدون ساعت';
                            return `
                                <label class="tltb-preview-item ${b.hasError ? 'is-warn' : ''} ${!b.selected ? 'is-unchecked' : ''}"
                                       style="border-right-color:${b.color}; background:${b.hasError ? '' : hexToRgba(b.color, 0.14)};">
                                    <input type="checkbox" data-paste-chk="${idx}" ${b.selected ? 'checked' : ''} style="margin-top:3px;" />
                                    <div style="flex:1; min-width:0;">
                                        <div><strong class="tltb-num">${tLabel}</strong> · ${escapeHtml(b.title || '(بدون عنوان)')}</div>
                                        ${b.warnings && b.warnings.length ? `<div style="font-size:11px; color:var(--m-danger); margin-top:2px;">${escapeHtml(b.warnings.join(' · '))}</div>` : ''}
                                    </div>
                                </label>
                            `;
                        }).join('')}
                        <button type="button" class="tltb-btn is-primary" style="width:100%;" data-apply-paste="1">
                            اعمال ${checkedCount} پارت (${modeText} + بکاپ)
                        </button>
                    </div>
                `;
            }

            tabContent = `
                <div class="tltb-panel-card">
                    <span class="tltb-section-kicker" style="margin:0;">متن برنامه را اینجا بچسبان</span>
                    <textarea id="tltb-paste-textarea" class="tltb-textarea" rows="5" placeholder="شنبه جایگزین&#10;07:15 تا 08:45 | حسابان ۲ | دسته: عمیق | سنگ بزرگ&#10;09:00 تا 10:15 | فیزیک ۳ | تست فصل ۲">${escapeHtml(uiState.pasteRaw)}</textarea>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                        <div>
                            <label class="tltb-label">روز هدف</label>
                            <select id="tltb-paste-target" class="tltb-select">${getDaySelectorOptionsHtml(uiState.pasteTargetMode, true)}</select>
                        </div>
                        <div>
                            <label class="tltb-label">روش اعمال</label>
                            <select id="tltb-paste-mode" class="tltb-select">
                                <option value="replace" ${uiState.pasteApplyMode === 'replace' ? 'selected' : ''}>جایگزینی همان روز</option>
                                <option value="append" ${uiState.pasteApplyMode === 'append' ? 'selected' : ''}>اضافه به همان روز</option>
                            </select>
                        </div>
                    </div>
                    <button type="button" class="tltb-btn is-primary" style="width:100%;" data-preview-paste="1">بررسی و پیش‌نمایش</button>
                    ${previewHtml}
                </div>
            `;
        } else if (uiState.activeTool === 'delay') {
            tabContent = `
                <div class="tltb-panel-card">
                    <span class="tltb-section-kicker" style="margin:0;">جابه‌جایی کارهای مانده ${selInfo.weekday} (${selInfo.shortDate})</span>
                    <div class="tltb-chips-row">
                        ${[-30, -15, 15, 30, 45, 60].map(m => `<button type="button" class="tltb-btn is-sm tltb-num" data-exec-delay="${m}">${m > 0 ? `+${m}` : `${m}`}د</button>`).join('')}
                    </div>
                    <div style="display:flex; gap:8px; align-items:center;">
                        <input type="number" id="tltb-custom-delay-input" class="tltb-input tltb-num" style="max-width:104px; text-align:center;" min="1" max="600" value="${escapeHtml(uiState.customDelayInput)}" />
                        <button type="button" class="tltb-btn is-primary" style="flex:1;" data-exec-custom-delay="1">عقب (+)</button>
                        <button type="button" class="tltb-btn is-ghost" style="flex:1;" data-exec-custom-delay="-1">جلو (-)</button>
                    </div>
                </div>
            `;
        } else if (uiState.activeTool === 'routine') {
            tabContent = `
                <div class="tltb-panel-card">
                    <span class="tltb-section-kicker" style="margin:0;">مبدأ: ${selInfo.weekday} (${selInfo.shortDate}) · ${dayBlocks.length} بلوک</span>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                        <div>
                            <label class="tltb-label">روز مقصد</label>
                            <select id="tltb-routine-target" class="tltb-select">${getDaySelectorOptionsHtml(uiState.routineTarget, false)}</select>
                        </div>
                        <div>
                            <label class="tltb-label">روش کپی</label>
                            <select id="tltb-routine-mode" class="tltb-select">
                                <option value="append" ${uiState.routineMode === 'append' ? 'selected' : ''}>اضافه به مقصد</option>
                                <option value="replace" ${uiState.routineMode === 'replace' ? 'selected' : ''}>جایگزینی مقصد</option>
                            </select>
                        </div>
                    </div>
                    <button type="button" class="tltb-btn is-primary" style="width:100%;" data-exec-routine="1">کپی روتین به روز مقصد</button>
                </div>
            `;
        } else if (uiState.activeTool === 'energy') {
            tabContent = `
                <div class="tltb-panel-card">
                    <span class="tltb-section-kicker" style="margin:0;">تعادل انرژی ${selInfo.weekday}</span>
                    ${renderEnergyChartHtml(dayBlocks)}
                </div>
                ${studyBlocks.length ? `
                    <div class="tltb-panel-card">
                        <span class="tltb-section-kicker" style="margin:0;">ارسال گروهی به صف تایمر</span>
                        <div style="display:flex; flex-direction:column; gap:6px;">
                            ${studyBlocks.map(b => `
                                <label style="display:flex; align-items:center; gap:8px; padding:8px 10px; border-radius:10px; background:var(--m-surface); border:1px solid var(--m-border); font-size:12.5px; cursor:pointer;">
                                    <input type="checkbox" data-timer-chk="${b.id}" ${uiState.selectedForTimer[b.id] ? 'checked' : ''} />
                                    <span style="flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(b.title)}</span>
                                    <span class="tltb-num" style="font-size:11px; color:var(--m-muted);">${b.start !== null ? formatCompactDuration(b.end - b.start) : '60د'}</span>
                                </label>
                            `).join('')}
                        </div>
                        <button type="button" class="tltb-btn is-primary" style="width:100%;" data-send-selected-timer="1">ارسال به صف تایمر</button>
                    </div>
                ` : ''}
            `;
        } else if (uiState.activeTool === 'review') {
            tabContent = `
                <div class="tltb-panel-card">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span class="tltb-section-kicker" style="margin:0;">بازبینی شب ${selInfo.weekday}</span>
                        <span style="font-size:11.5px; color:var(--m-muted);"><strong class="tltb-num" style="color:var(--m-accent);">${dayBlocks.filter(b => b.done).length}</strong> از <span class="tltb-num">${dayBlocks.length}</span></span>
                    </div>
                    <textarea id="tltb-review-note" class="tltb-textarea" rows="3" placeholder="جمع‌بندی کوتاه امشب (در دفترچه یادداشت هم ذخیره می‌شود)...">${escapeHtml(reviewData.note || '')}</textarea>
                    <button type="button" class="tltb-btn is-primary" style="width:100%;" data-save-review="1">ثبت بازبینی در یادداشت‌ها</button>
                    ${dayBlocks.some(b => !b.done) ? `<button type="button" class="tltb-btn is-ghost" style="width:100%;" data-carry-tomorrow="1">انتقال کارهای ناتمام به فردا</button>` : ''}
                </div>
            `;
        } else {
            tabContent = `
                <div class="tltb-panel-card">
                    <span class="tltb-section-kicker" style="margin:0;">پشتیبان‌گیری</span>
                    <div style="display:flex; flex-wrap:wrap; gap:8px;">
                        <button type="button" class="tltb-btn is-sm" data-export-json="1">دانلود پشتیبان</button>
                        <label class="tltb-btn is-sm" style="cursor:pointer;">
                            بازیابی فایل
                            <input type="file" id="tltb-import-file" accept=".json" style="display:none;" />
                        </label>
                        ${localStorage.getItem(BACKUP_KEY) ? `<button type="button" class="tltb-btn is-sm is-ghost" data-restore-autobackup="1">بکاپ خودکار</button>` : ''}
                    </div>
                </div>
                <div class="tltb-panel-card">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span class="tltb-section-kicker" style="margin:0;">سطل بازیابی (${uiState.store.trash.length})</span>
                        ${uiState.store.trash.length ? `<button type="button" class="tltb-btn is-sm is-danger" data-empty-trash="1">خالی کردن</button>` : ''}
                    </div>
                    ${uiState.store.trash.length
                        ? `<div style="display:flex; flex-direction:column; gap:6px;">
                            ${uiState.store.trash.slice(0, 15).map(t => `
                                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 10px; border-radius:10px; background:var(--m-surface); border:1px solid var(--m-border); font-size:12px;">
                                    <span style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                                        ${escapeHtml(t.title)}
                                        <span style="font-size:10.5px; color:var(--m-muted);">(${getPersianDateInfo(t.date).shortDate})</span>
                                    </span>
                                    <button type="button" class="tltb-btn is-sm is-active" data-restore-trash="${t.id}">بازگردانی</button>
                                </div>
                            `).join('')}
                           </div>`
                        : `<div style="font-size:12px; color:var(--m-muted); text-align:center; padding:10px;">سطل بازیابی خالی است.</div>`
                    }
                </div>
            `;
        }

        return `
            <div class="tltb-sheet-backdrop" id="tltb-tools-backdrop">
                <div class="tltb-sheet" role="dialog" aria-label="ابزارهای تایم‌بلاک">
                    <div class="tltb-sheet-handle"></div>
                    <div class="tltb-sheet-head">
                        <strong style="font-size:15px;">ابزار</strong>
                        <button type="button" class="tltb-icon-circle" data-close-tools="1" aria-label="بستن">×</button>
                    </div>
                    <div class="tltb-sheet-body">
                        <div class="tltb-tools-nav" role="tablist" aria-label="ابزارها">
                            ${TOOLS_TABS.map(tab => `
                                <button type="button" role="tab" class="tltb-tool-tab ${uiState.activeTool === tab.id ? 'active' : ''}" data-pick-tool="${tab.id}" aria-selected="${uiState.activeTool === tab.id ? 'true' : 'false'}">
                                    ${tab.label}
                                </button>
                            `).join('')}
                        </div>

                        <div class="tltb-seg-control" aria-label="نوع نما">
                            <button type="button" class="tltb-seg-item ${uiState.viewMode === 'day' && uiState.daySubView === 'timeline' ? 'active' : ''}" data-set-view="day:timeline">روز</button>
                            <button type="button" class="tltb-seg-item ${uiState.viewMode === 'day' && uiState.daySubView === 'list' ? 'active' : ''}" data-set-view="day:list">دستورکار</button>
                            <button type="button" class="tltb-seg-item ${uiState.viewMode === 'week' ? 'active' : ''}" data-set-view="week:list">هفته</button>
                        </div>

                        ${tabContent}
                    </div>
                </div>
            </div>
        `;
    }

    /* ==================== Bottom Sheet افزودن و ویرایش ==================== */

    function getFormStartEndMinutes() {
        const f = uiState.form;
        return { start: f.startH * 60 + f.startM, end: f.endH * 60 + f.endM };
    }

    function openAddOrEditSheet(block = null, presetSlot = null) {
        uiState.toolsOpen = false;
        uiState.submitting = false;
        uiState.customColors = loadCustomColors();

        if (block) {
            const sp = minutesToWheelParts(block.start !== null ? block.start : 960);
            const ep = minutesToWheelParts(block.end !== null ? block.end : 1020);
            uiState.editingBlockId = block.id;
            uiState.form = {
                title: block.title,
                note: block.note || '',
                category: block.category,
                color: isValidHex(block.color) ? normalizeHex6(block.color) : (CATEGORIES[block.category]?.defaultColor || '#33b679'),
                hasTime: block.start !== null && block.end !== null,
                startH: sp.h,
                startM: sp.m,
                endH: ep.h,
                endM: ep.m,
                done: Boolean(block.done),
                domino: isBlockDomino(block)
            };
        } else {
            let defStart = 960;
            let defEnd = 1020;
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
                startH: sp.h,
                startM: sp.m,
                endH: ep.h,
                endM: ep.m,
                done: false,
                domino: !getBlocksForDate(uiState.selectedDate).some(isBlockDomino)
            };
        }

        uiState.sheetOpen = true;
        renderOverlay();
        setTimeout(() => {
            const inp = document.getElementById('tltb-form-title');
            if (inp && !block) {
                try { inp.focus({ preventScroll: true }); } catch (_) { inp.focus(); }
            }
        }, 50);
    }

    function renderWheelColumnHtml(fieldKey, values, selectedVal) {
        return `
            <div class="tltb-wheel-col" data-wheel-col="${fieldKey}">
                ${values.map((val, idx) => `
                    <div class="tltb-wheel-item ${val === selectedVal ? 'active' : ''}" data-wheel-idx="${idx}" data-wheel-val="${val}">
                        ${pad2(val)}
                    </div>
                `).join('')}
            </div>
        `;
    }

    function renderOverlapBannerHtml() {
        if (!uiState.form.hasTime) return '';
        const { start, end } = getFormStartEndMinutes();
        if (end <= start) {
            return `<div class="tltb-perm-pill">ساعت پایان باید بعد از ساعت شروع باشد.</div>`;
        }
        const overlap = findOverlap(uiState.selectedDate, start, end, uiState.editingBlockId);
        if (!overlap) return '';
        return `
            <div style="background:var(--m-warn-soft); border:1px solid var(--m-warn); color:var(--m-warn); border-radius:10px; padding:8px 10px; font-size:12px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
                <span>هم‌زمان با «${escapeHtml(overlap.title)}»</span>
                <button type="button" class="tltb-btn is-sm" data-fix-overlap="${overlap.end}">تنظیم بعد از آن</button>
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

        const dayBlocks = getBlocksForDate(uiState.selectedDate);
        const editIdx = isEdit ? dayBlocks.findIndex(b => b.id === uiState.editingBlockId) : -1;

        const customColorDots = uiState.customColors.length
            ? `<span class="tltb-color-divider" aria-hidden="true"></span>` +
              uiState.customColors.map(hex => `
                  <button type="button"
                      class="tltb-color-dot is-custom ${safeColor === hex ? 'active' : ''}"
                      style="background:${hex};"
                      data-pick-color="${hex}"
                      title="رنگ سفارشی (${hex})"
                      aria-label="رنگ سفارشی ${hex}"></button>
              `).join('')
            : '';

        return `
            <div class="tltb-sheet-backdrop" id="tltb-sheet-backdrop">
                <div class="tltb-sheet" role="dialog" aria-label="${isEdit ? 'ویرایش رویداد' : 'افزودن رویداد'}">
                    <div class="tltb-sheet-handle"></div>
                    <div class="tltb-sheet-head">
                        <strong style="font-size:15px;">${isEdit ? 'ویرایش رویداد' : 'رویداد جدید'}</strong>
                        <button type="button" class="tltb-icon-circle" data-close-sheet="1" aria-label="بستن">×</button>
                    </div>

                    <div class="tltb-sheet-body">
                        <div>
                            <label class="tltb-label" for="tltb-form-title">عنوان</label>
                            <input type="text" id="tltb-form-title" class="tltb-input" placeholder="افزودن عنوان (مثلاً: تست‌زنی حسابان ۲)" value="${escapeHtml(f.title)}" />
                        </div>

                        <div class="tltb-panel-card">
                            <div style="display:flex; align-items:center; justify-content:space-between;">
                                <span class="tltb-section-kicker" style="margin:0;">رنگ رویداد</span>
                                <span id="tltb-form-color-hex" class="tltb-num" style="font-size:11px; color:var(--m-muted);">${escapeHtml(safeColor)}</span>
                            </div>
                            <div class="tltb-color-row">
                                ${COLOR_PRESETS.map(hex => `
                                    <button type="button"
                                        class="tltb-color-dot ${safeColor === hex.toLowerCase() ? 'active' : ''}"
                                        style="background:${hex};"
                                        data-pick-color="${hex}"
                                        aria-label="رنگ ${hex}"></button>
                                `).join('')}
                                ${customColorDots}
                                <label class="tltb-color-custom" title="رنگ دلخواه">
                                    <input type="color" id="tltb-form-color-input" class="tltb-color-native" value="${escapeHtml(safeColor)}" />
                                    <span style="font-size:11px; font-weight:700; color:var(--m-text);">دلخواه</span>
                                </label>
                            </div>
                        </div>

                        <div class="tltb-panel-card">
                            <div style="display:flex; flex-wrap:wrap; gap:12px;">
                                <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; cursor:pointer;">
                                    <input type="checkbox" id="tltb-form-hastime" ${f.hasTime ? 'checked' : ''} />
                                    <span>ساعت مشخص</span>
                                </label>
                                <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; color:var(--m-accent); cursor:pointer;">
                                    <input type="checkbox" id="tltb-form-domino" ${f.domino ? 'checked' : ''} />
                                    <span>سنگ بزرگ روز</span>
                                </label>
                                ${isEdit ? `
                                    <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; cursor:pointer;">
                                        <input type="checkbox" id="tltb-form-done" ${f.done ? 'checked' : ''} />
                                        <span>انجام شد</span>
                                    </label>
                                ` : ''}
                            </div>

                            ${f.hasTime ? `
                                <div class="tltb-time-summary">
                                    <span id="tltb-live-range" class="tltb-time-range-big">${pad2(f.startH)}:${pad2(f.startM)} – ${pad2(f.endH)}:${pad2(f.endM)}</span>
                                    <span id="tltb-live-dur" style="font-size:11.5px; color:var(--m-muted); font-weight:700;">${durText}</span>
                                </div>

                                <div class="tltb-wheel-grid">
                                    <div class="tltb-wheel-card">
                                        <div class="tltb-wheel-title">شروع (۲۴ ساعته)</div>
                                        <div class="tltb-wheel-pair">
                                            <div class="tltb-wheel-highlight"></div>
                                            ${renderWheelColumnHtml('startH', WHEEL_HOURS, f.startH)}
                                            <div class="tltb-wheel-colon">:</div>
                                            ${renderWheelColumnHtml('startM', WHEEL_MINUTES, f.startM)}
                                        </div>
                                    </div>
                                    <div class="tltb-wheel-card">
                                        <div class="tltb-wheel-title">پایان (۲۴ ساعته)</div>
                                        <div class="tltb-wheel-pair">
                                            <div class="tltb-wheel-highlight"></div>
                                            ${renderWheelColumnHtml('endH', WHEEL_HOURS, f.endH)}
                                            <div class="tltb-wheel-colon">:</div>
                                            ${renderWheelColumnHtml('endM', WHEEL_MINUTES, f.endM)}
                                        </div>
                                    </div>
                                </div>

                                <div class="tltb-chips-row">
                                    <span style="font-size:11px; color:var(--m-muted);">شروع:</span>
                                    ${QUICK_START_PRESETS.map(p => `<button type="button" class="tltb-btn is-sm is-ghost tltb-num" data-quick-start="${p.h}:${p.m}">${p.label}</button>`).join('')}
                                </div>

                                <div class="tltb-chips-row">
                                    <span style="font-size:11px; color:var(--m-muted);">مدت:</span>
                                    ${[30, 45, 60, 75, 90].map(dur => `<button type="button" class="tltb-btn is-sm is-ghost tltb-num" data-quick-dur="${dur}">${dur}د</button>`).join('')}
                                </div>
                            ` : ''}
                        </div>

                        <div id="tltb-live-overlap">${renderOverlapBannerHtml()}</div>

                        <div>
                            <label class="tltb-label">دسته</label>
                            <div class="tltb-cat-pills">
                                ${Object.values(CATEGORIES).map(c => {
                                    const active = f.category === c.id;
                                    return `<button type="button" class="tltb-cat-pill ${active ? 'active' : ''}" style="${active ? `background:${c.defaultColor};` : ''}" data-pick-cat="${c.id}">${c.short}</button>`;
                                }).join('')}
                            </div>
                        </div>

                        <div>
                            <label class="tltb-label" for="tltb-form-note">توضیح (اختیاری)</label>
                            <textarea id="tltb-form-note" class="tltb-textarea" rows="2" placeholder="جزئیات، صفحات یا یادآوری...">${escapeHtml(f.note)}</textarea>
                        </div>

                        ${isEdit ? `
                            <div style="border-top:1px solid var(--m-border); padding-top:10px;">
                                <div class="tltb-chips-row">
                                    <button type="button" class="tltb-btn is-sm is-ghost" data-sheet-move="-1" ${editIdx <= 0 ? 'disabled' : ''}>↑ بالا</button>
                                    <button type="button" class="tltb-btn is-sm is-ghost" data-sheet-move="1" ${editIdx === -1 || editIdx >= dayBlocks.length - 1 ? 'disabled' : ''}>↓ پایین</button>
                                    ${f.hasTime ? `<button type="button" class="tltb-btn is-sm is-ghost tltb-num" data-sheet-nudge="-15">-15د</button>` : ''}
                                    ${f.hasTime ? `<button type="button" class="tltb-btn is-sm is-ghost tltb-num" data-sheet-nudge="15">+15د</button>` : ''}
                                    <button type="button" class="tltb-btn is-sm is-active" data-send-single-timer="${uiState.editingBlockId}">ارسال به تایمر</button>
                                </div>
                            </div>
                        ` : ''}
                    </div>

                    <div class="tltb-sheet-foot">
                        <div style="display:flex; gap:8px;">
                            <button type="button" class="tltb-add-cta" style="flex:1;" data-submit-form="1" ${uiState.submitting ? 'disabled' : ''}>
                                ${isEdit ? 'ذخیره' : 'افزودن'}
                            </button>
                            ${isEdit ? `<button type="button" class="tltb-btn is-danger" data-del-block="${uiState.editingBlockId}">حذف</button>` : ''}
                        </div>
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
        if (rangeEl) rangeEl.textContent = `${pad2(f.startH)}:${pad2(f.startM)} – ${pad2(f.endH)}:${pad2(f.endM)}`;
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
            e.preventDefault();
            const newStart = Number(e.currentTarget.getAttribute('data-fix-overlap'));
            const { start, end } = getFormStartEndMinutes();
            const dur = Math.max(15, end > start ? end - start : 60);
            const sp = minutesToWheelParts(Math.min(1435 - Math.min(dur, 1435), newStart));
            const ep = minutesToWheelParts(Math.min(1435, sp.h * 60 + sp.m + dur));
            uiState.form.startH = sp.h;
            uiState.form.startM = sp.m;
            uiState.form.endH = ep.h;
            uiState.form.endM = ep.m;
            syncWheelPositions(overlay, true);
            updateLiveTimeFeedback(overlay);
        });
    }

    /* ==================== رندر کل Overlay + حفظ یا اسکرول به «الان» ==================== */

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
        overlay.classList.toggle('is-sheet-open', uiState.isOpen && (uiState.toolsOpen || uiState.sheetOpen));
        if (!uiState.isOpen) return;

        const dayBlocks = getBlocksForDate(uiState.selectedDate);
        const untimedBlocks = dayBlocks.filter(b => b.start === null || b.end === null);
        const isDayGrid = uiState.viewMode === 'day' && uiState.daySubView === 'timeline';

        const mainBodyHtml = uiState.viewMode === 'week'
            ? renderWeekOverview()
            : (isDayGrid ? renderGoogleDayGrid(dayBlocks) : renderAgendaList(dayBlocks));

        overlay.innerHTML = `
            ${renderTopHeaderAndWeek()}
            ${renderSummaryStrip(dayBlocks)}
            ${isDayGrid ? renderAllDayBar(untimedBlocks) : ''}

            <div class="tltb-scroll-area ${isDayGrid ? 'is-grid' : 'is-list'}">
                <div class="tltb-container">
                    ${mainBodyHtml}
                </div>
            </div>

            <button type="button" class="tltb-fab-add" data-open-add="1" aria-label="افزودن رویداد">+</button>

            ${renderAddEditSheet()}
            ${renderToolsSheet(dayBlocks)}
        `;

        bindOverlayEvents(overlay);

        if (uiState.needsAutoScroll && isDayGrid) {
            autoScrollDayGrid(overlay, true);
        } else {
            const newScrollArea = overlay.querySelector('.tltb-scroll-area');
            if (newScrollArea && savedScrollTop > 0) {
                newScrollArea.scrollTop = savedScrollTop;
            }
        }
    }

    /* ==================== اتصال رویدادها (رفع باگ عدم کارکرد view-switch) ==================== */

    function bindOverlayEvents(overlay) {
        overlay.querySelector('[data-close-planner]')?.addEventListener('click', e => {
            e.preventDefault();
            closePlanner();
        });

        overlay.querySelector('[data-jump-today]')?.addEventListener('click', e => {
            e.preventDefault();
            const today = getTehranTodayISO();
            uiState.selectedDate = today;
            uiState.weekStartISO = getSaturdayOfWeekISO(today);
            uiState.viewMode = 'day';
            uiState.needsAutoScroll = true;
            renderOverlay();
        });

        // اتصال همیشگی دکمه‌های تعویض نما (هم در نوار خلاصه و هم در کشوی ابزار)
        overlay.querySelectorAll('[data-set-view]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                const [vm, sv] = btn.getAttribute('data-set-view').split(':');
                const wasGrid = uiState.viewMode === 'day' && uiState.daySubView === 'timeline';
                uiState.viewMode = vm;
                uiState.daySubView = sv || 'timeline';
                uiState.toolsOpen = false;
                if (!wasGrid && uiState.viewMode === 'day' && uiState.daySubView === 'timeline') {
                    uiState.needsAutoScroll = true;
                }
                renderOverlay();
            });
        });

        overlay.querySelectorAll('[data-open-tools]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                uiState.activeTool = btn.getAttribute('data-open-tools') || 'paste';
                uiState.sheetOpen = false;
                uiState.toolsOpen = true;
                renderOverlay();
            });
        });

        overlay.querySelectorAll('[data-nav-week]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                const delta = Number(btn.getAttribute('data-nav-week'));
                uiState.weekStartISO = addDaysISO(uiState.weekStartISO, delta);
                uiState.selectedDate = addDaysISO(uiState.selectedDate, delta);
                uiState.needsAutoScroll = true;
                renderOverlay();
            });
        });

        overlay.querySelectorAll('[data-select-date]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                uiState.selectedDate = btn.getAttribute('data-select-date');
                uiState.viewMode = 'day';
                uiState.needsAutoScroll = true;
                renderOverlay();
            });
        });

        overlay.querySelectorAll('[data-jump-day]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                uiState.selectedDate = btn.getAttribute('data-jump-day');
                uiState.viewMode = 'day';
                uiState.needsAutoScroll = true;
                renderOverlay();
            });
        });

        overlay.querySelectorAll('[data-toggle-done]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                e.stopPropagation();
                toggleBlockDone(btn.getAttribute('data-toggle-done'));
                renderOverlay();
            });
        });

        overlay.querySelectorAll('[data-edit-block]').forEach(el => {
            el.addEventListener('click', e => {
                if (e.target.closest('[data-toggle-done]')) return;
                e.preventDefault();
                const id = el.getAttribute('data-edit-block');
                const blk = uiState.store.blocks.find(b => b.id === id);
                if (blk) openAddOrEditSheet(blk);
            });
        });

        overlay.querySelectorAll('[data-open-add]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                openAddOrEditSheet(null);
            });
        });

        overlay.querySelectorAll('[data-add-at-slot]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                const [s, en] = btn.getAttribute('data-add-at-slot').split(':').map(Number);
                openAddOrEditSheet(null, { start: s, end: en });
            });
        });

        /* ---- رویدادهای کشوی ابزار ---- */
        if (uiState.toolsOpen) {
            overlay.querySelector('#tltb-tools-backdrop')?.addEventListener('click', e => {
                if (e.target.id === 'tltb-tools-backdrop') {
                    uiState.toolsOpen = false;
                    renderOverlay();
                }
            });
            overlay.querySelector('[data-close-tools]')?.addEventListener('click', e => {
                e.preventDefault();
                uiState.toolsOpen = false;
                renderOverlay();
            });
            overlay.querySelectorAll('[data-pick-tool]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    uiState.activeTool = btn.getAttribute('data-pick-tool');
                    renderOverlay();
                });
            });

            const pasteTa = overlay.querySelector('#tltb-paste-textarea');
            if (pasteTa) pasteTa.addEventListener('input', () => { uiState.pasteRaw = pasteTa.value; });
            overlay.querySelector('#tltb-paste-target')?.addEventListener('change', e => {
                uiState.pasteTargetMode = e.target.value;
                renderOverlay();
            });
            overlay.querySelector('#tltb-paste-mode')?.addEventListener('change', e => {
                uiState.pasteApplyMode = e.target.value;
                renderOverlay();
            });
            overlay.querySelector('[data-preview-paste]')?.addEventListener('click', e => {
                e.preventDefault();
                const parsed = parseScheduleText(uiState.pasteRaw);
                if (!parsed || !parsed.blocks.length) return showToast('هیچ تایم‌بلاکی در متن پیدا نشد');
                if (parsed.detectedTarget) uiState.pasteTargetMode = parsed.detectedTarget;
                if (parsed.detectedApplyMode) uiState.pasteApplyMode = parsed.detectedApplyMode;
                uiState.pastePreview = parsed;
                renderOverlay();
            });
            overlay.querySelectorAll('[data-paste-chk]').forEach(chk => {
                chk.addEventListener('change', () => {
                    const idx = Number(chk.getAttribute('data-paste-chk'));
                    if (uiState.pastePreview?.blocks?.[idx]) {
                        uiState.pastePreview.blocks[idx].selected = chk.checked;
                        renderOverlay();
                    }
                });
            });
            overlay.querySelectorAll('[data-paste-select-all]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    const val = btn.getAttribute('data-paste-select-all') === '1';
                    uiState.pastePreview?.blocks?.forEach(b => { b.selected = val; });
                    renderOverlay();
                });
            });
            overlay.querySelector('[data-apply-paste]')?.addEventListener('click', e => {
                e.preventDefault();
                if (!uiState.pastePreview?.blocks?.length) return;
                const chosen = uiState.pastePreview.blocks.filter(b => b.selected);
                if (!chosen.length) return showToast('هیچ پارتی انتخاب نشده است');
                const hasInvalid = chosen.some(b => !b.title || (b.start !== null && b.end !== null && b.end <= b.start));
                if (hasInvalid) return showToast('تیک موارد خطادار را بردارید یا متن را اصلاح کنید');

                const targetDate = resolveTargetDateFromMode(uiState.pasteTargetMode);
                const newBlocks = chosen.map(b => ({
                    id: generateId('blk'),
                    date: targetDate,
                    title: b.title,
                    note: b.note || '',
                    category: b.category,
                    color: b.color,
                    start: b.start,
                    end: b.end,
                    done: false,
                    domino: Boolean(b.domino),
                    isDomino: Boolean(b.domino)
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
                showToast(`${newBlocks.length} پارت ذخیره شد`);
            });

            overlay.querySelectorAll('[data-exec-delay]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    if (applyBatchShift(uiState.selectedDate, Number(btn.getAttribute('data-exec-delay'))) > 0) {
                        uiState.toolsOpen = false;
                    }
                    renderOverlay();
                });
            });
            const delayInp = overlay.querySelector('#tltb-custom-delay-input');
            if (delayInp) delayInp.addEventListener('input', () => { uiState.customDelayInput = delayInp.value; });
            overlay.querySelectorAll('[data-exec-custom-delay]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    const sign = Number(btn.getAttribute('data-exec-custom-delay')) || 1;
                    const val = Math.abs(parseInt(toEnDigits(uiState.customDelayInput), 10) || 0);
                    if (!val) return showToast('مقدار دقیقه را وارد کنید');
                    if (applyBatchShift(uiState.selectedDate, sign * val) > 0) uiState.toolsOpen = false;
                    renderOverlay();
                });
            });

            overlay.querySelector('#tltb-routine-target')?.addEventListener('change', e => { uiState.routineTarget = e.target.value; });
            overlay.querySelector('#tltb-routine-mode')?.addEventListener('change', e => { uiState.routineMode = e.target.value; });
            overlay.querySelector('[data-exec-routine]')?.addEventListener('click', e => {
                e.preventDefault();
                const srcBlocks = getBlocksForDate(uiState.selectedDate);
                if (!srcBlocks.length) return showToast('روز مبدأ خالی است');
                const targetDate = resolveTargetDateFromMode(uiState.routineTarget);
                if (targetDate === uiState.selectedDate) return showToast('مبدأ و مقصد یکسان هستند');
                if (uiState.routineMode === 'replace' && !window.confirm('برنامه فعلی روز مقصد جایگزین شود؟')) return;
                const cloned = srcBlocks.map(b => ({ ...b, id: generateId('blk'), date: targetDate, done: false }));
                let nextAll = [...uiState.store.blocks];
                if (uiState.routineMode === 'replace') nextAll = nextAll.filter(b => b.date !== targetDate);
                uiState.store.blocks = enforceSingleDominoPerDay([...nextAll, ...cloned]);
                uiState.store = saveStore(uiState.store, { backup: true });
                uiState.toolsOpen = false;
                renderOverlay();
                showToast(`کپی شد به ${getPersianDateInfo(targetDate).weekday}`);
            });

            overlay.querySelectorAll('[data-timer-chk]').forEach(chk => {
                chk.addEventListener('change', () => {
                    const id = chk.getAttribute('data-timer-chk');
                    if (chk.checked) uiState.selectedForTimer[id] = true;
                    else delete uiState.selectedForTimer[id];
                });
            });
            overlay.querySelector('[data-send-selected-timer]')?.addEventListener('click', e => {
                e.preventDefault();
                if (sendBlocksToStudyTimer(Object.keys(uiState.selectedForTimer))) uiState.toolsOpen = false;
                renderOverlay();
            });

            overlay.querySelector('[data-save-review]')?.addEventListener('click', e => {
                e.preventDefault();
                const note = overlay.querySelector('#tltb-review-note')?.value || '';
                const dayBlocks = getBlocksForDate(uiState.selectedDate);
                uiState.store.finalized[uiState.selectedDate] = { note: note.trim(), completedAt: Date.now() };
                uiState.store = saveStore(uiState.store);
                saveNightReviewToNotes(uiState.selectedDate, note, dayBlocks.filter(b => b.done).length, dayBlocks.length);
                showToast('بازبینی شب ذخیره شد');
            });
            overlay.querySelector('[data-carry-tomorrow]')?.addEventListener('click', e => {
                e.preventDefault();
                const undone = getBlocksForDate(uiState.selectedDate).filter(b => !b.done);
                if (!undone.length) return;
                const tomorrow = addDaysISO(uiState.selectedDate, 1);
                const moved = undone.map(b => ({ ...b, id: generateId('blk'), date: tomorrow, domino: false, isDomino: false }));
                uiState.store.blocks.push(...moved);
                uiState.store = saveStore(uiState.store, { backup: true });
                uiState.toolsOpen = false;
                renderOverlay();
                showToast(`${moved.length} کار ناتمام به فردا منتقل شد`);
            });

            overlay.querySelector('[data-export-json]')?.addEventListener('click', e => {
                e.preventDefault();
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
                        showToast('فایل پشتیبان بازیابی شد');
                    } catch (_) {
                        showToast('فایل پشتیبان معتبر نیست');
                    }
                };
                reader.readAsText(file);
            });
            overlay.querySelector('[data-restore-autobackup]')?.addEventListener('click', e => {
                e.preventDefault();
                const raw = localStorage.getItem(BACKUP_KEY);
                if (!raw || !window.confirm('آخرین بکاپ خودکار بازگردانی شود؟')) return;
                uiState.store = saveStore(raw, { backup: false });
                renderOverlay();
                showToast('بکاپ خودکار بازگردانی شد');
            });
            overlay.querySelectorAll('[data-restore-trash]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    restoreFromTrash(btn.getAttribute('data-restore-trash'));
                    renderOverlay();
                });
            });
            overlay.querySelector('[data-empty-trash]')?.addEventListener('click', e => {
                e.preventDefault();
                if (!window.confirm('کل سطل بازیابی برای همیشه پاک شود؟')) return;
                uiState.store.trash = [];
                uiState.store = saveStore(uiState.store);
                renderOverlay();
                showToast('سطل بازیابی خالی شد');
            });
        }

        /* ---- رویدادهای Bottom Sheet افزودن / ویرایش ---- */
        if (uiState.sheetOpen) {
            overlay.querySelector('#tltb-sheet-backdrop')?.addEventListener('click', e => {
                if (e.target.id === 'tltb-sheet-backdrop') {
                    uiState.sheetOpen = false;
                    renderOverlay();
                }
            });
            overlay.querySelector('[data-close-sheet]')?.addEventListener('click', e => {
                e.preventDefault();
                uiState.sheetOpen = false;
                renderOverlay();
            });

            overlay.querySelector('#tltb-form-title')?.addEventListener('input', e => { uiState.form.title = e.target.value; });
            overlay.querySelector('#tltb-form-note')?.addEventListener('input', e => { uiState.form.note = e.target.value; });
            overlay.querySelector('#tltb-form-hastime')?.addEventListener('change', e => {
                uiState.form.hasTime = e.target.checked;
                renderOverlay();
            });
            overlay.querySelector('#tltb-form-domino')?.addEventListener('change', e => { uiState.form.domino = e.target.checked; });
            overlay.querySelector('#tltb-form-done')?.addEventListener('change', e => { uiState.form.done = e.target.checked; });

            overlay.querySelectorAll('[data-pick-cat]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    const catId = btn.getAttribute('data-pick-cat');
                    uiState.form.category = catId;
                    uiState.form.color = CATEGORIES[catId].defaultColor;
                    renderOverlay();
                });
            });

            overlay.querySelectorAll('[data-pick-color]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    uiState.form.color = normalizeHex6(btn.getAttribute('data-pick-color'));
                    renderOverlay();
                });
            });

            const colorInp = overlay.querySelector('#tltb-form-color-input');
            const colorHex = overlay.querySelector('#tltb-form-color-hex');
            if (colorInp) {
                colorInp.addEventListener('input', e => {
                    const hex = normalizeHex6(e.target.value);
                    uiState.form.color = hex;
                    if (colorHex) colorHex.textContent = hex;
                    overlay.querySelectorAll('[data-pick-color]').forEach(dot => {
                        dot.classList.toggle('active', dot.getAttribute('data-pick-color').toLowerCase() === hex);
                    });
                });
                colorInp.addEventListener('change', e => {
                    const hex = normalizeHex6(e.target.value);
                    uiState.form.color = hex;
                    rememberCustomColor(hex);
                    renderOverlay();
                });
            }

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
                    btn.addEventListener('click', e => {
                        e.preventDefault();
                        const [h, m] = btn.getAttribute('data-quick-start').split(':').map(Number);
                        const prev = getFormStartEndMinutes();
                        const dur = prev.end > prev.start ? (prev.end - prev.start) : 60;
                        const ep = minutesToWheelParts(Math.min(1435, h * 60 + m + dur));
                        uiState.form.startH = h;
                        uiState.form.startM = m;
                        uiState.form.endH = ep.h;
                        uiState.form.endM = ep.m;
                        syncWheelPositions(overlay, true);
                        updateLiveTimeFeedback(overlay);
                    });
                });

                overlay.querySelectorAll('[data-quick-dur]').forEach(btn => {
                    btn.addEventListener('click', e => {
                        e.preventDefault();
                        const dur = Number(btn.getAttribute('data-quick-dur'));
                        const ep = minutesToWheelParts(Math.min(1435, uiState.form.startH * 60 + uiState.form.startM + dur));
                        uiState.form.endH = ep.h;
                        uiState.form.endM = ep.m;
                        syncWheelPositions(overlay, true);
                        updateLiveTimeFeedback(overlay);
                    });
                });

                bindFixOverlapButton(overlay);
            }

            overlay.querySelectorAll('[data-sheet-move]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    if (!uiState.editingBlockId) return;
                    const dir = Number(btn.getAttribute('data-sheet-move'));
                    if (moveBlockOrder(uiState.editingBlockId, dir)) {
                        const updated = uiState.store.blocks.find(b => b.id === uiState.editingBlockId);
                        if (updated) openAddOrEditSheet(updated);
                    }
                });
            });

            overlay.querySelectorAll('[data-sheet-nudge]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    const delta = Number(btn.getAttribute('data-sheet-nudge'));
                    const { start, end } = getFormStartEndMinutes();
                    const dur = Math.max(15, end > start ? end - start : 60);
                    const nextStart = Math.max(0, Math.min(1435 - dur, start + delta));
                    const sp = minutesToWheelParts(nextStart);
                    const ep = minutesToWheelParts(Math.min(1435, nextStart + dur));
                    uiState.form.startH = sp.h;
                    uiState.form.startM = sp.m;
                    uiState.form.endH = ep.h;
                    uiState.form.endM = ep.m;
                    syncWheelPositions(overlay, true);
                    updateLiveTimeFeedback(overlay);
                });
            });

            overlay.querySelector('[data-send-single-timer]')?.addEventListener('click', e => {
                e.preventDefault();
                sendBlocksToStudyTimer([e.currentTarget.getAttribute('data-send-single-timer')]);
            });

            overlay.querySelector('[data-del-block]')?.addEventListener('click', e => {
                e.preventDefault();
                if (!window.confirm('این رویداد به سطل بازیابی منتقل شود؟')) return;
                deleteBlockToTrash(e.currentTarget.getAttribute('data-del-block'));
                uiState.sheetOpen = false;
                renderOverlay();
            });

            overlay.querySelector('[data-submit-form]')?.addEventListener('click', e => {
                e.preventDefault();
                if (uiState.submitting) return;
                const title = uiState.form.title.trim();
                if (!title) return showToast('عنوان را وارد کنید');

                let start = null;
                let end = null;
                if (uiState.form.hasTime) {
                    const res = getFormStartEndMinutes();
                    start = res.start;
                    end = res.end;
                    if (end <= start) return showToast('ساعت پایان باید بعد از ساعت شروع باشد');
                }

                uiState.submitting = true;
                upsertBlock({
                    id: uiState.editingBlockId,
                    date: uiState.selectedDate,
                    title,
                    note: uiState.form.note,
                    category: uiState.form.category,
                    color: normalizeHex6(uiState.form.color),
                    start,
                    end,
                    done: uiState.form.done,
                    domino: uiState.form.domino,
                    isDomino: uiState.form.domino
                });

                uiState.sheetOpen = false;
                uiState.submitting = false;
                renderOverlay();
            });
        }
    }

    /* ==================== باز و بسته کردن + قفل اسکرول + لانچر ==================== */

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

        if (document.getElementById('tilo-martell-launcher')) {
            const oldFloat = document.getElementById('tltb-floating-launcher');
            if (oldFloat) oldFloat.remove();
            return;
        }

        const martellContainer = document.getElementById('tilo-martell');
        if (martellContainer) {
            if (!martellContainer.querySelector('#tltb-launcher-btn')) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.id = 'tltb-launcher-btn';
                btn.textContent = 'تایم‌بلاک زندگی';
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
            btn.textContent = 'تایم‌بلاک';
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
        toggleBlockDomino: (id) => {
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

    // به‌روزرسانی موقعیت خط «الان» هر ۱ دقیقه روی روز امروز
    setInterval(() => {
        if (uiState.isOpen && !uiState.sheetOpen && !uiState.toolsOpen && uiState.viewMode === 'day' && uiState.selectedDate === getTehranTodayISO()) {
            renderOverlay();
        }
    }, 60000);

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && uiState.isOpen) {
            e.preventDefault();
            if (uiState.sheetOpen) {
                uiState.sheetOpen = false;
                renderOverlay();
            } else if (uiState.toolsOpen) {
                uiState.toolsOpen = false;
                renderOverlay();
            } else {
                closePlanner();
            }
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

۳) لیست تغییرات Day Grid و باگ‌های رفع‌شده
 * بازنویسی کامل نمای روز ساعتی (renderGoogleDayGrid): محور ساعت 54px در سمت چپ (اعداد LTR با tabular-nums)، ارتفاع ثابت 64px برای هر ساعت، خط افقی تمام‌عرض برای ساعت‌ها و خط‌چین محو برای نیم‌ساعت‌ها، با بازه پیش‌فرض 05:00–23:00 که در صورت وجود رویداد زودتر یا دیرتر خودکار گسترش می‌یابد.
 * بلوک رویداد توپُر به سبک Google Calendar: پس‌زمینه رنگی کامل بدون سایه و حاشیه اضافی، گوشه گرد 8px، ارتفاع دقیق متناسب با مدت (min-height: 24px)، فاصله 2px بین رویدادهای متوالی، انتخاب خودکار رنگ متن (سفید یا تیره) بر اساس روشنایی رنگ (WCAG) و نمایش فقط عنوان در بلوک‌های کوتاه (< 38px) در برابر عنوان + ساعت در بلوک‌های بلندتر.
 * ستون‌بندی دقیق هم‌پوشانی (computeOverlapLayout): اصلاح الگوریتم قبلی به خوشه‌بندی متصل (Connected Components) تا رویدادهای هم‌زمان عرض بوم را بدون تداخل به صورت مساوی تقسیم کنند.
 * خط «الان» و اسکرول نرم خودکار: خط صورتی/مرجانی #f28b82 با نقطه 10px دقیقاً روی لبه چپ محور (در نسخه قبلی به اشتباه روی right: -5px بود) همراه با اسکرول نرم خودکار به موقعیت «الان» هنگام باز شدن روز امروز.
 * نوار رویدادهای بدون ساعت (All-day Strip): انتقال کارهای بدون ساعت مشخص به نوار فشرده بالای گرید (مثل گوگل) به جای پایین صفحه.
 * رفع باگ‌های ساختاری نسخه قبلی (tilo-martell-8.js):
   * رفع باگ کار نکردن دکمه‌های تغییر نما (روز / دستورکار / هفته) در نوار خلاصه (قبلاً فقط داخل if (uiState.toolsOpen) متصل شده بودند).
   * پاک‌سازی کدهای CSS تکراری و رفع خطای سینتکسی @media (prefers-reduced-motion: reduce) بدون آکولاد که استایل کارت‌های دستورکار را می‌شکست.
   * یکپارچه‌سازی فیلد domino و isDomino تا سنگ بزرگ روز در تمام نماها درست نمایش داده شود و حذف کامل کدهای مرده نوتیفیکیشن.
 * تم تیره Google Calendar Dark + FAB پایین: جایگزینی پس‌زمینه سبز تند با خاکستری ذغالی #131314 / #1b1c1e، حذف ایموجی‌های تزئینی از سطح اصلی و قرار دادن FAB مربعی گرد (56×56px) در پایین صفحه.
۴) چک‌لیست تست موبایل (پس از آپلود با ?v=47)
 * [ ] باز شدن مستقیم روی نمای روز ساعتی: با باز کردن تایم‌بلاک، مستقیماً نمای روز با محور ساعت سمت چپ و اسکرول نرم روی ساعت «الان» (برای امروز) نمایش داده شود.
 * [ ] بلوک رنگی توپُر متناسب با مدت: رویداد ۳۰ دقیقه‌ای کوتاه‌تر از ۹۰ دقیقه‌ای باشد، کنتراست متن روی رنگ‌های روشن و تیره خوانا باشد و دو رویداد هم‌زمان کنار هم ستون‌بندی شوند.
 * [ ] خط «الان»: روی امروز خط #f28b82 با نقطه چپ روی محور در ساعت دقیق تهران دیده شود و روی روزهای دیگر دیده نشود.
 * [ ] تعامل لمسی: تپ روی فضای خالی هر ساعت، Bottom Sheet افزودن را با همان ساعت شروع/پایان باز کند و تپ روی رویداد، ویرایش (شامل تیک انجام، رنگ، ساعت و حذف) را باز کند.
 * [ ] دستورکار، هفته و ابزارها: دکمه‌های روز / دستورکار / هفته در نوار بالا بدون نیاز به باز کردن ⋯ کار کنند؛ تیک انجام در دستورکار و تمام ابزارهای ⋯ (پیست، جابه‌جایی، کپی روز، انرژی، بازبینی، سطل) سالم باشند.
 * [ ] ماندگاری داده و اسکرول: پس از رفرش صفحه داده‌های tilo_martell_planner حفظ شوند و بستن پنل، اسکرول صفحه اصلی tilo را به هم نریزد.
