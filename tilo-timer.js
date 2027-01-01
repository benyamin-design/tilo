/**
 * tilo | ماژول «تایمر تمرکز» — نسخه v4 (Strict Today Filter + Descriptive Count + Save-For-Later)
 * ---------------------------------------------------------------
 * - حفظ کامل کلیدهای localStorage: sp_pro_parts، tilo_martell_planner، tilo_timer_session_v1، tilo_timer_prefs_v1
 * - فیلتر دقیق پارت‌های امروز (Asia/Tehran): تطبیق قطعی dateISO یا dateStr بدون نمایش پارت‌های روزهای دیگر
 * - مودال کامل «ویرایش پارت»: عنوان/مبحث، زمان واقعی، تعداد سوالات تشریحی (descriptiveCount)، تست درست/غلط/نزده، یادداشت کوتاه
 * - دو مسیر واضح ذخیره در فوتر مودال: «ذخیره نهایی» (تکمیل‌شده) و «ذخیره برای بعد (در انتظار بماند)»
 * - همگام‌سازی کامل با Vue 3 (TiloPlus.vueState.parts / reloadParts) + طراحی آرام مات شیشه‌ای، RTL فارسی، اعداد انگلیسی (0-9)
 */
(function () {
    'use strict';

    if (window.__TILO_TIMER_V2_LOADED__) return;
    window.__TILO_TIMER_V2_LOADED__ = true;

    /* ==================== ثابت‌ها و کلیدهای داده ==================== */

    const PARTS_KEY = 'sp_pro_parts';
    const PLANNER_KEY = 'tilo_martell_planner';
    const SESSION_KEY = 'tilo_timer_session_v1';
    const PREFS_KEY = 'tilo_timer_prefs_v1';

    const RING_SIZE = 264;
    const RING_CX = 132;
    const RING_R = 112;
    const RING_C = 2 * Math.PI * RING_R;

    const DEFAULT_PREFS = {
        mode: 'pomodoro',         // 'pomodoro' | 'free'
        noBreak: false,           // حالت بدون استراحت: بعد از تمرکز مستقیم به اتمام می‌رود
        freeDir: 'countdown',     // 'countdown' | 'countup'
        focusMin: 25,
        shortBreakMin: 5,
        longBreakMin: 15,
        roundsTotal: 4,
        freeTargetMin: 45,
        soundEnabled: true,
        autoNextBreak: false,
        wakeLockEnabled: true,
        lockNotifEnabled: false,
        mediaSessionEnabled: true,
        showDatelessPending: false
    };

    const POMO_PRESETS = [
        { label: '25 / 5', focus: 25, brk: 5, longBrk: 15, rounds: 4 },
        { label: '45 / 10', focus: 45, brk: 10, longBrk: 20, rounds: 3 },
        { label: '50 / 10', focus: 50, brk: 10, longBrk: 20, rounds: 3 },
        { label: '15 / 3', focus: 15, brk: 3, longBrk: 10, rounds: 4 }
    ];

    const FOCUS_ONLY_PRESETS = [25, 40, 50, 60, 90];
    const FREE_PRESETS = [20, 30, 45, 60, 90];

    /* ==================== آیکن‌های SVG دقیق و مینیمال ==================== */

    const ICONS = {
        play: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.6v12.8c0 .8.9 1.3 1.6.9l10.2-6.4c.6-.4.6-1.4 0-1.8L9.6 4.7C8.9 4.3 8 4.8 8 5.6z"/></svg>',
        pause: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4.4" height="14" rx="1.4"/><rect x="13.6" y="5" width="4.4" height="14" rx="1.4"/></svg>',
        check: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
        checkLg: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
        plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
        x: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>',
        sliders: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="9" cy="7" r="2.2" fill="currentColor"/><circle cx="15" cy="17" r="2.2" fill="currentColor"/></svg>',
        skip: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>',
        lock: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
        edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
        minus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>'
    };

    /* ==================== ابزارهای عدد انگلیسی، زمان و HTML ==================== */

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
                timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit'
            }).format(new Date()));
        } catch (_) {
            const d = new Date();
            return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
        }
    }

    function getTehranTodayFa() {
        try {
            return toEnDigits(new Intl.DateTimeFormat('fa-IR', {
                timeZone: 'Asia/Tehran', year: 'numeric', month: 'long', day: 'numeric'
            }).format(new Date()));
        } catch (_) {
            return getTehranTodayISO();
        }
    }

    function normalizeDateToken(str) {
        return toEnDigits(String(str || ''))
            .trim()
            .replace(/[\u200c\u200f\u200e\u061c]/g, ' ')
            .replace(/[،,]/g, ' ')
            .replace(/\s+/g, ' ')
            .replace(/\s*\/\s*/g, '/')
            .replace(/[-.]/g, '/')
            .replace(/(^|\/)0+(\d)/g, '$1$2')
            .trim();
    }

    function normalizeISODate(str) {
        const clean = toEnDigits(String(str || '')).trim();
        const m = clean.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
        if (!m) return '';
        return `${m[1]}-${pad2(m[2])}-${pad2(m[3])}`;
    }

    function getTodayExactDateStrings() {
        const now = new Date();
        const exact = new Set();
        const add = v => {
            const n = normalizeDateToken(v);
            if (n) exact.add(n);
        };

        const iso = getTehranTodayISO();
        add(iso);
        add(getTehranTodayFa());

        try {
            const numFa = new Intl.DateTimeFormat('fa-IR', {
                timeZone: 'Asia/Tehran', year: 'numeric', month: 'numeric', day: 'numeric'
            }).format(now);
            add(numFa);
        } catch (_) {}

        try {
            const numFa2 = new Intl.DateTimeFormat('fa-IR', {
                timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit'
            }).format(now);
            add(numFa2);
        } catch (_) {}

        try {
            const fullWeekdayFa = new Intl.DateTimeFormat('fa-IR', {
                timeZone: 'Asia/Tehran', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            }).format(now);
            add(fullWeekdayFa);
        } catch (_) {}

        try {
            const parts = new Intl.DateTimeFormat('fa-IR', {
                timeZone: 'Asia/Tehran', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            }).formatToParts(now);
            const get = t => (parts.find(x => x.type === t) || {}).value || '';
            const w = get('weekday'), d = get('day'), m = get('month'), y = get('year');
            if (d && m && y) {
                add(`${d} ${m} ${y}`);
                add(`${y} ${m} ${d}`);
                if (w) {
                    add(`${w} ${d} ${m} ${y}`);
                    add(`${w}، ${d} ${m} ${y}`);
                }
            }
        } catch (_) {}

        return exact;
    }

    function hasAnyPartDate(p) {
        if (!p || typeof p !== 'object') return false;
        return Boolean(
            String(p.dateISO || '').trim() ||
            String(p.date || '').trim() ||
            String(p.dateStr || '').trim()
        );
    }

    function isPartForToday(p, todayISO, todayExactSet) {
        if (!p || typeof p !== 'object') return false;
        const isoTarget = normalizeISODate(todayISO);

        // اولویت ۱: تطبیق دقیق dateISO یا date (در صورت وجود، معیار قطعی است)
        const rawIso = String(p.dateISO || p.date || '').trim();
        if (rawIso) {
            const normIso = normalizeISODate(rawIso);
            if (normIso) return normIso === isoTarget;
            return todayExactSet.has(normalizeDateToken(rawIso));
        }

        // اولویت ۲: تطبیق دقیق dateStr با یکی از فرمت‌های کامل امروز (بدون includes جزئی)
        const rawStr = String(p.dateStr || '').trim();
        if (rawStr) {
            return todayExactSet.has(normalizeDateToken(rawStr));
        }

        return false;
    }

    function formatClockHHMM(ts) {
        if (!ts) return '--:--';
        try {
            return toEnDigits(new Intl.DateTimeFormat('en-GB', {
                timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', hour12: false
            }).format(new Date(ts)));
        } catch (_) {
            const d = new Date(ts);
            return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
        }
    }

    function formatTimerSeconds(totalSec) {
        const s = Math.max(0, Math.floor(Number(totalSec) || 0));
        const hrs = Math.floor(s / 3600);
        const mins = Math.floor((s % 3600) / 60);
        const secs = s % 60;
        if (hrs > 0) return `${hrs}:${pad2(mins)}:${pad2(secs)}`;
        return `${pad2(mins)}:${pad2(secs)}`;
    }

    /* ==================== تولید خطوط دقیق ۶۰ تایی دور حلقه (یک بار در حافظه) ==================== */

    const DIAL_TICKS_SVG = (function () {
        let out = '';
        for (let i = 0; i < 60; i++) {
            const angle = (i * 6) * (Math.PI / 180);
            const isMajor = i % 5 === 0;
            const rOuter = RING_R - 9;
            const rInner = isMajor ? RING_R - 15 : RING_R - 12;
            const x1 = (RING_CX + rInner * Math.cos(angle)).toFixed(2);
            const y1 = (RING_CX + rInner * Math.sin(angle)).toFixed(2);
            const x2 = (RING_CX + rOuter * Math.cos(angle)).toFixed(2);
            const y2 = (RING_CX + rOuter * Math.sin(angle)).toFixed(2);
            out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="ttm-tick ${isMajor ? 'is-major' : ''}" />`;
        }
        return out;
    })();

    function getRingDotCoords(progress) {
        const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
        const rad = (clamped * 360 - 90) * (Math.PI / 180);
        return {
            x: (RING_CX + RING_R * Math.cos(rad)).toFixed(2),
            y: (RING_CX + RING_R * Math.sin(rad)).toFixed(2)
        };
    }

    /* ==================== صدای ملایم اتمام فاز (Web Audio) ==================== */

    function playCalmChime() {
        if (!state.prefs.soundEnabled) return;
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            const ctx = new Ctx();
            const now = ctx.currentTime;
            const notes = [523.25, 659.25];
            notes.forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.16);
                gain.gain.setValueAtTime(0.001, now + idx * 0.16);
                gain.gain.exponentialRampToValueAtTime(0.075, now + idx * 0.16 + 0.03);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.16 + 0.44);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + idx * 0.16);
                osc.stop(now + idx * 0.16 + 0.46);
            });
            setTimeout(() => { try { ctx.close(); } catch (_) {} }, 900);
        } catch (_) {}
    }

    /* ==================== امکانات واقعی وب برای قفل صفحه (Wake Lock + Notification + Media Session) ==================== */

    const webLock = {
        wakeSentinel: null,
        wakeSupported: Boolean(typeof navigator !== 'undefined' && 'wakeLock' in navigator),
        notifSupported: Boolean(typeof window !== 'undefined' && 'Notification' in window),
        mediaSupported: Boolean(typeof navigator !== 'undefined' && 'mediaSession' in navigator),
        activeNotif: null,
        lastNotifUpdateAt: 0,
        silentAudio: null,
        silentUrl: '',
        artworkUrl: ''
    };

    function getNotifPermission() {
        if (!webLock.notifSupported) return 'unsupported';
        try { return Notification.permission || 'default'; } catch (_) { return 'unsupported'; }
    }

    async function requestWakeLockSafe() {
        if (!webLock.wakeSupported || !state.prefs.wakeLockEnabled) return;
        if (state.status !== 'running' || document.visibilityState !== 'visible') return;
        if (webLock.wakeSentinel && !webLock.wakeSentinel.released) return;
        try {
            webLock.wakeSentinel = await navigator.wakeLock.request('screen');
            webLock.wakeSentinel.addEventListener('release', () => {
                webLock.wakeSentinel = null;
            });
        } catch (_) {}
    }

    async function releaseWakeLockSafe() {
        if (!webLock.wakeSentinel) return;
        try { await webLock.wakeSentinel.release(); } catch (_) {}
        webLock.wakeSentinel = null;
    }

    function buildSilentWavUrl() {
        if (webLock.silentUrl) return webLock.silentUrl;
        try {
            // 1 second of 8kHz 8-bit mono silence (unsigned PCM 0x80)
            const sampleRate = 8000;
            const numSamples = sampleRate;
            const buf = new ArrayBuffer(44 + numSamples);
            const v = new DataView(buf);
            const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
            writeStr(0, 'RIFF');
            v.setUint32(4, 36 + numSamples, true);
            writeStr(8, 'WAVE');
            writeStr(12, 'fmt ');
            v.setUint32(16, 16, true);
            v.setUint16(20, 1, true);
            v.setUint16(22, 1, true);
            v.setUint32(24, sampleRate, true);
            v.setUint32(28, sampleRate, true);
            v.setUint16(32, 1, true);
            v.setUint16(34, 8, true);
            writeStr(36, 'data');
            v.setUint32(40, numSamples, true);
            new Uint8Array(buf, 44).fill(128);
            webLock.silentUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
            return webLock.silentUrl;
        } catch (_) {
            return '';
        }
    }

    function buildMediaArtworkUrl() {
        if (webLock.artworkUrl) return webLock.artworkUrl;
        try {
            const c = document.createElement('canvas');
            c.width = 192;
            c.height = 192;
            const ctx = c.getContext('2d');
            if (!ctx) return '';
            ctx.fillStyle = '#18241e';
            ctx.fillRect(0, 0, 192, 192);
            ctx.strokeStyle = '#6fb892';
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.arc(96, 96, 56, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#eef4ef';
            ctx.font = '700 34px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('tilo', 96, 98);
            webLock.artworkUrl = c.toDataURL('image/png');
            return webLock.artworkUrl;
        } catch (_) {
            return '';
        }
    }

    function ensureSilentAudio() {
        if (webLock.silentAudio) return webLock.silentAudio;
        const url = buildSilentWavUrl();
        if (!url) return null;
        try {
            const a = new Audio(url);
            a.loop = true;
            a.volume = 0.01;
            a.setAttribute('playsinline', '');
            webLock.silentAudio = a;
            return a;
        } catch (_) {
            return null;
        }
    }

    function bindMediaSessionHandlers() {
        if (!webLock.mediaSupported) return;
        const safeSet = (action, fn) => {
            try { navigator.mediaSession.setActionHandler(action, fn); } catch (_) {}
        };
        safeSet('play', () => {
            if (state.status === 'paused') resumeSession();
            else if (state.status === 'idle') startSession();
        });
        safeSet('pause', () => {
            if (state.status === 'running') pauseSession();
        });
        safeSet('stop', () => {
            if (state.status === 'running' || state.status === 'paused') finishSession(false);
        });
    }

    function syncMediaSession(fromUserGesture) {
        if (!webLock.mediaSupported) return;
        const active = (state.status === 'running' || state.status === 'paused') && state.prefs.mediaSessionEnabled;

        if (!active) {
            if (webLock.silentAudio) {
                try { webLock.silentAudio.pause(); } catch (_) {}
            }
            try {
                navigator.mediaSession.playbackState = 'none';
                navigator.mediaSession.metadata = null;
            } catch (_) {}
            return;
        }

        const audio = ensureSilentAudio();
        if (audio) {
            if (state.status === 'running') {
                if (fromUserGesture || audio.paused) {
                    const p = audio.play();
                    if (p && typeof p.catch === 'function') p.catch(() => {});
                }
            } else {
                try { audio.pause(); } catch (_) {}
            }
        }

        try {
            const part = getSelectedPartObj();
            const sessionTitle = part ? getPartTitle(part) : (state.freeTitle.trim() || 'تمرکز آزاد');
            const phaseLabel = getShortPhaseLabel();
            const clockStr = formatTimerSeconds(getDisplaySeconds());
            const art = buildMediaArtworkUrl();
            if (typeof MediaMetadata !== 'undefined') {
                navigator.mediaSession.metadata = new MediaMetadata({
                    title: `${clockStr} · ${sessionTitle}`,
                    artist: phaseLabel,
                    album: 'tilo Focus',
                    artwork: art ? [{ src: art, sizes: '192x192', type: 'image/png' }] : []
                });
            }
            navigator.mediaSession.playbackState = state.status === 'running' ? 'playing' : 'paused';

            if (!isCountUpActive() && typeof navigator.mediaSession.setPositionState === 'function' && state.totalSec > 0) {
                navigator.mediaSession.setPositionState({
                    duration: Math.max(1, state.totalSec),
                    playbackRate: state.status === 'running' ? 1 : 0,
                    position: Math.max(0, Math.min(state.totalSec, state.elapsedSec))
                });
            }
        } catch (_) {}
    }

    async function closeTimerNotifications() {
        if (webLock.activeNotif) {
            try { webLock.activeNotif.close(); } catch (_) {}
            webLock.activeNotif = null;
        }
        try {
            if ('serviceWorker' in navigator) {
                const reg = await navigator.serviceWorker.getRegistration();
                if (reg && typeof reg.getNotifications === 'function') {
                    const list = await reg.getNotifications({ tag: 'tilo-focus-timer' });
                    list.forEach(n => { try { n.close(); } catch (_) {} });
                }
            }
        } catch (_) {}
    }

    async function syncLockNotification(forceNow, completionText) {
        if (!webLock.notifSupported || getNotifPermission() !== 'granted') return;

        if (completionText) {
            await closeTimerNotifications();
            try {
                if ('serviceWorker' in navigator) {
                    const reg = await navigator.serviceWorker.getRegistration();
                    if (reg && typeof reg.showNotification === 'function') {
                        await reg.showNotification('tilo · پایان فاز تمرکز', {
                            body: completionText,
                            tag: 'tilo-focus-done',
                            renotify: true,
                            silent: !state.prefs.soundEnabled,
                            actions: [{ action: 'open', title: 'باز کردن' }]
                        });
                        return;
                    }
                }
                const n = new Notification('tilo · پایان فاز تمرکز', {
                    body: completionText,
                    tag: 'tilo-focus-done',
                    silent: !state.prefs.soundEnabled
                });
                n.onclick = () => { try { window.focus(); } catch (_) {} n.close(); };
            } catch (_) {}
            return;
        }

        const shouldShow = state.prefs.lockNotifEnabled && (state.status === 'running' || state.status === 'paused');
        if (!shouldShow) {
            await closeTimerNotifications();
            return;
        }

        const now = Date.now();
        if (!forceNow && (now - webLock.lastNotifUpdateAt) < 55000) return;
        webLock.lastNotifUpdateAt = now;

        const part = getSelectedPartObj();
        const sessionTitle = part ? getPartTitle(part) : (state.freeTitle.trim() || 'تمرکز آزاد');
        const clockStr = formatTimerSeconds(getDisplaySeconds());
        const phaseText = getShortPhaseLabel();
        const title = `${clockStr} — ${sessionTitle}`;
        const body = `${phaseText} · تمرکز ثبت‌شده: ${getCurrentFocusMinutes()}m`;

        try {
            if ('serviceWorker' in navigator) {
                const reg = await navigator.serviceWorker.getRegistration();
                if (reg && typeof reg.showNotification === 'function') {
                    await reg.showNotification(title, {
                        body,
                        tag: 'tilo-focus-timer',
                        renotify: false,
                        silent: true,
                        data: { source: 'tilo-timer' },
                        actions: [
                            { action: state.status === 'running' ? 'pause' : 'resume', title: state.status === 'running' ? 'مکث' : 'ادامه' },
                            { action: 'open', title: 'باز کردن' }
                        ]
                    });
                    return;
                }
            }
            const notif = new Notification(title, {
                body,
                tag: 'tilo-focus-timer',
                silent: true
            });
            notif.onclick = () => {
                try { window.focus(); } catch (_) {}
            };
            webLock.activeNotif = notif;
        } catch (_) {}
    }

    async function requestNotificationPermissionFromUser() {
        if (!webLock.notifSupported) {
            showInlineNotice('این مرورگر از اعلان وب پشتیبانی نمی‌کند');
            return false;
        }
        try {
            const res = await Notification.requestPermission();
            if (res === 'granted') {
                state.prefs.lockNotifEnabled = true;
                savePrefs();
                renderSettingsSheet();
                if (state.status === 'running' || state.status === 'paused') syncLockNotification(true);
                showInlineNotice('اعلان قفل صفحه فعال شد');
                return true;
            }
            state.prefs.lockNotifEnabled = false;
            savePrefs();
            renderSettingsSheet();
            showInlineNotice(res === 'denied' ? 'مجوز اعلان رد شد؛ از تنظیمات مرورگر فعال کن' : 'مجوز اعلان تأیید نشد');
            return false;
        } catch (_) {
            showInlineNotice('درخواست مجوز اعلان ناموفق بود');
            return false;
        }
    }

    /* ==================== خواندن و نوشتن پارت‌ها (sp_pro_parts) ==================== */

    function readAllParts() {
        try {
            const raw = localStorage.getItem(PARTS_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) return parsed;
            }
        } catch (_) {}
        try {
            if (window.TiloPlus && window.TiloPlus.vueState && Array.isArray(window.TiloPlus.vueState.parts)) {
                return window.TiloPlus.vueState.parts.slice();
            }
        } catch (_) {}
        return [];
    }

    function isPartDone(p) {
        if (!p) return false;
        const st = String(p.status || '').toLowerCase();
        return st === 'done' || st === 'completed' || st === 'finished' || p.done === true;
    }

    function detectDoneStatusToken(allParts) {
        for (let i = 0; i < allParts.length; i++) {
            const st = String(allParts[i]?.status || '').toLowerCase();
            if (st === 'done' || st === 'completed') return st;
        }
        return 'completed';
    }

    function getPartTitle(p) {
        if (!p) return 'تمرکز آزاد';
        const topic = String(p.topic || p.title || '').trim();
        const subj = Array.isArray(p.subjects) && p.subjects.length ? String(p.subjects[0]).trim() : '';
        if (topic) return topic;
        if (subj) return subj;
        return 'پارت بدون عنوان';
    }

    function getPartSubtitle(p) {
        if (!p) return '';
        const subj = Array.isArray(p.subjects) && p.subjects.length ? p.subjects.join(' · ') : '';
        const type = String(p.type || '').trim();
        return subj || type || '';
    }

    function getTodayParts() {
        const all = readAllParts();
        const todayISO = getTehranTodayISO();
        const todayExactSet = getTodayExactDateStrings();
        const allowDateless = Boolean(state && state.prefs && state.prefs.showDatelessPending);

        const filtered = all.filter(p => {
            if (!p || typeof p !== 'object') return false;
            if (isPartForToday(p, todayISO, todayExactSet)) return true;
            if (allowDateless && !hasAnyPartDate(p) && !isPartDone(p)) return true;
            return false;
        });

        // ترتیب: انجام‌نشده‌های امروز اول، سپس کامل‌شده‌های امروز
        return filtered.sort((a, b) => {
            const doneDiff = Number(isPartDone(a)) - Number(isPartDone(b));
            if (doneDiff !== 0) return doneDiff;
            return Number(isPartForToday(b, todayISO, todayExactSet)) - Number(isPartForToday(a, todayISO, todayExactSet));
        });
    }

    function writeAllParts(nextParts) {
        try {
            const serialized = JSON.stringify(nextParts);
            localStorage.setItem(PARTS_KEY, serialized);

            if (window.TiloPlus && window.TiloPlus.vueState && Array.isArray(window.TiloPlus.vueState.parts)) {
                window.TiloPlus.vueState.parts.splice(0, window.TiloPlus.vueState.parts.length, ...nextParts);
            }
            if (window.TiloPlus && typeof window.TiloPlus.reloadParts === 'function') {
                window.TiloPlus.reloadParts();
            }
            try {
                window.dispatchEvent(new CustomEvent('tilo:parts-updated', { detail: { parts: nextParts } }));
                window.dispatchEvent(new StorageEvent('storage', { key: PARTS_KEY, newValue: serialized }));
            } catch (_) {}
            return true;
        } catch (err) {
            console.warn('tilo-timer: failed saving sp_pro_parts', err);
            return false;
        }
    }

    function syncPlannerBlockDone(sourceBlockId) {
        if (!sourceBlockId) return;
        try {
            const raw = localStorage.getItem(PLANNER_KEY);
            if (!raw) return;
            const store = JSON.parse(raw);
            if (!store || !Array.isArray(store.blocks)) return;
            const blk = store.blocks.find(b => b && b.id === sourceBlockId);
            if (!blk || blk.done) return;
            blk.done = true;
            store.updatedAt = Date.now();
            const serialized = JSON.stringify(store);
            localStorage.setItem(PLANNER_KEY, serialized);
            window.dispatchEvent(new CustomEvent('tilo:planner-updated', { detail: store }));
        } catch (_) {}
    }

    function recordSessionToStorage(partId, focusedMinutes, markDone, freeTitle) {
        const mins = Math.max(1, Math.round(Number(focusedMinutes) || 0));
        const all = readAllParts();
        const doneToken = detectDoneStatusToken(all);

        if (partId !== null && partId !== undefined && partId !== '') {
            const idx = all.findIndex(p => p && String(p.id) === String(partId));
            if (idx !== -1) {
                const target = { ...all[idx] };
                target.realTime = Math.max(0, Number(target.realTime) || 0) + mins;
                if (markDone) {
                    target.status = doneToken;
                    target.completedAt = Date.now();
                }
                all[idx] = target;
                const ok = writeAllParts(all);
                if (ok && markDone && target.sourceBlockId) {
                    syncPlannerBlockDone(target.sourceBlockId);
                }
                return ok;
            }
        }

        const todayISO = getTehranTodayISO();
        const todayFa = getTehranTodayFa();
        const cleanTitle = String(freeTitle || '').trim() || 'تمرکز آزاد';
        const newPart = {
            id: Date.now(),
            dateISO: todayISO,
            dateStr: todayFa,
            isNonStudy: false,
            isLife: false,
            subjects: ['تمرکز آزاد'],
            topic: cleanTitle,
            description: 'ثبت‌شده از تایمر تمرکز',
            type: 'جلسه تمرکز آزاد',
            category: 'deep',
            plannedTime: Math.max(mins, Number(state.prefs.mode === 'pomodoro' ? state.prefs.focusMin : state.prefs.freeTargetMin) || mins),
            realTime: mins,
            descriptiveCount: 0,
            status: doneToken,
            completedAt: Date.now(),
            tests: { correct: 0, wrong: 0, unanswered: 0, total: 0 }
        };
        return writeAllParts([newPart, ...all]);
    }

    function savePartModalToStorage(form, markDoneOverride) {
        if (!form) return { ok: false, part: null };
        const all = readAllParts();
        const doneToken = detectDoneStatusToken(all);
        const realTime = Math.max(0, Math.round(Number(toEnDigits(form.realTime)) || 0));
        const descriptiveCount = Math.max(0, Math.round(Number(toEnDigits(form.descriptiveCount)) || 0));
        const correct = Math.max(0, Math.round(Number(toEnDigits(form.correct)) || 0));
        const wrong = Math.max(0, Math.round(Number(toEnDigits(form.wrong)) || 0));
        const unanswered = Math.max(0, Math.round(Number(toEnDigits(form.unanswered)) || 0));
        const total = correct + wrong + unanswered;
        const cleanTitle = String(form.title || '').trim() || 'تمرکز آزاد';
        const cleanNote = String(form.note || '').trim();
        const markDone = markDoneOverride !== undefined ? Boolean(markDoneOverride) : Boolean(form.markDone);

        if (form.partId !== null && form.partId !== undefined && form.partId !== '') {
            const idx = all.findIndex(p => p && String(p.id) === String(form.partId));
            if (idx !== -1) {
                const prev = all[idx];
                const updated = {
                    ...prev,
                    topic: cleanTitle,
                    ...(prev.title !== undefined ? { title: cleanTitle } : {}),
                    description: cleanNote,
                    ...(prev.note !== undefined ? { note: cleanNote } : {}),
                    realTime,
                    descriptiveCount,
                    ...(prev.descriptive !== undefined ? { descriptive: descriptiveCount } : {}),
                    status: markDone ? doneToken : 'pending',
                    tests: {
                        ...(prev.tests && typeof prev.tests === 'object' ? prev.tests : {}),
                        correct,
                        wrong,
                        unanswered,
                        total
                    }
                };
                if (markDone) {
                    updated.completedAt = Date.now();
                } else {
                    delete updated.completedAt;
                    if (updated.done !== undefined) updated.done = false;
                }
                all[idx] = updated;
                const ok = writeAllParts(all);
                if (ok) {
                    if (markDone && updated.sourceBlockId) syncPlannerBlockDone(updated.sourceBlockId);
                    try {
                        window.dispatchEvent(new CustomEvent('tilo:part-completed', { detail: { part: updated, completed: markDone } }));
                    } catch (_) {}
                }
                return { ok, part: updated };
            }
        }

        // ثبت جلسه تمرکز آزاد به عنوان پارت جدید در sp_pro_parts برای امروز تهران
        const todayISO = getTehranTodayISO();
        const todayFa = getTehranTodayFa();
        const plannedBase = Number(form.plannedTime) || Number(state.prefs.mode === 'pomodoro' ? state.prefs.focusMin : state.prefs.freeTargetMin) || Math.max(1, realTime);
        const created = {
            id: Date.now(),
            dateISO: todayISO,
            dateStr: todayFa,
            isNonStudy: false,
            isLife: false,
            subjects: ['تمرکز آزاد'],
            topic: cleanTitle,
            description: cleanNote || 'ثبت‌شده از تایمر تمرکز',
            type: 'جلسه تمرکز آزاد',
            category: 'deep',
            plannedTime: Math.max(1, Math.round(plannedBase)),
            realTime: Math.max(1, realTime),
            descriptiveCount,
            status: markDone ? doneToken : 'pending',
            ...(markDone ? { completedAt: Date.now() } : {}),
            tests: { correct, wrong, unanswered, total }
        };
        const ok = writeAllParts([created, ...all]);
        if (ok) {
            try {
                window.dispatchEvent(new CustomEvent('tilo:part-completed', { detail: { part: created, completed: markDone } }));
            } catch (_) {}
        }
        return { ok, part: created };
    }

    /* ==================== تنظیمات و بازیابی جلسه ==================== */

    function loadPrefs() {
        try {
            const raw = localStorage.getItem(PREFS_KEY);
            const p = raw ? JSON.parse(raw) : {};
            const clamp = (v, min, max, def) => {
                const n = Math.round(Number(v));
                return Number.isFinite(n) && n >= min && n <= max ? n : def;
            };
            return {
                mode: p.mode === 'free' ? 'free' : 'pomodoro',
                noBreak: Boolean(p.noBreak),
                freeDir: p.freeDir === 'countup' ? 'countup' : 'countdown',
                focusMin: clamp(p.focusMin, 5, 180, DEFAULT_PREFS.focusMin),
                shortBreakMin: clamp(p.shortBreakMin, 1, 60, DEFAULT_PREFS.shortBreakMin),
                longBreakMin: clamp(p.longBreakMin, 5, 90, DEFAULT_PREFS.longBreakMin),
                roundsTotal: clamp(p.roundsTotal, 1, 10, DEFAULT_PREFS.roundsTotal),
                freeTargetMin: clamp(p.freeTargetMin, 5, 300, DEFAULT_PREFS.freeTargetMin),
                soundEnabled: p.soundEnabled !== false,
                autoNextBreak: Boolean(p.autoNextBreak),
                wakeLockEnabled: p.wakeLockEnabled !== false,
                lockNotifEnabled: Boolean(p.lockNotifEnabled && getNotifPermission() === 'granted'),
                mediaSessionEnabled: p.mediaSessionEnabled !== false,
                showDatelessPending: Boolean(p.showDatelessPending)
            };
        } catch (_) {
            return { ...DEFAULT_PREFS };
        }
    }

    function savePrefs() {
        try { localStorage.setItem(PREFS_KEY, JSON.stringify(state.prefs)); } catch (_) {}
    }

    function getPhaseTotalSec(mode, phase, prefs, round) {
        if (mode === 'pomodoro') {
            if (phase === 'break' && !prefs.noBreak) {
                const isLong = round > 0 && (round % prefs.roundsTotal === 0);
                return (isLong ? prefs.longBreakMin : prefs.shortBreakMin) * 60;
            }
            return prefs.focusMin * 60;
        }
        return prefs.freeTargetMin * 60;
    }

    /* ==================== وضعیت اصلی تایمر ==================== */

    const initialPrefs = loadPrefs();

    const state = {
        prefs: initialPrefs,
        status: 'idle',           // 'idle' | 'running' | 'paused' | 'finished'
        phase: 'focus',           // 'focus' | 'break'
        round: 1,
        selectedPartId: null,
        freeTitle: '',
        totalSec: getPhaseTotalSec(initialPrefs.mode, 'focus', initialPrefs, 1),
        elapsedSec: 0,
        lastTickAt: 0,
        sessionStartedAt: 0,
        focusAccumSec: 0,
        pauseCount: 0,
        confirmCancel: false,
        settingsOpen: false,
        partModal: null,          // { partId, fromFinish, title, subtitle, plannedTime, addedFocusMin, realTime, correct, wrong, unanswered, note, markDone, isNonStudy }
        showCompletedParts: false,
        savedFeedback: '',
        errorMsg: '',
        lastFinishedInfo: null,
        tickInterval: null
    };

    function persistSession() {
        try {
            const payload = {
                isRunning: state.status === 'running',
                status: state.status,
                phase: state.phase,
                round: state.round,
                selectedPartId: state.selectedPartId,
                freeTitle: state.freeTitle,
                totalSec: state.totalSec,
                elapsedSec: state.elapsedSec,
                lastTickAt: state.lastTickAt,
                sessionStartedAt: state.sessionStartedAt,
                focusAccumSec: state.focusAccumSec,
                pauseCount: state.pauseCount,
                lastFinishedInfo: state.lastFinishedInfo
            };
            localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
        } catch (_) {}
    }

    function restoreSession() {
        try {
            const raw = localStorage.getItem(SESSION_KEY);
            if (!raw) return;
            const s = JSON.parse(raw);
            if (!s || typeof s !== 'object') return;
            if (!['idle', 'running', 'paused', 'finished'].includes(s.status)) return;

            state.status = s.status;
            state.phase = (s.phase === 'break' && !state.prefs.noBreak) ? 'break' : 'focus';
            state.round = Math.max(1, Number(s.round) || 1);
            state.selectedPartId = s.selectedPartId ?? null;
            state.freeTitle = String(s.freeTitle || '');
            state.totalSec = Math.max(60, Number(s.totalSec) || getPhaseTotalSec(state.prefs.mode, state.phase, state.prefs, state.round));
            state.elapsedSec = Math.max(0, Number(s.elapsedSec) || 0);
            state.lastTickAt = Number(s.lastTickAt) || 0;
            state.sessionStartedAt = Number(s.sessionStartedAt) || 0;
            state.focusAccumSec = Math.max(0, Number(s.focusAccumSec) || 0);
            state.pauseCount = Math.max(0, Number(s.pauseCount) || 0);
            state.lastFinishedInfo = s.lastFinishedInfo || null;

            if (state.status === 'running' && state.lastTickAt > 0) {
                const delta = Math.max(0, Math.floor((Date.now() - state.lastTickAt) / 1000));
                applyElapsedDelta(delta);
                if (state.status === 'running') {
                    startTickLoop();
                    requestWakeLockSafe();
                }
            }
        } catch (_) {}
    }

    /* ==================== منطق تایمر ==================== */

    function getSelectedPartObj() {
        if (state.selectedPartId === null || state.selectedPartId === undefined) return null;
        return readAllParts().find(p => p && String(p.id) === String(state.selectedPartId)) || null;
    }

    function getActiveModeKey() {
        if (state.prefs.mode === 'free') return 'free';
        return state.prefs.noBreak ? 'nobreak' : 'pomodoro';
    }

    function isCountUpActive() {
        return state.prefs.mode === 'free' && state.prefs.freeDir === 'countup';
    }

    function getDisplaySeconds() {
        if (isCountUpActive()) return state.elapsedSec;
        return Math.max(0, state.totalSec - state.elapsedSec);
    }

    function getProgressRatio() {
        if (state.status === 'finished') return 1;
        if (state.totalSec <= 0) return 0;
        return Math.max(0, Math.min(1, state.elapsedSec / state.totalSec));
    }

    function getCurrentFocusMinutes() {
        return Math.floor(state.focusAccumSec / 60);
    }

    function getShortPhaseLabel() {
        if (state.status === 'finished') return 'پایان جلسه';
        const modeKey = getActiveModeKey();
        if (state.status === 'paused') {
            if (modeKey === 'pomodoro') return `متوقف · ${state.phase === 'break' ? 'استراحت' : 'تمرکز'} ${state.round}/${state.prefs.roundsTotal}`;
            if (modeKey === 'nobreak') return 'متوقف · بدون استراحت';
            return 'متوقف · آزاد';
        }
        if (modeKey === 'pomodoro') {
            return `${state.phase === 'break' ? 'استراحت' : 'تمرکز'} · دور ${state.round} از ${state.prefs.roundsTotal}`;
        }
        if (modeKey === 'nobreak') return 'تمرکز پیوسته · بدون استراحت';
        return isCountUpActive() ? `آزاد پیش‌رونده · هدف ${state.prefs.freeTargetMin}m` : `آزاد معکوس · هدف ${state.prefs.freeTargetMin}m`;
    }

    function stopTickLoop() {
        if (state.tickInterval) {
            clearInterval(state.tickInterval);
            state.tickInterval = null;
        }
    }

    function applyElapsedDelta(deltaSec) {
        if (deltaSec <= 0 || state.status !== 'running') return;
        const countUp = isCountUpActive();

        if (countUp) {
            state.elapsedSec += deltaSec;
            state.focusAccumSec += deltaSec;
            state.lastTickAt = Date.now();
            return;
        }

        const remaining = Math.max(0, state.totalSec - state.elapsedSec);
        const step = Math.min(deltaSec, remaining);
        state.elapsedSec += step;
        if (state.phase === 'focus') state.focusAccumSec += step;
        state.lastTickAt = Date.now();

        if (state.elapsedSec >= state.totalSec) {
            handlePhaseCompleted();
        }
    }

    function handlePhaseCompleted() {
        playCalmChime();
        try { if (navigator.vibrate) navigator.vibrate([35, 55, 35]); } catch (_) {}

        // حالت بدون استراحت: هرگز وارد فاز break نشو -> مستقیم پایان جلسه
        if (state.prefs.mode === 'pomodoro' && state.prefs.noBreak) {
            finishSession(true);
            return;
        }

        if (state.prefs.mode === 'pomodoro') {
            if (state.phase === 'focus') {
                if (state.round >= state.prefs.roundsTotal) {
                    finishSession(true);
                    return;
                }
                state.phase = 'break';
                state.elapsedSec = 0;
                state.totalSec = getPhaseTotalSec('pomodoro', 'break', state.prefs, state.round);
                if (state.prefs.autoNextBreak) {
                    state.lastTickAt = Date.now();
                    persistSession();
                    syncMediaSession(false);
                    syncLockNotification(true);
                    renderAll();
                } else {
                    stopTickLoop();
                    state.status = 'paused';
                    releaseWakeLockSafe();
                    persistSession();
                    syncMediaSession(false);
                    syncLockNotification(true, 'فاز تمرکز تمام شد — آماده استراحت');
                    renderAll();
                    showInlineNotice('تمرکز تمام شد — برای شروع استراحت ادامه را بزن');
                }
                return;
            } else {
                state.phase = 'focus';
                state.round = Math.min(state.prefs.roundsTotal, state.round + 1);
                state.elapsedSec = 0;
                state.totalSec = getPhaseTotalSec('pomodoro', 'focus', state.prefs, state.round);
                stopTickLoop();
                state.status = 'paused';
                releaseWakeLockSafe();
                persistSession();
                syncMediaSession(false);
                syncLockNotification(true, `استراحت تمام شد — آماده دور ${state.round}`);
                renderAll();
                showInlineNotice(`استراحت تمام شد — آماده دور ${state.round} تمرکز`);
                return;
            }
        }

        finishSession(true);
    }

    function startTickLoop() {
        stopTickLoop();
        state.lastTickAt = Date.now();
        state.tickInterval = setInterval(() => {
            if (state.status !== 'running') { stopTickLoop(); return; }
            const now = Date.now();
            const delta = Math.floor((now - state.lastTickAt) / 1000);
            if (delta >= 1) {
                applyElapsedDelta(delta);
                persistSession();
                updateLiveClockDOM();
                syncMediaSession(false);
                syncLockNotification(false);
            }
        }, 500);
    }

    function startSession() {
        state.errorMsg = '';
        state.confirmCancel = false;
        state.savedFeedback = '';

        if (state.status === 'idle' || state.status === 'finished') {
            state.phase = 'focus';
            state.round = 1;
            state.elapsedSec = 0;
            state.focusAccumSec = 0;
            state.pauseCount = 0;
            state.sessionStartedAt = Date.now();
            state.lastFinishedInfo = null;
            state.totalSec = getPhaseTotalSec(state.prefs.mode, 'focus', state.prefs, 1);
        }

        state.status = 'running';
        state.lastTickAt = Date.now();
        startTickLoop();
        requestWakeLockSafe();
        syncMediaSession(true);
        syncLockNotification(true);
        persistSession();
        renderAll();
    }

    function pauseSession() {
        if (state.status !== 'running') return;
        const delta = Math.max(0, Math.floor((Date.now() - state.lastTickAt) / 1000));
        if (delta > 0) applyElapsedDelta(delta);
        if (state.status !== 'running') return;
        stopTickLoop();
        state.status = 'paused';
        state.pauseCount += 1;
        state.confirmCancel = false;
        releaseWakeLockSafe();
        syncMediaSession(false);
        syncLockNotification(true);
        persistSession();
        renderAll();
    }

    function resumeSession() {
        if (state.status !== 'paused') return;
        state.errorMsg = '';
        state.confirmCancel = false;
        if (!state.sessionStartedAt) state.sessionStartedAt = Date.now();
        state.status = 'running';
        startTickLoop();
        requestWakeLockSafe();
        syncMediaSession(true);
        syncLockNotification(true);
        persistSession();
        renderAll();
    }

    function addFiveMinutes() {
        state.confirmCancel = false;
        state.totalSec = Math.min(360 * 60, state.totalSec + 5 * 60);
        if (state.status === 'idle') {
            if (state.prefs.mode === 'pomodoro' && state.phase === 'focus') {
                state.prefs.focusMin = Math.min(180, Math.round(state.totalSec / 60));
            } else if (state.prefs.mode === 'free') {
                state.prefs.freeTargetMin = Math.min(300, Math.round(state.totalSec / 60));
            }
            savePrefs();
        }
        persistSession();
        updateLiveClockDOM();
        if (state.status === 'running' || state.status === 'paused') {
            syncMediaSession(false);
            syncLockNotification(true);
        }
        renderAll();
        showInlineNotice('+5 دقیقه اضافه شد');
    }

    function skipCurrentPhase() {
        if (state.prefs.mode !== 'pomodoro' || state.prefs.noBreak) return;
        if (state.status !== 'running' && state.status !== 'paused') return;
        if (state.phase === 'break') {
            state.phase = 'focus';
            state.round = Math.min(state.prefs.roundsTotal, state.round + 1);
            state.elapsedSec = 0;
            state.totalSec = getPhaseTotalSec('pomodoro', 'focus', state.prefs, state.round);
            state.lastTickAt = Date.now();
            persistSession();
            syncMediaSession(false);
            syncLockNotification(true);
            renderAll();
            showInlineNotice(`شروع دور ${state.round} تمرکز`);
        } else {
            state.phase = 'break';
            state.elapsedSec = 0;
            state.totalSec = getPhaseTotalSec('pomodoro', 'break', state.prefs, state.round);
            state.lastTickAt = Date.now();
            persistSession();
            syncMediaSession(false);
            syncLockNotification(true);
            renderAll();
            showInlineNotice('ورود به استراحت');
        }
    }


    function openPartModal(partId, opts) {
        const options = opts || {};
        const fromFinish = Boolean(options.fromFinish);
        const addedFocusMin = Math.max(0, Math.round(Number(options.addedFocusMin) || 0));
        const all = readAllParts();
        const existing = (partId !== null && partId !== undefined && partId !== '' && partId !== 'free')
            ? all.find(p => p && String(p.id) === String(partId))
            : null;

        const baseReal = existing ? Math.max(0, Math.round(Number(existing.realTime) || 0)) : 0;
        const suggestedReal = fromFinish
            ? (existing ? baseReal + Math.max(1, addedFocusMin) : Math.max(1, addedFocusMin))
            : (baseReal || (existing ? Math.round(Number(existing.plannedTime) || 0) : 0));

        const tests = (existing && existing.tests && typeof existing.tests === 'object') ? existing.tests : {};
        const isNonStudy = Boolean(existing && (existing.isNonStudy || existing.isLife || existing.category === 'recovery' || existing.category === 'health'));
        const existingDesc = existing
            ? (existing.descriptiveCount !== undefined && existing.descriptiveCount !== null
                ? existing.descriptiveCount
                : (existing.descriptive !== undefined && existing.descriptive !== null ? existing.descriptive : 0))
            : 0;

        state.partModal = {
            partId: existing ? existing.id : null,
            fromFinish,
            title: existing ? getPartTitle(existing) : (String(options.fallbackTitle || state.freeTitle || '').trim() || 'تمرکز آزاد'),
            subtitle: existing ? getPartSubtitle(existing) : 'جلسه تمرکز آزاد',
            plannedTime: existing ? Math.max(0, Math.round(Number(existing.plannedTime) || 0)) : Math.max(0, Math.round(Number(state.prefs.mode === 'pomodoro' ? state.prefs.focusMin : state.prefs.freeTargetMin) || 0)),
            addedFocusMin: fromFinish ? Math.max(1, addedFocusMin) : 0,
            realTime: suggestedReal,
            descriptiveCount: Math.max(0, Math.round(Number(toEnDigits(existingDesc)) || 0)),
            correct: Math.max(0, Math.round(Number(toEnDigits(tests.correct)) || 0)),
            wrong: Math.max(0, Math.round(Number(toEnDigits(tests.wrong)) || 0)),
            unanswered: Math.max(0, Math.round(Number(toEnDigits(tests.unanswered)) || 0)),
            note: existing ? String(existing.description || existing.note || '').trim() : '',
            markDone: fromFinish ? true : (existing ? isPartDone(existing) : true),
            isNonStudy,
            error: ''
        };

        try {
            window.dispatchEvent(new CustomEvent('tilo:open-part-modal', {
                detail: { partId: state.partModal.partId, realTime: state.partModal.realTime, fromFinish }
            }));
        } catch (_) {}

        renderPartModal();
    }

    function closePartModal() {
        if (!state.partModal) return;
        state.partModal = null;
        renderPartModal();
    }

    function finishSession(fromAutoComplete) {
        if (state.status === 'running') {
            const delta = Math.max(0, Math.floor((Date.now() - state.lastTickAt) / 1000));
            if (delta > 0 && !fromAutoComplete) {
                state.elapsedSec += delta;
                if (state.phase === 'focus') state.focusAccumSec += delta;
            }
        }
        stopTickLoop();
        releaseWakeLockSafe();

        const part = getSelectedPartObj();
        const focusMin = Math.max(state.focusAccumSec >= 15 ? 1 : 0, Math.round(state.focusAccumSec / 60));

        state.status = 'finished';
        state.confirmCancel = false;
        state.lastFinishedInfo = {
            startedAt: state.sessionStartedAt || Date.now(),
            focusMin,
            focusSec: state.focusAccumSec,
            pauseCount: state.pauseCount,
            partId: part ? part.id : null,
            partTitle: part ? getPartTitle(part) : (state.freeTitle.trim() || 'تمرکز آزاد'),
            saved: false
        };
        syncMediaSession(false);
        if (fromAutoComplete) {
            syncLockNotification(true, `${state.lastFinishedInfo.partTitle} · ${focusMin}m تمرکز کامل شد`);
        } else {
            closeTimerNotifications();
        }
        persistSession();
        renderAll();

        // اطلاع‌رسانی به Vue و باز کردن مستقیم مودال «ویرایش پارت» با زمان تمرکز محاسبه‌شده
        try {
            window.dispatchEvent(new CustomEvent('tilo:timer-finished', {
                detail: {
                    partId: state.lastFinishedInfo.partId,
                    focusedMinutes: Math.max(1, focusMin),
                    startedAt: state.lastFinishedInfo.startedAt,
                    pauseCount: state.lastFinishedInfo.pauseCount
                }
            }));
        } catch (_) {}

        openPartModal(state.lastFinishedInfo.partId, {
            fromFinish: true,
            addedFocusMin: Math.max(1, focusMin),
            fallbackTitle: state.lastFinishedInfo.partTitle
        });
    }

    function cancelWithoutSaving(force) {
        if (state.status === 'idle') return;
        if (!force && state.focusAccumSec >= 60 && !state.confirmCancel) {
            state.confirmCancel = true;
            renderAll();
            return;
        }
        stopTickLoop();
        releaseWakeLockSafe();
        closeTimerNotifications();
        state.status = 'idle';
        state.phase = 'focus';
        state.round = 1;
        state.elapsedSec = 0;
        state.focusAccumSec = 0;
        state.pauseCount = 0;
        state.sessionStartedAt = 0;
        state.confirmCancel = false;
        state.lastFinishedInfo = null;
        state.errorMsg = '';
        state.totalSec = getPhaseTotalSec(state.prefs.mode, 'focus', state.prefs, 1);
        syncMediaSession(false);
        persistSession();
        renderAll();
        showInlineNotice('جلسه بدون ثبت لغو شد');
    }

    function resetToIdle() {
        stopTickLoop();
        releaseWakeLockSafe();
        closeTimerNotifications();
        state.status = 'idle';
        state.phase = 'focus';
        state.round = 1;
        state.elapsedSec = 0;
        state.focusAccumSec = 0;
        state.pauseCount = 0;
        state.sessionStartedAt = 0;
        state.confirmCancel = false;
        state.lastFinishedInfo = null;
        state.errorMsg = '';
        state.totalSec = getPhaseTotalSec(state.prefs.mode, 'focus', state.prefs, 1);
        syncMediaSession(false);
        persistSession();
        renderAll();
    }

    function selectPart(partId) {
        if (state.status === 'running' || state.status === 'paused') {
            showInlineNotice('برای تغییر پارت ابتدا جلسه فعلی را تمام یا لغو کن');
            return;
        }
        if (partId === null || partId === '' || partId === 'free') {
            state.selectedPartId = null;
        } else {
            const p = readAllParts().find(x => x && String(x.id) === String(partId));
            if (!p) return;
            state.selectedPartId = p.id;
            const planned = Math.round(Number(p.plannedTime) || 0);
            if (planned >= 5 && planned <= 300) {
                if (state.prefs.mode === 'free') {
                    state.prefs.freeTargetMin = planned;
                    savePrefs();
                } else if (state.prefs.noBreak) {
                    state.prefs.focusMin = Math.min(180, planned);
                    savePrefs();
                }
            }
        }
        if (state.status === 'finished') state.status = 'idle';
        state.elapsedSec = 0;
        state.totalSec = getPhaseTotalSec(state.prefs.mode, 'focus', state.prefs, 1);
        persistSession();
        renderAll();
    }

    function switchModePreset(modeKey) {
        if (state.status === 'running' || state.status === 'paused') {
            showInlineNotice('حین اجرای جلسه نمی‌توان حالت را عوض کرد');
            return;
        }
        if (modeKey === 'pomodoro') {
            state.prefs.mode = 'pomodoro';
            state.prefs.noBreak = false;
        } else if (modeKey === 'nobreak') {
            state.prefs.mode = 'pomodoro';
            state.prefs.noBreak = true;
        } else if (modeKey === 'free') {
            state.prefs.mode = 'free';
        } else {
            return;
        }
        savePrefs();
        if (state.status === 'finished') state.status = 'idle';
        state.phase = 'focus';
        state.round = 1;
        state.elapsedSec = 0;
        state.totalSec = getPhaseTotalSec(state.prefs.mode, 'focus', state.prefs, 1);
        persistSession();
        renderAll();
    }

    /* ==================== پیام آرام کوتاه ==================== */

    let noticeTimer = null;
    function showInlineNotice(msg) {
        state.savedFeedback = toEnDigits(msg);
        clearTimeout(noticeTimer);
        const el = document.getElementById('ttm-notice');
        if (el) {
            el.textContent = state.savedFeedback;
            el.classList.add('is-show');
        }
        noticeTimer = setTimeout(() => {
            state.savedFeedback = '';
            const n = document.getElementById('ttm-notice');
            if (n) n.classList.remove('is-show');
        }, 2800);
    }

    /* ==================== استایل‌ها (Deslop + Soft Matte Glass + Calm Motion) ==================== */

    function injectStyles() {
        if (document.getElementById('ttm-styles')) return;
        const style = document.createElement('style');
        style.id = 'ttm-styles';
        style.textContent = `
            .ttm-legacy-hidden {
                display: none !important;
            }
            .ttm-timer-host {
                overflow: visible !important;
                height: auto !important;
                min-height: 0 !important;
            }

            /* ---------- توکن‌های مات شیشه‌ای سبز/زیتونی tilo ---------- */
            #ttm-root,
            html body > #ttm-sheet-portal,
            html body > #ttm-part-modal-portal {
                --tm-font: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                --tm-mono: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
                --tm-bg: var(--t-bg, #0d1512);
                --tm-text: var(--t-text, #edf3ef);
                --tm-muted: var(--t-muted, #8fa398);
                --tm-accent: var(--t-accent, #7bc69f);
                --tm-accent-solid: var(--t-accent-solid, #2f684e);
                --tm-accent-soft: rgba(123, 198, 159, 0.13);
                --tm-on-accent: var(--t-on-accent, #f7fbf8);
                --tm-break: #84aec2;
                --tm-break-soft: rgba(132, 174, 194, 0.14);
                --tm-pause: #d2b074;
                --tm-pause-soft: rgba(210, 176, 116, 0.14);
                --tm-danger: #df8a82;
                --tm-danger-soft: rgba(223, 138, 130, 0.13);

                /* سطوح Soft Matte Glass بدون نئون */
                --tm-glass: rgba(24, 35, 30, 0.62);
                --tm-glass-strong: rgba(26, 39, 33, 0.78);
                --tm-glass-inset: rgba(14, 22, 18, 0.56);
                --tm-glass-border: rgba(206, 230, 217, 0.11);
                --tm-glass-top: rgba(255, 255, 255, 0.09);
                --tm-glass-shadow: 0 12px 32px rgba(0, 0, 0, 0.28);
                --tm-dial-face: radial-gradient(circle at 50% 24%, rgba(36, 53, 45, 0.76), rgba(16, 25, 21, 0.88));
                --tm-ring-track: rgba(206, 230, 217, 0.09);
                --tm-tick: rgba(206, 230, 217, 0.16);
                --tm-tick-major: rgba(206, 230, 217, 0.34);
                --tm-atmo-1: rgba(74, 138, 106, 0.17);
                --tm-atmo-2: rgba(98, 126, 94, 0.12);
                --tm-ease: cubic-bezier(0.22, 1, 0.36, 1);
            }

            body.tilo-theme-day #ttm-root,
            body.tilo-theme-day > #ttm-sheet-portal,
            body.tilo-theme-day > #ttm-part-modal-portal {
                --tm-bg: var(--t-bg, #eff1eb);
                --tm-text: var(--t-text, #1b2821);
                --tm-muted: var(--t-muted, #5c6e63);
                --tm-accent: var(--t-accent, #2e664c);
                --tm-accent-solid: var(--t-accent-solid, #2d634a);
                --tm-accent-soft: rgba(46, 102, 76, 0.10);
                --tm-on-accent: #ffffff;
                --tm-break: #3a6e85;
                --tm-break-soft: rgba(58, 110, 133, 0.11);
                --tm-pause: #986f2a;
                --tm-pause-soft: rgba(152, 111, 42, 0.11);
                --tm-danger: #b4463e;
                --tm-danger-soft: rgba(180, 70, 62, 0.10);

                --tm-glass: rgba(252, 253, 249, 0.66);
                --tm-glass-strong: rgba(252, 253, 249, 0.84);
                --tm-glass-inset: rgba(226, 232, 223, 0.56);
                --tm-glass-border: rgba(27, 40, 33, 0.09);
                --tm-glass-top: rgba(255, 255, 255, 0.88);
                --tm-glass-shadow: 0 10px 28px rgba(28, 44, 34, 0.07);
                --tm-dial-face: radial-gradient(circle at 50% 22%, rgba(255, 255, 255, 0.90), rgba(235, 240, 232, 0.80));
                --tm-ring-track: rgba(27, 40, 33, 0.08);
                --tm-tick: rgba(27, 40, 33, 0.13);
                --tm-tick-major: rgba(27, 40, 33, 0.28);
                --tm-atmo-1: rgba(70, 130, 98, 0.12);
                --tm-atmo-2: rgba(138, 152, 108, 0.10);
            }

            /* ---------- ظرف اصلی با عمق پس‌زمینه آرام سبز/زیتونی ---------- */
            #ttm-root {
                position: relative;
                width: 100%;
                max-width: 500px;
                margin: 4px auto 0;
                padding: 14px 14px calc(136px + env(safe-area-inset-bottom, 0px));
                border-radius: 26px;
                direction: rtl;
                font-family: var(--tm-font);
                color: var(--tm-text);
                overflow-x: hidden;
                overflow-y: visible;
                background:
                    radial-gradient(ellipse 84% 48% at 50% 10%, var(--tm-atmo-1), transparent 72%),
                    radial-gradient(ellipse 70% 42% at 15% 88%, var(--tm-atmo-2), transparent 70%);
                transition: background 0.35s var(--tm-ease);
            }
            #ttm-root[data-phase="break"] {
                background:
                    radial-gradient(ellipse 84% 48% at 50% 10%, var(--tm-break-soft), transparent 72%),
                    radial-gradient(ellipse 70% 42% at 15% 88%, var(--tm-atmo-2), transparent 70%);
            }
            #ttm-root *, #ttm-root *::before, #ttm-root *::after,
            #ttm-sheet-portal *, #ttm-sheet-portal *::before, #ttm-sheet-portal *::after,
            #ttm-part-modal-portal *, #ttm-part-modal-portal *::before, #ttm-part-modal-portal *::after {
                box-sizing: border-box;
                -webkit-tap-highlight-color: transparent;
            }
            #ttm-root button, #ttm-root input, #ttm-root textarea,
            #ttm-sheet-portal button, #ttm-sheet-portal input,
            #ttm-part-modal-portal button, #ttm-part-modal-portal input, #ttm-part-modal-portal textarea {
                font-family: inherit;
            }
            .ttm-num {
                direction: ltr;
                unicode-bidi: isolate;
                font-variant-numeric: tabular-nums;
            }

            /* ---------- سطح شیشه‌ای مات مشترک ---------- */
            .ttm-glass {
                background: var(--tm-glass);
                border: 1px solid var(--tm-glass-border);
                box-shadow: inset 0 1px 0 var(--tm-glass-top), var(--tm-glass-shadow);
                backdrop-filter: blur(14px) saturate(115%);
                -webkit-backdrop-filter: blur(14px) saturate(115%);
            }
            @supports not (backdrop-filter: blur(1px)) {
                .ttm-glass { background: var(--tm-glass-strong); }
            }

            /* ---------- ۱) هدر مینیمال بدون شلوغی ---------- */
            .ttm-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 2px 4px 10px;
            }
            .ttm-head-info {
                min-width: 0;
                flex: 1;
                text-align: right;
            }
            .ttm-eyebrow {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                font-size: 11px;
                font-weight: 700;
                color: var(--tm-muted);
            }
            .ttm-status-dot {
                width: 6.5px;
                height: 6.5px;
                border-radius: 50%;
                background: var(--tm-muted);
                transition: background-color 0.22s var(--tm-ease);
            }
            #ttm-root[data-status="running"] .ttm-status-dot { background: var(--tm-accent); }
            #ttm-root[data-status="running"][data-phase="break"] .ttm-status-dot { background: var(--tm-break); }
            #ttm-root[data-status="paused"] .ttm-status-dot { background: var(--tm-pause); }
            #ttm-root[data-status="finished"] .ttm-status-dot { background: var(--tm-accent); }

            .ttm-session-title {
                margin: 2px 0 0;
                font-size: 17px;
                font-weight: 800;
                line-height: 1.38;
                color: var(--tm-text);
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .ttm-head-settings {
                flex: none;
                width: 44px;
                height: 44px;
                border-radius: 14px;
                color: var(--tm-muted);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                touch-action: manipulation;
                transition: color 0.16s ease, transform 0.16s var(--tm-ease);
            }
            .ttm-head-settings:hover { color: var(--tm-text); }
            .ttm-head-settings:active { transform: scale(0.94); }

            /* ---------- ۲) لنگر بصری مرکزی: صفحه ساعت شیشه‌ای مات با مقیاس ۶۰ تایی ---------- */
            .ttm-stage {
                display: flex;
                flex-direction: column;
                align-items: center;
                padding: 8px 0 20px;
            }
            .ttm-dial-shell {
                position: relative;
                width: 264px;
                height: 264px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                background: var(--tm-dial-face);
                border: 1px solid var(--tm-glass-border);
                box-shadow:
                    inset 0 1px 0 var(--tm-glass-top),
                    inset 0 -10px 24px rgba(0, 0, 0, 0.14),
                    0 18px 42px rgba(0, 0, 0, 0.22);
                backdrop-filter: blur(16px);
                -webkit-backdrop-filter: blur(16px);
            }
            body.tilo-theme-day .ttm-dial-shell {
                box-shadow:
                    inset 0 2px 0 rgba(255, 255, 255, 0.95),
                    inset 0 -8px 20px rgba(32, 52, 40, 0.05),
                    0 16px 36px rgba(28, 44, 34, 0.09);
            }
            .ttm-ring-svg {
                width: 264px;
                height: 264px;
                overflow: visible;
            }
            .ttm-ring-track {
                fill: none;
                stroke: var(--tm-ring-track);
                stroke-width: 6;
            }
            .ttm-ring-progress {
                fill: none;
                stroke: var(--tm-accent);
                stroke-width: 6;
                stroke-linecap: round;
                transform: rotate(-90deg);
                transform-origin: 132px 132px;
                transition: stroke-dashoffset 0.32s var(--tm-ease), stroke 0.26s var(--tm-ease);
            }
            #ttm-root[data-phase="break"] .ttm-ring-progress { stroke: var(--tm-break); }
            #ttm-root[data-status="paused"] .ttm-ring-progress { stroke: var(--tm-pause); }

            .ttm-ring-dot {
                fill: var(--tm-accent);
                transition: cx 0.32s var(--tm-ease), cy 0.32s var(--tm-ease), fill 0.26s var(--tm-ease), opacity 0.2s ease;
            }
            #ttm-root[data-phase="break"] .ttm-ring-dot { fill: var(--tm-break); }
            #ttm-root[data-status="paused"] .ttm-ring-dot { fill: var(--tm-pause); }
            #ttm-root[data-status="idle"] .ttm-ring-dot { opacity: 0.35; }

            .ttm-tick {
                stroke: var(--tm-tick);
                stroke-width: 1.1;
                stroke-linecap: round;
            }
            .ttm-tick.is-major {
                stroke: var(--tm-tick-major);
                stroke-width: 1.6;
            }

            .ttm-ring-center {
                position: absolute;
                inset: 34px;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                text-align: center;
            }
            .ttm-clock {
                font-family: var(--tm-mono);
                font-size: 54px;
                font-weight: 600;
                letter-spacing: -1.8px;
                line-height: 1.04;
                color: var(--tm-text);
                direction: ltr;
                unicode-bidi: isolate;
                font-variant-numeric: tabular-nums;
                transition: opacity 0.22s var(--tm-ease);
            }
            .ttm-clock.is-long { font-size: 42px; letter-spacing: -1.2px; }
            #ttm-root[data-status="paused"] .ttm-clock { opacity: 0.68; }

            .ttm-phase-caption {
                margin-top: 9px;
                font-size: 12px;
                font-weight: 700;
                color: var(--tm-muted);
                line-height: 1.4;
            }
            .ttm-phase-caption b {
                color: var(--tm-accent);
                font-weight: 800;
            }
            #ttm-root[data-phase="break"] .ttm-phase-caption b { color: var(--tm-break); }
            #ttm-root[data-status="paused"] .ttm-phase-caption b { color: var(--tm-pause); }

            /* نقطه‌های ظریف دور پومودورو */
            .ttm-rounds {
                margin-top: 8px;
                display: inline-flex;
                align-items: center;
                gap: 6px;
                direction: ltr;
            }
            .ttm-round-dot {
                width: 6px;
                height: 6px;
                border-radius: 50%;
                background: var(--tm-tick-major);
                transition: transform 0.2s var(--tm-ease), background-color 0.2s var(--tm-ease);
            }
            .ttm-round-dot.is-done { background: var(--tm-accent); opacity: 0.55; }
            .ttm-round-dot.is-now { background: var(--tm-accent); transform: scale(1.3); }
            #ttm-root[data-phase="break"] .ttm-round-dot.is-now { background: var(--tm-break); }

            /* حالت پایان آرام */
            .ttm-done-ring {
                width: 58px;
                height: 58px;
                border-radius: 50%;
                background: var(--tm-accent-soft);
                color: var(--tm-accent);
                display: flex;
                align-items: center;
                justify-content: center;
                margin-bottom: 10px;
                animation: ttm-fade-in 0.26s var(--tm-ease);
            }
            .ttm-done-title { font-size: 16.5px; font-weight: 800; color: var(--tm-text); }
            .ttm-done-sub { margin-top: 4px; font-size: 12.5px; font-weight: 700; color: var(--tm-muted); }

            /* ---------- ۳) کنترل‌های اصلی بزرگ ---------- */
            .ttm-primary-row {
                display: flex;
                align-items: center;
                gap: 10px;
            }
            .ttm-btn {
                flex: 1;
                min-height: 52px;
                padding: 0 20px;
                border-radius: 16px;
                border: 1px solid transparent;
                font-size: 14.5px;
                font-weight: 800;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                touch-action: manipulation;
                transition: transform 0.16s var(--tm-ease), background-color 0.2s var(--tm-ease), border-color 0.2s ease, opacity 0.2s ease;
            }
            .ttm-btn:active { transform: scale(0.98); }
            .ttm-btn.is-primary {
                background: var(--tm-accent-solid);
                color: var(--tm-on-accent);
                border-color: rgba(255, 255, 255, 0.12);
                box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 8px 20px rgba(0, 0, 0, 0.22);
            }
            body.tilo-theme-day .ttm-btn.is-primary {
                box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 8px 18px rgba(38, 86, 62, 0.20);
            }
            .ttm-btn.is-secondary {
                background: var(--tm-glass);
                color: var(--tm-text);
                border-color: var(--tm-glass-border);
                box-shadow: inset 0 1px 0 var(--tm-glass-top);
                backdrop-filter: blur(12px);
                -webkit-backdrop-filter: blur(12px);
            }

            /* ---------- ۴) ردیف ثانویه آرام (+5m · استراحت/تمرکز · لغو · تنظیمات) ---------- */
            .ttm-secondary-row {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                margin-top: 10px;
                flex-wrap: wrap;
            }
            .ttm-sub-btn {
                min-height: 44px;
                padding: 0 14px;
                border-radius: 13px;
                border: 1px solid var(--tm-glass-border);
                background: var(--tm-glass);
                color: var(--tm-muted);
                font-size: 12.5px;
                font-weight: 700;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                touch-action: manipulation;
                box-shadow: inset 0 1px 0 var(--tm-glass-top);
                transition: color 0.16s ease, border-color 0.16s ease, background-color 0.16s ease, transform 0.15s var(--tm-ease);
            }
            .ttm-sub-btn:hover { color: var(--tm-text); }
            .ttm-sub-btn:active { transform: scale(0.96); }
            .ttm-sub-btn.is-confirm-danger {
                background: var(--tm-danger-soft);
                border-color: var(--tm-danger);
                color: var(--tm-danger);
            }

            /* ---------- پیام آرام و خطا ---------- */
            .ttm-notice {
                margin-top: 10px;
                padding: 8px 12px;
                border-radius: 12px;
                background: var(--tm-accent-soft);
                color: var(--tm-accent);
                font-size: 12px;
                font-weight: 700;
                text-align: center;
                display: none;
            }
            .ttm-notice.is-show { display: block; animation: ttm-fade-in 0.2s var(--tm-ease); }
            .ttm-error {
                margin-top: 10px;
                padding: 9px 12px;
                border-radius: 12px;
                background: var(--tm-danger-soft);
                color: var(--tm-danger);
                font-size: 12px;
                font-weight: 700;
                text-align: center;
            }

            /* ---------- نوار خلاصه جلسه (یکپارچه و بدون شلوغی کارتی) ---------- */
            .ttm-telemetry {
                margin-top: 16px;
                padding: 10px 14px;
                border-radius: 16px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
            }
            .ttm-tel-item {
                flex: 1;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 2px;
            }
            .ttm-tel-item span { font-size: 10.8px; font-weight: 600; color: var(--tm-muted); }
            .ttm-tel-item strong { font-size: 13.5px; font-weight: 800; color: var(--tm-text); }
            .ttm-tel-sep {
                width: 1px;
                height: 24px;
                background: var(--tm-glass-border);
                flex: none;
            }

            /* ---------- پنل ثبت پایان جلسه ---------- */
            .ttm-finish-box {
                margin-top: 14px;
                padding: 14px;
                border-radius: 18px;
                display: flex;
                flex-direction: column;
                gap: 10px;
                animation: ttm-fade-in 0.24s var(--tm-ease);
            }
            .ttm-finish-actions { display: flex; flex-direction: column; gap: 8px; }

            /* ---------- ۵) بخش پایین: سوییچ ۳ حالته + لیست فشرده پارت‌ها ---------- */
            .ttm-dock {
                margin-top: 16px;
                padding: 12px;
                border-radius: 20px;
                display: flex;
                flex-direction: column;
                gap: 12px;
            }
            .ttm-segmented-3 {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 4px;
                padding: 4px;
                border-radius: 13px;
                background: var(--tm-glass-inset);
                border: 1px solid var(--tm-glass-border);
            }
            .ttm-seg-btn {
                min-height: 40px;
                padding: 0 6px;
                border: none;
                border-radius: 10px;
                background: transparent;
                color: var(--tm-muted);
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
                touch-action: manipulation;
                transition: background-color 0.18s var(--tm-ease), color 0.18s ease, box-shadow 0.18s ease;
            }
            .ttm-seg-btn.is-on {
                background: var(--tm-glass-strong);
                color: var(--tm-text);
                box-shadow: inset 0 1px 0 var(--tm-glass-top), 0 2px 6px rgba(0, 0, 0, 0.12);
            }
            .ttm-seg-btn:disabled { opacity: 0.48; cursor: default; }

            .ttm-parts-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 0 2px;
            }
            .ttm-parts-head h3 { margin: 0; font-size: 12.5px; font-weight: 800; color: var(--tm-text); }
            .ttm-link-btn {
                border: none;
                background: transparent;
                color: var(--tm-muted);
                font-size: 11px;
                font-weight: 700;
                cursor: pointer;
                min-height: 34px;
                padding: 0 6px;
            }
            .ttm-parts-list { display: flex; flex-direction: column; gap: 6px; }
            .ttm-active-banner {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 10px 12px;
                border-radius: 14px;
                background: var(--tm-accent-soft);
                border: 1px solid color-mix(in srgb, var(--tm-accent) 34%, var(--tm-glass-border));
            }
            .ttm-active-meta { flex: 1; min-width: 0; text-align: right; }
            .ttm-active-meta span { display: block; font-size: 10.5px; font-weight: 700; color: var(--tm-accent); }
            .ttm-active-meta b {
                display: block;
                margin-top: 2px;
                font-size: 13.5px;
                font-weight: 800;
                color: var(--tm-text);
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .ttm-active-edit {
                flex: none;
                min-height: 40px;
                padding: 0 12px;
                border-radius: 11px;
                border: 1px solid var(--tm-glass-border);
                background: var(--tm-glass-strong);
                color: var(--tm-text);
                font-size: 12px;
                font-weight: 800;
                display: inline-flex;
                align-items: center;
                gap: 5px;
                cursor: pointer;
                touch-action: manipulation;
            }
            .ttm-part-item {
                display: flex;
                align-items: stretch;
                border-radius: 13px;
                border: 1px solid var(--tm-glass-border);
                background: var(--tm-glass-inset);
                overflow: hidden;
                transition: border-color 0.16s var(--tm-ease), background-color 0.16s var(--tm-ease);
            }
            .ttm-part-item.is-selected {
                border-color: var(--tm-accent);
                background: var(--tm-accent-soft);
            }
            .ttm-part-item.is-done { opacity: 0.62; }
            .ttm-part-row {
                flex: 1;
                min-width: 0;
                min-height: 50px;
                padding: 9px 11px;
                border: none;
                background: transparent;
                color: var(--tm-text);
                display: flex;
                align-items: center;
                gap: 10px;
                text-align: right;
                cursor: pointer;
                touch-action: manipulation;
            }
            .ttm-part-edit-btn {
                flex: none;
                min-width: 44px;
                min-height: 50px;
                padding: 0 10px;
                border: none;
                border-right: 1px solid var(--tm-glass-border);
                background: transparent;
                color: var(--tm-muted);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                touch-action: manipulation;
                transition: color 0.16s ease, background-color 0.16s ease;
            }
            .ttm-part-edit-btn:hover, .ttm-part-edit-btn:active {
                color: var(--tm-accent);
                background: rgba(123, 198, 159, 0.08);
            }
            .ttm-radio {
                width: 17px;
                height: 17px;
                border-radius: 50%;
                border: 1.8px solid var(--tm-muted);
                flex: none;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                transition: border-color 0.16s ease, background-color 0.16s ease;
            }
            .ttm-part-item.is-selected .ttm-radio {
                border-color: var(--tm-accent);
                background: var(--tm-accent);
            }
            .ttm-part-item.is-selected .ttm-radio::after {
                content: '';
                width: 5.5px;
                height: 5.5px;
                border-radius: 50%;
                background: var(--tm-on-accent);
            }
            .ttm-part-main { flex: 1; min-width: 0; }
            .ttm-part-title {
                display: block;
                font-size: 13px;
                font-weight: 800;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .ttm-part-item.is-done .ttm-part-title { text-decoration: line-through; }
            .ttm-part-sub {
                display: block;
                font-size: 10.8px;
                color: var(--tm-muted);
                margin-top: 2px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .ttm-part-dur {
                flex: none;
                font-size: 11px;
                font-weight: 800;
                color: var(--tm-muted);
                background: var(--tm-glass);
                border: 1px solid var(--tm-glass-border);
                padding: 3px 8px;
                border-radius: 8px;
            }
            .ttm-part-item.is-selected .ttm-part-dur { color: var(--tm-accent); }
            .ttm-empty-parts {
                padding: 12px;
                border-radius: 12px;
                border: 1px dashed var(--tm-glass-border);
                color: var(--tm-muted);
                font-size: 11.8px;
                line-height: 1.75;
                text-align: center;
            }

            /* ---------- شیت تنظیمات شیشه‌ای مات (مقاوم در برابر body > div:not(#app)) ---------- */
            html body > #ttm-sheet-portal {
                position: fixed !important;
                inset: 0 !important;
                z-index: 2147483150 !important;
                display: none !important;
                pointer-events: none !important;
                align-items: flex-end;
                justify-content: center;
                direction: rtl;
                font-family: var(--tm-font);
                color: var(--tm-text);
            }
            html body > #ttm-sheet-portal.is-open {
                display: flex !important;
                pointer-events: auto !important;
            }
            @media (min-width: 640px) {
                html body > #ttm-sheet-portal { align-items: center; padding: 16px; }
            }
            .ttm-backdrop {
                position: absolute;
                inset: 0;
                background: rgba(6, 11, 8, 0.56);
                animation: ttm-fade-in 0.18s ease;
            }
            .ttm-sheet {
                position: relative;
                width: 100%;
                max-width: 450px;
                max-height: 88dvh;
                background: var(--tm-glass-strong);
                border: 1px solid var(--tm-glass-border);
                border-radius: 22px 22px 0 0;
                display: flex;
                flex-direction: column;
                overflow: hidden;
                padding-bottom: env(safe-area-inset-bottom, 0px);
                box-shadow: inset 0 1px 0 var(--tm-glass-top), 0 -12px 36px rgba(0, 0, 0, 0.30);
                backdrop-filter: blur(18px) saturate(120%);
                -webkit-backdrop-filter: blur(18px) saturate(120%);
                animation: ttm-sheet-in 0.22s var(--tm-ease);
            }
            @media (min-width: 640px) { .ttm-sheet { border-radius: 20px; } }
            .ttm-sheet-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 14px 16px;
                border-bottom: 1px solid var(--tm-glass-border);
            }
            .ttm-sheet-head h3 { margin: 0; font-size: 15px; font-weight: 800; }
            .ttm-icon-close {
                width: 40px;
                height: 40px;
                border-radius: 11px;
                border: 1px solid var(--tm-glass-border);
                background: var(--tm-glass-inset);
                color: var(--tm-text);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
            }
            .ttm-sheet-body {
                padding: 14px 16px 18px;
                overflow-y: auto;
                overscroll-behavior: contain;
                display: flex;
                flex-direction: column;
                gap: 13px;
            }
            .ttm-sheet-divider {
                height: 1px;
                background: var(--tm-glass-border);
                margin: 2px 0;
            }
            .ttm-group-title {
                display: flex;
                align-items: center;
                gap: 6px;
                font-size: 12px;
                font-weight: 800;
                color: var(--tm-text);
            }
            .ttm-field-label {
                display: block;
                font-size: 11.5px;
                font-weight: 700;
                color: var(--tm-muted);
                margin-bottom: 6px;
            }
            .ttm-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
            .ttm-input {
                width: 100%;
                min-height: 44px;
                padding: 9px 12px;
                border-radius: 11px;
                border: 1px solid var(--tm-glass-border);
                background: var(--tm-glass-inset);
                color: var(--tm-text);
                font-size: 15px;
                font-weight: 700;
                outline: none;
            }
            .ttm-input.is-num { text-align: center; direction: ltr; font-variant-numeric: tabular-nums; }
            .ttm-input:focus { border-color: var(--tm-accent); }
            .ttm-chips { display: flex; gap: 6px; flex-wrap: wrap; }
            .ttm-chip {
                min-height: 38px;
                padding: 0 12px;
                border-radius: 10px;
                border: 1px solid var(--tm-glass-border);
                background: var(--tm-glass-inset);
                color: var(--tm-text);
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
                touch-action: manipulation;
            }
            .ttm-chip.is-on {
                background: var(--tm-accent-soft);
                border-color: var(--tm-accent);
                color: var(--tm-accent);
            }
            .ttm-segmented-2 {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 4px;
                padding: 4px;
                border-radius: 12px;
                background: var(--tm-glass-inset);
                border: 1px solid var(--tm-glass-border);
            }
            .ttm-switch-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                min-height: 46px;
                padding: 8px 12px;
                border-radius: 12px;
                border: 1px solid var(--tm-glass-border);
                background: var(--tm-glass-inset);
                font-size: 12.2px;
                font-weight: 700;
                cursor: pointer;
            }
            .ttm-switch-row.is-disabled { opacity: 0.55; cursor: default; }
            .ttm-switch-row input {
                width: 18px;
                height: 18px;
                accent-color: var(--tm-accent-solid);
                cursor: pointer;
                flex: none;
            }
            .ttm-perm-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 10px 12px;
                border-radius: 12px;
                border: 1px solid var(--tm-glass-border);
                background: var(--tm-glass-inset);
            }
            .ttm-perm-meta { flex: 1; min-width: 0; }
            .ttm-perm-meta b { display: block; font-size: 12.2px; font-weight: 800; }
            .ttm-perm-meta span { display: block; font-size: 11px; color: var(--tm-muted); margin-top: 2px; line-height: 1.5; }
            .ttm-mini-action {
                flex: none;
                min-height: 36px;
                padding: 0 11px;
                border-radius: 10px;
                border: 1px solid var(--tm-accent);
                background: var(--tm-accent-soft);
                color: var(--tm-accent);
                font-size: 11.5px;
                font-weight: 800;
                cursor: pointer;
                touch-action: manipulation;
            }
            .ttm-hint-note {
                font-size: 11px;
                color: var(--tm-muted);
                line-height: 1.7;
                margin: 0;
            }


            /* ---------- مودال «ویرایش پارت» (مدرن، آرام، لمسی بزرگ) ---------- */
            html body > #ttm-part-modal-portal {
                position: fixed !important;
                inset: 0 !important;
                z-index: 2147483180 !important;
                display: none !important;
                pointer-events: none !important;
                align-items: flex-end;
                justify-content: center;
                direction: rtl;
                font-family: var(--tm-font);
                color: var(--tm-text);
            }
            html body > #ttm-part-modal-portal.is-open {
                display: flex !important;
                pointer-events: auto !important;
            }
            @media (min-width: 640px) {
                html body > #ttm-part-modal-portal { align-items: center; padding: 18px; }
            }
            .ttm-pm-sheet {
                position: relative;
                width: 100%;
                max-width: 460px;
                max-height: 90dvh;
                background: var(--tm-glass-strong);
                border: 1px solid var(--tm-glass-border);
                border-radius: 24px 24px 0 0;
                display: flex;
                flex-direction: column;
                overflow: hidden;
                padding-bottom: env(safe-area-inset-bottom, 0px);
                box-shadow: inset 0 1px 0 var(--tm-glass-top), 0 -14px 40px rgba(0, 0, 0, 0.34);
                backdrop-filter: blur(20px) saturate(118%);
                -webkit-backdrop-filter: blur(20px) saturate(118%);
                animation: ttm-sheet-in 0.22s var(--tm-ease);
            }
            @media (min-width: 640px) { .ttm-pm-sheet { border-radius: 22px; } }
            .ttm-pm-handle {
                width: 38px;
                height: 4px;
                border-radius: 99px;
                background: var(--tm-glass-border);
                margin: 9px auto 0;
                flex: none;
            }
            .ttm-pm-head {
                display: flex;
                align-items: flex-start;
                justify-content: space-between;
                gap: 10px;
                padding: 12px 16px 12px;
                border-bottom: 1px solid var(--tm-glass-border);
            }
            .ttm-pm-head-text { flex: 1; min-width: 0; text-align: right; }
            .ttm-pm-head-text h3 { margin: 0; font-size: 16px; font-weight: 800; color: var(--tm-text); }
            .ttm-pm-head-text p {
                margin: 3px 0 0;
                font-size: 11.5px;
                font-weight: 600;
                color: var(--tm-muted);
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .ttm-pm-body {
                flex: 1;
                min-height: 0;
                overflow-y: auto;
                overscroll-behavior: contain;
                -webkit-overflow-scrolling: touch;
                padding: 14px 16px 16px;
                display: flex;
                flex-direction: column;
                gap: 14px;
            }
            .ttm-pm-session-pill {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 9px 12px;
                border-radius: 13px;
                background: var(--tm-accent-soft);
                border: 1px solid color-mix(in srgb, var(--tm-accent) 28%, transparent);
                font-size: 12px;
                font-weight: 700;
                color: var(--tm-accent);
            }
            .ttm-pm-stepper {
                display: grid;
                grid-template-columns: 52px minmax(0, 1fr) 52px;
                gap: 8px;
                align-items: center;
            }
            .ttm-step-btn {
                min-height: 48px;
                border-radius: 13px;
                border: 1px solid var(--tm-glass-border);
                background: var(--tm-glass-inset);
                color: var(--tm-text);
                font-size: 13px;
                font-weight: 800;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                touch-action: manipulation;
                transition: transform 0.14s var(--tm-ease), border-color 0.16s ease;
            }
            .ttm-step-btn:active { transform: scale(0.95); border-color: var(--tm-accent); }
            .ttm-pm-time-in {
                min-height: 48px;
                font-size: 20px !important;
                font-weight: 800 !important;
                text-align: center;
                direction: ltr;
                font-variant-numeric: tabular-nums;
            }
            .ttm-tests-grid {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 8px;
            }
            .ttm-test-box {
                display: flex;
                flex-direction: column;
                gap: 5px;
                padding: 9px 8px 8px;
                border-radius: 14px;
                border: 1px solid var(--tm-glass-border);
                background: var(--tm-glass-inset);
                text-align: center;
            }
            .ttm-test-box label {
                font-size: 11px;
                font-weight: 800;
                color: var(--tm-muted);
            }
            .ttm-test-box.is-ok label { color: var(--tm-accent); }
            .ttm-test-box.is-bad label { color: var(--tm-danger); }
            .ttm-test-box input {
                width: 100%;
                min-height: 42px;
                border: 1px solid var(--tm-glass-border);
                border-radius: 10px;
                background: var(--tm-glass);
                color: var(--tm-text);
                text-align: center;
                direction: ltr;
                font-size: 17px;
                font-weight: 800;
                font-variant-numeric: tabular-nums;
                outline: none;
            }
            .ttm-test-box input:focus { border-color: var(--tm-accent); }
            .ttm-tests-summary {
                margin-top: 8px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 8px 12px;
                border-radius: 11px;
                background: var(--tm-glass-inset);
                border: 1px solid var(--tm-glass-border);
                font-size: 12px;
                font-weight: 700;
                color: var(--tm-muted);
            }
            .ttm-tests-summary strong { color: var(--tm-text); font-weight: 800; }
            .ttm-textarea {
                width: 100%;
                min-height: 82px;
                padding: 10px 12px;
                border-radius: 13px;
                border: 1px solid var(--tm-glass-border);
                background: var(--tm-glass-inset);
                color: var(--tm-text);
                font-size: 14px;
                font-weight: 600;
                line-height: 1.7;
                resize: vertical;
                outline: none;
                text-align: right;
                direction: rtl;
            }
            @media (max-width: 767px) {
                .ttm-textarea, .ttm-input { font-size: 16px; }
            }
            .ttm-textarea:focus { border-color: var(--tm-accent); }
            .ttm-req-star {
                color: var(--tm-accent);
                font-weight: 800;
                margin-inline-start: 2px;
            }
            .ttm-pm-foot {
                flex: none;
                display: flex;
                flex-direction: column;
                gap: 8px;
                padding: 12px 16px 14px;
                border-top: 1px solid var(--tm-glass-border);
                background: var(--tm-glass);
            }
            .ttm-pm-foot .ttm-btn {
                width: 100%;
                min-height: 48px;
            }
            .ttm-pm-foot .ttm-btn.is-secondary {
                min-height: 45px;
                font-size: 13.5px;
                color: var(--tm-muted);
            }
            .ttm-pm-foot .ttm-btn.is-secondary:hover {
                color: var(--tm-text);
            }

            /* ---------- زیباسازی غیرمخرب مودال بومی Vue («ویرایش پارت») در تب پارت‌ها ---------- */
            .ttm-vue-modal-polished {
                backdrop-filter: blur(8px) !important;
                -webkit-backdrop-filter: blur(8px) !important;
                background: rgba(8, 13, 10, 0.58) !important;
                z-index: 2147483160 !important;
            }
            .ttm-vue-modal-polished > div {
                border-radius: 22px !important;
                border: 1px solid var(--t-border, rgba(206, 230, 217, 0.14)) !important;
                box-shadow: 0 20px 50px rgba(0, 0, 0, 0.34) !important;
                max-width: 460px !important;
                padding: 18px !important;
            }
            .ttm-vue-modal-polished input,
            .ttm-vue-modal-polished textarea,
            .ttm-vue-modal-polished select {
                min-height: 46px !important;
                border-radius: 12px !important;
                font-variant-numeric: tabular-nums !important;
            }
            .ttm-vue-modal-polished button {
                min-height: 44px !important;
                border-radius: 13px !important;
            }

            @keyframes ttm-fade-in { from { opacity: 0; } to { opacity: 1; } }
            @keyframes ttm-sheet-in { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }

            @media (prefers-reduced-motion: reduce) {
                #ttm-root, #ttm-root *, #ttm-sheet-portal *, #ttm-part-modal-portal * {
                    animation: none !important;
                    transition-duration: 0.01ms !important;
                }
            }
        `;
        document.head.appendChild(style);
    }

    /* ==================== رندر رابط کاربری ==================== */

    function renderRoundsDotsHtml() {
        if (state.prefs.mode !== 'pomodoro' || state.prefs.noBreak) return '';
        let dots = '';
        for (let i = 1; i <= state.prefs.roundsTotal; i++) {
            const cls = i < state.round ? 'is-done' : (i === state.round ? 'is-now' : '');
            dots += `<span class="ttm-round-dot ${cls}"></span>`;
        }
        return `<div class="ttm-rounds" aria-label="دور ${state.round} از ${state.prefs.roundsTotal}">${dots}</div>`;
    }

    function renderMainHtml() {
        const part = getSelectedPartObj();
        const title = part ? getPartTitle(part) : (state.freeTitle.trim() || 'تمرکز آزاد');
        const modeKey = getActiveModeKey();
        const displaySec = getDisplaySeconds();
        const clockText = formatTimerSeconds(displaySec);
        const progress = getProgressRatio();
        const offset = RING_C * (1 - progress);
        const dotPos = getRingDotCoords(progress);

        const isActive = state.status === 'running' || state.status === 'paused';
        const focusMins = state.status === 'finished' && state.lastFinishedInfo
            ? state.lastFinishedInfo.focusMin
            : getCurrentFocusMinutes();
        const startedLabel = state.status === 'finished' && state.lastFinishedInfo
            ? formatClockHHMM(state.lastFinishedInfo.startedAt)
            : formatClockHHMM(state.sessionStartedAt);
        const pauseLabel = state.status === 'finished' && state.lastFinishedInfo
            ? state.lastFinishedInfo.pauseCount
            : state.pauseCount;

        const phaseCaptionHtml = (function () {
            if (state.status === 'paused') {
                return `<b>متوقف</b> · ${modeKey === 'nobreak' ? 'بدون استراحت' : (modeKey === 'free' ? 'آزاد' : (state.phase === 'break' ? 'استراحت' : `دور ${state.round}/${state.prefs.roundsTotal}`))}`;
            }
            if (modeKey === 'nobreak') return `<b>تمرکز پیوسته</b> · بدون استراحت`;
            if (modeKey === 'pomodoro') {
                return `<b>${state.phase === 'break' ? 'استراحت' : 'تمرکز'}</b> · <span class="ttm-num">${state.round}/${state.prefs.roundsTotal}</span>`;
            }
            return `<b>${isCountUpActive() ? 'آزاد پیش‌رونده' : 'آزاد معکوس'}</b> · هدف <span class="ttm-num">${state.prefs.freeTargetMin}m</span>`;
        })();

        const headHtml = `
            <header class="ttm-head">
                <div class="ttm-head-info">
                    <div class="ttm-eyebrow">
                        <span class="ttm-status-dot"></span>
                        <span>${part ? 'پارت انتخاب‌شده' : 'تمرکز آزاد'}</span>
                    </div>
                    <h2 class="ttm-session-title">${escapeHtml(title)}</h2>
                </div>
                <button type="button" class="ttm-head-settings ttm-glass" data-tm-act="open-settings" aria-label="تنظیمات تایمر" title="تنظیمات">${ICONS.sliders}</button>
            </header>
        `;

        const centerContent = state.status === 'finished' && state.lastFinishedInfo
            ? `
                <div class="ttm-done-ring">${ICONS.checkLg}</div>
                <div class="ttm-done-title">جلسه کامل شد</div>
                <div class="ttm-done-sub"><span class="ttm-num">${state.lastFinishedInfo.focusMin}m</span> تمرکز آماده ثبت</div>
            `
            : `
                <div id="ttm-clock" class="ttm-clock ${clockText.length > 5 ? 'is-long' : ''}">${clockText}</div>
                <div class="ttm-phase-caption">${phaseCaptionHtml}</div>
                ${renderRoundsDotsHtml()}
            `;

        const stageHtml = `
            <div class="ttm-stage">
                <div class="ttm-dial-shell">
                    <svg class="ttm-ring-svg" viewBox="0 0 ${RING_SIZE} ${RING_SIZE}" aria-hidden="true">
                        <g>${DIAL_TICKS_SVG}</g>
                        <circle class="ttm-ring-track" cx="${RING_CX}" cy="${RING_CX}" r="${RING_R}" />
                        <circle id="ttm-ring-prog" class="ttm-ring-progress" cx="${RING_CX}" cy="${RING_CX}" r="${RING_R}"
                                stroke-dasharray="${RING_C.toFixed(2)}"
                                stroke-dashoffset="${offset.toFixed(2)}" />
                        ${state.status !== 'finished' ? `<circle id="ttm-ring-dot" class="ttm-ring-dot" cx="${dotPos.x}" cy="${dotPos.y}" r="4.5" />` : ''}
                    </svg>
                    <div class="ttm-ring-center">${centerContent}</div>
                </div>
            </div>
        `;

        let primaryHtml = '';
        if (state.status === 'idle') {
            primaryHtml = `
                <div class="ttm-primary-row">
                    <button type="button" class="ttm-btn is-primary" data-tm-act="start">${ICONS.play}<span>شروع تمرکز</span></button>
                </div>
            `;
        } else if (state.status === 'running') {
            primaryHtml = `
                <div class="ttm-primary-row">
                    <button type="button" class="ttm-btn is-primary" data-tm-act="pause">${ICONS.pause}<span>مکث</span></button>
                    <button type="button" class="ttm-btn is-secondary" data-tm-act="finish">${ICONS.check}<span>اتمام</span></button>
                </div>
            `;
        } else if (state.status === 'paused') {
            primaryHtml = `
                <div class="ttm-primary-row">
                    <button type="button" class="ttm-btn is-primary" data-tm-act="resume">${ICONS.play}<span>ادامه</span></button>
                    <button type="button" class="ttm-btn is-secondary" data-tm-act="finish">${ICONS.check}<span>اتمام</span></button>
                </div>
            `;
        }

        const showSkip = isActive && state.prefs.mode === 'pomodoro' && !state.prefs.noBreak;
        const secondaryHtml = state.status !== 'finished' ? `
            <div class="ttm-secondary-row">
                <button type="button" class="ttm-sub-btn" data-tm-act="add5">${ICONS.plus}<span class="ttm-num">+5m</span></button>
                ${showSkip ? `<button type="button" class="ttm-sub-btn" data-tm-act="skip-phase">${ICONS.skip}<span>${state.phase === 'break' ? 'تمرکز' : 'استراحت'}</span></button>` : ''}
                ${isActive ? `<button type="button" class="ttm-sub-btn ${state.confirmCancel ? 'is-confirm-danger' : ''}" data-tm-act="cancel">${ICONS.x}<span>${state.confirmCancel ? 'تأیید لغو؟' : 'لغو'}</span></button>` : ''}
                <button type="button" class="ttm-sub-btn" data-tm-act="open-settings">${ICONS.sliders}<span>تنظیمات</span></button>
            </div>
        ` : '';

        let finishBoxHtml = '';
        if (state.status === 'finished' && state.lastFinishedInfo) {
            const fin = state.lastFinishedInfo;
            if (fin.saved) {
                finishBoxHtml = `
                    <div class="ttm-finish-box ttm-glass">
                        <div style="font-size:13px; font-weight:800; color:var(--tm-accent); text-align:center;">
                            نتیجه و زمان واقعی جلسه با موفقیت ثبت شد
                        </div>
                        <button type="button" class="ttm-btn is-primary" data-tm-act="new-session">${ICONS.play}<span>جلسه جدید</span></button>
                    </div>
                `;
            } else {
                finishBoxHtml = `
                    <div class="ttm-finish-box ttm-glass">
                        <div class="ttm-finish-actions">
                            <button type="button" class="ttm-btn is-primary" data-tm-act="open-finish-modal">${ICONS.check}<span>باز کردن ثبت و ویرایش پارت (<span class="ttm-num">${Math.max(1, fin.focusMin)}m</span>)</span></button>
                            <button type="button" class="ttm-sub-btn" data-tm-act="new-session" style="width:100%;">شروع جلسه جدید بدون ثبت</button>
                        </div>
                    </div>
                `;
            }
        }

        const telemetryHtml = `
            <div class="ttm-telemetry ttm-glass" aria-label="خلاصه جلسه">
                <div class="ttm-tel-item">
                    <span>زمان شروع</span>
                    <strong id="ttm-m-start" class="ttm-num">${startedLabel}</strong>
                </div>
                <span class="ttm-tel-sep" aria-hidden="true"></span>
                <div class="ttm-tel-item">
                    <span>دقیقه تمرکز</span>
                    <strong id="ttm-m-focus" class="ttm-num">${focusMins}m</strong>
                </div>
                <span class="ttm-tel-sep" aria-hidden="true"></span>
                <div class="ttm-tel-item">
                    <span>تعداد وقفه</span>
                    <strong id="ttm-m-pauses" class="ttm-num">${pauseLabel}</strong>
                </div>
            </div>
        `;

        const todayParts = getTodayParts();
        const pendingParts = todayParts.filter(p => !isPartDone(p));
        const donePartsCount = todayParts.length - pendingParts.length;
        const visibleParts = state.showCompletedParts ? todayParts : pendingParts;

        const activeBannerHtml = part ? `
            <div class="ttm-active-banner">
                <div class="ttm-active-meta">
                    <span>پارت فعال تایمر · <span class="ttm-num">${Math.round(Number(part.realTime) || 0)}/${Math.round(Number(part.plannedTime) || 60)}m</span></span>
                    <b>${escapeHtml(getPartTitle(part))}</b>
                </div>
                <button type="button" class="ttm-active-edit" data-tm-act="edit-part" data-part-id="${escapeHtml(part.id)}">${ICONS.edit}<span>ویرایش / ثبت</span></button>
            </div>
        ` : '';

        const partsListHtml = `
            <div class="ttm-part-item ${state.selectedPartId === null ? 'is-selected' : ''}">
                <button type="button" class="ttm-part-row" data-tm-act="select-part" data-part-id="free">
                    <span class="ttm-radio"></span>
                    <span class="ttm-part-main">
                        <span class="ttm-part-title">تمرکز آزاد (بدون پارت)</span>
                        <span class="ttm-part-sub">شروع سریع بدون وابستگی به لیست امروز</span>
                    </span>
                    <span class="ttm-part-dur ttm-num">${state.prefs.mode === 'pomodoro' ? `${state.prefs.focusMin}m` : `${state.prefs.freeTargetMin}m`}</span>
                </button>
            </div>
            ${visibleParts.length ? visibleParts.map(p => {
                const selected = String(state.selectedPartId) === String(p.id);
                const done = isPartDone(p);
                const planned = Math.round(Number(p.plannedTime) || 0);
                const real = Math.round(Number(p.realTime) || 0);
                const durLabel = real > 0 && planned > 0 ? `${real}/${planned}m` : (planned > 0 ? `${planned}m` : (real > 0 ? `${real}m` : '60m'));
                const sub = getPartSubtitle(p);
                return `
                    <div class="ttm-part-item ${selected ? 'is-selected' : ''} ${done ? 'is-done' : ''}">
                        <button type="button" class="ttm-part-row" data-tm-act="select-part" data-part-id="${escapeHtml(p.id)}">
                            <span class="ttm-radio"></span>
                            <span class="ttm-part-main">
                                <span class="ttm-part-title">${escapeHtml(getPartTitle(p))}</span>
                                ${sub ? `<span class="ttm-part-sub">${escapeHtml(sub)}</span>` : ''}
                            </span>
                            <span class="ttm-part-dur ttm-num">${durLabel}</span>
                        </button>
                        <button type="button" class="ttm-part-edit-btn" data-tm-act="edit-part" data-part-id="${escapeHtml(p.id)}" aria-label="ویرایش و تکمیل پارت" title="ویرایش و ثبت نتیجه">${ICONS.edit}</button>
                    </div>
                `;
            }).join('') : `
                <div class="ttm-empty-parts">
                    ${donePartsCount > 0 ? 'همه پارت‌های امروز کامل شده‌اند. برای دیدنشان روی «نمایش کامل‌شده‌ها» بزن.' : 'پارتی در صف امروز نیست — می‌تونی با تمرکز آزاد شروع کنی.'}
                </div>
            `}
        `;

        const dockHtml = `
            <section class="ttm-dock ttm-glass" id="ttm-today-dock">
                <div class="ttm-segmented-3" role="tablist" aria-label="حالت تایمر">
                    <button type="button" role="tab" class="ttm-seg-btn ${modeKey === 'pomodoro' ? 'is-on' : ''}" data-tm-act="set-mode-key" data-mode-key="pomodoro" ${isActive ? 'disabled' : ''}>پومودورو</button>
                    <button type="button" role="tab" class="ttm-seg-btn ${modeKey === 'nobreak' ? 'is-on' : ''}" data-tm-act="set-mode-key" data-mode-key="nobreak" ${isActive ? 'disabled' : ''}>بدون استراحت</button>
                    <button type="button" role="tab" class="ttm-seg-btn ${modeKey === 'free' ? 'is-on' : ''}" data-tm-act="set-mode-key" data-mode-key="free" ${isActive ? 'disabled' : ''}>آزاد</button>
                </div>

                ${activeBannerHtml}

                <div class="ttm-parts-head">
                    <h3>پارت‌های امروز (<span class="ttm-num">${pendingParts.length}</span>)</h3>
                    ${donePartsCount > 0 ? `<button type="button" class="ttm-link-btn" data-tm-act="toggle-done-parts">${state.showCompletedParts ? 'پنهان کردن کامل‌شده‌ها' : `نمایش کامل‌شده‌ها (${donePartsCount})`}</button>` : ''}
                </div>
                <div class="ttm-parts-list">${partsListHtml}</div>
            </section>
        `;

        return `
            ${headHtml}
            ${stageHtml}
            ${primaryHtml}
            ${secondaryHtml}
            <div id="ttm-notice" class="ttm-notice ${state.savedFeedback ? 'is-show' : ''}">${escapeHtml(state.savedFeedback)}</div>
            ${state.errorMsg ? `<div class="ttm-error">${escapeHtml(state.errorMsg)}</div>` : ''}
            ${finishBoxHtml}
            ${telemetryHtml}
            ${dockHtml}
        `;
    }

    function renderSettingsSheet() {
        let portal = document.getElementById('ttm-sheet-portal');
        if (!portal) {
            portal = document.createElement('section');
            portal.id = 'ttm-sheet-portal';
            portal.setAttribute('role', 'dialog');
            portal.setAttribute('aria-modal', 'true');
            portal.setAttribute('aria-label', 'تنظیمات تایمر');
            portal.addEventListener('click', handlePortalClick);
            portal.addEventListener('change', handlePortalChange);
            document.body.appendChild(portal);
        }

        if (!state.settingsOpen) {
            portal.classList.remove('is-open');
            portal.innerHTML = '';
            return;
        }

        const pr = state.prefs;
        const modeKey = getActiveModeKey();
        const perm = getNotifPermission();

        let timingSection = '';
        if (modeKey === 'pomodoro') {
            timingSection = `
                <div>
                    <span class="ttm-field-label">الگوهای آماده (تمرکز / استراحت)</span>
                    <div class="ttm-chips">
                        ${POMO_PRESETS.map((p, i) => `
                            <button type="button" class="ttm-chip ttm-num ${pr.focusMin === p.focus && pr.shortBreakMin === p.brk ? 'is-on' : ''}" data-tm-act="pomo-preset" data-idx="${i}">${p.label}</button>
                        `).join('')}
                    </div>
                </div>
                <div class="ttm-grid-2">
                    <div>
                        <label class="ttm-field-label" for="ttm-in-focus">تمرکز (دقیقه)</label>
                        <input id="ttm-in-focus" class="ttm-input is-num" type="number" min="5" max="180" value="${pr.focusMin}" />
                    </div>
                    <div>
                        <label class="ttm-field-label" for="ttm-in-break">استراحت کوتاه (دقیقه)</label>
                        <input id="ttm-in-break" class="ttm-input is-num" type="number" min="1" max="60" value="${pr.shortBreakMin}" />
                    </div>
                    <div>
                        <label class="ttm-field-label" for="ttm-in-long">استراحت بلند (دقیقه)</label>
                        <input id="ttm-in-long" class="ttm-input is-num" type="number" min="5" max="90" value="${pr.longBreakMin}" />
                    </div>
                    <div>
                        <label class="ttm-field-label" for="ttm-in-rounds">تعداد دورها</label>
                        <input id="ttm-in-rounds" class="ttm-input is-num" type="number" min="1" max="10" value="${pr.roundsTotal}" />
                    </div>
                </div>
                <label class="ttm-switch-row">
                    <span>حالت بدون استراحت (بعد از تمرکز break نیاید)</span>
                    <input type="checkbox" id="ttm-in-nobreak" ${pr.noBreak ? 'checked' : ''} />
                </label>
                <label class="ttm-switch-row">
                    <span>شروع خودکار استراحت پس از تمرکز</span>
                    <input type="checkbox" id="ttm-in-autobreak" ${pr.autoNextBreak ? 'checked' : ''} />
                </label>
            `;
        } else if (modeKey === 'nobreak') {
            timingSection = `
                <div>
                    <span class="ttm-field-label">مدت تمرکز پیوسته (دقیقه)</span>
                    <div class="ttm-chips">
                        ${FOCUS_ONLY_PRESETS.map(m => `
                            <button type="button" class="ttm-chip ttm-num ${pr.focusMin === m ? 'is-on' : ''}" data-tm-act="nobreak-preset" data-min="${m}">${m}m</button>
                        `).join('')}
                    </div>
                </div>
                <div>
                    <label class="ttm-field-label" for="ttm-in-focus">مدت دلخواه تمرکز (دقیقه)</label>
                    <input id="ttm-in-focus" class="ttm-input is-num" type="number" min="5" max="180" value="${pr.focusMin}" />
                </div>
                <label class="ttm-switch-row">
                    <span>حالت بدون استراحت (بعد از تمرکز break نیاید)</span>
                    <input type="checkbox" id="ttm-in-nobreak" ${pr.noBreak ? 'checked' : ''} />
                </label>
            `;
        } else {
            timingSection = `
                <div>
                    <span class="ttm-field-label">جهت شمارش در حالت آزاد</span>
                    <div class="ttm-segmented-2">
                        <button type="button" class="ttm-seg-btn ${pr.freeDir === 'countdown' ? 'is-on' : ''}" data-tm-act="set-freedir" data-dir="countdown">شمارش معکوس</button>
                        <button type="button" class="ttm-seg-btn ${pr.freeDir === 'countup' ? 'is-on' : ''}" data-tm-act="set-freedir" data-dir="countup">پیش‌رونده (کرنومتر)</button>
                    </div>
                </div>
                <div>
                    <span class="ttm-field-label">مدت هدف سریع (دقیقه)</span>
                    <div class="ttm-chips">
                        ${FREE_PRESETS.map(m => `
                            <button type="button" class="ttm-chip ttm-num ${pr.freeTargetMin === m ? 'is-on' : ''}" data-tm-act="free-preset" data-min="${m}">${m}m</button>
                        `).join('')}
                    </div>
                </div>
                <div>
                    <label class="ttm-field-label" for="ttm-in-target">مدت هدف دلخواه (دقیقه)</label>
                    <input id="ttm-in-target" class="ttm-input is-num" type="number" min="5" max="300" value="${pr.freeTargetMin}" />
                </div>
            `;
        }

        let notifControlHtml = '';
        if (!webLock.notifSupported) {
            notifControlHtml = `
                <div class="ttm-perm-row">
                    <div class="ttm-perm-meta">
                        <b>اعلان زمان باقی‌مانده</b>
                        <span>این مرورگر از اعلان وب پشتیبانی نمی‌کند.</span>
                    </div>
                </div>
            `;
        } else if (perm === 'granted') {
            notifControlHtml = `
                <label class="ttm-switch-row">
                    <span>اعلان زمان باقی‌مانده روی قفل صفحه (Pause / Open)</span>
                    <input type="checkbox" id="ttm-in-locknotif" ${pr.lockNotifEnabled ? 'checked' : ''} />
                </label>
            `;
        } else if (perm === 'denied') {
            notifControlHtml = `
                <div class="ttm-perm-row">
                    <div class="ttm-perm-meta">
                        <b>اعلان زمان باقی‌مانده (مسدودشده)</b>
                        <span>مجوز اعلان در مرورگر بسته است؛ از تنظیمات سایت مرورگر آن را مجاز کن.</span>
                    </div>
                </div>
            `;
        } else {
            notifControlHtml = `
                <div class="ttm-perm-row">
                    <div class="ttm-perm-meta">
                        <b>اعلان روی قفل صفحه</b>
                        <span>نمایش زمان باقی‌مانده + دکمه Pause و Open هنگام اجرا</span>
                    </div>
                    <button type="button" class="ttm-mini-action" data-tm-act="req-notif">فعال‌سازی</button>
                </div>
            `;
        }

        const modeTitle = modeKey === 'nobreak' ? 'بدون استراحت' : (modeKey === 'free' ? 'آزاد' : 'پومودورو');

        portal.innerHTML = `
            <div class="ttm-backdrop" data-tm-act="close-settings"></div>
            <div class="ttm-sheet">
                <header class="ttm-sheet-head">
                    <h3>تنظیمات تایمر (${modeTitle})</h3>
                    <button type="button" class="ttm-icon-close" data-tm-act="close-settings" aria-label="بستن">${ICONS.x}</button>
                </header>
                <div class="ttm-sheet-body">
                    ${timingSection}

                    <label class="ttm-switch-row">
                        <span>زنگ ملایم پایان فاز</span>
                        <input type="checkbox" id="ttm-in-sound" ${pr.soundEnabled ? 'checked' : ''} />
                    </label>
                    <label class="ttm-switch-row">
                        <span>نمایش پارت‌های در انتظارِ بدون تاریخ در صف امروز</span>
                        <input type="checkbox" id="ttm-in-dateless" ${pr.showDatelessPending ? 'checked' : ''} />
                    </label>

                    <div class="ttm-sheet-divider"></div>
                    <div class="ttm-group-title">${ICONS.lock}<span>نمایش روی قفل صفحه (در حد امکانات وب)</span></div>

                    <label class="ttm-switch-row ${webLock.wakeSupported ? '' : 'is-disabled'}">
                        <span>روشن ماندن صفحه هنگام اجرا (Wake Lock)</span>
                        <input type="checkbox" id="ttm-in-wakelock" ${pr.wakeLockEnabled ? 'checked' : ''} ${webLock.wakeSupported ? '' : 'disabled'} />
                    </label>

                    ${notifControlHtml}

                    ${webLock.mediaSupported ? `
                        <label class="ttm-switch-row">
                            <span>ویجت کنترل قفل صفحه (Media Session)</span>
                            <input type="checkbox" id="ttm-in-media" ${pr.mediaSessionEnabled ? 'checked' : ''} />
                        </label>
                    ` : ''}

                    <p class="ttm-hint-note">مرورگرهای موبایل امکان ویجت بومی همیشگی ندارند؛ این سه گزینه حداکثر پوشش استاندارد وب را برای قفل صفحه فراهم می‌کنند.</p>

                    <button type="button" class="ttm-btn is-primary" data-tm-act="apply-settings">ذخیره تنظیمات</button>
                </div>
            </div>
        `;
        portal.classList.add('is-open');
    }

    function computeTestStats(c, w, u) {
        const cc = Math.max(0, Math.round(Number(c) || 0));
        const ww = Math.max(0, Math.round(Number(w) || 0));
        const uu = Math.max(0, Math.round(Number(u) || 0));
        const total = cc + ww + uu;
        const pct = total > 0 ? Math.round(((cc * 3 - ww) / (total * 3)) * 100) : null;
        return { total, pct };
    }

    function updatePartModalStatsDom() {
        const pm = state.partModal;
        const el = document.getElementById('ttm-pm-test-stats');
        if (!pm || !el) return;
        const { total, pct } = computeTestStats(pm.correct, pm.wrong, pm.unanswered);
        if (total <= 0) {
            el.style.display = 'none';
            return;
        }
        el.style.display = 'flex';
        el.innerHTML = `<span>مجموع تست: <strong class="ttm-num">${total}</strong></span><span>درصد خالص: <strong class="ttm-num">${pct}%</strong></span>`;
    }

    function renderPartModal() {
        let portal = document.getElementById('ttm-part-modal-portal');
        if (!portal) {
            portal = document.createElement('section');
            portal.id = 'ttm-part-modal-portal';
            portal.setAttribute('role', 'dialog');
            portal.setAttribute('aria-modal', 'true');
            portal.setAttribute('aria-label', 'ویرایش پارت');
            portal.addEventListener('click', handlePartModalClick);
            portal.addEventListener('input', handlePartModalInput);
            document.body.appendChild(portal);
        }

        const pm = state.partModal;
        if (!pm) {
            portal.classList.remove('is-open');
            portal.innerHTML = '';
            return;
        }

        const { total, pct } = computeTestStats(pm.correct, pm.wrong, pm.unanswered);
        const plannedText = pm.plannedTime > 0 ? `برنامه‌ریزی‌شده: ${pm.plannedTime}m` : '';

        portal.innerHTML = `
            <div class="ttm-backdrop" data-pm-act="close"></div>
            <div class="ttm-pm-sheet">
                <div class="ttm-pm-handle" aria-hidden="true"></div>
                <header class="ttm-pm-head">
                    <div class="ttm-pm-head-text">
                        <h3>ویرایش پارت</h3>
                        <p>${escapeHtml(pm.subtitle || pm.title)}${plannedText ? ` · <span class="ttm-num">${plannedText}</span>` : ''}</p>
                    </div>
                    <button type="button" class="ttm-icon-close" data-pm-act="close" aria-label="بستن">${ICONS.x}</button>
                </header>

                <div class="ttm-pm-body">
                    ${pm.fromFinish && pm.addedFocusMin > 0 ? `
                        <div class="ttm-pm-session-pill">
                            <span>زمان تمرکز این جلسه اضافه شد</span>
                            <strong class="ttm-num">+${pm.addedFocusMin}m</strong>
                        </div>
                    ` : ''}

                    <div>
                        <label class="ttm-field-label" for="ttm-pm-title">عنوان / مبحث</label>
                        <input id="ttm-pm-title" class="ttm-input" type="text" value="${escapeHtml(pm.title)}" placeholder="مثلاً: حسابان — تست فصل 2" data-pm-in="title" />
                    </div>

                    <div>
                        <label class="ttm-field-label" for="ttm-pm-realtime">زمان واقعی (دقیقه)<span class="ttm-req-star">*</span></label>
                        <div class="ttm-pm-stepper">
                            <button type="button" class="ttm-step-btn ttm-num" data-pm-act="step-time" data-delta="-5">-5</button>
                            <input id="ttm-pm-realtime" class="ttm-input ttm-pm-time-in" type="number" inputmode="numeric" min="0" max="600" value="${pm.realTime}" data-pm-in="realTime" />
                            <button type="button" class="ttm-step-btn ttm-num" data-pm-act="step-time" data-delta="5">+5</button>
                        </div>
                    </div>

                    ${!pm.isNonStudy ? `
                        <div>
                            <label class="ttm-field-label" for="ttm-pm-desc">تعداد سوالات تشریحی</label>
                            <div class="ttm-pm-stepper">
                                <button type="button" class="ttm-step-btn ttm-num" data-pm-act="step-desc" data-delta="-1">-1</button>
                                <input id="ttm-pm-desc" class="ttm-input ttm-pm-time-in" type="number" inputmode="numeric" min="0" max="999" value="${pm.descriptiveCount}" data-pm-in="descriptiveCount" />
                                <button type="button" class="ttm-step-btn ttm-num" data-pm-act="step-desc" data-delta="1">+1</button>
                            </div>
                        </div>

                        <div>
                            <span class="ttm-field-label">عملکرد تستی</span>
                            <div class="ttm-tests-grid">
                                <div class="ttm-test-box is-ok">
                                    <label for="ttm-pm-c">درست</label>
                                    <input id="ttm-pm-c" type="number" inputmode="numeric" min="0" max="999" value="${pm.correct}" data-pm-in="correct" />
                                </div>
                                <div class="ttm-test-box is-bad">
                                    <label for="ttm-pm-w">غلط</label>
                                    <input id="ttm-pm-w" type="number" inputmode="numeric" min="0" max="999" value="${pm.wrong}" data-pm-in="wrong" />
                                </div>
                                <div class="ttm-test-box">
                                    <label for="ttm-pm-u">نزده</label>
                                    <input id="ttm-pm-u" type="number" inputmode="numeric" min="0" max="999" value="${pm.unanswered}" data-pm-in="unanswered" />
                                </div>
                            </div>
                            <div id="ttm-pm-test-stats" class="ttm-tests-summary" style="display:${total > 0 ? 'flex' : 'none'};">
                                <span>مجموع تست: <strong class="ttm-num">${total}</strong></span>
                                <span>درصد خالص: <strong class="ttm-num">${pct !== null ? pct : 0}%</strong></span>
                            </div>
                        </div>
                    ` : ''}

                    <div>
                        <label class="ttm-field-label" for="ttm-pm-note">یادداشت کوتاه</label>
                        <textarea id="ttm-pm-note" class="ttm-textarea" placeholder="نکته‌ها، اشکال‌ها یا مبحث باقی‌مانده..." data-pm-in="note">${escapeHtml(pm.note)}</textarea>
                    </div>

                    ${pm.error ? `<div class="ttm-error">${escapeHtml(pm.error)}</div>` : ''}
                </div>

                <footer class="ttm-pm-foot">
                    <button type="button" class="ttm-btn is-primary" data-pm-act="save-complete">${ICONS.check}<span>ذخیره نهایی (تکمیل‌شده)</span></button>
                    <button type="button" class="ttm-btn is-secondary" data-pm-act="save-pending">ذخیره برای بعد (در انتظار بماند)</button>
                </footer>
            </div>
        `;
        portal.classList.add('is-open');
    }

    function handlePartModalInput(e) {
        const el = e.target.closest('[data-pm-in]');
        if (!el || !state.partModal) return;
        const field = el.getAttribute('data-pm-in');
        if (field === 'title') state.partModal.title = el.value;
        else if (field === 'note') state.partModal.note = el.value;
        else if (field === 'realTime') state.partModal.realTime = Math.max(0, Math.min(600, Math.round(Number(toEnDigits(el.value)) || 0)));
        else if (field === 'descriptiveCount') state.partModal.descriptiveCount = Math.max(0, Math.min(999, Math.round(Number(toEnDigits(el.value)) || 0)));
        else if (field === 'correct' || field === 'wrong' || field === 'unanswered') {
            state.partModal[field] = Math.max(0, Math.min(999, Math.round(Number(toEnDigits(el.value)) || 0)));
            updatePartModalStatsDom();
        }
    }

    function handlePartModalClick(e) {
        const btn = e.target.closest('[data-pm-act]');
        if (!btn || !state.partModal) return;
        e.preventDefault();
        e.stopPropagation();
        const act = btn.getAttribute('data-pm-act');

        if (act === 'close') {
            closePartModal();
        } else if (act === 'step-time') {
            const d = Number(btn.getAttribute('data-delta')) || 0;
            state.partModal.realTime = Math.max(0, Math.min(600, (Number(state.partModal.realTime) || 0) + d));
            const inp = document.getElementById('ttm-pm-realtime');
            if (inp) inp.value = String(state.partModal.realTime);
        } else if (act === 'step-desc') {
            const d = Number(btn.getAttribute('data-delta')) || 0;
            state.partModal.descriptiveCount = Math.max(0, Math.min(999, (Number(state.partModal.descriptiveCount) || 0) + d));
            const inp = document.getElementById('ttm-pm-desc');
            if (inp) inp.value = String(state.partModal.descriptiveCount);
        } else if (act === 'save-complete' || act === 'save-pending') {
            const markDone = act === 'save-complete';
            const res = savePartModalToStorage(state.partModal, markDone);
            if (!res.ok) {
                state.partModal.error = 'ذخیره‌سازی ناموفق بود؛ حافظه مرورگر را بررسی کن.';
                renderPartModal();
                return;
            }
            const wasFromFinish = state.partModal.fromFinish;
            const savedPart = res.part;
            state.partModal = null;
            if (wasFromFinish && state.lastFinishedInfo) {
                state.lastFinishedInfo.saved = true;
                if (!markDone && savedPart && savedPart.id !== undefined) {
                    state.selectedPartId = savedPart.id;
                }
                persistSession();
            }
            renderPartModal();
            renderAll();
            showInlineNotice(markDone ? 'پارت تکمیل و ذخیره شد ✓' : 'زمان ثبت شد — پارت در صف امروز ماند');
        }
    }

    function updateLiveClockDOM() {
        const root = document.getElementById('ttm-root');
        if (!root || state.status === 'finished') return;
        const clockEl = document.getElementById('ttm-clock');
        const ringEl = document.getElementById('ttm-ring-prog');
        const dotEl = document.getElementById('ttm-ring-dot');
        const focusEl = document.getElementById('ttm-m-focus');
        const clockText = formatTimerSeconds(getDisplaySeconds());
        const progress = getProgressRatio();

        if (clockEl) {
            clockEl.textContent = clockText;
            clockEl.classList.toggle('is-long', clockText.length > 5);
        }
        if (ringEl) {
            const offset = RING_C * (1 - progress);
            ringEl.setAttribute('stroke-dashoffset', offset.toFixed(2));
        }
        if (dotEl) {
            const pos = getRingDotCoords(progress);
            dotEl.setAttribute('cx', pos.x);
            dotEl.setAttribute('cy', pos.y);
        }
        if (focusEl) {
            focusEl.textContent = `${getCurrentFocusMinutes()}m`;
        }
    }

    function renderAll() {
        const root = document.getElementById('ttm-root');
        if (root) {
            root.setAttribute('data-status', state.status);
            root.setAttribute('data-phase', state.phase);
            root.innerHTML = renderMainHtml();
        }
        renderSettingsSheet();
        renderPartModal();
    }

    /* ==================== مدیریت رویدادها ==================== */

    function handleRootClick(e) {
        const btn = e.target.closest('[data-tm-act]');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        const act = btn.getAttribute('data-tm-act');

        switch (act) {
            case 'start': startSession(); break;
            case 'pause': pauseSession(); break;
            case 'resume': resumeSession(); break;
            case 'finish': finishSession(false); break;
            case 'add5': addFiveMinutes(); break;
            case 'skip-phase': skipCurrentPhase(); break;
            case 'cancel': cancelWithoutSaving(false); break;
            case 'open-settings': state.settingsOpen = true; renderSettingsSheet(); break;
            case 'set-mode-key': switchModePreset(btn.getAttribute('data-mode-key')); break;
            case 'select-part': selectPart(btn.getAttribute('data-part-id')); break;
            case 'edit-part': openPartModal(btn.getAttribute('data-part-id'), { fromFinish: false }); break;
            case 'open-finish-modal': {
                const fin = state.lastFinishedInfo;
                if (fin) openPartModal(fin.partId, { fromFinish: true, addedFocusMin: Math.max(1, fin.focusMin), fallbackTitle: fin.partTitle });
                break;
            }
            case 'toggle-done-parts': state.showCompletedParts = !state.showCompletedParts; renderAll(); break;
            case 'new-session': resetToIdle(); break;
            case 'save-complete': {
                const fin = state.lastFinishedInfo;
                if (!fin) break;
                const ok = recordSessionToStorage(fin.partId, Math.max(1, fin.focusMin), true, '');
                if (ok) {
                    fin.saved = true;
                    persistSession();
                    renderAll();
                } else {
                    state.errorMsg = 'خطا در ذخیره‌سازی زمان؛ حافظه مرورگر را بررسی کن.';
                    renderAll();
                }
                break;
            }
            case 'save-keep': {
                const fin = state.lastFinishedInfo;
                if (!fin) break;
                const ok = recordSessionToStorage(fin.partId, Math.max(1, fin.focusMin), false, '');
                if (ok) {
                    fin.saved = true;
                    persistSession();
                    renderAll();
                } else {
                    state.errorMsg = 'خطا در ذخیره‌سازی زمان؛ دوباره تلاش کن.';
                    renderAll();
                }
                break;
            }
            case 'save-free': {
                const fin = state.lastFinishedInfo;
                if (!fin) break;
                const ok = recordSessionToStorage(null, Math.max(1, fin.focusMin), true, state.freeTitle);
                if (ok) {
                    fin.saved = true;
                    persistSession();
                    renderAll();
                } else {
                    state.errorMsg = 'خطا در ثبت جلسه آزاد؛ دوباره تلاش کن.';
                    renderAll();
                }
                break;
            }
        }
    }

    function handleRootInput(e) {
        const inp = e.target.closest('[data-tm-input]');
        if (!inp) return;
        if (inp.getAttribute('data-tm-input') === 'free-title') {
            state.freeTitle = inp.value;
        }
    }

    function handlePortalClick(e) {
        const btn = e.target.closest('[data-tm-act]');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        const act = btn.getAttribute('data-tm-act');

        if (act === 'close-settings') {
            state.settingsOpen = false;
            renderSettingsSheet();
        } else if (act === 'req-notif') {
            requestNotificationPermissionFromUser();
        } else if (act === 'pomo-preset') {
            const p = POMO_PRESETS[Number(btn.getAttribute('data-idx'))];
            if (!p) return;
            state.prefs.focusMin = p.focus;
            state.prefs.shortBreakMin = p.brk;
            state.prefs.longBreakMin = p.longBrk;
            state.prefs.roundsTotal = p.rounds;
            renderSettingsSheet();
        } else if (act === 'nobreak-preset') {
            const m = Number(btn.getAttribute('data-min'));
            if (m >= 5 && m <= 180) {
                state.prefs.focusMin = m;
                renderSettingsSheet();
            }
        } else if (act === 'set-freedir') {
            const dir = btn.getAttribute('data-dir');
            if (dir === 'countdown' || dir === 'countup') {
                state.prefs.freeDir = dir;
                renderSettingsSheet();
            }
        } else if (act === 'free-preset') {
            const m = Number(btn.getAttribute('data-min'));
            if (m >= 5 && m <= 300) {
                state.prefs.freeTargetMin = m;
                renderSettingsSheet();
            }
        } else if (act === 'apply-settings') {
            const readNum = (id, min, max, fallback) => {
                const el = document.getElementById(id);
                if (!el) return fallback;
                const v = Math.round(Number(toEnDigits(el.value)));
                if (!Number.isFinite(v)) return fallback;
                return Math.max(min, Math.min(max, v));
            };
            if (state.prefs.mode === 'pomodoro') {
                state.prefs.focusMin = readNum('ttm-in-focus', 5, 180, state.prefs.focusMin);
                state.prefs.shortBreakMin = readNum('ttm-in-break', 1, 60, state.prefs.shortBreakMin);
                state.prefs.longBreakMin = readNum('ttm-in-long', 5, 90, state.prefs.longBreakMin);
                state.prefs.roundsTotal = readNum('ttm-in-rounds', 1, 10, state.prefs.roundsTotal);
                const nb = document.getElementById('ttm-in-nobreak');
                if (nb) state.prefs.noBreak = Boolean(nb.checked);
                const ab = document.getElementById('ttm-in-autobreak');
                if (ab) state.prefs.autoNextBreak = Boolean(ab.checked);
            } else {
                state.prefs.freeTargetMin = readNum('ttm-in-target', 5, 300, state.prefs.freeTargetMin);
            }

            const snd = document.getElementById('ttm-in-sound');
            if (snd) state.prefs.soundEnabled = Boolean(snd.checked);
            const dl = document.getElementById('ttm-in-dateless');
            if (dl) state.prefs.showDatelessPending = Boolean(dl.checked);
            const wl = document.getElementById('ttm-in-wakelock');
            if (wl) state.prefs.wakeLockEnabled = Boolean(wl.checked);
            const ln = document.getElementById('ttm-in-locknotif');
            if (ln) state.prefs.lockNotifEnabled = Boolean(ln.checked && getNotifPermission() === 'granted');
            const ms = document.getElementById('ttm-in-media');
            if (ms) state.prefs.mediaSessionEnabled = Boolean(ms.checked);

            savePrefs();
            if (state.status === 'idle') {
                state.phase = 'focus';
                state.totalSec = getPhaseTotalSec(state.prefs.mode, 'focus', state.prefs, state.round);
            } else if (state.status === 'running') {
                if (state.prefs.wakeLockEnabled) requestWakeLockSafe();
                else releaseWakeLockSafe();
                syncMediaSession(false);
                syncLockNotification(true);
            }

            state.settingsOpen = false;
            persistSession();
            renderAll();
            showInlineNotice('تنظیمات ذخیره شد');
        }
    }

    function handlePortalChange(e) {
        if (!e.target) return;
        const id = e.target.id;
        if (id === 'ttm-in-nobreak') {
            state.prefs.noBreak = Boolean(e.target.checked);
            renderSettingsSheet();
        } else if (id === 'ttm-in-sound') {
            state.prefs.soundEnabled = Boolean(e.target.checked);
        } else if (id === 'ttm-in-dateless') {
            state.prefs.showDatelessPending = Boolean(e.target.checked);
        } else if (id === 'ttm-in-autobreak') {
            state.prefs.autoNextBreak = Boolean(e.target.checked);
        } else if (id === 'ttm-in-wakelock') {
            state.prefs.wakeLockEnabled = Boolean(e.target.checked);
        } else if (id === 'ttm-in-locknotif') {
            state.prefs.lockNotifEnabled = Boolean(e.target.checked && getNotifPermission() === 'granted');
        } else if (id === 'ttm-in-media') {
            state.prefs.mediaSessionEnabled = Boolean(e.target.checked);
        }
    }

    /* ==================== اتصال امن و غیرمخرب به تب تایمر داخل Vue (#app) ==================== */

    function createRootElement() {
        let root = document.getElementById('ttm-root');
        if (!root) {
            root = document.createElement('div');
            root.id = 'ttm-root';
            root.addEventListener('click', handleRootClick);
            root.addEventListener('input', handleRootInput);
        }
        return root;
    }

    function isElementVisible(el) {
        if (!el || el.nodeType !== 1) return false;
        const st = window.getComputedStyle(el);
        return st.display !== 'none' && st.visibility !== 'hidden';
    }

    function looksLikeLegacyTimerContainer(el) {
        if (!el || el.id === 'ttm-root' || el.id === 'ttm-sheet-portal') return false;
        if (el.id === 'tltb-root' || el.id === 'thb-overlay' || el.id === 'tsync-overlay') return false;
        const txt = (el.textContent || '').trim();
        if (!txt || txt.length > 7000) return false;
        if (/دفترچه\s*یادداشت|آمار\s*هفتگی|تحلیل\s*پیشرفت/.test(txt)) return false;
        const hasClockDigits = /\b\d{2}\s*:\s*\d{2}\b/.test(toEnDigits(txt));
        const hasTimerControls = /(پومودورو|تایمر\s*مطالعه|تمرکز\s*آزاد|مکث|شروع\s*تایمر|شروع\s*جلسه|شمارش\s*معکوس)/.test(txt);
        const hasButtons = el.querySelectorAll('button').length >= 2;
        return hasClockDigits && hasTimerControls && hasButtons;
    }

    function isModalOrOverlayElement(el) {
        if (!el || el.nodeType !== 1) return false;
        if (el.getAttribute('role') === 'dialog' || el.getAttribute('aria-modal') === 'true') return true;
        const cls = String(el.className || '');
        if (/\b(fixed|modal|dialog|overlay)\b/.test(cls)) return true;
        try {
            const st = window.getComputedStyle(el);
            if (st.position === 'fixed') return true;
        } catch (_) {}
        const txt = (el.textContent || '');
        if (/ویرایش\s*پارت|ذخیره\s*نهایی/.test(txt) && txt.length < 1800) return true;
        return false;
    }

    function enhanceVuePartModal() {
        const app = document.getElementById('app');
        if (!app) return;
        const fixedNodes = app.querySelectorAll('.fixed, [role="dialog"], [aria-modal="true"]');
        for (let i = 0; i < fixedNodes.length; i++) {
            const el = fixedNodes[i];
            if (!el || el.closest('#ttm-root') || el.classList.contains('ttm-vue-modal-polished')) continue;
            const txt = (el.textContent || '');
            if (/ویرایش\s*پارت/.test(txt) && /ذخیره\s*نهایی/.test(txt)) {
                el.classList.add('ttm-vue-modal-polished');
                el.classList.remove('ttm-legacy-hidden');
            }
        }
    }

    function mountIntoHost(host, hideLegacySiblings) {
        if (!host) return false;
        const root = createRootElement();
        host.classList.add('ttm-timer-host');
        if (hideLegacySiblings) {
            Array.from(host.children).forEach(child => {
                if (child !== root && child.id !== 'ttm-root' && !isModalOrOverlayElement(child)) {
                    child.classList.add('ttm-legacy-hidden');
                }
            });
        }
        if (root.parentElement !== host) {
            host.appendChild(root);
        }
        renderAll();
        return true;
    }

    function tryAutoMount() {
        injectStyles();

        const explicit = document.getElementById('tilo-timer-mount');
        if (explicit) {
            return mountIntoHost(explicit, false);
        }

        const existingRoot = document.getElementById('ttm-root');
        if (existingRoot && existingRoot.isConnected) {
            const parent = existingRoot.parentElement;
            if (parent) {
                parent.classList.add('ttm-timer-host');
                Array.from(parent.children).forEach(ch => {
                    if (ch !== existingRoot && !isModalOrOverlayElement(ch)) ch.classList.add('ttm-legacy-hidden');
                });
            }
            return true;
        }

        const appMain = document.querySelector('#app main') || document.getElementById('app');
        if (!appMain) return false;

        const directCandidates = Array.from(appMain.children).filter(ch =>
            ch.tagName !== 'NAV' && ch.tagName !== 'HEADER' && ch.tagName !== 'FOOTER'
        );

        for (let i = 0; i < directCandidates.length; i++) {
            const cand = directCandidates[i];
            if (looksLikeLegacyTimerContainer(cand)) {
                return mountIntoHost(cand, true);
            }
        }

        for (let i = 0; i < directCandidates.length; i++) {
            const sub = Array.from(directCandidates[i].children);
            for (let j = 0; j < sub.length; j++) {
                if (isElementVisible(sub[j]) && looksLikeLegacyTimerContainer(sub[j])) {
                    return mountIntoHost(sub[j], true);
                }
            }
        }

        return false;
    }

    /* ==================== API عمومی و رویدادهای اکوسیستم tilo ==================== */

    window.tiloTimer = {
        mount: tryAutoMount,
        start: startSession,
        pause: pauseSession,
        resume: resumeSession,
        finish: () => finishSession(false),
        cancel: () => cancelWithoutSaving(true),
        addMinutes: mins => {
            const addSec = Math.max(60, Math.round(Number(mins) || 5) * 60);
            state.totalSec = Math.min(360 * 60, state.totalSec + addSec);
            persistSession();
            renderAll();
        },
        selectPart,
        openPartModal,
        setNoBreak: flag => {
            state.prefs.noBreak = Boolean(flag);
            savePrefs();
            renderAll();
        },
        refreshParts: () => renderAll(),
        getState: () => ({
            status: state.status,
            phase: state.phase,
            round: state.round,
            mode: state.prefs.mode,
            noBreak: state.prefs.noBreak,
            selectedPartId: state.selectedPartId,
            focusMinutes: getCurrentFocusMinutes(),
            pauseCount: state.pauseCount
        })
    };

    function boot() {
        injectStyles();
        bindMediaSessionHandlers();
        restoreSession();
        tryAutoMount();

        const appEl = document.getElementById('app') || document.body;
        if (appEl && typeof MutationObserver !== 'undefined') {
            let moScheduled = false;
            const mo = new MutationObserver(() => {
                if (moScheduled) return;
                moScheduled = true;
                requestAnimationFrame(() => {
                    moScheduled = false;
                    tryAutoMount();
                    enhanceVuePartModal();
                });
            });
            mo.observe(appEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
        }

        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.addEventListener('message', e => {
                const msg = e && e.data && (e.data.action || e.data.type);
                if (msg === 'tilo-timer-pause' || msg === 'pause') pauseSession();
                else if (msg === 'tilo-timer-resume' || msg === 'resume') resumeSession();
            });
        }

        window.addEventListener('tilo:queue-part', () => { setTimeout(() => renderAll(), 60); });
        window.addEventListener('tilo:send-to-timer', () => { setTimeout(() => renderAll(), 80); });
        window.addEventListener('tilo:parts-updated', () => { if (!state.partModal) renderAll(); });
        window.addEventListener('tilo:sync-applied', () => { renderAll(); });
        window.addEventListener('storage', e => { if (!e || e.key === PARTS_KEY) renderAll(); });

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                if (state.status === 'running') {
                    if (state.lastTickAt > 0) {
                        const delta = Math.max(0, Math.floor((Date.now() - state.lastTickAt) / 1000));
                        if (delta > 0) {
                            applyElapsedDelta(delta);
                            persistSession();
                            renderAll();
                        }
                    }
                    requestWakeLockSafe();
                    syncMediaSession(false);
                    syncLockNotification(true);
                }
            } else if (state.status === 'running') {
                syncLockNotification(true);
            }
        });

        window.addEventListener('pagehide', () => { releaseWakeLockSafe(); });

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') {
                if (state.partModal) {
                    e.preventDefault();
                    closePartModal();
                } else if (state.settingsOpen) {
                    e.preventDefault();
                    state.settingsOpen = false;
                    renderSettingsSheet();
                }
            }
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
