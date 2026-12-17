/**
 * tilo | ماژول تایم‌بلاک زندگی (سبک Google Calendar موبایل + time-block حرفه‌ای — v45 · solid Google blocks + overlap)
 * کلید اصلی (بدون تغییر): tilo_martell_planner
 * کلید رنگ‌های سفارشی: tilo_martell_custom_colors (حداکثر ۱۲ رنگ اخیر)
 * کلید تنظیمات یادآوری: tilo_martell_notif_prefs
 * منطقه زمانی: Asia/Tehran | شروع هفته: شنبه
 */
(function () {
    'use strict';

    if (window.__TILO_LIFE_TIMEBLOCK_LOADED__) return;
    window.__TILO_LIFE_TIMEBLOCK_LOADED__ = true;

    const STORAGE_KEY = 'tilo_martell_planner';
    const BACKUP_KEY = 'tilo_martell_planner_ai_backup';
    const CUSTOM_COLORS_KEY = 'tilo_martell_custom_colors';
    const NOTIF_PREFS_KEY = 'tilo_martell_notif_prefs';
    const NOTIF_SENT_SESSION_KEY = 'tilo_martell_notif_sent_v2';
    const TILO_PARTS_KEY = 'sp_pro_parts';
    const TILO_NOTES_KEY = 'tilo_notes';
    const SCHEMA_VERSION = 2;
    const MAX_CUSTOM_COLORS = 12;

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

    const TOOLS_TABS = [
        { id: 'paste', icon: '', label: 'پیست' },
        { id: 'delay', icon: '', label: 'جابه‌جایی' },
        { id: 'routine', icon: '', label: 'کپی روز' },
        { id: 'energy', icon: '', label: 'انرژی' },
        { id: 'review', icon: '', label: 'بازبینی' },
        { id: 'backup', icon: '', label: 'سطل' }
    ];

    /* ==================== ابزارهای رنگ، خوانایی، تاریخ و زمان (Asia/Tehran) ==================== */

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
        return '#10b981';
    }

    function isDayTheme() {
        return Boolean(document.body && document.body.classList.contains('tilo-theme-day'));
    }

    function getEventCardColors(hex) {
        const safe = normalizeHex6(hex);
        const { r, g, b } = hexToRgb(safe);
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        if (isDayTheme()) {
            return {
                bg: hexToRgba(safe, lum > 0.72 ? 0.34 : 0.21),
                border: hexToRgba(safe, 0.45),
                stripe: safe,
                text: '#132018',
                subText: '#31473a',
                chipBg: hexToRgba(safe, 0.22)
            };
        }
        return {
            bg: hexToRgba(safe, lum < 0.25 ? 0.38 : 0.24),
            border: hexToRgba(safe, 0.48),
            stripe: safe,
            text: '#f3f7f5',
            subText: '#c7d8ce',
            chipBg: 'rgba(10, 18, 14, 0.32)'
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

    /* ==================== رنگ‌های سفارشی اخیر + موتور یادآوری (پیش از شروع و لحظه شروع) ==================== */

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

    function loadNotifPrefs() {
        try {
            const raw = localStorage.getItem(NOTIF_PREFS_KEY);
            if (!raw) return { enabled: false, leadMinutes: 10 };
            const parsed = JSON.parse(raw);
            const lead = [5, 10, 15].includes(Number(parsed?.leadMinutes)) ? Number(parsed.leadMinutes) : 10;
            return { enabled: Boolean(parsed?.enabled), leadMinutes: lead };
        } catch (_) {
            return { enabled: false, leadMinutes: 10 };
        }
    }

    function saveNotifPrefs(prefs) {
        const clean = {
            enabled: Boolean(prefs?.enabled),
            leadMinutes: [5, 10, 15].includes(Number(prefs?.leadMinutes)) ? Number(prefs.leadMinutes) : 10
        };
        uiState.notifPrefs = clean;
        try {
            localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(clean));
        } catch (_) {}
    }

    function getNotifPermissionState() {
        if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
        return window.Notification.permission || 'default';
    }

    function loadSentNotifSet() {
        try {
            const raw = sessionStorage.getItem(NOTIF_SENT_SESSION_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return new Set(Array.isArray(parsed) ? parsed : []);
        } catch (_) {
            return new Set();
        }
    }

    const sentNotifKeys = loadSentNotifSet();

    function markNotifSent(key) {
        sentNotifKeys.add(key);
        try {
            sessionStorage.setItem(NOTIF_SENT_SESSION_KEY, JSON.stringify(Array.from(sentNotifKeys).slice(-90)));
        } catch (_) {}
    }

    async function dispatchBrowserNotification(title, body, tag = 'tilo-martell-rem') {
        if (getNotifPermissionState() !== 'granted') return false;
        const options = {
            body: body || '',
            tag: tag || 'tilo-martell-rem',
            dir: 'rtl',
            lang: 'fa',
            renotify: true,
            requireInteraction: false,
            silent: false
        };
        try {
            if ('serviceWorker' in navigator && typeof navigator.serviceWorker.getRegistration === 'function') {
                const reg = await navigator.serviceWorker.getRegistration();
                if (reg && typeof reg.showNotification === 'function') {
                    await reg.showNotification(title, options);
                    return true;
                }
            }
        } catch (_) {}

        try {
            new window.Notification(title, options);
            return true;
        } catch (_) {
            return false;
        }
    }

    async function toggleDeviceReminders(enable) {
        const perm = getNotifPermissionState();
        if (perm === 'unsupported') {
            saveNotifPrefs({ ...uiState.notifPrefs, enabled: false });
            showToast('این مرورگر از اعلان پشتیبانی نمی‌کند');
            return false;
        }
        if (!enable) {
            saveNotifPrefs({ ...uiState.notifPrefs, enabled: false });
            showToast('یادآوری این دستگاه خاموش شد');
            return false;
        }
        if (perm === 'denied') {
            saveNotifPrefs({ ...uiState.notifPrefs, enabled: false });
            showToast('مجوز اعلان در تنظیمات مرورگر بسته است');
            return false;
        }
        let finalPerm = perm;
        if (perm === 'default') {
            try {
                finalPerm = await window.Notification.requestPermission();
            } catch (_) {
                finalPerm = 'denied';
            }
        }
        if (finalPerm === 'granted') {
            saveNotifPrefs({ ...uiState.notifPrefs, enabled: true });
            showToast(`یادآوری فعال شد (${uiState.notifPrefs.leadMinutes} دقیقه قبل + لحظه شروع)`);
            checkUpcomingNotifications();
            return true;
        }
        saveNotifPrefs({ ...uiState.notifPrefs, enabled: false });
        showToast('مجوز اعلان تأیید نشد');
        return false;
    }

    function getNextAlertStatus() {
        const perm = getNotifPermissionState();
        const enabled = Boolean(uiState.notifPrefs.enabled && perm === 'granted');
        const lead = uiState.notifPrefs.leadMinutes || 10;
        const info = getNowNextInfo();

        if (perm === 'unsupported') {
            return { state: 'off', line: 'این مرورگر از اعلان وب پشتیبانی نمی‌کند.' };
        }
        if (perm === 'denied') {
            return { state: 'error', line: 'مجوز اعلان مسدود است؛ از تنظیمات مرورگر آزاد کن.' };
        }
        if (!enabled) {
            return { state: 'off', line: 'یادآوری روی این دستگاه خاموش است.' };
        }
        if (!info.next) {
            return {
                state: 'idle',
                line: info.current ? 'بلوک بعدی برای امروز ثبت نشده است.' : 'برای امروز اعلان بعدی وجود ندارد.'
            };
        }

        const startStr = minutesToHHMM(info.next.start);
        const minsToStart = info.next.start - info.nowMins;
        if (minsToStart <= lead) {
            return {
                state: 'active',
                line: `لحظه شروع ${startStr} · ${info.next.title}`
            };
        }
        return {
            state: 'active',
            line: `${lead} دقیقه قبل از ${startStr} · ${info.next.title}`
        };
    }

    function checkUpcomingNotifications() { /* notifications removed by user request */ }

    async function sendRealTestNotification() {
        const perm = getNotifPermissionState();
        if (perm !== 'granted') {
            const ok = await toggleDeviceReminders(true);
            if (!ok) return false;
        }
        const info = getNowNextInfo();
        let title = 'تست اعلان tilo';
        let body = 'یادآوری روی این دستگاه فعال است.';

        if (info.current && info.next) {
            title = `الان: ${info.current.title}`;
            body = `تا ${minutesToHHMM(info.current.end)} · بعدی: ${info.next.title} از ${minutesToHHMM(info.next.start)}`;
        } else if (info.current) {
            title = `الان: ${info.current.title}`;
            body = `تا ساعت ${minutesToHHMM(info.current.end)}`;
        } else if (info.next) {
            title = `کار بعدی: ${info.next.title}`;
            body = `شروع ساعت ${minutesToHHMM(info.next.start)}`;
        } else if (info.allDone) {
            title = 'تایم‌بلاک tilo';
            body = 'همه کارهای امروز انجام شد ✓';
        }

        const sent = await dispatchBrowserNotification(title, body, 'tilo-test-notif');
        showToast(sent ? 'اعلان آزمایشی ارسال شد ✓' : 'ارسال اعلان انجام نشد');
        return sent;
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
            domino: Boolean(raw?.domino)
        };
    }

    function enforceSingleDominoPerDay(blocks, preferredDominoId = null) {
        const seenDates = new Set();
        if (preferredDominoId) {
            const target = blocks.find(b => b.id === preferredDominoId && b.domino);
            if (target) {
                seenDates.add(target.date);
                blocks.forEach(b => {
                    if (b.date === target.date && b.id !== target.id) b.domino = false;
                });
            }
        }
        blocks.forEach(b => {
            if (!b.domino) return;
            if (seenDates.has(b.date)) b.domino = false;
            else seenDates.add(b.date);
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
        notifPrefs: loadNotifPrefs(),
        selectedDate: getTehranTodayISO(),
        weekStartISO: getSaturdayOfWeekISO(getTehranTodayISO()),
        viewMode: 'day',
        daySubView: 'list',
        sheetOpen: false,
        toolsOpen: false,
        activeTool: 'paste',
        editingBlockId: null,
        submitting: false,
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

    /* ==================== منطق بلوک‌ها و محاسبه وضعیت الان / بعدی ==================== */

    function getBlocksForDate(dateISO) {
        return uiState.store.blocks
            .filter(b => b.date === dateISO)
            .sort((a, b) => {
                if (a.start === null && b.start === null) return 0;
                if (a.start === null) return 1;
                if (b.start === null) return -1;
                return a.start - b.start;
            });
    }

    function getNowNextInfo() {
        const todayISO = getTehranTodayISO();
        const nowMins = getTehranNowMinutes();
        const todayBlocks = getBlocksForDate(todayISO);
        const timedUndone = todayBlocks.filter(b => !b.done && b.start !== null && b.end !== null && b.end > b.start);

        const current = timedUndone.find(b => b.start <= nowMins && nowMins < b.end) || null;
        const next = timedUndone.find(b => b.start > nowMins) || null;
        const allDone = todayBlocks.length > 0 && todayBlocks.every(b => b.done);
        const isEmpty = todayBlocks.length === 0;
        const dayEnded = !isEmpty && !current && !next;

        return { todayISO, nowMins, current, next, allDone, dayEnded, isEmpty };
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
            if (b.date === target.date) b.domino = willBeDomino ? (b.id === target.id) : false;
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
            try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {}
            showToast(blk.domino ? '⭐ سنگ بزرگ امروز تمام شد ✓' : 'انجام شد ✓');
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
        uiState.store.blocks.push(restored);
        uiState.store = saveStore(uiState.store);
        showToast('تایم‌بلاک بازگردانی شد ✓');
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
        showToast(direction < 0 ? 'به بالا منتقل شد ↑' : 'به پایین منتقل شد ↓');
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
            showToast(delta > 0
                ? `${shiftedCount} کار ${absMin} دقیقه عقب افتاد`
                : `${shiftedCount} کار ${absMin} دقیقه جلو افتاد`);
        } else {
            showToast('کار انجام‌نشده و زمان‌داری برای جابه‌جایی یافت نشد');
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
            showToast(`${selected.length} پارت به صف تایمر اضافه شد ⏱️`);
            return true;
        }
        showToast('خطا در ارسال به صف تایمر؛ دوباره تلاش کنید');
        return false;
    }

    /* ==================== استایل‌های CSS (Google Calendar Mobile + Corporate-Calm) ==================== */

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
                background: #2d5a47;
                color: #ffffff;
                border: 1px solid rgba(161, 207, 182, 0.35);
                border-radius: 14px;
                padding: 8px 14px;
                font-family: Vazirmatn, Tahoma, system-ui, sans-serif;
                font-size: 12.5px;
                font-weight: 800;
                cursor: pointer;
                box-shadow: 0 6px 18px rgba(0, 0, 0, 0.24);
                direction: rtl;
                touch-action: manipulation;
                transition: transform 160ms cubic-bezier(0.2, 0, 0, 1);
            }
            #tltb-launcher-btn:active { transform: scale(0.97); }

            html body > #tltb-overlay {
                --m-bg: #101815;
                --m-surface: #17221d;
                --m-inset: #121b17;
                --m-border: #283a31;
                --m-border-strong: #3b5548;
                --m-accent: #8ec9ad;
                --m-accent-solid: #2d5a47;
                --m-accent-soft: rgba(45, 90, 71, 0.28);
                --m-text: #eef3ef;
                --m-muted: #92a79c;
                --m-ok: #6ee7b7;
                --m-ok-soft: rgba(16, 185, 129, 0.14);
                --m-danger: #f8988e;
                --m-danger-soft: rgba(248, 152, 142, 0.14);
                --m-warn: #e5c58c;
                --m-warn-soft: rgba(229, 197, 140, 0.14);
                --m-now: #f43f5e;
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
                animation: tltbFadeIn 200ms var(--m-ease) both;
            }
            body.tilo-theme-day #tltb-overlay {
                --m-bg: #f4f4ef;
                --m-surface: #ffffff;
                --m-inset: #eceee8;
                --m-border: #d5ded7;
                --m-border-strong: #9fb2a5;
                --m-accent: #2d5a47;
                --m-accent-solid: #2d5a47;
                --m-accent-soft: #e2ede5;
                --m-text: #1c2921;
                --m-muted: #586c60;
                --m-ok: #0f7650;
                --m-ok-soft: #e2f5ec;
                --m-danger: #b43c33;
                --m-danger-soft: #faeae8;
                --m-warn: #855c18;
                --m-warn-soft: #f7eedc;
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

            /* هدر متعادل و خلوت */
            .tltb-topbar {
                background: var(--m-surface);
                border-bottom: 1px solid var(--m-border);
                padding: calc(8px + env(safe-area-inset-top, 0px)) 12px 6px 12px;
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
                font-size: 16px;
                font-weight: 700;
                letter-spacing: -0.01em;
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

            /* سیستم دکمه‌ها (سلسله‌مراتب واضح: Primary > Soft > Ghost) */
            .tltb-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                min-height: 44px;
                padding: 0 14px;
                border-radius: 11px;
                border: 1px solid var(--m-border);
                background: var(--m-inset);
                color: var(--m-text);
                font-size: 13px;
                font-weight: 700;
                cursor: pointer;
                white-space: nowrap;
                touch-action: manipulation;
                transition: transform 150ms var(--m-ease), border-color 150ms var(--m-ease), background-color 150ms var(--m-ease);
            }
            .tltb-btn:active:not(:disabled) { transform: scale(0.97); }
            .tltb-btn:disabled { opacity: 0.42; cursor: not-allowed; }
            .tltb-btn.is-primary {
                background: var(--m-accent-solid);
                border-color: var(--m-accent-solid);
                color: #ffffff;
            }
            .tltb-btn.is-active {
                background: var(--m-accent-soft);
                border-color: var(--m-accent);
                color: var(--m-accent);
            }
            .tltb-btn.is-ghost {
                background: transparent;
                border-color: var(--m-border);
                color: var(--m-muted);
            }
            .tltb-btn.is-danger {
                background: var(--m-danger-soft);
                border-color: var(--m-danger);
                color: var(--m-danger);
            }
            .tltb-btn.is-sm {
                min-height: 36px;
                padding: 0 11px;
                font-size: 12px;
                border-radius: 10px;
            }
            .tltb-icon-circle {
                width: 36px;
                height: 36px;
                padding: 0;
                border-radius: 10px;
                border: 1px solid var(--m-border);
                background: var(--m-inset);
                color: var(--m-text);
                font-size: 18px;
                font-weight: 700;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                touch-action: manipulation;
                transition: transform 150ms var(--m-ease);
            }
            .tltb-icon-circle:active { transform: scale(0.95); }

            /* نوار هفته لمسی */
            .tltb-week-bar { display: flex; align-items: center; gap: 2px; }
            .tltb-week-arrow {
                width: 32px;
                height: 44px;
                border-radius: 9px;
                border: none;
                background: transparent;
                color: var(--m-muted);
                font-size: 18px;
                font-weight: 800;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                flex-shrink: 0;
                touch-action: manipulation;
            }
            .tltb-week-arrow:active { background: var(--m-inset); transform: scale(0.95); }
            .tltb-days-grid { flex: 1; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; }
            .tltb-day-pill {
                min-height: 46px;
                padding: 4px 2px;
                border-radius: 11px;
                border: 1px solid transparent;
                background: transparent;
                color: var(--m-text);
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: 2px;
                cursor: pointer;
                touch-action: manipulation;
                transition: transform 150ms var(--m-ease), background-color 150ms var(--m-ease);
            }
            .tltb-day-pill:active { transform: scale(0.95); }
            .tltb-day-pill .d-name { font-size: 10px; font-weight: 700; color: var(--m-muted); line-height: 1.1; }
            .tltb-day-pill .d-num { font-size: 13px; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.2; }
            .tltb-day-pill .d-dot { width: 4px; height: 4px; border-radius: 50%; background: transparent; opacity: 0.85; }
            .tltb-day-pill.has-blocks .d-dot { background: var(--m-accent); }
            .tltb-day-pill.is-today { border-color: var(--m-border-strong); background: var(--m-inset); }
            .tltb-day-pill.selected { background: var(--m-accent-solid); border-color: var(--m-accent-solid); color: #ffffff; }
            .tltb-day-pill.selected .d-name, .tltb-day-pill.selected .d-num { color: #ffffff; }
            .tltb-day-pill.selected.has-blocks .d-dot { background: #ffffff; }

            /* نوار خلاصه روز */
            .tltb-summary-bar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 7px 14px;
                background: var(--m-inset);
                border-bottom: 1px solid var(--m-border);
                font-size: 11.5px;
                color: var(--m-muted);
                flex-shrink: 0;
            }
            .tltb-summary-bar strong { color: var(--m-text); font-weight: 800; }
            .tltb-view-pill {
                border: 1px solid var(--m-border);
                background: var(--m-surface);
                color: var(--m-accent);
                border-radius: 999px;
                padding: 4px 11px;
                font-size: 11px;
                font-weight: 800;
                cursor: pointer;
                white-space: nowrap;
                touch-action: manipulation;
            }

            /* زبان بصری واحد برای وضعیت «الان / بعدی» (هم بالای لیست امروز و هم در بلوک ۱ تب یادآوری) */
            .tltb-nownext-strip {
                background: var(--m-surface);
                border-bottom: 1px solid var(--m-border);
                padding: 8px 14px;
                display: flex;
                flex-direction: column;
                gap: 4px;
                flex-shrink: 0;
            }
            .tltb-nn-row {
                width: 100%;
                min-height: 28px;
                border: none;
                background: transparent;
                padding: 2px 0;
                text-align: right;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                cursor: pointer;
                color: var(--m-text);
                font-size: 12.5px;
                touch-action: manipulation;
            }
            .tltb-nn-row.is-static { cursor: default; }
            .tltb-nn-left {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                min-width: 0;
                flex: 1;
            }
            .tltb-nn-dot {
                width: 8px;
                height: 8px;
                border-radius: 50%;
                background: var(--m-accent);
                flex-shrink: 0;
            }
            .tltb-nn-dot.is-live {
                background: var(--m-now);
                box-shadow: 0 0 0 3px rgba(244, 63, 94, 0.22);
            }
            .tltb-nn-dot.is-ok { background: var(--m-ok); }
            .tltb-nn-dot.is-muted { background: var(--m-muted); }
            .tltb-nn-tag {
                font-size: 11px;
                font-weight: 800;
                color: var(--m-accent);
                white-space: nowrap;
            }
            .tltb-nn-tag.is-live { color: var(--m-now); }
            .tltb-nn-title {
                font-weight: 800;
                color: var(--m-text);
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .tltb-nn-time {
                font-size: 11.5px;
                font-weight: 700;
                color: var(--m-muted);
                white-space: nowrap;
                flex-shrink: 0;
            }

            /* بدنه اسکرول‌پذیر */
            .tltb-scroll-area {
                flex: 1 1 0;
                min-height: 0;
                overflow-y: auto;
                overscroll-behavior: contain;
                -webkit-overflow-scrolling: touch;
                padding: 12px 12px 20px 12px;
            }
            .tltb-container {
                max-width: 720px;
                margin: 0 auto;
                display: flex;
                flex-direction: column;
                gap: 8px;
            }

            /* چیپ فشرده سنگ بزرگ */
            .tltb-domino-strip {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                min-height: 40px;
                padding: 7px 12px;
                border-radius: 11px;
                background: var(--m-accent-soft);
                border: 1px solid var(--m-accent);
                cursor: pointer;
                touch-action: manipulation;
            }
            .tltb-domino-strip:active { transform: scale(0.985); }
            .tltb-domino-label { font-size: 11px; font-weight: 800; color: var(--m-accent); white-space: nowrap; }
            .tltb-domino-title {
                flex: 1; min-width: 0; font-size: 12.5px; font-weight: 800; color: var(--m-text);
                white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
            }

            /* کارت رویداد فشرده و تمام‌رنگی (Google Calendar Mobile) */
            .tltb-block-list { display: flex; flex-direction: column; gap: 6px; }
            
            /* ===== Event cards — Google Schedule style ===== */
            .tltb-block-list {
                display: flex;
                flex-direction: column;
                gap: 6px;
                padding: 4px 0 8px;
            }
            
            /* ===== Google Calendar–style day grid (v45) ===== */
            .tltb-gcal-day {
                position: relative;
                display: grid;
                grid-template-columns: 48px minmax(0, 1fr);
                direction: ltr;
                margin: 2px 0 16px;
                user-select: none;
            }
            .tltb-gcal-axis { position: relative; height: 100%; }
            .tltb-gcal-hour {
                position: absolute;
                right: 4px;
                transform: translateY(-50%);
                font-size: 10px;
                font-weight: 500;
                letter-spacing: 0.01em;
                color: var(--m-muted);
                font-variant-numeric: tabular-nums;
                white-space: nowrap;
                direction: ltr;
                opacity: 0.9;
            }
            .tltb-gcal-hour-spacer { display: none; }
            .tltb-gcal-canvas {
                position: relative;
                height: 100%;
                border-inline-start: 1px solid color-mix(in srgb, var(--m-border) 80%, transparent);
            }
            .tltb-gcal-gridline {
                position: absolute;
                left: 0; right: 0;
                height: 1px;
                background: color-mix(in srgb, var(--m-border) 90%, transparent);
                pointer-events: none;
                z-index: 0;
            }
            .tltb-gcal-gridline.is-half {
                height: 0;
                background: transparent;
                border-top: 1px dashed color-mix(in srgb, var(--m-border) 55%, transparent);
                opacity: 0.7;
            }
            .tltb-gcal-hit {
                position: absolute;
                left: 0; right: 0;
                border: none;
                background: transparent;
                padding: 0;
                margin: 0;
                z-index: 1;
                cursor: pointer;
            }
            .tltb-gcal-hit:active {
                background: color-mix(in srgb, var(--m-accent) 12%, transparent);
            }
            .tltb-gcal-event {
                position: absolute;
                z-index: 3;
                border: none;
                border-radius: 8px;
                padding: 3px 7px 4px;
                text-align: start;
                direction: rtl;
                overflow: hidden;
                cursor: pointer;
                box-sizing: border-box;
                box-shadow: none;
                display: flex;
                flex-direction: column;
                align-items: stretch;
                justify-content: flex-start;
                gap: 0;
                -webkit-tap-highlight-color: transparent;
            }
            .tltb-gcal-event:active {
                filter: brightness(1.06);
            }
            .tltb-gcal-event.is-done {
                opacity: 0.42;
                filter: grayscale(0.25);
            }
            .tltb-gcal-event.is-rock {
                box-shadow: inset 0 0 0 2px rgba(255, 213, 79, 0.55);
            }
            .tltb-gcal-event-title {
                font-size: 12px;
                font-weight: 700;
                line-height: 1.25;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .tltb-gcal-event-time {
                font-size: 10px;
                font-weight: 600;
                opacity: 0.92;
                direction: ltr;
                unicode-bidi: isolate;
                margin-top: 1px;
            }
            .tltb-gcal-event-dur {
                font-size: 10px;
                font-weight: 600;
                opacity: 0.8;
                margin-top: 1px;
            }
            .tltb-gcal-now {
                position: absolute;
                left: 0; right: 0;
                height: 2px;
                background: #f28b82;
                z-index: 6;
                pointer-events: none;
            }
            .tltb-gcal-now-dot {
                position: absolute;
                right: -5px;
                top: -5px;
                width: 12px;
                height: 12px;
                border-radius: 50%;
                background: #f28b82;
                display: block;
            }
            body.tilo-theme-night .tltb-gcal-canvas {
                border-inline-start-color: rgba(255,255,255,0.08);
            }
            body.tilo-theme-night .tltb-gcal-gridline {
                background: rgba(255,255,255,0.07);
            }
            body.tilo-theme-night .tltb-gcal-gridline.is-half {
                border-top-color: rgba(255,255,255,0.05);
            }
            body.tilo-theme-day .tltb-gcal-event {
                box-shadow: 0 1px 2px rgba(0,0,0,0.08);
            }

            @media (prefers-reduced-motion: reduce)
.tltb-ev {
                display: grid;
                grid-template-columns: 40px minmax(0, 1fr) 44px;
                align-items: center;
                gap: 8px;
                min-height: 56px;
                padding: 10px 10px 10px 6px;
                border-radius: 12px;
                background: var(--ev-bg, var(--m-inset));
                color: var(--ev-fg, var(--m-text));
                border: none;
                border-right: 4px solid var(--ev-accent, var(--m-accent));
                box-shadow: none;
                cursor: pointer;
                touch-action: manipulation;
                transition: transform 120ms var(--m-ease), opacity 150ms ease;
            }
            .tltb-ev:active { transform: scale(0.985); }
            .tltb-ev.is-done {
                opacity: 0.48;
            }
            .tltb-ev.is-done .tltb-ev-title {
                text-decoration: line-through;
                text-decoration-thickness: 1px;
            }
            .tltb-ev.is-domino {
                box-shadow: inset 0 0 0 1px rgba(255, 200, 80, 0.35);
            }
            .tltb-ev-check {
                width: 40px;
                height: 40px;
                border: none;
                background: transparent;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 0;
                cursor: pointer;
            }
            .tltb-ev-check-inner {
                width: 22px;
                height: 22px;
                border-radius: 50%;
                border: 2px solid var(--ev-accent, var(--m-accent));
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 12px;
                font-weight: 800;
                color: #fff;
                background: transparent;
            }
            .tltb-ev-check-inner.on {
                background: var(--ev-accent, var(--m-accent));
                border-color: var(--ev-accent, var(--m-accent));
            }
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
                margin-top: 3px;
                font-size: 11px;
                opacity: 0.78;
            }
            .tltb-ev-time {
                font-weight: 700;
                font-variant-numeric: tabular-nums;
                direction: ltr;
                unicode-bidi: isolate;
            }
            .tltb-ev-dur {
                font-weight: 600;
                opacity: 0.85;
            }
            .tltb-ev-rock {
                font-size: 10px;
                font-weight: 800;
                padding: 1px 6px;
                border-radius: 999px;
                background: rgba(255, 196, 80, 0.2);
                color: #e8c56a;
            }
            .tltb-ev-side {
                font-size: 11px;
                font-weight: 700;
                opacity: 0.55;
                text-align: center;
                direction: ltr;
                font-variant-numeric: tabular-nums;
            }
            .tltb-now-line {
                display: flex;
                align-items: center;
                gap: 8px;
                margin: 4px 0;
                padding: 0 4px;
                font-size: 11px;
                font-weight: 800;
                color: #f43f5e;
            }
            .tltb-now-line::after {
                content: '';
                flex: 1;
                height: 2px;
                background: #f43f5e;
                border-radius: 2px;
                opacity: 0.85;
            }
            .tltb-now-dot {
                width: 8px;
                height: 8px;
                border-radius: 50%;
                background: #f43f5e;
                box-shadow: 0 0 0 3px rgba(244, 63, 94, 0.25);
            }
            .tltb-summary-bar {
                font-size: 12px !important;
                padding: 6px 12px !important;
            }
            .tltb-add-cta {
                border-radius: 28px !important;
                font-weight: 700 !important;
                letter-spacing: 0 !important;
            }

            @media (prefers-reduced-motion: reduce)
.tltb-block-card {
                display: flex;
                align-items: center;
                border-radius: 10px;
                border: none;
                border-right: 4px solid transparent;
                overflow: hidden;
                cursor: pointer;
                touch-action: manipulation;
                min-height: 50px;
                box-shadow: 0 1px 2px rgba(0,0,0,0.05);
                transition: transform 140ms var(--m-ease), opacity 160ms var(--m-ease);
            }
            .tltb-block-card:active { transform: scale(0.985); }
            .tltb-block-card.is-done { opacity: 0.52; }
            .tltb-block-card.is-done .tltb-blk-title { text-decoration: line-through; }

            .tltb-check-hit {
                width: 44px;
                min-height: 48px;
                flex-shrink: 0;
                border: none;
                background: transparent;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                padding: 0;
                touch-action: manipulation;
            }
            .tltb-check-box {
                width: 20px;
                height: 20px;
                border-radius: 6px;
                border: 2px solid currentColor;
                opacity: 0.75;
                color: transparent;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 11.5px;
                font-weight: 900;
                transition: background-color 140ms, border-color 140ms, opacity 140ms;
            }
            .tltb-check-box.checked { opacity: 1; color: #ffffff; }

            .tltb-blk-body {
                flex: 1;
                min-width: 0;
                padding: 7px 2px 7px 10px;
                display: flex;
                flex-direction: column;
                gap: 2px;
            }
            .tltb-blk-top {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
            }
            .tltb-blk-time {
                font-size: 11px;
                font-weight: 800;
                font-variant-numeric: tabular-nums;
                direction: ltr;
                unicode-bidi: isolate;
            }
            .tltb-blk-badges {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                flex-shrink: 0;
            }
            .tltb-dur-chip {
                font-size: 10px;
                font-weight: 800;
                padding: 1px 6px;
                border-radius: 6px;
            }
            .tltb-blk-title {
                margin: 0;
                font-size: 13.5px;
                font-weight: 800;
                line-height: 1.3;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }

            /* خط قرمز «الان» */
            .tltb-now-line {
                display: flex;
                align-items: center;
                gap: 7px;
                color: var(--m-now);
                font-size: 10.5px;
                font-weight: 900;
                margin: 2px 0;
            }
            .tltb-now-line::before {
                content: '';
                width: 8px;
                height: 8px;
                border-radius: 50%;
                background: var(--m-now);
                flex-shrink: 0;
            }
            .tltb-now-line::after {
                content: '';
                flex: 1;
                height: 2px;
                background: var(--m-now);
                opacity: 0.78;
                border-radius: 2px;
            }

            /* محور ساعتی */
            .tltb-timeline { display: flex; flex-direction: column; gap: 5px; }
            .tltb-tl-row { display: grid; grid-template-columns: 44px 1fr; gap: 8px; align-items: stretch; }
            .tltb-tl-axis { display: flex; flex-direction: column; align-items: flex-end; padding-top: 7px; }
            .tltb-tl-hour { font-size: 10.5px; font-weight: 800; color: var(--m-muted); font-variant-numeric: tabular-nums; direction: ltr; }
            .tltb-tl-rail { flex: 1; width: 2px; background: var(--m-border); margin: 4px 12px 0 0; border-radius: 2px; }
            .tltb-tl-host { position: relative; min-width: 0; }
            .tltb-free-slot {
                width: 100%; min-height: 36px; display: flex; align-items: center; justify-content: space-between;
                font-size: 11px; font-weight: 700; color: var(--m-muted); padding: 6px 10px;
                border-radius: 10px; background: transparent; border: 1px dashed var(--m-border); cursor: pointer;
            }
            .tltb-now-overlay {
                position: absolute; left: 0; right: 0; transform: translateY(-50%);
                z-index: 5; pointer-events: none; display: flex; align-items: center;
            }
            .tltb-now-overlay-bar { flex: 1; height: 2px; background: var(--m-now); }
            .tltb-now-overlay-pill {
                background: var(--m-now); color: #ffffff; font-size: 9.5px; font-weight: 800;
                padding: 1px 7px; border-radius: 999px; margin-right: 4px;
            }

            .tltb-week-card {
                width: 100%; text-align: right; background: var(--m-surface); border: 1px solid var(--m-border);
                border-radius: 12px; padding: 11px 13px; cursor: pointer; display: flex; flex-direction: column; gap: 4px;
            }
            .tltb-week-card:active { transform: scale(0.985); }
            .tltb-empty {
                text-align: center; padding: 28px 16px; border: 1px dashed var(--m-border);
                border-radius: 14px; background: var(--m-surface);
            }

            /* نوار پایین با CTA واحد */
            .tltb-bottom-dock {
                background: var(--m-surface);
                border-top: 1px solid var(--m-border);
                padding: 10px 14px calc(10px + env(safe-area-inset-bottom, 0px)) 14px;
                display: flex;
                justify-content: center;
                flex-shrink: 0;
            }
            .tltb-add-cta {
                width: 100%; max-width: 520px; min-height: 48px; background: var(--m-accent-solid);
                color: #ffffff; border: none; border-radius: 24px; padding: 10px 18px;
                font-size: 14px; font-weight: 700; cursor: pointer; display: inline-flex;
                align-items: center; justify-content: center; gap: 7px; touch-action: manipulation;
                box-shadow: 0 2px 10px rgba(0,0,0,0.16);
                transition: transform 140ms var(--m-ease);
            }
            .tltb-add-cta:active { transform: scale(0.97); }
            .tltb-add-cta:disabled { opacity: 0.55; }

            /* ==================== Bottom Sheets (افزودن/ویرایش و ابزارها) ==================== */
            .tltb-sheet-backdrop {
                position: fixed; inset: 0; z-index: 2147483100; background: rgba(6, 12, 9, 0.68);
                display: flex; align-items: flex-end; justify-content: center;
                animation: tltbFadeIn 150ms var(--m-ease) both;
            }
            @media (min-width: 640px) { .tltb-sheet-backdrop { align-items: center; padding: 16px; } }
            .tltb-sheet {
                background: var(--m-surface); border: 1px solid var(--m-border);
                border-radius: 20px 20px 0 0; width: 100%; max-width: 500px; max-height: 92dvh;
                display: flex; flex-direction: column; overflow: hidden;
                animation: tltbSheetUp 230ms var(--m-ease) both;
            }
            @media (min-width: 640px) { .tltb-sheet { border-radius: 18px; } }
            .tltb-sheet-handle { width: 36px; height: 4px; border-radius: 99px; background: var(--m-border-strong); margin: 8px auto 0 auto; flex-shrink: 0; }
            .tltb-sheet-head {
                display: flex; align-items: center; justify-content: space-between;
                padding: 10px 16px; border-bottom: 1px solid var(--m-border); flex-shrink: 0;
            }
            .tltb-sheet-body {
                flex: 1 1 auto; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
                padding: 14px 16px 18px 16px; display: flex; flex-direction: column; gap: 12px;
            }
            .tltb-sheet-foot {
                padding: 10px 16px calc(10px + env(safe-area-inset-bottom, 0px)) 16px;
                border-top: 1px solid var(--m-border); background: var(--m-surface); flex-shrink: 0;
            }

            /* سلسله‌مراتب یکسان کارت‌های داخل کشوی ابزار و داشبورد یادآوری */
            .tltb-section-kicker {
                font-size: 11px;
                font-weight: 800;
                color: var(--m-muted);
                margin: 0 0 6px 0;
                display: block;
            }
            .tltb-panel-card {
                background: var(--m-inset);
                border: 1px solid var(--m-border);
                border-radius: 12px;
                padding: 12px;
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
            .tltb-panel-card.is-hero {
                background: var(--m-accent-soft);
                border-color: var(--m-accent);
            }

            /* تب یادآوری: بلوک اعلان بعدی، بج مجوز معنایی، Segmented Control و راهنمای جمع‌شده */
            .tltb-next-alert-line {
                display: flex;
                align-items: center;
                gap: 8px;
                font-size: 13px;
                font-weight: 800;
                color: var(--m-text);
                line-height: 1.5;
            }
            .tltb-next-alert-line.is-off {
                color: var(--m-muted);
                font-weight: 700;
            }
            .tltb-next-alert-line.is-error {
                color: var(--m-danger);
            }

            .tltb-switch-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
            }
            .tltb-switch-btn {
                width: 52px;
                height: 30px;
                border-radius: 999px;
                border: 1.5px solid var(--m-border-strong);
                background: var(--m-surface);
                position: relative;
                cursor: pointer;
                padding: 0;
                flex-shrink: 0;
                touch-action: manipulation;
                transition: background-color 180ms var(--m-ease), border-color 180ms;
            }
            .tltb-switch-btn::after {
                content: '';
                position: absolute;
                top: 3px;
                right: 3px;
                width: 21px;
                height: 21px;
                border-radius: 50%;
                background: var(--m-muted);
                transition: transform 180ms var(--m-ease), background-color 180ms;
            }
            .tltb-switch-btn.is-on {
                background: var(--m-accent-solid);
                border-color: var(--m-accent-solid);
            }
            .tltb-switch-btn.is-on::after {
                transform: translateX(-22px);
                background: #ffffff;
            }

            .tltb-perm-pill {
                display: flex;
                align-items: center;
                gap: 7px;
                padding: 7px 10px;
                border-radius: 9px;
                font-size: 11.5px;
                font-weight: 700;
                line-height: 1.45;
                background: var(--m-surface);
                color: var(--m-muted);
                border: 1px solid var(--m-border);
            }
            .tltb-perm-pill.is-ok {
                background: var(--m-ok-soft);
                color: var(--m-ok);
                border-color: rgba(16, 185, 129, 0.35);
            }
            .tltb-perm-pill.is-err {
                background: var(--m-danger-soft);
                color: var(--m-danger);
                border-color: rgba(248, 152, 142, 0.4);
            }

            /* Segmented Control برای ۵ / ۱۰ / ۱۵ دقیقه و سوییچ نماها */
            .tltb-seg-control {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 4px;
                padding: 4px;
                border-radius: 11px;
                background: var(--m-surface);
                border: 1px solid var(--m-border);
            }
            .tltb-seg-control.cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .tltb-seg-item {
                min-height: 36px;
                border: 1px solid transparent;
                border-radius: 8px;
                background: transparent;
                color: var(--m-muted);
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
                touch-action: manipulation;
                transition: background-color 150ms var(--m-ease), color 150ms, border-color 150ms;
            }
            .tltb-seg-item.active {
                background: var(--m-accent-solid);
                color: #ffffff;
                font-weight: 800;
            }

            /* راهنمای جمع‌شده (Details) */
            .tltb-guide-details {
                border-radius: 11px;
                background: var(--m-inset);
                border: 1px solid var(--m-border);
                overflow: hidden;
            }
            .tltb-guide-details summary {
                list-style: none;
                padding: 10px 12px;
                font-size: 12px;
                font-weight: 700;
                color: var(--m-muted);
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: space-between;
                user-select: none;
            }
            .tltb-guide-details summary::-webkit-details-marker { display: none; }
            .tltb-guide-details[open] summary {
                color: var(--m-text);
                border-bottom: 1px solid var(--m-border);
            }
            .tltb-guide-list {
                margin: 0;
                padding: 10px 26px 12px 12px;
                font-size: 11.5px;
                color: var(--m-muted);
                line-height: 1.7;
                display: flex;
                flex-direction: column;
                gap: 4px;
            }

            /* فرم‌ها و انتخابگر رنگ */
            .tltb-label { display: block; font-size: 11.5px; font-weight: 700; color: var(--m-muted); margin-bottom: 6px; }
            .tltb-input, .tltb-select, .tltb-textarea {
                width: 100%; min-height: 44px; background: var(--m-inset); color: var(--m-text);
                border: 1px solid var(--m-border-strong); border-radius: 11px; padding: 9px 12px;
                font-size: 16px; outline: none;
            }
            .tltb-textarea { min-height: 76px; line-height: 1.7; resize: vertical; }
            .tltb-input:focus, .tltb-select:focus, .tltb-textarea:focus { border-color: var(--m-accent); }

            .tltb-color-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
            .tltb-color-dot {
                width: 28px; height: 28px; border-radius: 50%; border: 2px solid transparent;
                cursor: pointer; padding: 0; position: relative; touch-action: manipulation;
                transition: transform 140ms var(--m-ease);
            }
            .tltb-color-dot:active { transform: scale(0.92); }
            .tltb-color-dot.active {
                border-color: var(--m-text);
                transform: scale(1.1);
                box-shadow: 0 0 0 2px var(--m-inset), 0 0 0 4px var(--m-accent);
            }
            .tltb-color-dot.is-custom::after {
                content: ''; position: absolute; bottom: -2px; left: -2px; width: 8px; height: 8px;
                border-radius: 50%; background: var(--m-surface); border: 1.5px solid var(--m-text);
            }
            .tltb-color-divider { width: 1px; height: 20px; background: var(--m-border-strong); margin: 0 2px; }
            .tltb-color-custom {
                display: inline-flex; align-items: center; gap: 6px; background: var(--m-surface);
                border: 1px solid var(--m-border-strong); border-radius: 999px; padding: 3px 10px 3px 4px; cursor: pointer;
            }
            .tltb-color-native { width: 22px; height: 22px; border: none; background: transparent; cursor: pointer; padding: 0; }

            .tltb-cat-pills { display: flex; flex-wrap: wrap; gap: 6px; }
            .tltb-cat-pill {
                min-height: 36px; padding: 5px 10px; border-radius: 10px; border: 1px solid var(--m-border);
                background: var(--m-inset); color: var(--m-text); font-size: 12px; font-weight: 700; cursor: pointer;
            }
            .tltb-cat-pill.active { color: #07150e; border-color: transparent; font-weight: 800; }

            /* چرخ ساعت ۲۴ ساعته */
            .tltb-time-summary {
                display: flex; align-items: center; justify-content: space-between;
                padding: 7px 10px; background: var(--m-surface); border: 1px solid var(--m-border); border-radius: 10px;
            }
            .tltb-time-range-big { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 15px; font-weight: 800; color: var(--m-accent); direction: ltr; }
            .tltb-wheel-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
            .tltb-wheel-card { background: var(--m-surface); border: 1px solid var(--m-border); border-radius: 11px; padding: 6px; }
            .tltb-wheel-title { font-size: 10.5px; font-weight: 700; color: var(--m-muted); text-align: center; margin-bottom: 4px; }
            .tltb-wheel-pair { position: relative; display: grid; grid-template-columns: 1fr 12px 1fr; align-items: center; height: 114px; direction: ltr; overflow: hidden; }
            .tltb-wheel-highlight {
                position: absolute; left: 3px; right: 3px; top: 38px; height: 38px; border-radius: 8px;
                background: var(--m-accent-soft); border-top: 1px solid var(--m-border); border-bottom: 1px solid var(--m-border); pointer-events: none;
            }
            .tltb-wheel-colon { text-align: center; font-family: ui-monospace, monospace; font-size: 15px; font-weight: 900; color: var(--m-accent); pointer-events: none; z-index: 2; }
            .tltb-wheel-col { height: 114px; overflow-y: auto; scroll-snap-type: y mandatory; scrollbar-width: none; padding: 38px 0; position: relative; z-index: 2; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; }
            .tltb-wheel-col::-webkit-scrollbar { display: none; }
            .tltb-wheel-item { height: 38px; display: flex; align-items: center; justify-content: center; scroll-snap-align: center; font-family: ui-monospace, monospace; font-size: 14px; font-weight: 700; color: var(--m-muted); opacity: 0.45; cursor: pointer; user-select: none; }
            .tltb-wheel-item.active { color: var(--m-accent); opacity: 1; font-size: 16px; font-weight: 900; }
            .tltb-chips-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }

            /* تب‌های کشوی ابزار */
            .tltb-tools-nav {
                display: flex;
                gap: 6px;
                overflow-x: auto;
                padding: 2px 0 4px 0;
                scrollbar-width: none;
                -webkit-overflow-scrolling: touch;
            }
            .tltb-tools-nav::-webkit-scrollbar { display: none; }
            .tltb-tool-tab {
                min-height: 36px;
                padding: 0 11px;
                border-radius: 10px;
                border: 1px solid var(--m-border);
                background: var(--m-inset);
                color: var(--m-muted);
                font-size: 12px;
                font-weight: 700;
                white-space: nowrap;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 5px;
                flex-shrink: 0;
                touch-action: manipulation;
                transition: background-color 150ms var(--m-ease), color 150ms, border-color 150ms;
            }
            .tltb-tool-tab span[aria-hidden="true"]:empty { display: none; }
            .tltb-tool-tab.active {
                background: var(--m-accent-solid);
                border-color: var(--m-accent-solid);
                color: #ffffff;
            }

            /* پیش‌نمایش پیست و انرژی */
            .tltb-preview-box { background: var(--m-inset); border: 1px solid var(--m-border); border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
            .tltb-preview-item { display: flex; align-items: flex-start; gap: 8px; font-size: 12px; padding: 8px 9px; border-radius: 9px; border: 1px solid var(--m-border); border-right-width: 3.5px; cursor: pointer; }
            .tltb-preview-item.is-warn { border-color: var(--m-danger) !important; background: var(--m-danger-soft) !important; }
            .tltb-preview-item.is-unchecked { opacity: 0.45; }

            .tltb-energy-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
            .tltb-gauge-box { position: relative; width: 210px; height: 116px; display: flex; align-items: flex-end; justify-content: center; }
            .tltb-gauge-center { position: absolute; bottom: 8px; left: 0; right: 0; text-align: center; pointer-events: none; }
            .tltb-gauge-total { font-size: 18px; font-weight: 900; color: var(--m-accent); line-height: 1.1; }
            .tltb-gauge-sub { font-size: 10.5px; color: var(--m-muted); margin-top: 2px; }
            .tltb-energy-status { width: 100%; text-align: center; font-size: 12px; font-weight: 700; padding: 8px 10px; border-radius: 10px; background: var(--m-surface); border: 1px solid var(--m-border); }
            .tltb-energy-legend { width: 100%; display: flex; flex-direction: column; gap: 7px; }
            .tltb-energy-row { display: flex; flex-direction: column; gap: 3px; font-size: 11.5px; }
            .tltb-energy-row-head { display: flex; align-items: center; justify-content: space-between; }

            /* توست */
            html body > #tltb-toast {
                position: fixed !important;
                top: calc(14px + env(safe-area-inset-top, 0px));
                left: 50%;
                transform: translateX(-50%);
                z-index: 2147483600 !important;
                background: #14261f;
                color: #8ec9ad;
                border: 1px solid #2d5a47;
                padding: 8px 16px;
                border-radius: 999px;
                font-family: Vazirmatn, Tahoma, sans-serif;
                font-size: 12px;
                font-weight: 800;
                box-shadow: 0 8px 22px rgba(0, 0, 0, 0.35);
                pointer-events: none;
                max-width: 92vw;
                text-align: center;
                display: block !important;
            }

            
            /* Google-like dense list spacing */
            .tltb-block-list { gap: 5px !important; }
            .tltb-scroll-area { padding: 8px 12px 20px 12px !important; }
            .tltb-nownext-bar {
                padding: 8px 12px !important;
                background: var(--m-surface) !important;
            }
            .tltb-summary-bar { padding: 5px 12px !important; }
            .tltb-blk-time { font-size: 11px !important; font-weight: 700 !important; opacity: 0.85; }
            .tltb-notif-card {
                gap: 12px !important;
                padding: 14px !important;
                border-radius: 16px !important;
            }
            .tltb-sheet {
                border-radius: 20px 20px 0 0 !important;
            }
            .tltb-btn.is-primary {
                font-weight: 700 !important;
            }
            /* remove artificial glow/noise */
            .tltb-block-card.is-done { opacity: 0.5 !important; }
            .tltb-day-pill.selected {
                box-shadow: none !important;
            }

            
            /* وقتی شیت ابزار/ویرایش باز است هدر اصلی پنهان شود تا باگ هم‌پوشانی نماند */
            #tltb-overlay.is-sheet-open .tltb-topbar,
            #tltb-overlay.is-sheet-open .tltb-bottom-dock,
            #tltb-overlay.is-sheet-open .tltb-summary-bar,
            #tltb-overlay.is-sheet-open .tltb-nownext-bar {
                visibility: hidden !important;
                pointer-events: none !important;
            }
            #tltb-tools-backdrop,
            #tltb-sheet-backdrop {
                z-index: 2147483200 !important;
                background: rgba(4, 10, 8, 0.78) !important;
            }
            #tltb-tools-backdrop .tltb-sheet {
                max-height: 94dvh !important;
                min-height: 58dvh;
                border-radius: 18px 18px 0 0 !important;
                border: none !important;
                box-shadow: 0 -8px 32px rgba(0,0,0,0.35);
            }
            #tltb-tools-backdrop .tltb-sheet-head {
                position: sticky;
                top: 0;
                z-index: 3;
                background: var(--m-surface);
            }
            #tltb-tools-backdrop .tltb-sheet-body {
                padding-top: 10px !important;
                gap: 10px !important;
            }
            .tltb-tools-nav {
                display: flex !important;
                flex-wrap: nowrap !important;
                gap: 6px !important;
                overflow-x: auto !important;
                padding: 4px 0 8px 0 !important;
                margin: 0 !important;
                min-height: 42px !important;
                -webkit-overflow-scrolling: touch;
                scrollbar-width: none;
            }
            .tltb-tools-nav::-webkit-scrollbar { display: none; }
            .tltb-tool-tab {
                flex: 0 0 auto !important;
                min-height: 38px !important;
                padding: 0 12px !important;
                border-radius: 999px !important;
                border: 1px solid var(--m-border) !important;
                background: var(--m-inset) !important;
                color: var(--m-muted) !important;
                font-size: 12px !important;
                font-weight: 700 !important;
                white-space: nowrap !important;
            }
            .tltb-tool-tab.active {
                background: var(--m-accent-solid) !important;
                border-color: var(--m-accent-solid) !important;
                color: #fff !important;
            }
            .tltb-seg-control {
                background: var(--m-inset) !important;
                border-radius: 12px !important;
                padding: 3px !important;
                gap: 3px !important;
            }
            .tltb-seg-item {
                min-height: 34px !important;
                font-size: 12px !important;
                font-weight: 700 !important;
                border-radius: 9px !important;
                color: var(--m-muted) !important;
            }
            .tltb-seg-item.active {
                background: var(--m-surface) !important;
                color: var(--m-text) !important;
                box-shadow: 0 1px 3px rgba(0,0,0,0.12);
            }
            .tltb-status-card {
                background: var(--m-inset);
                border: 1px solid var(--m-border);
                border-radius: 14px;
                padding: 12px;
                display: flex;
                flex-direction: column;
                gap: 8px;
            }
            .tltb-status-card .row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                font-size: 12.5px;
            }
            .tltb-status-card .lbl { color: var(--m-muted); font-weight: 700; font-size: 11px; }
            .tltb-status-card .val { font-weight: 700; color: var(--m-text); text-align: left; direction: rtl; flex: 1; }
            .tltb-status-card .time { font-variant-numeric: tabular-nums; direction: ltr; color: var(--m-muted); font-weight: 700; font-size: 12px; white-space: nowrap; }
            .tltb-dot-live { width: 8px; height: 8px; border-radius: 50%; background: #f43f5e; display: inline-block; box-shadow: 0 0 0 3px rgba(244,63,94,0.2); }
            .tltb-dot-next { width: 8px; height: 8px; border-radius: 50%; background: var(--m-accent); display: inline-block; }
            .tltb-switch-btn {
                width: 52px !important;
                height: 30px !important;
            }
            .tltb-switch-btn.is-on { background: #1b7f4a !important; border-color: #1b7f4a !important; }
            .tltb-perm-pill {
                display: block;
                text-align: center;
                padding: 8px 10px;
                border-radius: 10px;
                font-size: 11.5px;
                font-weight: 700;
            }
            .tltb-perm-pill.is-ok { background: rgba(27,127,74,0.18); color: #8fd4ad; }
            .tltb-perm-pill.is-err { background: rgba(244,63,94,0.12); color: #ffb4aa; }
            .tltb-perm-pill.is-wait { background: var(--m-inset); color: var(--m-muted); border: 1px solid var(--m-border); }

            @media (prefers-reduced-motion: reduce)
@media (prefers-reduced-motion: reduce) {
                #tltb-overlay, #tltb-overlay *, #tltb-launcher-btn {
                    animation: none !important;
                    transition-duration: 0.01ms !important;
                }
            }
        `;
        document.head.appendChild(style);
    }
    /* ==================== رندر Toast، هدر، خلاصه و نوار واحد «الان / بعدی» ==================== */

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
                        <button type="button" class="tltb-btn is-sm" data-open-tools="${escapeHtml(uiState.activeTool || 'paste')}" aria-label="ابزارها">⋯</button>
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

        const viewLabel = uiState.viewMode === 'week'
            ? 'نمای روز'
            : (uiState.daySubView === 'list' ? 'روز' : 'دستورکار');

        return `
            <div class="tltb-summary-bar">
                <div style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                    <strong><span class="tltb-num">${doneCount}</span> از <span class="tltb-num">${dayBlocks.length}</span> انجام شد</strong>
                    ${totalMins > 0 ? ` · ${formatDurationFa(totalMins)}` : ''}
                </div>
                <button type="button" class="tltb-view-pill" data-quick-toggle-view="1">${viewLabel}</button>
            </div>
        `;
    }

    /**
     * ردیف‌های مشترک «الان / بعدی» — با زبان بصری یکسان در بالای لیست امروز و بلوک ۱ تب یادآوری
     */
    function renderNowNextRowsHtml(info, interactive = true) {
        if (info.isEmpty) {
            return `
                <div class="tltb-nn-row is-static">
                    <span class="tltb-nn-left">
                        <span class="tltb-nn-dot is-muted"></span>
                        <span class="tltb-nn-title" style="color:var(--m-muted); font-weight:700;">برای امروز هنوز بلوکی ثبت نشده است</span>
                    </span>
                </div>
            `;
        }

        if (info.allDone) {
            return `
                <div class="tltb-nn-row is-static">
                    <span class="tltb-nn-left">
                        <span class="tltb-nn-dot is-ok"></span>
                        <span class="tltb-nn-title">همه کارهای امروز انجام شد ✓</span>
                    </span>
                </div>
            `;
        }

        if (info.dayEnded) {
            return `
                <div class="tltb-nn-row is-static">
                    <span class="tltb-nn-left">
                        <span class="tltb-nn-dot is-ok"></span>
                        <span class="tltb-nn-title">برنامه زمان‌بندی امروز به پایان رسید</span>
                    </span>
                    <span class="tltb-nn-time tltb-num">${minutesToHHMM(info.nowMins)}</span>
                </div>
            `;
        }

        const rowTag = interactive ? 'button' : 'div';
        const rowAttrs = id => interactive ? `type="button" data-edit-block="${id}"` : '';
        const staticCls = interactive ? '' : ' is-static';

        let html = '';
        if (info.current) {
            html += `
                <${rowTag} ${rowAttrs(info.current.id)} class="tltb-nn-row${staticCls}">
                    <span class="tltb-nn-left">
                        <span class="tltb-nn-dot is-live"></span>
                        <span class="tltb-nn-tag is-live">الان:</span>
                        <span class="tltb-nn-title">${escapeHtml(info.current.title)}</span>
                    </span>
                    <span class="tltb-nn-time">تا <span class="tltb-num">${minutesToHHMM(info.current.end)}</span></span>
                </${rowTag}>
            `;
        }
        if (info.next) {
            html += `
                <${rowTag} ${rowAttrs(info.next.id)} class="tltb-nn-row${staticCls}">
                    <span class="tltb-nn-left">
                        <span class="tltb-nn-dot"></span>
                        <span class="tltb-nn-tag">بعدی:</span>
                        <span class="tltb-nn-title">${escapeHtml(info.next.title)}</span>
                    </span>
                    <span class="tltb-nn-time">از <span class="tltb-num">${minutesToHHMM(info.next.start)}</span></span>
                </${rowTag}>
            `;
        }
        return html;
    }

    function renderNowNextBar() {
        if (uiState.viewMode !== 'day' || uiState.selectedDate !== getTehranTodayISO()) return '';
        const info = getNowNextInfo();
        if (info.isEmpty) return '';
        return `<div class="tltb-nownext-strip">${renderNowNextRowsHtml(info, true)}</div>`;
    }

    function renderDominoChip(dayBlocks) {
        const domino = dayBlocks.find(b => b.domino);
        if (!domino) return '';
        return `
            <button type="button" class="tltb-domino-strip" data-edit-block="${domino.id}">
                <span class="tltb-domino-label">⭐ سنگ بزرگ:</span>
                <span class="tltb-domino-title" style="${domino.done ? 'text-decoration:line-through; opacity:0.65;' : ''}">${escapeHtml(domino.title)}</span>
                <span style="font-size:11px; color:var(--m-accent); font-weight:800;">${domino.done ? 'تکمیل ✓' : 'ویرایش'}</span>
            </button>
        `;
    }

    /* ==================== کارت فشرده و تمام‌رنگی (Google Calendar Mobile) ==================== */

    function renderBlockCard(b) {
        const cat = CATEGORIES[b.category] || CATEGORIES.deep;
        const hasTime = b.start !== null && b.end !== null && b.end > b.start;
        const startLbl = hasTime ? minutesToHHMM(b.start) : '—';
        const endLbl = hasTime ? minutesToHHMM(b.end) : '';
        const durMin = hasTime ? (b.end - b.start) : 0;
        const pal = getEventCardColors(b.color);
        const icon = cat.icon || '';

        return `
            <article class="tltb-ev ${b.done ? 'is-done' : ''} ${b.isDomino ? 'is-domino' : ''}"
                 data-edit-block="${b.id}"
                 style="--ev-bg:${pal.bg}; --ev-fg:${pal.text}; --ev-accent:${pal.stripe};">
                <button type="button" class="tltb-ev-check" data-toggle-done="${b.id}" aria-label="انجام شد">
                    <span class="tltb-ev-check-inner ${b.done ? 'on' : ''}">${b.done ? '✓' : ''}</span>
                </button>
                <div class="tltb-ev-main">
                    <div class="tltb-ev-title">${escapeHtml(b.title || 'بدون عنوان')}</div>
                    <div class="tltb-ev-meta">
                        ${hasTime ? `<span class="tltb-ev-time tltb-num">${startLbl} – ${endLbl}</span>` : '<span class="tltb-ev-time">بدون ساعت</span>'}
                        ${durMin ? `<span class="tltb-ev-dur">${durMin}د</span>` : ''}
                        ${b.isDomino ? '<span class="tltb-ev-rock">سنگ بزرگ</span>' : ''}
                    </div>
                </div>
                <div class="tltb-ev-side tltb-num">${startLbl}</div>
            </article>
        `;
    }


    function renderNowOverlayHtml(percent, nowMins) {
        const clampedPct = Math.max(12, Math.min(88, Math.round(percent)));
        return `
            <div class="tltb-now-overlay" style="top:${clampedPct}%;">
                <div class="tltb-now-overlay-bar"></div>
                <span class="tltb-now-overlay-pill tltb-num">الان ${minutesToHHMM(nowMins)}</span>
            </div>
        `;
    }

    function renderEmptyDayState() {
        const info = getPersianDateInfo(uiState.selectedDate);
        return `
            <div class="tltb-empty">
                <div style="font-size:14px; font-weight:800; color:var(--m-text); margin-bottom:4px;">
                    برنامه ${info.weekday} (${info.shortDate}) خالی است
                </div>
                <p style="margin:0 0 14px 0; font-size:12px; color:var(--m-muted);">
                    بلوک جدید بساز یا متن برنامه را یک‌جا پیست کن.
                </p>
                <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap;">
                    <button type="button" class="tltb-btn is-sm is-primary" data-open-add="1">+ افزودن بلوک</button>
                    <button type="button" class="tltb-btn is-sm is-ghost" data-open-tools="paste">📋 پیست متن</button>
                </div>
            </div>
        `;
    }

    function renderDayListWithNowLine(dayBlocks) {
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
            if (timed.length) html += `<div class="tltb-section-kicker" style="margin:8px 2px 2px 0;">بدون ساعت مشخص</div>`;
            html += untimed.map(renderBlockCard).join('');
        }

        html += '</div>';
        return html;
    }

    function computeOverlapLayout(timed) {
        /* مثل گوگل: رویدادهای هم‌زمان در ستون‌های کنار هم */
        const items = timed.map((b, idx) => ({
            b,
            idx,
            start: b.start,
            end: b.end,
            col: 0,
            cols: 1
        }));
        items.sort((a, c) => a.start - c.start || a.end - c.end);

        const active = [];
        items.forEach(item => {
            for (let i = active.length - 1; i >= 0; i--) {
                if (active[i].end <= item.start) active.splice(i, 1);
            }
            const used = new Set(active.map(x => x.col));
            let col = 0;
            while (used.has(col)) col++;
            item.col = col;
            active.push(item);
            const groupCols = Math.max(1, active.length, ...active.map(x => x.col + 1));
            active.forEach(x => { x.cols = Math.max(x.cols || 1, groupCols); });
            item.cols = groupCols;
        });

        // pass 2: expand cols across overlapping cluster
        items.forEach(item => {
            const cluster = items.filter(o => o.start < item.end && o.end > item.start);
            const maxCol = Math.max(...cluster.map(o => o.col)) + 1;
            cluster.forEach(o => { o.cols = Math.max(o.cols, maxCol); });
        });
        return items;
    }

    function gcalTextColor(hex) {
        const safe = normalizeHex6(hex || '#39a06a');
        const { r, g, b } = hexToRgb(safe);
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return lum > 0.62 ? '#1a1c1e' : '#ffffff';
    }

    function renderHourlyTimeline(dayBlocks) {
        const timed = dayBlocks
            .filter(b => b.start !== null && b.end !== null && b.end > b.start)
            .slice()
            .sort((a, b) => a.start - b.start);
        const untimed = dayBlocks.filter(b => b.start === null || b.end === null);
        const isToday = uiState.selectedDate === getTehranTodayISO();
        const nowMins = getTehranNowMinutes();

        if (!timed.length && !untimed.length) return renderEmptyDayState();

        // ارتفاع ثابت هر ساعت مثل گوگل (~64px)
        const HOUR_H = 64;
        const PX_PER_MIN = HOUR_H / 60;
        const MIN_EVENT_H = 22;

        let rangeStart = 5 * 60;
        let rangeEnd = 23 * 60;
        if (timed.length) {
            rangeStart = Math.max(0, Math.min(rangeStart, Math.floor(timed[0].start / 60) * 60));
            rangeEnd = Math.min(24 * 60, Math.max(rangeEnd, Math.ceil(timed[timed.length - 1].end / 60) * 60));
        }
        if (isToday) {
            rangeStart = Math.min(rangeStart, Math.max(0, Math.floor(nowMins / 60) * 60));
            rangeEnd = Math.max(rangeEnd, Math.min(24 * 60, Math.ceil((nowMins + 60) / 60) * 60));
        }
        // حداقل بازه ۸ ساعت برای حس «تقویم»
        if (rangeEnd - rangeStart < 8 * 60) {
            rangeEnd = Math.min(24 * 60, rangeStart + 8 * 60);
        }

        const totalMins = rangeEnd - rangeStart;
        const totalH = Math.round(totalMins * PX_PER_MIN);

        let hoursHtml = '';
        for (let m = rangeStart; m < rangeEnd; m += 60) {
            const top = (m - rangeStart) * PX_PER_MIN;
            hoursHtml += `<div class="tltb-gcal-hour" style="top:${top}px"><span class="tltb-num">${minutesToHHMM(m)}</span></div>`;
            hoursHtml += `<div class="tltb-gcal-gridline" style="top:${top}px"></div>`;
            hoursHtml += `<div class="tltb-gcal-gridline is-half" style="top:${top + HOUR_H / 2}px"></div>`;
        }

        const layout = computeOverlapLayout(timed);
        let eventsHtml = '';
        layout.forEach(item => {
            const b = item.b;
            const top = (b.start - rangeStart) * PX_PER_MIN + 1;
            const height = Math.max(MIN_EVENT_H, (b.end - b.start) * PX_PER_MIN - 3);
            const cols = Math.max(1, item.cols);
            const col = item.col;
            const widthPct = 100 / cols;
            const leftPct = col * widthPct;
            const color = normalizeHex6(b.color || '#39a06a');
            const fg = gcalTextColor(color);
            const mins = b.end - b.start;
            const showTime = height >= 36;
            const showDur = height >= 52;

            eventsHtml += `
                <button type="button"
                    class="tltb-gcal-event ${b.done ? 'is-done' : ''} ${b.isDomino ? 'is-rock' : ''}"
                    data-edit-block="${b.id}"
                    style="top:${top}px;height:${height}px;left:calc(${leftPct}% + 3px);width:calc(${widthPct}% - 6px);background:${color};color:${fg};">
                    <span class="tltb-gcal-event-title">${escapeHtml(b.title || 'بدون عنوان')}</span>
                    ${showTime ? `<span class="tltb-gcal-event-time tltb-num">${minutesToHHMM(b.start)} – ${minutesToHHMM(b.end)}</span>` : ''}
                    ${showDur ? `<span class="tltb-gcal-event-dur">${mins} دقیقه</span>` : ''}
                </button>
            `;
        });

        let nowHtml = '';
        if (isToday && nowMins >= rangeStart && nowMins <= rangeEnd) {
            const top = (nowMins - rangeStart) * PX_PER_MIN;
            nowHtml = `<div class="tltb-gcal-now" style="top:${top}px"><i class="tltb-gcal-now-dot"></i></div>`;
        }

        // تپ روی فضای خالی → افزودن در آن ساعت
        let hitHtml = '';
        for (let m = rangeStart; m < rangeEnd; m += 30) {
            const top = (m - rangeStart) * PX_PER_MIN;
            hitHtml += `<button type="button" class="tltb-gcal-hit" style="top:${top}px;height:${30 * PX_PER_MIN}px" data-add-at-slot="${m}:${m + 60}" aria-label="افزودن"></button>`;
        }

        let html = `
            <div class="tltb-gcal-day" style="height:${totalH}px">
                <div class="tltb-gcal-axis">${hoursHtml}</div>
                <div class="tltb-gcal-canvas">
                    ${hoursHtml.replace(/tltb-gcal-hour/g, 'tltb-gcal-hour-spacer').replace(/<span[\s\S]*?<\/span>/g, '')}
                    ${hitHtml}
                    ${eventsHtml}
                    ${nowHtml}
                </div>
            </div>
        `;

        if (untimed.length) {
            html += `
                <div style="margin-top:12px;padding:0 2px;">
                    <div class="tltb-section-kicker">بدون ساعت</div>
                    <div class="tltb-block-list">${untimed.map(renderBlockCard).join('')}</div>
                </div>
            `;
        }
        return html;
    }


    function renderDayView(dayBlocks) {
        if (!dayBlocks.length) return renderEmptyDayState();
        const body = uiState.daySubView === 'timeline'
            ? renderHourlyTimeline(dayBlocks)
            : renderDayListWithNowLine(dayBlocks);
        return `${renderDominoChip(dayBlocks)}${body}`;
    }

    function renderWeekOverview() {
        return WEEKDAYS_FA.map((dayName, idx) => {
            const dateISO = addDaysISO(uiState.weekStartISO, idx);
            const info = getPersianDateInfo(dateISO);
            const blocks = getBlocksForDate(dateISO);
            const domino = blocks.find(b => b.domino);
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
                            ? `⭐ ${escapeHtml(domino.title)}`
                            : (blocks.length ? blocks.slice(0, 2).map(b => escapeHtml(b.title)).join(' · ') : 'بدون برنامه')}
                    </div>
                </button>
            `;
        }).join('');
    }

    /* ==================== نمودار تعادل انرژی ==================== */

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
            else if (recPct >= 10 && studyMins >= 120) statusText = 'تعادل مطالعه و استراحت این روز پایدار است ✓';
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
                            <span>${c.icon} ${c.short}</span>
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
                        <path d="M 24 98 A 76 76 0 0 1 176 98" fill="none" stroke="var(--m-border)" stroke-width="15" stroke-linecap="round" />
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

    /* ==================== داشبورد ۴-بلوکی تب «یادآوری» (بازطراحی کامل UI) ==================== */

    function renderReminderDashboardHtml() {
        const nowNext = getNowNextInfo();
        const nextAlert = (typeof getNextAlertStatus === 'function') ? getNextAlertStatus() : { text: '—' };
        const perm = getNotifPermissionState();
        const isOn = Boolean(uiState.notifPrefs.enabled && perm === 'granted');
        const lead = uiState.notifPrefs.leadMinutes || 10;

        let permClass = 'is-wait';
        let permText = 'برای دریافت اعلان، سوییچ را روشن کن';
        if (perm === 'granted') {
            permClass = 'is-ok';
            permText = isOn ? 'فعال · قبل از شروع و لحظه شروع' : 'مجوز هست · سوییچ خاموش است';
        } else if (perm === 'denied') {
            permClass = 'is-err';
            permText = 'مسدود · از تنظیمات مرورگر Allow کن';
        } else if (perm === 'unsupported') {
            permClass = 'is-err';
            permText = 'این مرورگر اعلان وب ندارد';
        }

        let statusRows = '';
        if (nowNext.isEmpty) {
            statusRows = `<div class="row"><span class="val" style="color:var(--m-muted)">امروز برنامه زمان‌دار نداری</span></div>`;
        } else if (nowNext.allDone) {
            statusRows = `<div class="row"><span class="val">همه کارها انجام شد</span></div>`;
        } else {
            if (nowNext.current) {
                statusRows += `<div class="row">
                    <span class="time">تا ${minutesToHHMM(nowNext.current.end)}</span>
                    <span class="val"><span class="tltb-dot-live"></span> الان: ${escapeHtml(nowNext.current.title)}</span>
                </div>`;
            }
            if (nowNext.next) {
                statusRows += `<div class="row">
                    <span class="time">از ${minutesToHHMM(nowNext.next.start)}</span>
                    <span class="val"><span class="tltb-dot-next"></span> بعدی: ${escapeHtml(nowNext.next.title)}</span>
                </div>`;
            }
            if (!nowNext.current && !nowNext.next) {
                statusRows = `<div class="row"><span class="val" style="color:var(--m-muted)">کار زمان‌دار باقی‌مانده نیست</span></div>`;
            }
        }

        const alertText = (nextAlert && nextAlert.text) ? nextAlert.text : (
            nowNext.next && isOn
                ? `${lead} دقیقه قبل از ${minutesToHHMM(nowNext.next.start)}`
                : (isOn ? 'اعلان برنامه‌ریزی‌شده‌ای نیست' : 'سوییچ خاموش است')
        );

        return `
            <div class="tltb-status-card">
                <div class="row">
                    <span class="lbl">وضعیت امروز</span>
                    <span class="time tltb-num">${minutesToHHMM(nowNext.nowMins || getTehranNowMinutes())}</span>
                </div>
                ${statusRows}
            </div>

            <div class="tltb-status-card">
                <div class="row"><span class="lbl">اعلان بعدی</span></div>
                <div class="row"><span class="val">${escapeHtml(alertText)}</span></div>
            </div>

            <div class="tltb-status-card">
                <div class="tltb-switch-row" style="margin-bottom:8px;">
                    <div>
                        <strong style="font-size:13.5px;display:block;">یادآوری این دستگاه</strong>
                        <span style="font-size:11px;color:var(--m-muted);">قبل از شروع + لحظه شروع</span>
                    </div>
                    <button type="button" class="tltb-switch-btn ${isOn ? 'is-on' : ''}"
                        data-toggle-notif="${isOn ? '0' : '1'}" aria-pressed="${isOn ? 'true' : 'false'}"></button>
                </div>
                <div class="tltb-perm-pill ${permClass}">${escapeHtml(permText)}</div>
                <div style="margin-top:10px;">
                    <div class="lbl" style="margin-bottom:6px;">چند دقیقه قبل از شروع؟</div>
                    <div class="tltb-chips-row">
                        ${[5,10,15].map(m => `
                            <button type="button" class="tltb-btn is-sm ${lead === m ? 'is-active' : ''}" data-notif-lead="${m}">${m} دقیقه</button>
                        `).join('')}
                    </div>
                </div>
                <div class="tltb-chips-row" style="margin-top:10px;gap:8px;">
                    <button type="button" class="tltb-btn is-primary is-sm" style="flex:1;" data-test-notif="1">تست اعلان</button>
                    <button type="button" class="tltb-btn is-sm" data-refresh-notif-status="1">بروزرسانی</button>
                </div>
            </div>

            <details style="font-size:11.5px;color:var(--m-muted);line-height:1.7;">
                <summary style="cursor:pointer;font-weight:700;color:var(--m-text);">محدودیت مرورگر</summary>
                اعلان فقط با تب باز (یا نصب روی صفحه اصلی) مطمئن‌تر است. در آیفون معمولاً Add to Home Screen لازم است.
            </details>
        `;
    }


    function renderToolsSheet(dayBlocks) {
        if (!uiState.toolsOpen) return '';
        const selInfo = getPersianDateInfo(uiState.selectedDate);
        const studyBlocks = dayBlocks.filter(b => CATEGORIES[b.category]?.studyRelevant);
        const reviewData = uiState.store.finalized[uiState.selectedDate] || { note: '' };

        let tabContent = '';

        if (uiState.activeTool === 'notif') {
            uiState.activeTool = 'paste';
        }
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
                            <span style="font-size:11.5px; font-weight:800; color:var(--m-accent);">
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
                                        ${b.warnings && b.warnings.length ? `<div style="font-size:11px; color:var(--m-danger); margin-top:2px;">⚠️ ${escapeHtml(b.warnings.join(' · '))}</div>` : ''}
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
                        <button type="button" class="tltb-btn is-primary" style="width:100%;" data-send-selected-timer="1">⏱️ ارسال به صف تایمر</button>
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
                        <button type="button" class="tltb-btn is-sm" data-export-json="1">⬇️ دانلود پشتیبان</button>
                        <label class="tltb-btn is-sm" style="cursor:pointer;">
                            ⬆️ بازیابی فایل
                            <input type="file" id="tltb-import-file" accept=".json" style="display:none;" />
                        </label>
                        ${localStorage.getItem(BACKUP_KEY) ? `<button type="button" class="tltb-btn is-sm is-ghost" data-restore-autobackup="1">↩️ بکاپ خودکار</button>` : ''}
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
                        <strong style="font-size:15px;font-weight:700;">ابزار</strong>
                        <button type="button" class="tltb-icon-circle" data-close-tools="1" aria-label="بستن">×</button>
                    </div>
                    <div class="tltb-sheet-body">
                        <div class="tltb-tools-nav" role="tablist" aria-label="ابزارها">
                            ${TOOLS_TABS.map(tab => `
                                <button type="button" role="tab" class="tltb-tool-tab ${uiState.activeTool === tab.id ? 'active' : ''}" data-pick-tool="${tab.id}" aria-selected="${uiState.activeTool === tab.id ? 'true' : 'false'}">
                                    <span aria-hidden="true">${tab.icon}</span>
                                    <span>${tab.label}</span>
                                </button>
                            `).join('')}
                        </div>

                        <div class="tltb-seg-control" aria-label="نوع نما">
                            <button type="button" class="tltb-seg-item ${uiState.viewMode === 'day' && uiState.daySubView === 'list' ? 'active' : ''}" data-set-view="day:list">دستورکار</button>
                            <button type="button" class="tltb-seg-item ${uiState.viewMode === 'day' && uiState.daySubView === 'timeline' ? 'active' : ''}" data-set-view="day:timeline">روز</button>
                            <button type="button" class="tltb-seg-item ${uiState.viewMode === 'week' ? 'active' : ''}" data-set-view="week:list">هفته</button>
                        </div>

                        ${tabContent}
                    </div>
                </div>
            </div>
        `;
    }

    /* ==================== Bottom Sheet افزودن و ویرایش (رنگ زیر عنوان + چیدمان منظم) ==================== */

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
                color: isValidHex(block.color) ? normalizeHex6(block.color) : (CATEGORIES[block.category]?.defaultColor || '#10b981'),
                hasTime: block.start !== null && block.end !== null,
                startH: sp.h,
                startM: sp.m,
                endH: ep.h,
                endM: ep.m,
                done: Boolean(block.done),
                domino: Boolean(block.domino)
            };
        } else {
            let defStart = 960;
            let defEnd = 1020;
            if (presetSlot && presetSlot.start !== undefined && presetSlot.end !== undefined) {
                defStart = presetSlot.start;
                defEnd = presetSlot.end;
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
            return `<div class="tltb-perm-pill is-err">ساعت پایان باید بعد از ساعت شروع باشد.</div>`;
        }
        const overlap = findOverlap(uiState.selectedDate, start, end, uiState.editingBlockId);
        if (!overlap) return '';
        return `
            <div style="background:var(--m-warn-soft); border:1px solid var(--m-warn); color:var(--m-warn); border-radius:10px; padding:8px 10px; font-size:12px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
                <span>تداخل با «${escapeHtml(overlap.title)}»</span>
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
                <div class="tltb-sheet" role="dialog" aria-label="${isEdit ? 'ویرایش تایم‌بلاک' : 'افزودن تایم‌بلاک'}">
                    <div class="tltb-sheet-handle"></div>
                    <div class="tltb-sheet-head">
                        <strong style="font-size:15px;">${isEdit ? 'ویرایش تایم‌بلاک' : 'تایم‌بلاک جدید'}</strong>
                        <button type="button" class="tltb-icon-circle" data-close-sheet="1" aria-label="بستن">×</button>
                    </div>

                    <div class="tltb-sheet-body">
                        <!-- ۱. عنوان -->
                        <div>
                            <label class="tltb-label" for="tltb-form-title">عنوان</label>
                            <input type="text" id="tltb-form-title" class="tltb-input" placeholder="مثلاً: تست‌زنی حسابان ۲" value="${escapeHtml(f.title)}" />
                        </div>

                        <!-- ۲. رنگ بلوک بلافاصله زیر عنوان -->
                        <div class="tltb-panel-card">
                            <div style="display:flex; align-items:center; justify-content:space-between;">
                                <span class="tltb-section-kicker" style="margin:0;">رنگ بلوک</span>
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

                        <!-- ۳. چرخ ساعت و وضعیت‌ها -->
                        <div class="tltb-panel-card">
                            <div style="display:flex; flex-wrap:wrap; gap:12px;">
                                <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; cursor:pointer;">
                                    <input type="checkbox" id="tltb-form-hastime" ${f.hasTime ? 'checked' : ''} />
                                    <span>ساعت مشخص</span>
                                </label>
                                <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; color:var(--m-accent); cursor:pointer;">
                                    <input type="checkbox" id="tltb-form-domino" ${f.domino ? 'checked' : ''} />
                                    <span>⭐ سنگ بزرگ</span>
                                </label>
                                ${isEdit ? `
                                    <label style="display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; cursor:pointer;">
                                        <input type="checkbox" id="tltb-form-done" ${f.done ? 'checked' : ''} />
                                        <span>انجام شد ✓</span>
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

                        <!-- ۴. دسته -->
                        <div>
                            <label class="tltb-label">دسته</label>
                            <div class="tltb-cat-pills">
                                ${Object.values(CATEGORIES).map(c => {
                                    const active = f.category === c.id;
                                    return `<button type="button" class="tltb-cat-pill ${active ? 'active' : ''}" style="${active ? `background:${c.defaultColor};` : ''}" data-pick-cat="${c.id}">${c.icon} ${c.short}</button>`;
                                }).join('')}
                            </div>
                        </div>

                        <!-- ۵. یادداشت -->
                        <div>
                            <label class="tltb-label" for="tltb-form-note">نوت (اختیاری)</label>
                            <textarea id="tltb-form-note" class="tltb-textarea" rows="2" placeholder="جزئیات، صفحات یا یادآوری...">${escapeHtml(f.note)}</textarea>
                        </div>

                        <!-- ۶. اکشن‌های ثانویه در حالت ویرایش -->
                        ${isEdit ? `
                            <div style="border-top:1px solid var(--m-border); padding-top:10px;">
                                <div class="tltb-chips-row">
                                    <button type="button" class="tltb-btn is-sm is-ghost" data-sheet-move="-1" ${editIdx <= 0 ? 'disabled' : ''}>↑ بالا</button>
                                    <button type="button" class="tltb-btn is-sm is-ghost" data-sheet-move="1" ${editIdx === -1 || editIdx >= dayBlocks.length - 1 ? 'disabled' : ''}>↓ پایین</button>
                                    ${f.hasTime ? `<button type="button" class="tltb-btn is-sm is-ghost tltb-num" data-sheet-nudge="-15">-15د</button>` : ''}
                                    ${f.hasTime ? `<button type="button" class="tltb-btn is-sm is-ghost tltb-num" data-sheet-nudge="15">+15د</button>` : ''}
                                    <button type="button" class="tltb-btn is-sm is-active" data-send-single-timer="${uiState.editingBlockId}">⏱️ ارسال به تایمر</button>
                                </div>
                            </div>
                        ` : ''}
                    </div>

                    <div class="tltb-sheet-foot">
                        <div style="display:flex; gap:8px;">
                            <button type="button" class="tltb-add-cta" style="flex:1;" data-submit-form="1" ${uiState.submitting ? 'disabled' : ''}>
                                ✓ ${isEdit ? 'ذخیره تغییرات' : 'افزودن به برنامه'}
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

    /* ==================== رندر کل صفحه + حفظ دقیق اسکرول ==================== */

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
        const selInfo = getPersianDateInfo(uiState.selectedDate);

        overlay.innerHTML = `
            ${renderTopHeaderAndWeek()}
            ${renderSummaryStrip(dayBlocks)}
            ${renderNowNextBar()}

            <div class="tltb-scroll-area">
                <div class="tltb-container">
                    ${uiState.viewMode === 'day' ? renderDayView(dayBlocks) : renderWeekOverview()}
                </div>
            </div>

            <div class="tltb-bottom-dock">
                <button type="button" class="tltb-add-cta" data-open-add="1">
                    <span>+</span>
                    <span>افزودن برای ${selInfo.weekday}</span>
                </button>
            </div>

            ${renderAddEditSheet()}
            ${renderToolsSheet(dayBlocks)}
        `;

        bindOverlayEvents(overlay);

        const newScrollArea = overlay.querySelector('.tltb-scroll-area');
        if (newScrollArea && savedScrollTop > 0) {
            newScrollArea.scrollTop = savedScrollTop;
        }
    }

    /* ==================== رویدادها (ایمن، بدون submit، بدون تداخل با Vue) ==================== */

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
            renderOverlay();
            const sc = overlay.querySelector('.tltb-scroll-area');
            if (sc) sc.scrollTop = 0;
        });

        overlay.querySelector('[data-quick-toggle-view]')?.addEventListener('click', e => {
            e.preventDefault();
            if (uiState.viewMode === 'week') uiState.viewMode = 'day';
            else uiState.daySubView = uiState.daySubView === 'list' ? 'timeline' : 'list';
            renderOverlay();
        });

        overlay.querySelectorAll('[data-open-tools]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                uiState.activeTool = btn.getAttribute('data-open-tools') || 'notif';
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
                renderOverlay();
            });
        });

        overlay.querySelectorAll('[data-select-date]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                uiState.selectedDate = btn.getAttribute('data-select-date');
                uiState.viewMode = 'day';
                renderOverlay();
            });
        });

        overlay.querySelectorAll('[data-jump-day]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                uiState.selectedDate = btn.getAttribute('data-jump-day');
                uiState.viewMode = 'day';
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

        /* ---- رویدادهای کشوی ابزار (لایه دوم) ---- */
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
            overlay.querySelectorAll('[data-set-view]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    const [vm, sv] = btn.getAttribute('data-set-view').split(':');
                    uiState.viewMode = vm;
                    uiState.daySubView = sv || 'list';
                    uiState.toolsOpen = false;
                    renderOverlay();
                });
            });
            overlay.querySelectorAll('[data-pick-tool]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    uiState.activeTool = btn.getAttribute('data-pick-tool');
                    renderOverlay();
                });
            });

            // تب یادآوری
            overlay.querySelector('[data-toggle-notif]')?.addEventListener('click', async e => {
                e.preventDefault();
                const nextEnable = e.currentTarget.getAttribute('data-toggle-notif') === '1';
                await toggleDeviceReminders(nextEnable);
                renderOverlay();
            });
            overlay.querySelectorAll('[data-notif-lead]').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.preventDefault();
                    const mins = Number(btn.getAttribute('data-notif-lead'));
                    saveNotifPrefs({ ...uiState.notifPrefs, leadMinutes: mins });
                    showToast(`زمان یادآوری روی ${mins} دقیقه قبل تنظیم شد`);
                    renderOverlay();
                });
            });
            overlay.querySelector('[data-test-notif]')?.addEventListener('click', async e => {
                e.preventDefault();
                await sendRealTestNotification();
                renderOverlay();
            });
            overlay.querySelector('[data-refresh-notif]')?.addEventListener('click', e => {
                e.preventDefault();
                uiState.store = loadStore();
                uiState.notifPrefs = loadNotifPrefs();
                checkUpcomingNotifications();
                renderOverlay();
                showToast('وضعیت یادآوری بروزرسانی شد ✓');
            });

            // پیست متن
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
                    domino: Boolean(b.domino)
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
                renderOverlay();
                showToast(`${newBlocks.length} پارت ذخیره شد ✓`);
            });

            // تأخیر / جلو انداختن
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

            // کپی روتین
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
                showToast(`کپی شد به ${getPersianDateInfo(targetDate).weekday} ✓`);
            });

            // انرژی و تایمر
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

            // بازبینی شب
            overlay.querySelector('[data-save-review]')?.addEventListener('click', e => {
                e.preventDefault();
                const note = overlay.querySelector('#tltb-review-note')?.value || '';
                const dayBlocks = getBlocksForDate(uiState.selectedDate);
                uiState.store.finalized[uiState.selectedDate] = { note: note.trim(), completedAt: Date.now() };
                uiState.store = saveStore(uiState.store);
                saveNightReviewToNotes(uiState.selectedDate, note, dayBlocks.filter(b => b.done).length, dayBlocks.length);
                showToast('بازبینی شب ذخیره شد 🌙');
            });
            overlay.querySelector('[data-carry-tomorrow]')?.addEventListener('click', e => {
                e.preventDefault();
                const undone = getBlocksForDate(uiState.selectedDate).filter(b => !b.done);
                if (!undone.length) return;
                const tomorrow = addDaysISO(uiState.selectedDate, 1);
                const moved = undone.map(b => ({ ...b, id: generateId('blk'), date: tomorrow, domino: false }));
                uiState.store.blocks.push(...moved);
                uiState.store = saveStore(uiState.store, { backup: true });
                uiState.toolsOpen = false;
                renderOverlay();
                showToast(`${moved.length} کار ناتمام به فردا منتقل شد`);
            });

            // سطل و پشتیبان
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
                        showToast('فایل پشتیبان بازیابی شد ✓');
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
                showToast('بکاپ خودکار بازگردانی شد ✓');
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

        /* ---- رویدادهای Bottom Sheet افزودن / ویرایش بلوک ---- */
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
                if (!window.confirm('این تایم‌بلاک به سطل بازیابی منتقل شود؟')) return;
                deleteBlockToTrash(e.currentTarget.getAttribute('data-del-block'));
                uiState.sheetOpen = false;
                renderOverlay();
            });

            overlay.querySelector('[data-submit-form]')?.addEventListener('click', e => {
                e.preventDefault();
                if (uiState.submitting) return;
                const title = uiState.form.title.trim();
                if (!title) return showToast('عنوان کار را وارد کنید');

                let start = null;
                let end = null;
                if (uiState.form.hasTime) {
                    const res = getFormStartEndMinutes();
                    start = res.start;
                    end = res.end;
                    if (end <= start) return showToast('ساعت پایان باید بعد از ساعت شروع باشد');
                }

                uiState.submitting = true;
                const chosenHex = normalizeHex6(uiState.form.color);
                const wasDoneBefore = uiState.editingBlockId
                    ? Boolean(uiState.store.blocks.find(b => b.id === uiState.editingBlockId)?.done)
                    : false;

                upsertBlock({
                    id: uiState.editingBlockId,
                    date: uiState.selectedDate,
                    title,
                    note: uiState.form.note,
                    category: uiState.form.category,
                    color: chosenHex,
                    start,
                    end,
                    done: uiState.form.done,
                    domino: uiState.form.domino
                });

                if (uiState.form.domino && uiState.form.done && !wasDoneBefore) {
                    showToast('⭐ سنگ بزرگ امروز تمام شد ✓');
                }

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
        uiState.notifPrefs = loadNotifPrefs();
        if (dateISO && /^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
            uiState.selectedDate = dateISO;
            uiState.weekStartISO = getSaturdayOfWeekISO(dateISO);
        }
        if (!uiState.isOpen) {
            lockBackgroundScroll();
            uiState.isOpen = true;
            uiState.toolsOpen = false;
            uiState.sheetOpen = false;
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
                btn.innerHTML = '<span>🌿</span><span>تایم‌بلاک زندگی</span>';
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
            btn.innerHTML = '<span>📅</span><span>تایم‌بلاک</span>';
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

    // به‌روزرسانی خودکار هر دقیقه (نوار الان/بعدی، خط الان و داشبورد یادآوری)
    setInterval(() => {
        if (!uiState.isOpen || uiState.sheetOpen) return;
        const onToday = uiState.viewMode === 'day' && uiState.selectedDate === getTehranTodayISO();
        const onNotifTab = uiState.toolsOpen && uiState.activeTool === 'notif';
        if (onToday || onNotifTab) {
            renderOverlay();
        }
    }, 60000);

    // بررسی یادآوری قبل از شروع و لحظه شروع هر ۳۰ ثانیه
    setInterval(() => {
        /* notif off */
    }, 15000);

    document.addEventListener('visibilitychange', () => {
        /* notif off */
    });

    window.addEventListener('focus', () => {
        /* notif off */
    });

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
        /* notif off */
        setInterval(() => {
            if (!document.getElementById('tilo-martell-launcher') && !document.getElementById('tltb-floating-launcher') && !document.getElementById('tltb-launcher-btn')) {
                mountLauncher();
            }
        }, 2500);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
