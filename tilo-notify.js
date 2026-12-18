/**
 * tilo-notify.js (v1)
 * افزونه مستقل یادآور برای تقویم Tilo:
 * 1) نوتیف ثابت وضعیت (الان / بعدی) + هشدار قبل از هر کار (با قابلیت بی‌صدا)
 * 2) خروجی یک‌کلیکی فایل .ics با آلارم برای تقویم گوشی (تضمینی هنگام بسته بودن مرورگر)
 */
(function () {
    'use strict';

    if (window.__TILO_NOTIFY_V1__) return;
    window.__TILO_NOTIFY_V1__ = true;

    const PLANNER_KEY = 'tilo_martell_planner';
    const PREFS_KEY = 'tilo_notify_prefs_v1';
    const SENT_KEY = 'tilo_notify_sent_v1';

    const state = {
        open: false,
        prefs: loadPrefs(),
        swReg: null,
        swReady: false,
        icsScope: 'day',
        lastPinnedSig: ''
    };

    /* ==================== ابزارهای زمان تهران ==================== */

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
            .replace(/"/g, '&quot;');
    }

    function getTodayISO() {
        try {
            return toEnDigits(new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit'
            }).format(new Date()));
        } catch (_) {
            const d = new Date();
            return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
        }
    }

    function getNowMinutes() {
        try {
            const parts = new Intl.DateTimeFormat('en-GB', {
                timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', hour12: false
            }).formatToParts(new Date());
            return Number(parts.find(p => p.type === 'hour')?.value || 0) * 60 +
                Number(parts.find(p => p.type === 'minute')?.value || 0);
        } catch (_) {
            const d = new Date();
            return d.getHours() * 60 + d.getMinutes();
        }
    }

    function addDaysISO(iso, delta) {
        const [y, m, d] = String(iso).split('-').map(Number);
        const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
        dt.setUTCDate(dt.getUTCDate() + delta);
        return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
    }

    function getSaturdayISO(iso) {
        const [y, m, d] = String(iso).split('-').map(Number);
        const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
        const offset = (dt.getUTCDay() + 1) % 7;
        return addDaysISO(iso, -offset);
    }

    function minsToHHMM(mins) {
        const c = Math.max(0, Math.min(1440, Math.round(Number(mins) || 0)));
        return `${pad2(Math.floor(c / 60))}:${pad2(c % 60)}`;
    }

    /* ==================== خواندن داده تقویم و تنظیمات یادآور ==================== */

    function loadPrefs() {
        try {
            const raw = localStorage.getItem(PREFS_KEY);
            if (!raw) return { pinned: false, alerts: false, leadMinutes: 10, silent: true };
            const p = JSON.parse(raw);
            return {
                pinned: Boolean(p.pinned),
                alerts: Boolean(p.alerts),
                leadMinutes: [5, 10, 15].includes(Number(p.leadMinutes)) ? Number(p.leadMinutes) : 10,
                silent: p.silent !== false
            };
        } catch (_) {
            return { pinned: false, alerts: false, leadMinutes: 10, silent: true };
        }
    }

    function savePrefs(next) {
        state.prefs = { ...state.prefs, ...next };
        try { localStorage.setItem(PREFS_KEY, JSON.stringify(state.prefs)); } catch (_) {}
    }

    function readBlocks() {
        try {
            const raw = localStorage.getItem(PLANNER_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed?.blocks) ? parsed.blocks : [];
        } catch (_) {
            return [];
        }
    }

    function getNowNextToday() {
        const today = getTodayISO();
        const now = getNowMinutes();
        const todayBlocks = readBlocks()
            .filter(b => b && b.date === today)
            .sort((a, b) => (a.start ?? 1441) - (b.start ?? 1441));

        const timedUndone = todayBlocks.filter(b => !b.done && b.start !== null && b.end !== null && b.end > b.start);
        const current = timedUndone.find(b => b.start <= now && now < b.end) || null;
        const next = timedUndone.find(b => b.start > now) || null;
        const allDone = todayBlocks.length > 0 && todayBlocks.every(b => b.done);
        return { today, now, todayBlocks, current, next, allDone };
    }

    /* ==================== Service Worker و ارسال نوتیف ==================== */

    function getPerm() {
        if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
        return window.Notification.permission || 'default';
    }

    async function ensureServiceWorker() {
        if (state.swReg) return state.swReg;
        if (!('serviceWorker' in navigator)) return null;
        if (location.protocol !== 'https:' && location.hostname !== 'localhost') return null;
        try {
            const reg = await navigator.serviceWorker.register('./tilo-sw.js', { scope: './' });
            await navigator.serviceWorker.ready;
            state.swReg = reg;
            state.swReady = true;
            return reg;
        } catch (err) {
            console.warn('[tilo-notify] SW register:', err);
            return null;
        }
    }

    async function requestNotifPermission() {
        const perm = getPerm();
        if (perm === 'unsupported') {
            toast('این مرورگر از اعلان وب پشتیبانی نمی‌کند');
            return false;
        }
        if (perm === 'denied') {
            toast('مجوز اعلان مسدود است؛ از تنظیمات مرورگر آن را باز کن');
            return false;
        }
        if (perm === 'granted') {
            await ensureServiceWorker();
            return true;
        }
        try {
            const res = await window.Notification.requestPermission();
            if (res === 'granted') {
                await ensureServiceWorker();
                return true;
            }
        } catch (_) {}
        toast('مجوز اعلان تأیید نشد');
        return false;
    }

    async function showNotif(title, options) {
        if (getPerm() !== 'granted') return false;
        const reg = await ensureServiceWorker();
        const opts = Object.assign({
            dir: 'rtl',
            lang: 'fa',
            silent: Boolean(state.prefs.silent)
        }, options || {});

        if (reg && typeof reg.showNotification === 'function') {
            try {
                await reg.showNotification(title, opts);
                return true;
            } catch (_) {}
        }
        try {
            new window.Notification(title, opts);
            return true;
        } catch (_) {
            return false;
        }
    }

    async function closePinnedNotification() {
        state.lastPinnedSig = '';
        const reg = await ensureServiceWorker();
        if (reg && typeof reg.getNotifications === 'function') {
            try {
                const list = await reg.getNotifications({ tag: 'tilo-live-status' });
                list.forEach(n => n.close());
            } catch (_) {}
        }
    }

    async function updatePinnedNotification(force = false) {
        if (!state.prefs.pinned || getPerm() !== 'granted') return;
        const info = getNowNextToday();
        let title = 'تقویم Tilo';
        let body = 'کار زمان‌داری برای امروز ثبت نشده است.';

        if (info.current) {
            title = `الان: ${info.current.title} (تا ${minsToHHMM(info.current.end)})`;
            body = info.next
                ? `بعدی: ${info.next.title} · از ساعت ${minsToHHMM(info.next.start)}`
                : 'کار زمان‌دار بعدی برای امروز نیست';
        } else if (info.next) {
            const diff = info.next.start - info.now;
            title = `بعدی: ${info.next.title} (ساعت ${minsToHHMM(info.next.start)})`;
            body = `حدود ${diff} دقیقه تا شروع`;
        } else if (info.allDone) {
            title = 'همه کارهای امروز انجام شد ✓';
            body = 'خسته نباشی — برنامه امروز تکمیل است';
        } else if (info.todayBlocks.length > 0) {
            title = 'بخش زمان‌دار امروز تمام شد';
            body = 'برای ادامه یا بازبینی روی اعلان بزن';
        }

        const sig = `${title}||${body}`;
        if (!force && sig === state.lastPinnedSig) return;
        state.lastPinnedSig = sig;

        await showNotif(title, {
            body,
            tag: 'tilo-live-status',
            silent: true,
            renotify: false,
            requireInteraction: true
        });
    }

    function getSentSet() {
        try {
            const raw = sessionStorage.getItem(SENT_KEY);
            return new Set(raw ? JSON.parse(raw) : []);
        } catch (_) { return new Set(); }
    }

    function markSent(key) {
        const set = getSentSet();
        set.add(key);
        try { sessionStorage.setItem(SENT_KEY, JSON.stringify(Array.from(set).slice(-80))); } catch (_) {}
    }

    async function checkScheduledAlerts() {
        if (!state.prefs.alerts || getPerm() !== 'granted') return;
        const info = getNowNextToday();
        const lead = state.prefs.leadMinutes || 10;
        const sent = getSentSet();

        // ۱) هشدار X دقیقه قبل از شروع کار بعدی
        if (info.next) {
            const diff = info.next.start - info.now;
            if (diff > 0 && diff <= lead) {
                const key = `pre|${info.today}|${info.next.id}|${info.next.start}|${lead}`;
                if (!sent.has(key)) {
                    markSent(key);
                    await showNotif(`تا ${diff} دقیقه دیگر: ${info.next.title}`, {
                        body: `شروع ساعت ${minsToHHMM(info.next.start)}${info.current ? ` · الان: ${info.current.title}` : ''}`,
                        tag: `tilo-pre-${info.next.id}`,
                        silent: state.prefs.silent,
                        renotify: true
                    });
                }
            }
        }

        // ۲) هشدار لحظه شروع کار
        const starting = info.todayBlocks.find(b => !b.done && b.start !== null && info.now >= b.start && info.now <= b.start + 1);
        if (starting) {
            const key = `start|${info.today}|${starting.id}|${starting.start}`;
            if (!sent.has(key)) {
                markSent(key);
                await showNotif(`وقت شروع: ${starting.title}`, {
                    body: `${minsToHHMM(starting.start)} تا ${minsToHHMM(starting.end)}`,
                    tag: `tilo-start-${starting.id}`,
                    silent: state.prefs.silent,
                    renotify: true
                });
            }
        }
    }

    async function syncAllNotifications(forcePinned = false) {
        if (state.prefs.pinned) await updatePinnedNotification(forcePinned);
        if (state.prefs.alerts) await checkScheduledAlerts();
    }

    /* ==================== خروجی فایل استاندارد .ics (آلارم تضمینی تقویم گوشی) ==================== */

    function escapeICS(str) {
        return String(str || '')
            .replace(/\\/g, '\\\\')
            .replace(/\r?\n/g, '\\n')
            .replace(/,/g, '\\,')
            .replace(/;/g, '\\;');
    }

    function formatICSDateTime(iso, mins) {
        if (mins >= 1440) {
            const nextISO = addDaysISO(iso, 1);
            return `${nextISO.replace(/-/g, '')}T000000`;
        }
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return `${iso.replace(/-/g, '')}T${pad2(h)}${pad2(m)}00`;
    }

    function exportICS(scope = 'day') {
        const today = getTodayISO();
        const satISO = getSaturdayISO(today);
        const targetDates = scope === 'week'
            ? Array.from({ length: 7 }, (_, i) => addDaysISO(satISO, i))
            : [today];

        const blocks = readBlocks()
            .filter(b => b && targetDates.includes(b.date) && !b.done)
            .sort((a, b) => a.date.localeCompare(b.date) || ((a.start ?? 1441) - (b.start ?? 1441)));

        if (!blocks.length) {
            toast('برنامه انجام‌نشده‌ای برای خروجی در این بازه پیدا نشد');
            return false;
        }

        const lead = state.prefs.leadMinutes || 10;
        const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
        const lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Tilo//Timeblock//FA',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'X-WR-CALNAME:Tilo',
            'X-WR-TIMEZONE:Asia/Tehran',
            'BEGIN:VTIMEZONE',
            'TZID:Asia/Tehran',
            'BEGIN:STANDARD',
            'DTSTART:19700101T000000',
            'TZOFFSETFROM:+0330',
            'TZOFFSETTO:+0330',
            'TZNAME:+0330',
            'END:STANDARD',
            'END:VTIMEZONE'
        ];

        blocks.forEach(b => {
            lines.push('BEGIN:VEVENT');
            lines.push(`UID:${escapeICS(b.id)}@tilo.local`);
            lines.push(`DTSTAMP:${stamp}`);
            lines.push(`SUMMARY:${escapeICS(b.title || 'برنامه Tilo')}`);
            if (b.note) lines.push(`DESCRIPTION:${escapeICS(b.note)}`);

            if (b.start !== null && b.end !== null && b.end > b.start) {
                lines.push(`DTSTART;TZID=Asia/Tehran:${formatICSDateTime(b.date, b.start)}`);
                lines.push(`DTEND;TZID=Asia/Tehran:${formatICSDateTime(b.date, b.end)}`);
                lines.push('BEGIN:VALARM');
                lines.push('ACTION:DISPLAY');
                lines.push(`DESCRIPTION:${escapeICS(b.title || 'یادآور Tilo')}`);
                lines.push(`TRIGGER:-PT${lead}M`);
                lines.push('END:VALARM');
            } else {
                lines.push(`DTSTART;VALUE=DATE:${b.date.replace(/-/g, '')}`);
                lines.push(`DTEND;VALUE=DATE:${addDaysISO(b.date, 1).replace(/-/g, '')}`);
            }
            lines.push('END:VEVENT');
        });

        lines.push('END:VCALENDAR');

        const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tilo-${scope === 'week' ? 'week-' : ''}${today}.ics`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);

        toast(`فایل تقویم (${blocks.length} کار با یادآور ${lead}د قبل) دانلود شد — بازش کن تا ثبت شود ✓`);
        return true;
    }

    /* ==================== رابط کاربری Bottom Sheet یادآور ==================== */

    function toast(msg) {
        let el = document.getElementById('tnf-toast');
        if (!el) {
            el = document.createElement('aside');
            el.id = 'tnf-toast';
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(el._t);
        el._t = setTimeout(() => el.classList.remove('show'), 2800);
    }

    function injectStyles() {
        if (document.getElementById('tnf-css')) return;
        const s = document.createElement('style');
        s.id = 'tnf-css';
        s.textContent = `
            html body > #tnf-sheet-wrap {
                --n-bg: #151f1b; --n-inset: #101815; --n-text: #eef5f0; --n-muted: #93aba0;
                --n-border: #2a3f35; --n-accent: #6ee7b7; --n-solid: #2b6b4f; --n-soft: rgba(110,231,183,.14);
                position: fixed !important; inset: 0 !important; z-index: 2147483300 !important;
                background: rgba(5,10,8,.72); backdrop-filter: blur(3px);
                display: none !important; align-items: flex-end; justify-content: center;
                direction: rtl; font-family: Vazirmatn, Tahoma, sans-serif;
            }
            html body > #tnf-sheet-wrap.open { display: flex !important; }
            @media (min-width: 640px) { html body > #tnf-sheet-wrap { align-items: center; padding: 16px; } }
            body.tilo-theme-day #tnf-sheet-wrap {
                --n-bg: #ffffff; --n-inset: #f2f5f3; --n-text: #15211b; --n-muted: #586c61;
                --n-border: #d4dfd8; --n-accent: #1d6b4c; --n-solid: #1d6b4c; --n-soft: #e2f1ea;
            }
            #tnf-sheet-wrap * { box-sizing: border-box; font-family: inherit; }
            .tnf-sheet {
                width: 100%; max-width: 480px; max-height: 90dvh; background: var(--n-bg); color: var(--n-text);
                border: 1px solid var(--n-border); border-radius: 20px 20px 0 0;
                display: flex; flex-direction: column; overflow: hidden;
            }
            @media (min-width: 640px) { .tnf-sheet { border-radius: 18px; } }
            .tnf-head {
                display: flex; align-items: center; justify-content: space-between;
                padding: 12px 16px; border-bottom: 1px solid var(--n-border);
            }
            .tnf-body {
                flex: 1; overflow-y: auto; padding: 14px 16px calc(18px + env(safe-area-inset-bottom,0px));
                display: flex; flex-direction: column; gap: 12px;
            }
            .tnf-card {
                background: var(--n-inset); border: 1px solid var(--n-border); border-radius: 13px;
                padding: 12px; display: flex; flex-direction: column; gap: 10px;
            }
            .tnf-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
            .tnf-title { font-size: 13px; font-weight: 800; color: var(--n-text); }
            .tnf-sub { font-size: 11px; color: var(--n-muted); line-height: 1.55; }
            .tnf-switch {
                width: 48px; height: 28px; border-radius: 99px; border: 1px solid var(--n-border);
                background: var(--n-bg); position: relative; cursor: pointer; flex-shrink: 0; padding: 0;
            }
            .tnf-switch::after {
                content: ''; position: absolute; top: 3px; right: 3px; width: 20px; height: 20px;
                border-radius: 50%; background: var(--n-muted); transition: transform .18s ease, background .18s;
            }
            .tnf-switch.on { background: var(--n-solid); border-color: var(--n-solid); }
            .tnf-switch.on::after { transform: translateX(-20px); background: #fff; }
            .tnf-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 3px; border-radius: 10px; background: var(--n-bg); border: 1px solid var(--n-border); }
            .tnf-seg.cols2 { grid-template-columns: repeat(2, 1fr); }
            .tnf-seg button {
                min-height: 34px; border: none; border-radius: 8px; background: transparent;
                color: var(--n-muted); font-size: 12px; font-weight: 700; cursor: pointer;
            }
            .tnf-seg button.active { background: var(--n-solid); color: #fff; }
            .tnf-btn {
                min-height: 40px; padding: 8px 12px; border-radius: 10px; border: 1px solid var(--n-border);
                background: var(--n-bg); color: var(--n-text); font-size: 12.5px; font-weight: 800;
                cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
            }
            .tnf-btn.primary { background: var(--n-solid); border-color: var(--n-solid); color: #fff; }
            .tnf-close {
                width: 34px; height: 34px; border-radius: 10px; border: 1px solid var(--n-border);
                background: var(--n-inset); color: var(--n-text); font-size: 18px; cursor: pointer;
            }
            .tnf-status-box {
                padding: 9px 11px; border-radius: 10px; background: var(--n-soft);
                border: 1px solid var(--n-border); font-size: 12px; line-height: 1.6;
            }
            html body > #tnf-toast {
                position: fixed !important; top: calc(16px + env(safe-area-inset-top,0px)); left: 50%;
                transform: translateX(-50%); z-index: 2147483640 !important;
                background: #14261f; color: #6ee7b7; border: 1px solid #2d5a47;
                padding: 8px 16px; border-radius: 999px; font-size: 12px; font-weight: 800;
                display: none !important; max-width: 92vw; text-align: center; pointer-events: none;
            }
            html body > #tnf-toast.show { display: block !important; }
        `;
        document.head.appendChild(s);
    }

    function renderSheet() {
        injectStyles();
        let wrap = document.getElementById('tnf-sheet-wrap');
        if (!wrap) {
            wrap = document.createElement('section');
            wrap.id = 'tnf-sheet-wrap';
            wrap.setAttribute('aria-label', 'تنظیمات یادآور و نوتیف');
            document.body.appendChild(wrap);
        }

        wrap.classList.toggle('open', state.open);
        if (!state.open) return;

        const perm = getPerm();
        const info = getNowNextToday();
        const p = state.prefs;
        const permOk = perm === 'granted';

        const statusLine = info.current
            ? `الان: <strong>${escapeHtml(info.current.title)}</strong> (تا ${minsToHHMM(info.current.end)})` +
              (info.next ? `<br>بعدی: <strong>${escapeHtml(info.next.title)}</strong> (از ${minsToHHMM(info.next.start)})` : '')
            : (info.next
                ? `کار بعدی: <strong>${escapeHtml(info.next.title)}</strong> (ساعت ${minsToHHMM(info.next.start)})`
                : 'کار زمان‌دار باقی‌مانده‌ای برای امروز نیست.');

        wrap.innerHTML = `
            <div class="tnf-sheet" role="dialog">
                <div class="tnf-head">
                    <strong style="font-size:14.5px;">🔔 یادآور و نوتیف گوشی</strong>
                    <button type="button" class="tnf-close" data-tnf="close">×</button>
                </div>
                <div class="tnf-body">
                    <div class="tnf-status-box">${statusLine}</div>

                    <!-- بخش ۱: نوتیف ثابت و بی‌صدا در نوار اعلان (PWA) -->
                    <div class="tnf-card">
                        <div class="tnf-title">۱. نوتیف داخل مرورگر / وب‌اپ</div>

                        <div class="tnf-row">
                            <div>
                                <div class="tnf-title" style="font-size:12.5px;">نوتیف ثابت بالای گوشی (الان / بعدی)</div>
                                <div class="tnf-sub">همیشه کار فعلی و بعدی را در نوار اعلان نگه می‌دارد</div>
                            </div>
                            <button type="button" class="tnf-switch ${p.pinned && permOk ? 'on' : ''}" data-tnf="toggle-pinned"></button>
                        </div>

                        <div class="tnf-row">
                            <div>
                                <div class="tnf-title" style="font-size:12.5px;">هشدار قبل از شروع هر کار</div>
                                <div class="tnf-sub">زمان‌بندی خودکار قبل از شروع و لحظه شروع</div>
                            </div>
                            <button type="button" class="tnf-switch ${p.alerts && permOk ? 'on' : ''}" data-tnf="toggle-alerts"></button>
                        </div>

                        <div class="tnf-row">
                            <div>
                                <div class="tnf-title" style="font-size:12.5px;">بی‌صدا (فقط نمایش نوتیف)</div>
                                <div class="tnf-sub">بدون صدا و مزاحمت در سالن مطالعه</div>
                            </div>
                            <button type="button" class="tnf-switch ${p.silent ? 'on' : ''}" data-tnf="toggle-silent"></button>
                        </div>

                        <div>
                            <div class="tnf-sub" style="margin-bottom:5px;">چند دقیقه قبل از شروع یادآوری کند؟</div>
                            <div class="tnf-seg">
                                ${[5, 10, 15].map(m => `<button type="button" class="${p.leadMinutes === m ? 'active' : ''}" data-tnf="lead" data-val="${m}">${m} دقیقه قبل</button>`).join('')}
                            </div>
                        </div>

                        <button type="button" class="tnf-btn" data-tnf="test">🔔 تست نوتیف همین الان</button>
                    </div>

                    <!-- بخش ۲: ثبت در تقویم گوشی (.ics) برای تضمینی بودن هنگام بسته بودن مرورگر -->
                    <div class="tnf-card">
                        <div class="tnf-title">۲. آلارم تضمینی در تقویم گوشی (حتی وقتی مرورگر بسته است)</div>
                        <div class="tnf-sub">
                            کل برنامه را همراه با یادآور ${p.leadMinutes} دقیقه قبل از هر کار داخل تقویم گوشی (Google Calendar) ثبت می‌کند تا با صفحه خاموش و بدون اینترنت هم دقیق زنگ بزند.
                        </div>
                        <div class="tnf-seg cols2">
                            <button type="button" class="${state.icsScope === 'day' ? 'active' : ''}" data-tnf="ics-scope" data-val="day">برنامه امروز</button>
                            <button type="button" class="${state.icsScope === 'week' ? 'active' : ''}" data-tnf="ics-scope" data-val="week">کل این هفته</button>
                        </div>
                        <button type="button" class="tnf-btn primary" data-tnf="export-ics">📅 ثبت در تقویم گوشی (.ics)</button>
                    </div>

                    <div class="tnf-sub" style="padding:0 4px;">
                        💡 نکته اندروید: اگر خواستی هیچ صدایی از نوتیف نیاید، انگشتت را روی اولین نوتیف نگه دار ← Settings ← گزینه Silent را انتخاب کن.
                    </div>
                </div>
            </div>
        `;

        wrap.onclick = async e => {
            if (e.target === wrap) { state.open = false; renderSheet(); return; }
            const btn = e.target.closest('[data-tnf]');
            if (!btn) return;
            e.preventDefault();
            const act = btn.getAttribute('data-tnf');

            if (act === 'close') {
                state.open = false;
                renderSheet();
            } else if (act === 'toggle-pinned') {
                const next = !(state.prefs.pinned && getPerm() === 'granted');
                if (next) {
                    const ok = await requestNotifPermission();
                    if (!ok) return;
                    savePrefs({ pinned: true });
                    await updatePinnedNotification(true);
                    toast('نوتیف ثابت در نوار اعلان فعال شد ✓');
                } else {
                    savePrefs({ pinned: false });
                    await closePinnedNotification();
                    toast('نوتیف ثابت خاموش شد');
                }
                renderSheet();
            } else if (act === 'toggle-alerts') {
                const next = !(state.prefs.alerts && getPerm() === 'granted');
                if (next) {
                    const ok = await requestNotifPermission();
                    if (!ok) return;
                    savePrefs({ alerts: true });
                    await checkScheduledAlerts();
                    toast(`هشدار ${state.prefs.leadMinutes} دقیقه قبل از هر کار فعال شد ✓`);
                } else {
                    savePrefs({ alerts: false });
                    toast('هشدار قبل از کارها خاموش شد');
                }
                renderSheet();
            } else if (act === 'toggle-silent') {
                savePrefs({ silent: !state.prefs.silent });
                toast(state.prefs.silent ? 'نوتیف‌ها بی‌صدا شدند' : 'صدای نوتیف فعال شد');
                renderSheet();
            } else if (act === 'lead') {
                savePrefs({ leadMinutes: Number(btn.getAttribute('data-val')) || 10 });
                renderSheet();
            } else if (act === 'test') {
                const ok = await requestNotifPermission();
                if (!ok) return;
                const sent = await showNotif('تست یادآور Tilo', {
                    body: state.prefs.silent ? 'نوتیف بی‌صدا با موفقیت نمایش داده شد ✓' : 'نوتیف با صدا فعال است ✓',
                    tag: 'tilo-test',
                    silent: state.prefs.silent,
                    renotify: true
                });
                toast(sent ? 'نوتیف آزمایشی ارسال شد ✓' : 'ارسال نوتیف ناموفق بود');
            } else if (act === 'ics-scope') {
                state.icsScope = btn.getAttribute('data-val') === 'week' ? 'week' : 'day';
                renderSheet();
            } else if (act === 'export-ics') {
                exportICS(state.icsScope);
            }
        };
    }

    /* ==================== تزریق خودکار دکمه «🔔 یادآور» در نوار بالای تایم‌بلاک ==================== */

    function injectTopbarButton() {
        const actions = document.querySelector('#tltb-overlay .tltb-top-actions');
        if (!actions || document.getElementById('tnf-open-btn')) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'tnf-open-btn';
        btn.className = 'tltb-pill-btn';
        btn.title = 'تنظیم نوتیف ثابت و تقویم گوشی';
        btn.textContent = '🔔';
        btn.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            state.open = true;
            renderSheet();
        });
        actions.insertBefore(btn, actions.firstChild);
    }

    function watchPlannerOverlay() {
        injectTopbarButton();
        const obs = new MutationObserver(() => injectTopbarButton());
        if (document.body) obs.observe(document.body, { childList: true, subtree: true });
    }

    window.TiloNotify = {
        open: () => { state.open = true; renderSheet(); },
        close: () => { state.open = false; renderSheet(); },
        exportICS,
        syncNow: () => syncAllNotifications(true)
    };

    function boot() {
        injectStyles();
        watchPlannerOverlay();
        if (state.prefs.pinned || state.prefs.alerts) {
            ensureServiceWorker().then(() => syncAllNotifications(false));
        }

        // بررسی هر ۲۰ ثانیه برای آپدیت نوتیف ثابت و هشدار قبل از هر کار
        setInterval(() => syncAllNotifications(false), 20000);

        window.addEventListener('tilo:planner-updated', () => syncAllNotifications(true));
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') syncAllNotifications(false);
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
