/**
 * tilo | ماژول «تایمر تمرکز» — نسخه v1 (2026 Calm Redesign)
 * ---------------------------------------------------------------
 * - حفظ کامل کلیدهای localStorage: sp_pro_parts (بدون تغییر نام و بدون پاک کردن داده)
 * - سازگار با Vue 3 (window.TiloPlus.vueState.parts / reloadParts) و رویدادهای tilo-martell.js
 * - پومودورو (تمرکز/استراحت/دورها) + آزاد (معکوس/پیش‌رونده + هدف) + انتخاب پارت امروز با یک ضربه
 * - حالت‌های کامل: idle | running | paused | finished | empty | error
 * - اعداد ساعت و شمارنده‌ها همیشه انگلیسی (0-9) | RTL فارسی | تم روز و شب (--t-*)
 * - IIFE خالص، بدون وابستگی، مینیمال و آرام (حرکت 160–280ms بدون bounce + prefers-reduced-motion)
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

    const RING_R = 104;
    const RING_C = 2 * Math.PI * RING_R; // ~653.45

    const DEFAULT_PREFS = {
        mode: 'pomodoro',         // 'pomodoro' | 'free'
        freeDir: 'countdown',     // 'countdown' | 'countup'
        focusMin: 25,
        shortBreakMin: 5,
        longBreakMin: 15,
        roundsTotal: 4,
        freeTargetMin: 45,
        soundEnabled: true,
        autoNextBreak: false
    };

    const POMO_PRESETS = [
        { label: '25 / 5', focus: 25, brk: 5, longBrk: 15, rounds: 4 },
        { label: '45 / 10', focus: 45, brk: 10, longBrk: 20, rounds: 3 },
        { label: '50 / 10', focus: 50, brk: 10, longBrk: 20, rounds: 3 },
        { label: '15 / 3', focus: 15, brk: 3, longBrk: 10, rounds: 4 }
    ];

    const FREE_PRESETS = [20, 30, 45, 60, 90];

    /* ==================== آیکن‌های SVG مینیمال (بدون ایموجی تزئینی) ==================== */

    const ICONS = {
        play: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.6v12.8c0 .8.9 1.3 1.6.9l10.2-6.4c.6-.4.6-1.4 0-1.8L9.6 4.7C8.9 4.3 8 4.8 8 5.6z"/></svg>',
        pause: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4.5" height="14" rx="1.5"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.5"/></svg>',
        check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
        checkLg: '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
        plus: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
        x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>',
        sliders: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="9" cy="7" r="2.2" fill="currentColor"/><circle cx="15" cy="17" r="2.2" fill="currentColor"/></svg>',
        clock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
        skip: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>'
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

    function fmtMinutesShort(mins) {
        const m = Math.max(0, Math.round(Number(mins) || 0));
        if (m < 60) return `${m}m`;
        const h = Math.floor(m / 60);
        const r = m % 60;
        return r > 0 ? `${h}h ${r}m` : `${h}h`;
    }

    /* ==================== صدای ملایم اتمام فاز (Web Audio بدون فایل خارجی) ==================== */

    function playCalmChime() {
        if (!state.prefs.soundEnabled) return;
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            const ctx = new Ctx();
            const now = ctx.currentTime;
            const notes = [523.25, 659.25]; // C5 -> E5 آرام و ملایم
            notes.forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.16);
                gain.gain.setValueAtTime(0.001, now + idx * 0.16);
                gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.16 + 0.03);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.16 + 0.42);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + idx * 0.16);
                osc.stop(now + idx * 0.16 + 0.45);
            });
            setTimeout(() => { try { ctx.close(); } catch (_) {} }, 900);
        } catch (_) {}
    }

    /* ==================== خواندن و نوشتن پارت‌ها (sp_pro_parts بدون تغییر کلید) ==================== */

    function readAllParts() {
        try {
            const raw = localStorage.getItem(PARTS_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (_) {
            return [];
        }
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
        const todayFa = getTehranTodayFa();

        const todayList = all.filter(p => {
            if (!p || typeof p !== 'object') return false;
            if (p.dateISO) return toEnDigits(p.dateISO) === todayISO;
            if (p.dateStr) return toEnDigits(p.dateStr) === todayFa;
            return !isPartDone(p);
        });

        // پارت‌های انجام‌نشده اول، انجام‌شده‌ها پایین‌تر
        return todayList.sort((a, b) => Number(isPartDone(a)) - Number(isPartDone(b)));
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

        // تمرکز آزاد بدون پارت: ثبت به عنوان یک پارت تکمیل‌شده در صف امروز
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
            status: doneToken,
            completedAt: Date.now(),
            tests: { correct: 0, wrong: 0, unanswered: 0, total: 0 }
        };
        return writeAllParts([newPart, ...all]);
    }

    /* ==================== تنظیمات و بازیابی جلسه (مقاوم در برابر قفل صفحه) ==================== */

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
                freeDir: p.freeDir === 'countup' ? 'countup' : 'countdown',
                focusMin: clamp(p.focusMin, 5, 180, DEFAULT_PREFS.focusMin),
                shortBreakMin: clamp(p.shortBreakMin, 1, 60, DEFAULT_PREFS.shortBreakMin),
                longBreakMin: clamp(p.longBreakMin, 5, 90, DEFAULT_PREFS.longBreakMin),
                roundsTotal: clamp(p.roundsTotal, 1, 10, DEFAULT_PREFS.roundsTotal),
                freeTargetMin: clamp(p.freeTargetMin, 5, 300, DEFAULT_PREFS.freeTargetMin),
                soundEnabled: p.soundEnabled !== false,
                autoNextBreak: Boolean(p.autoNextBreak)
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
            if (phase === 'break') {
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
        selectedPartId: null,     // null => تمرکز آزاد
        freeTitle: '',
        totalSec: getPhaseTotalSec(initialPrefs.mode, 'focus', initialPrefs, 1),
        elapsedSec: 0,
        lastTickAt: 0,
        sessionStartedAt: 0,
        focusAccumSec: 0,
        pauseCount: 0,
        confirmCancel: false,
        settingsOpen: false,
        showCompletedParts: false,
        savedFeedback: '',
        errorMsg: '',
        lastFinishedInfo: null,   // { startedAt, focusMin, pauseCount, partId, partTitle, saved }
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
            state.phase = s.phase === 'break' ? 'break' : 'focus';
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
                if (state.status === 'running') startTickLoop();
            }
        } catch (_) {}
    }

    /* ==================== منطق تایمر (دقیق با ساعت سیستم) ==================== */

    function getSelectedPartObj() {
        if (state.selectedPartId === null || state.selectedPartId === undefined) return null;
        return readAllParts().find(p => p && String(p.id) === String(state.selectedPartId)) || null;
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
        try { if (navigator.vibrate) navigator.vibrate([40, 60, 40]); } catch (_) {}

        if (state.prefs.mode === 'pomodoro') {
            if (state.phase === 'focus') {
                // پایان فاز تمرکز در پومودورو -> اگر آخرین دور بود، پایان جلسه؛ وگرنه رفتن به استراحت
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
                    renderAll();
                } else {
                    stopTickLoop();
                    state.status = 'paused';
                    persistSession();
                    renderAll();
                    showInlineNotice('فاز تمرکز تمام شد — برای استراحت دکمه ادامه را بزن');
                }
                return;
            } else {
                // پایان استراحت -> آماده دور بعدی تمرکز
                state.phase = 'focus';
                state.round = Math.min(state.prefs.roundsTotal, state.round + 1);
                state.elapsedSec = 0;
                state.totalSec = getPhaseTotalSec('pomodoro', 'focus', state.prefs, state.round);
                stopTickLoop();
                state.status = 'paused';
                persistSession();
                renderAll();
                showInlineNotice(`استراحت تمام شد — آماده دور ${state.round} تمرکز`);
                return;
            }
        }

        // پایان شمارش معکوس در حالت آزاد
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
        renderAll();
        showInlineNotice('+5 دقیقه اضافه شد');
    }

    function skipCurrentPhase() {
        if (state.prefs.mode !== 'pomodoro' || (state.status !== 'running' && state.status !== 'paused')) return;
        if (state.phase === 'break') {
            state.phase = 'focus';
            state.round = Math.min(state.prefs.roundsTotal, state.round + 1);
            state.elapsedSec = 0;
            state.totalSec = getPhaseTotalSec('pomodoro', 'focus', state.prefs, state.round);
            state.lastTickAt = Date.now();
            persistSession();
            renderAll();
            showInlineNotice(`ورود به دور ${state.round} تمرکز`);
        } else {
            state.phase = 'break';
            state.elapsedSec = 0;
            state.totalSec = getPhaseTotalSec('pomodoro', 'break', state.prefs, state.round);
            state.lastTickAt = Date.now();
            persistSession();
            renderAll();
            showInlineNotice('ورود به فاز استراحت');
        }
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
        const part = getSelectedPartObj();
        const focusMin = Math.max(state.focusAccumSec >= 30 ? 1 : 0, Math.round(state.focusAccumSec / 60));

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
        persistSession();
        renderAll();
    }

    function cancelWithoutSaving(force) {
        if (state.status === 'idle') return;
        if (!force && state.focusAccumSec >= 60 && !state.confirmCancel) {
            state.confirmCancel = true;
            renderAll();
            return;
        }
        stopTickLoop();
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
        persistSession();
        renderAll();
        showInlineNotice('جلسه بدون ثبت لغو شد');
    }

    function resetToIdle() {
        stopTickLoop();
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
            if (state.prefs.mode === 'free' && planned >= 5 && planned <= 300) {
                state.prefs.freeTargetMin = planned;
                savePrefs();
            }
        }
        if (state.status === 'finished') state.status = 'idle';
        state.elapsedSec = 0;
        state.totalSec = getPhaseTotalSec(state.prefs.mode, 'focus', state.prefs, 1);
        persistSession();
        renderAll();
    }

    function switchMode(mode) {
        if (mode !== 'pomodoro' && mode !== 'free') return;
        if (state.status === 'running' || state.status === 'paused') {
            showInlineNotice('حین اجرای جلسه نمی‌توان حالت را عوض کرد');
            return;
        }
        state.prefs.mode = mode;
        savePrefs();
        if (state.status === 'finished') state.status = 'idle';
        state.phase = 'focus';
        state.round = 1;
        state.elapsedSec = 0;
        if (mode === 'free') {
            const p = getSelectedPartObj();
            const planned = p ? Math.round(Number(p.plannedTime) || 0) : 0;
            if (planned >= 5 && planned <= 300) {
                state.prefs.freeTargetMin = planned;
                savePrefs();
            }
        }
        state.totalSec = getPhaseTotalSec(state.prefs.mode, 'focus', state.prefs, 1);
        persistSession();
        renderAll();
    }

    /* ==================== پیام آرام کوتاه درون ماژول ==================== */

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

    /* ==================== استایل‌ها (آرام، مدرن ۲۰۲۶، سازگار با تم روز و شب tilo) ==================== */

    function injectStyles() {
        if (document.getElementById('ttm-styles')) return;
        const style = document.createElement('style');
        style.id = 'ttm-styles';
        style.textContent = `
            .ttm-legacy-hidden {
                display: none !important;
            }

            /* ---------- توکن‌های آرام سبز/زیتونی هماهنگ با tilo ---------- */
            #ttm-root,
            html body > #ttm-sheet-portal {
                --tm-font: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                --tm-mono: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
                --tm-bg: var(--t-bg, #101815);
                --tm-surface: var(--t-card, #18231e);
                --tm-surface-2: var(--t-inset, #131c18);
                --tm-text: var(--t-text, #edf4ef);
                --tm-muted: var(--t-muted, #92a69b);
                --tm-border: var(--t-border, rgba(161, 207, 182, 0.14));
                --tm-field: var(--t-field-border, rgba(161, 207, 182, 0.24));
                --tm-accent: var(--t-accent, #76c89e);
                --tm-accent-solid: var(--t-accent-solid, #2f684e);
                --tm-accent-soft: var(--t-accent-soft, rgba(118, 200, 158, 0.13));
                --tm-on-accent: var(--t-on-accent, #ffffff);
                --tm-break: #8bb4c7;
                --tm-break-soft: rgba(139, 180, 199, 0.14);
                --tm-pause: #d6b274;
                --tm-pause-soft: rgba(214, 178, 116, 0.14);
                --tm-danger: var(--t-danger, #e58e86);
                --tm-danger-soft: rgba(229, 142, 134, 0.13);
                --tm-shadow: 0 2px 10px rgba(0, 0, 0, 0.18);
                --tm-ease: cubic-bezier(0.2, 0, 0, 1);
            }
            body.tilo-theme-day #ttm-root,
            body.tilo-theme-day > #ttm-sheet-portal {
                --tm-bg: var(--t-bg, #f4f5f0);
                --tm-surface: var(--t-card, #fcfcf9);
                --tm-surface-2: var(--t-inset, #ecefe9);
                --tm-text: var(--t-text, #1c2922);
                --tm-muted: var(--t-muted, #5c6f64);
                --tm-border: var(--t-border, rgba(28, 41, 34, 0.10));
                --tm-field: var(--t-field-border, rgba(28, 41, 34, 0.20));
                --tm-accent: var(--t-accent, #2e674d);
                --tm-accent-solid: var(--t-accent-solid, #2e674d);
                --tm-accent-soft: var(--t-accent-soft, rgba(46, 103, 77, 0.10));
                --tm-break: #3b6f86;
                --tm-break-soft: rgba(59, 111, 134, 0.11);
                --tm-pause: #9c722a;
                --tm-pause-soft: rgba(156, 114, 42, 0.11);
                --tm-danger: #b5453d;
                --tm-danger-soft: rgba(181, 69, 61, 0.10);
                --tm-shadow: 0 2px 10px rgba(24, 38, 30, 0.05);
            }

            #ttm-root {
                width: 100%;
                max-width: 520px;
                margin: 0 auto;
                padding: 8px 14px calc(92px + env(safe-area-inset-bottom, 0px));
                direction: rtl;
                font-family: var(--tm-font);
                color: var(--tm-text);
                overflow-x: hidden;
            }
            #ttm-root *, #ttm-root *::before, #ttm-root *::after,
            #ttm-sheet-portal *, #ttm-sheet-portal *::before, #ttm-sheet-portal *::after {
                box-sizing: border-box;
                -webkit-tap-highlight-color: transparent;
            }
            #ttm-root button, #ttm-root input,
            #ttm-sheet-portal button, #ttm-sheet-portal input {
                font-family: inherit;
            }
            .ttm-num {
                direction: ltr;
                unicode-bidi: isolate;
                font-variant-numeric: tabular-nums;
            }

            /* ---------- ۱) هدر کوتاه جلسه ---------- */
            .ttm-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 6px 2px 14px;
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
                font-size: 11.5px;
                font-weight: 700;
                color: var(--tm-muted);
            }
            .ttm-status-dot {
                width: 7px;
                height: 7px;
                border-radius: 50%;
                background: var(--tm-muted);
                transition: background-color 0.2s var(--tm-ease);
            }
            #ttm-root[data-status="running"] .ttm-status-dot { background: var(--tm-accent); }
            #ttm-root[data-status="running"][data-phase="break"] .ttm-status-dot { background: var(--tm-break); }
            #ttm-root[data-status="paused"] .ttm-status-dot { background: var(--tm-pause); }
            #ttm-root[data-status="finished"] .ttm-status-dot { background: var(--tm-accent); }

            .ttm-session-title {
                margin: 3px 0 0;
                font-size: 17px;
                font-weight: 800;
                line-height: 1.4;
                color: var(--tm-text);
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .ttm-mode-pill {
                flex: none;
                font-size: 11px;
                font-weight: 700;
                color: var(--tm-muted);
                background: var(--tm-surface);
                border: 1px solid var(--tm-border);
                padding: 5px 10px;
                border-radius: 999px;
            }

            /* ---------- ۲) مرکز: حلقه پیشرفت + زمان بزرگ ---------- */
            .ttm-stage {
                display: flex;
                flex-direction: column;
                align-items: center;
                padding: 8px 0 18px;
            }
            .ttm-ring-box {
                position: relative;
                width: 244px;
                height: 244px;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            .ttm-ring-svg {
                width: 244px;
                height: 244px;
                transform: rotate(-90deg);
                overflow: visible;
            }
            .ttm-ring-track {
                fill: none;
                stroke: var(--tm-surface-2);
                stroke-width: 7;
            }
            .ttm-ring-border {
                fill: none;
                stroke: var(--tm-border);
                stroke-width: 1;
            }
            .ttm-ring-progress {
                fill: none;
                stroke: var(--tm-accent);
                stroke-width: 7;
                stroke-linecap: round;
                transition: stroke-dashoffset 0.3s var(--tm-ease), stroke 0.25s var(--tm-ease);
            }
            #ttm-root[data-phase="break"] .ttm-ring-progress { stroke: var(--tm-break); }
            #ttm-root[data-status="paused"] .ttm-ring-progress { stroke: var(--tm-pause); }

            .ttm-ring-center {
                position: absolute;
                inset: 22px;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                text-align: center;
            }
            .ttm-clock {
                font-family: var(--tm-mono);
                font-size: 52px;
                font-weight: 700;
                letter-spacing: -1.5px;
                line-height: 1.05;
                color: var(--tm-text);
                direction: ltr;
                unicode-bidi: isolate;
                font-variant-numeric: tabular-nums;
                transition: opacity 0.2s var(--tm-ease);
            }
            .ttm-clock.is-long { font-size: 40px; letter-spacing: -1px; }
            #ttm-root[data-status="paused"] .ttm-clock { opacity: 0.72; }

            /* ۳) زیر زمان: فاز و دور خیلی کوتاه */
            .ttm-phase-line {
                margin-top: 8px;
                display: inline-flex;
                align-items: center;
                gap: 6px;
                font-size: 12.5px;
                font-weight: 700;
                color: var(--tm-muted);
            }
            .ttm-phase-tag {
                padding: 2px 9px;
                border-radius: 999px;
                background: var(--tm-accent-soft);
                color: var(--tm-accent);
                font-size: 11.5px;
                font-weight: 800;
            }
            #ttm-root[data-phase="break"] .ttm-phase-tag {
                background: var(--tm-break-soft);
                color: var(--tm-break);
            }
            #ttm-root[data-status="paused"] .ttm-phase-tag {
                background: var(--tm-pause-soft);
                color: var(--tm-pause);
            }

            /* حالت اتمام (موفقیت ملایم بدون انیمیشن بچه‌گانه) */
            .ttm-done-icon {
                width: 64px;
                height: 64px;
                border-radius: 50%;
                background: var(--tm-accent-soft);
                color: var(--tm-accent);
                display: flex;
                align-items: center;
                justify-content: center;
                margin-bottom: 10px;
                animation: ttm-fade-in 0.26s var(--tm-ease);
            }
            .ttm-done-title {
                font-size: 17px;
                font-weight: 800;
                color: var(--tm-text);
            }
            .ttm-done-sub {
                margin-top: 4px;
                font-size: 12.5px;
                font-weight: 700;
                color: var(--tm-muted);
            }

            /* ---------- ۴) کنترل‌های اصلی بزرگ ---------- */
            .ttm-primary-row {
                display: flex;
                align-items: center;
                gap: 10px;
                margin-top: 4px;
            }
            .ttm-btn {
                flex: 1;
                min-height: 50px;
                padding: 0 18px;
                border-radius: 15px;
                border: 1px solid transparent;
                font-size: 14.5px;
                font-weight: 800;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                touch-action: manipulation;
                transition: transform 0.16s var(--tm-ease), background-color 0.18s var(--tm-ease), border-color 0.18s var(--tm-ease), opacity 0.18s ease;
            }
            .ttm-btn:active { transform: scale(0.98); }
            .ttm-btn.is-primary {
                background: var(--tm-accent-solid);
                color: var(--tm-on-accent);
                box-shadow: var(--tm-shadow);
            }
            .ttm-btn.is-secondary {
                background: var(--tm-surface);
                color: var(--tm-text);
                border-color: var(--tm-border);
            }
            .ttm-btn.is-danger-soft {
                background: var(--tm-danger-soft);
                color: var(--tm-danger);
                border-color: transparent;
            }

            /* ---------- ۵) ردیف ثانویه کوچک‌تر (+5 · لغو · تنظیمات) ---------- */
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
                border-radius: 12px;
                border: 1px solid var(--tm-border);
                background: var(--tm-surface);
                color: var(--tm-muted);
                font-size: 12.5px;
                font-weight: 700;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                touch-action: manipulation;
                transition: color 0.16s ease, border-color 0.16s ease, background-color 0.16s ease, transform 0.14s var(--tm-ease);
            }
            .ttm-sub-btn:hover { color: var(--tm-text); }
            .ttm-sub-btn:active { transform: scale(0.97); }
            .ttm-sub-btn.is-confirm-danger {
                background: var(--tm-danger-soft);
                border-color: var(--tm-danger);
                color: var(--tm-danger);
            }
            .ttm-sub-btn:disabled { opacity: 0.4; cursor: default; }

            /* ---------- بازخورد و خطای آرام ---------- */
            .ttm-notice {
                margin-top: 10px;
                padding: 8px 12px;
                border-radius: 11px;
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
                border-radius: 11px;
                background: var(--tm-danger-soft);
                color: var(--tm-danger);
                font-size: 12px;
                font-weight: 700;
                text-align: center;
            }

            /* ---------- خلاصه جلسه (سبک و خوانا) ---------- */
            .ttm-metrics {
                margin-top: 16px;
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 8px;
                padding: 10px 12px;
                border-radius: 14px;
                background: var(--tm-surface);
                border: 1px solid var(--tm-border);
            }
            .ttm-metric {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 2px;
                text-align: center;
            }
            .ttm-metric span {
                font-size: 11px;
                font-weight: 600;
                color: var(--tm-muted);
            }
            .ttm-metric strong {
                font-size: 14px;
                font-weight: 800;
                color: var(--tm-text);
            }

            /* ---------- کارت ذخیره پس از اتمام ---------- */
            .ttm-finish-box {
                margin-top: 14px;
                padding: 14px;
                border-radius: 16px;
                background: var(--tm-surface);
                border: 1px solid var(--tm-border);
                display: flex;
                flex-direction: column;
                gap: 10px;
                animation: ttm-fade-in 0.24s var(--tm-ease);
            }
            .ttm-finish-actions {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }

            /* ---------- ۶) پایین: انتخاب حالت + لیست فشرده پارت‌های امروز ---------- */
            .ttm-section {
                margin-top: 18px;
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
            .ttm-segmented {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 4px;
                padding: 4px;
                border-radius: 13px;
                background: var(--tm-surface-2);
                border: 1px solid var(--tm-border);
            }
            .ttm-seg-btn {
                min-height: 40px;
                border: none;
                border-radius: 10px;
                background: transparent;
                color: var(--tm-muted);
                font-size: 13px;
                font-weight: 700;
                cursor: pointer;
                touch-action: manipulation;
                transition: background-color 0.18s var(--tm-ease), color 0.18s ease, box-shadow 0.18s ease;
            }
            .ttm-seg-btn.is-on {
                background: var(--tm-surface);
                color: var(--tm-text);
                box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
            }
            .ttm-seg-btn:disabled { opacity: 0.55; cursor: default; }

            .ttm-parts-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 2px 2px 0;
            }
            .ttm-parts-head h3 {
                margin: 0;
                font-size: 13px;
                font-weight: 800;
                color: var(--tm-text);
            }
            .ttm-link-btn {
                border: none;
                background: transparent;
                color: var(--tm-muted);
                font-size: 11.5px;
                font-weight: 700;
                cursor: pointer;
                min-height: 36px;
                padding: 0 6px;
            }
            .ttm-parts-list {
                display: flex;
                flex-direction: column;
                gap: 7px;
            }
            .ttm-part-row {
                width: 100%;
                min-height: 50px;
                padding: 10px 12px;
                border-radius: 13px;
                border: 1px solid var(--tm-border);
                background: var(--tm-surface);
                color: var(--tm-text);
                display: flex;
                align-items: center;
                gap: 10px;
                text-align: right;
                cursor: pointer;
                touch-action: manipulation;
                transition: border-color 0.16s var(--tm-ease), background-color 0.16s var(--tm-ease), transform 0.14s var(--tm-ease);
            }
            .ttm-part-row:active { transform: scale(0.99); }
            .ttm-part-row.is-selected {
                border-color: var(--tm-accent);
                background: var(--tm-accent-soft);
            }
            .ttm-part-row.is-done { opacity: 0.58; }
            .ttm-radio {
                width: 18px;
                height: 18px;
                border-radius: 50%;
                border: 2px solid var(--tm-field);
                flex: none;
                display: inline-flex;
                align-items: center;
                justify-content: center;
            }
            .ttm-part-row.is-selected .ttm-radio {
                border-color: var(--tm-accent);
                background: var(--tm-accent);
            }
            .ttm-part-row.is-selected .ttm-radio::after {
                content: '';
                width: 6px;
                height: 6px;
                border-radius: 50%;
                background: var(--tm-on-accent);
            }
            .ttm-part-main {
                flex: 1;
                min-width: 0;
            }
            .ttm-part-title {
                display: block;
                font-size: 13.5px;
                font-weight: 800;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .ttm-part-row.is-done .ttm-part-title { text-decoration: line-through; }
            .ttm-part-sub {
                display: block;
                font-size: 11px;
                color: var(--tm-muted);
                margin-top: 2px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .ttm-part-dur {
                flex: none;
                font-size: 11.5px;
                font-weight: 800;
                color: var(--tm-muted);
                background: var(--tm-surface-2);
                padding: 4px 8px;
                border-radius: 8px;
            }
            .ttm-part-row.is-selected .ttm-part-dur {
                color: var(--tm-accent);
                background: var(--tm-surface);
            }
            .ttm-empty-parts {
                padding: 14px 12px;
                border-radius: 13px;
                border: 1px dashed var(--tm-border);
                color: var(--tm-muted);
                font-size: 12px;
                line-height: 1.75;
                text-align: center;
            }

            /* ---------- شیت تنظیمات (پورتال مقاوم در برابر body > div:not(#app)) ---------- */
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
                background: rgba(8, 13, 10, 0.56);
                animation: ttm-fade-in 0.18s ease;
            }
            .ttm-sheet {
                position: relative;
                width: 100%;
                max-width: 440px;
                max-height: 88dvh;
                background: var(--tm-surface);
                border: 1px solid var(--tm-border);
                border-radius: 20px 20px 0 0;
                display: flex;
                flex-direction: column;
                overflow: hidden;
                padding-bottom: env(safe-area-inset-bottom, 0px);
                box-shadow: 0 -10px 32px rgba(0, 0, 0, 0.28);
                animation: ttm-sheet-in 0.22s var(--tm-ease);
            }
            @media (min-width: 640px) {
                .ttm-sheet { border-radius: 18px; }
            }
            .ttm-sheet-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 13px 16px;
                border-bottom: 1px solid var(--tm-border);
            }
            .ttm-sheet-head h3 { margin: 0; font-size: 15px; font-weight: 800; }
            .ttm-icon-close {
                width: 38px;
                height: 38px;
                border-radius: 10px;
                border: 1px solid var(--tm-border);
                background: var(--tm-surface-2);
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
                gap: 14px;
            }
            .ttm-field-label {
                display: block;
                font-size: 12px;
                font-weight: 700;
                color: var(--tm-muted);
                margin-bottom: 6px;
            }
            .ttm-grid-2 {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 10px;
            }
            .ttm-input {
                width: 100%;
                min-height: 44px;
                padding: 9px 12px;
                border-radius: 11px;
                border: 1px solid var(--tm-field);
                background: var(--tm-surface-2);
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
                border: 1px solid var(--tm-border);
                background: var(--tm-surface-2);
                color: var(--tm-text);
                font-size: 12.5px;
                font-weight: 700;
                cursor: pointer;
                touch-action: manipulation;
            }
            .ttm-chip.is-on {
                background: var(--tm-accent-soft);
                border-color: var(--tm-accent);
                color: var(--tm-accent);
            }
            .ttm-switch-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                min-height: 46px;
                padding: 8px 12px;
                border-radius: 12px;
                border: 1px solid var(--tm-border);
                background: var(--tm-surface-2);
                font-size: 12.5px;
                font-weight: 700;
                cursor: pointer;
            }
            .ttm-switch-row input {
                width: 18px;
                height: 18px;
                accent-color: var(--tm-accent-solid);
                cursor: pointer;
            }

            @keyframes ttm-fade-in { from { opacity: 0; } to { opacity: 1; } }
            @keyframes ttm-sheet-in { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }

            @media (prefers-reduced-motion: reduce) {
                #ttm-root *, #ttm-sheet-portal * {
                    animation: none !important;
                    transition-duration: 0.01ms !important;
                }
            }
        `;
        document.head.appendChild(style);
    }

    /* ==================== رندر رابط کاربری (آرام و بدون بازسازی اضافی) ==================== */

    function getPhaseMeta() {
        if (state.status === 'finished') {
            return { tag: 'پایان جلسه', detail: '' };
        }
        if (state.status === 'paused') {
            const sub = state.prefs.mode === 'pomodoro'
                ? `${state.phase === 'break' ? 'استراحت' : 'تمرکز'} · دور ${state.round} از ${state.prefs.roundsTotal}`
                : (isCountUpActive() ? `پیش‌رونده · هدف ${state.prefs.freeTargetMin}m` : `معکوس · هدف ${state.prefs.freeTargetMin}m`);
            return { tag: 'متوقف', detail: sub };
        }
        if (state.prefs.mode === 'pomodoro') {
            return {
                tag: state.phase === 'break' ? 'استراحت' : 'تمرکز',
                detail: `دور ${state.round} از ${state.prefs.roundsTotal}`
            };
        }
        return {
            tag: isCountUpActive() ? 'آزاد پیش‌رونده' : 'آزاد معکوس',
            detail: `هدف ${state.prefs.freeTargetMin}m`
        };
    }

    function renderMainHtml() {
        const part = getSelectedPartObj();
        const title = part ? getPartTitle(part) : (state.freeTitle.trim() || 'تمرکز آزاد');
        const modeLabel = state.prefs.mode === 'pomodoro' ? 'پومودورو' : 'آزاد';
        const displaySec = getDisplaySeconds();
        const clockText = formatTimerSeconds(displaySec);
        const progress = getProgressRatio();
        const offset = RING_C * (1 - progress);
        const phaseMeta = getPhaseMeta();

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

        // ۱) هدر کوتاه
        const headHtml = `
            <header class="ttm-head">
                <div class="ttm-head-info">
                    <div class="ttm-eyebrow">
                        <span class="ttm-status-dot"></span>
                        <span>${part ? 'پارت انتخاب‌شده' : 'جلسه بدون پارت'}</span>
                    </div>
                    <h2 class="ttm-session-title">${escapeHtml(title)}</h2>
                </div>
                <span class="ttm-mode-pill">${modeLabel}</span>
            </header>
        `;

        // ۲ و ۳) حلقه پیشرفت + زمان خیلی بزرگ + فاز/دور
        const centerContent = state.status === 'finished' && state.lastFinishedInfo
            ? `
                <div class="ttm-done-icon">${ICONS.checkLg}</div>
                <div class="ttm-done-title">جلسه به پایان رسید</div>
                <div class="ttm-done-sub"><span class="ttm-num">${state.lastFinishedInfo.focusMin}m</span> تمرکز ثبت آماده است</div>
            `
            : `
                <div id="ttm-clock" class="ttm-clock ${clockText.length > 5 ? 'is-long' : ''}">${clockText}</div>
                <div class="ttm-phase-line">
                    <span class="ttm-phase-tag">${phaseMeta.tag}</span>
                    ${phaseMeta.detail ? `<span class="ttm-num">${phaseMeta.detail}</span>` : ''}
                </div>
            `;

        const stageHtml = `
            <div class="ttm-stage">
                <div class="ttm-ring-box">
                    <svg class="ttm-ring-svg" viewBox="0 0 244 244" aria-hidden="true">
                        <circle class="ttm-ring-track" cx="122" cy="122" r="${RING_R}" />
                        <circle class="ttm-ring-border" cx="122" cy="122" r="${RING_R + 4}" />
                        <circle id="ttm-ring-prog" class="ttm-ring-progress" cx="122" cy="122" r="${RING_R}"
                                stroke-dasharray="${RING_C.toFixed(2)}"
                                stroke-dashoffset="${offset.toFixed(2)}" />
                    </svg>
                    <div class="ttm-ring-center">${centerContent}</div>
                </div>
            </div>
        `;

        // ۴) کنترل‌های اصلی بر اساس حالت
        let primaryHtml = '';
        if (state.status === 'idle') {
            primaryHtml = `
                <div class="ttm-primary-row">
                    <button type="button" class="ttm-btn is-primary" data-tm-act="start">${ICONS.play}<span>شروع</span></button>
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

        // ۵) ردیف ثانویه کوچک‌تر (+5 · لغو · تنظیمات)
        const secondaryHtml = state.status !== 'finished' ? `
            <div class="ttm-secondary-row">
                <button type="button" class="ttm-sub-btn" data-tm-act="add5">${ICONS.plus}<span class="ttm-num">+5m</span></button>
                ${isActive && state.prefs.mode === 'pomodoro' ? `<button type="button" class="ttm-sub-btn" data-tm-act="skip-phase">${ICONS.skip}<span>${state.phase === 'break' ? 'شروع تمرکز' : 'استراحت'}</span></button>` : ''}
                ${isActive ? `<button type="button" class="ttm-sub-btn ${state.confirmCancel ? 'is-confirm-danger' : ''}" data-tm-act="cancel">${ICONS.x}<span>${state.confirmCancel ? 'تأیید لغو؟' : 'لغو'}</span></button>` : ''}
                <button type="button" class="ttm-sub-btn" data-tm-act="open-settings">${ICONS.sliders}<span>تنظیمات</span></button>
            </div>
        ` : '';

        // کارت ذخیره حالت finished
        let finishBoxHtml = '';
        if (state.status === 'finished' && state.lastFinishedInfo) {
            const fin = state.lastFinishedInfo;
            const hasPart = fin.partId !== null && fin.partId !== undefined;
            if (fin.saved) {
                finishBoxHtml = `
                    <div class="ttm-finish-box">
                        <div style="font-size:13px; font-weight:800; color:var(--tm-accent); text-align:center;">
                            زمان واقعی با موفقیت در برنامه ثبت شد
                        </div>
                        <button type="button" class="ttm-btn is-primary" data-tm-act="new-session">${ICONS.play}<span>جلسه جدید</span></button>
                    </div>
                `;
            } else {
                finishBoxHtml = `
                    <div class="ttm-finish-box">
                        ${!hasPart ? `
                            <div>
                                <label class="ttm-field-label" for="ttm-free-title-in">عنوان جلسه (اختیاری)</label>
                                <input id="ttm-free-title-in" class="ttm-input" type="text" placeholder="مثلاً: مرور فصل 2" value="${escapeHtml(state.freeTitle)}" data-tm-input="free-title" />
                            </div>
                        ` : ''}
                        <div class="ttm-finish-actions">
                            ${hasPart ? `
                                <button type="button" class="ttm-btn is-primary" data-tm-act="save-complete">${ICONS.check}<span>ثبت <span class="ttm-num">${Math.max(1, fin.focusMin)}m</span> و تکمیل پارت</span></button>
                                <button type="button" class="ttm-btn is-secondary" data-tm-act="save-keep">ثبت زمان و باز ماندن پارت</button>
                            ` : `
                                <button type="button" class="ttm-btn is-primary" data-tm-act="save-free">${ICONS.check}<span>ثبت <span class="ttm-num">${Math.max(1, fin.focusMin)}m</span> در پارت‌های امروز</span></button>
                            `}
                            <button type="button" class="ttm-sub-btn" data-tm-act="new-session" style="width:100%;">بستن بدون ثبت</button>
                        </div>
                    </div>
                `;
            }
        }

        // خلاصه جلسه سبک و خوانا
        const metricsHtml = `
            <div class="ttm-metrics" aria-label="خلاصه جلسه">
                <div class="ttm-metric">
                    <span>زمان شروع</span>
                    <strong id="ttm-m-start" class="ttm-num">${startedLabel}</strong>
                </div>
                <div class="ttm-metric">
                    <span>دقیقه تمرکز</span>
                    <strong id="ttm-m-focus" class="ttm-num">${focusMins}m</strong>
                </div>
                <div class="ttm-metric">
                    <span>تعداد وقفه</span>
                    <strong id="ttm-m-pauses" class="ttm-num">${pauseLabel}</strong>
                </div>
            </div>
        `;

        // ۶) پایین: انتخاب حالت + لیست فشرده پارت‌های امروز
        const todayParts = getTodayParts();
        const pendingParts = todayParts.filter(p => !isPartDone(p));
        const donePartsCount = todayParts.length - pendingParts.length;
        const visibleParts = state.showCompletedParts ? todayParts : pendingParts;

        const partsListHtml = `
            <button type="button" class="ttm-part-row ${state.selectedPartId === null ? 'is-selected' : ''}" data-tm-act="select-part" data-part-id="free">
                <span class="ttm-radio"></span>
                <span class="ttm-part-main">
                    <span class="ttm-part-title">تمرکز آزاد (بدون پارت)</span>
                    <span class="ttm-part-sub">شروع سریع بدون اتصال به لیست درس‌ها</span>
                </span>
                <span class="ttm-part-dur ttm-num">${state.prefs.mode === 'pomodoro' ? `${state.prefs.focusMin}m` : `${state.prefs.freeTargetMin}m`}</span>
            </button>
            ${visibleParts.length ? visibleParts.map(p => {
                const selected = String(state.selectedPartId) === String(p.id);
                const done = isPartDone(p);
                const planned = Math.round(Number(p.plannedTime) || 0);
                const real = Math.round(Number(p.realTime) || 0);
                const durLabel = real > 0 && planned > 0 ? `${real}/${planned}m` : (planned > 0 ? `${planned}m` : (real > 0 ? `${real}m` : '60m'));
                const sub = getPartSubtitle(p);
                return `
                    <button type="button" class="ttm-part-row ${selected ? 'is-selected' : ''} ${done ? 'is-done' : ''}" data-tm-act="select-part" data-part-id="${escapeHtml(p.id)}">
                        <span class="ttm-radio"></span>
                        <span class="ttm-part-main">
                            <span class="ttm-part-title">${escapeHtml(getPartTitle(p))}</span>
                            ${sub ? `<span class="ttm-part-sub">${escapeHtml(sub)}</span>` : ''}
                        </span>
                        <span class="ttm-part-dur ttm-num">${durLabel}</span>
                    </button>
                `;
            }).join('') : `
                <div class="ttm-empty-parts">
                    ${donePartsCount > 0 ? 'همه پارت‌های امروز کامل شده‌اند. می‌تونی با تمرکز آزاد ادامه بدی.' : 'پارتی برای امروز در صف نیست — می‌تونی با تمرکز آزاد شروع کنی.'}
                </div>
            `}
        `;

        const bottomHtml = `
            <section class="ttm-section">
                <div class="ttm-segmented" role="tablist" aria-label="حالت تایمر">
                    <button type="button" role="tab" class="ttm-seg-btn ${state.prefs.mode === 'pomodoro' ? 'is-on' : ''}" data-tm-act="set-mode" data-mode="pomodoro" ${isActive ? 'disabled' : ''}>پومودورو</button>
                    <button type="button" role="tab" class="ttm-seg-btn ${state.prefs.mode === 'free' ? 'is-on' : ''}" data-tm-act="set-mode" data-mode="free" ${isActive ? 'disabled' : ''}>آزاد</button>
                </div>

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
            ${metricsHtml}
            ${bottomHtml}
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
        const pomoSection = pr.mode === 'pomodoro' ? `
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
                <span>شروع خودکار استراحت پس از تمرکز</span>
                <input type="checkbox" id="ttm-in-autobreak" ${pr.autoNextBreak ? 'checked' : ''} />
            </label>
        ` : `
            <div>
                <span class="ttm-field-label">جهت شمارش در حالت آزاد</span>
                <div class="ttm-segmented">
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

        portal.innerHTML = `
            <div class="ttm-backdrop" data-tm-act="close-settings"></div>
            <div class="ttm-sheet">
                <header class="ttm-sheet-head">
                    <h3>تنظیمات تایمر (${pr.mode === 'pomodoro' ? 'پومودورو' : 'آزاد'})</h3>
                    <button type="button" class="ttm-icon-close" data-tm-act="close-settings" aria-label="بستن">${ICONS.x}</button>
                </header>
                <div class="ttm-sheet-body">
                    ${pomoSection}
                    <label class="ttm-switch-row">
                        <span>زنگ ملایم پایان فاز</span>
                        <input type="checkbox" id="ttm-in-sound" ${pr.soundEnabled ? 'checked' : ''} />
                    </label>
                    <button type="button" class="ttm-btn is-primary" data-tm-act="apply-settings">ذخیره تنظیمات</button>
                </div>
            </div>
        `;
        portal.classList.add('is-open');
    }

    function updateLiveClockDOM() {
        const root = document.getElementById('ttm-root');
        if (!root || state.status === 'finished') return;
        const clockEl = document.getElementById('ttm-clock');
        const ringEl = document.getElementById('ttm-ring-prog');
        const focusEl = document.getElementById('ttm-m-focus');
        const clockText = formatTimerSeconds(getDisplaySeconds());
        if (clockEl) {
            clockEl.textContent = clockText;
            clockEl.classList.toggle('is-long', clockText.length > 5);
        }
        if (ringEl) {
            const offset = RING_C * (1 - getProgressRatio());
            ringEl.setAttribute('stroke-dashoffset', offset.toFixed(2));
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
            case 'set-mode': switchMode(btn.getAttribute('data-mode')); break;
            case 'select-part': selectPart(btn.getAttribute('data-part-id')); break;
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
        } else if (act === 'pomo-preset') {
            const p = POMO_PRESETS[Number(btn.getAttribute('data-idx'))];
            if (!p) return;
            state.prefs.focusMin = p.focus;
            state.prefs.shortBreakMin = p.brk;
            state.prefs.longBreakMin = p.longBrk;
            state.prefs.roundsTotal = p.rounds;
            renderSettingsSheet();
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
                const ab = document.getElementById('ttm-in-autobreak');
                if (ab) state.prefs.autoNextBreak = Boolean(ab.checked);
            } else {
                state.prefs.freeTargetMin = readNum('ttm-in-target', 5, 300, state.prefs.freeTargetMin);
            }
            const snd = document.getElementById('ttm-in-sound');
            if (snd) state.prefs.soundEnabled = Boolean(snd.checked);

            savePrefs();
            if (state.status === 'idle') {
                state.totalSec = getPhaseTotalSec(state.prefs.mode, state.phase, state.prefs, state.round);
            }
            state.settingsOpen = false;
            persistSession();
            renderAll();
            showInlineNotice('تنظیمات ذخیره شد');
        }
    }

    function handlePortalChange(e) {
        if (!e.target) return;
        if (e.target.id === 'ttm-in-sound') state.prefs.soundEnabled = Boolean(e.target.checked);
        if (e.target.id === 'ttm-in-autobreak') state.prefs.autoNextBreak = Boolean(e.target.checked);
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

    function mountIntoHost(host, hideLegacySiblings) {
        if (!host) return false;
        const root = createRootElement();
        if (hideLegacySiblings) {
            Array.from(host.children).forEach(child => {
                if (child !== root && child.id !== 'ttm-root') {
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

        // ۱) اولویت اول: جایگاه صریح در index.html (اگر کاربر قرار داده باشد)
        const explicit = document.getElementById('tilo-timer-mount');
        if (explicit) {
            return mountIntoHost(explicit, false);
        }

        // ۲) اولویت دوم: تشخیص هوشمند تب تایمر داخل #app بدون حذف نودهای Vue 3
        const existingRoot = document.getElementById('ttm-root');
        if (existingRoot && existingRoot.isConnected) {
            // مطمئن شو فرزندان قدیمی همچنان مخفی بمانند
            const parent = existingRoot.parentElement;
            if (parent) {
                Array.from(parent.children).forEach(ch => {
                    if (ch !== existingRoot) ch.classList.add('ttm-legacy-hidden');
                });
            }
            return true;
        }

        const appMain = document.querySelector('#app main') || document.getElementById('app');
        if (!appMain) return false;

        // بررسی فرزندان مستقیم main (معمولاً هر تب یک section یا div با v-show است)
        const directCandidates = Array.from(appMain.children).filter(ch =>
            ch.tagName !== 'NAV' && ch.tagName !== 'HEADER' && ch.tagName !== 'FOOTER'
        );

        for (let i = 0; i < directCandidates.length; i++) {
            const cand = directCandidates[i];
            if (looksLikeLegacyTimerContainer(cand)) {
                return mountIntoHost(cand, true);
            }
        }

        // بررسی یک سطح عمیق‌تر در صورت وجود wrapper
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
        refreshParts: () => renderAll(),
        getState: () => ({
            status: state.status,
            phase: state.phase,
            round: state.round,
            mode: state.prefs.mode,
            selectedPartId: state.selectedPartId,
            focusMinutes: getCurrentFocusMinutes(),
            pauseCount: state.pauseCount
        })
    };

    function boot() {
        injectStyles();
        restoreSession();
        tryAutoMount();

        // واکنش به تغییر تب در Vue بدون مصرف CPU
        const appEl = document.getElementById('app') || document.body;
        if (appEl && typeof MutationObserver !== 'undefined') {
            let moScheduled = false;
            const mo = new MutationObserver(() => {
                if (moScheduled) return;
                moScheduled = true;
                requestAnimationFrame(() => {
                    moScheduled = false;
                    tryAutoMount();
                });
            });
            mo.observe(appEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
        }

        // اتصال به رویدادهای ارسال پارت از tilo-martell.js و همگام‌سازی tilo-sync.js
        window.addEventListener('tilo:queue-part', () => {
            setTimeout(() => renderAll(), 60);
        });
        window.addEventListener('tilo:send-to-timer', () => {
            setTimeout(() => renderAll(), 80);
        });
        window.addEventListener('tilo:sync-applied', () => {
            renderAll();
        });
        window.addEventListener('storage', e => {
            if (!e || e.key === PARTS_KEY) renderAll();
        });

        // همگام‌سازی دقیق ساعت هنگام بازگشت از پس‌زمینه/قفل صفحه موبایل
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && state.status === 'running' && state.lastTickAt > 0) {
                const delta = Math.max(0, Math.floor((Date.now() - state.lastTickAt) / 1000));
                if (delta > 0) {
                    applyElapsedDelta(delta);
                    persistSession();
                    renderAll();
                }
            }
        });

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && state.settingsOpen) {
                e.preventDefault();
                state.settingsOpen = false;
                renderSettingsSheet();
            }
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
