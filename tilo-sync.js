/**
 * tilo-sync.js (v4 — Lightweight, No Surprise Reloads, Whitelisted GitHub Private Gist Sync)
 * همگام‌سازی سبک، پایدار و بدون مزاحمت بین گوشی و لپ‌تاپ از طریق GitHub Private Gist
 * - autoReload پیش‌فرض خاموش + بنر دستی «تغییر از دستگاه دیگر — اعمال»
 * - Polling سبک (پیش‌فرض ۴۵ ثانیه) با ETag/304، توقف در تب مخفی و Backoff نمایی در خطای 403/429
 * - Whitelist کلیدهای ضروری tilo (حذف کلیدهای موقت/UI/راهنما/sync) + JSON فشرده بدون فضای اضافه
 * - Timeout مشخص ۱۴ ثانیه‌ای با AbortController، شروع تنبل با requestIdleCallback
 * - بدون قفل کردن body یا scroll صفحه اصلی
 */
(function () {
    'use strict';

    if (window.__TILO_SYNC_LOADED__) return;
    window.__TILO_SYNC_LOADED__ = true;

    /* ==================== Constants & Defaults ==================== */

    const CFG_KEY = 'tilo_sync_cfg_v1';
    const META_KEY = 'tilo_sync_meta_v2';
    const OLD_META_KEY = 'tilo_sync_meta_v1';
    const GIST_FILENAME = 'tilo-cloud-sync-v1.json';
    const GIST_DESCRIPTION = 'Tilo Private Cloud Sync v4 (Auto-generated — Keep Private)';
    const RELOAD_GUARD_TS_KEY = 'tilo_sync_reload_ts';
    const RELOAD_GUARD_REV_KEY = 'tilo_sync_reload_rev';

    const CFG_VERSION = 4;
    const DEFAULT_POLL_INTERVAL_MS = 45000;
    const MIN_POLL_INTERVAL_MS = 30000;
    const MAX_POLL_INTERVAL_MS = 300000;
    const FETCH_TIMEOUT_MS = 14000;
    const USER_PUSH_DEBOUNCE_MS = 2200;
    const USER_PUSH_MAX_WAIT_MS = 6500;
    const USER_GESTURE_WINDOW_MS = 4000;
    const IDLE_BEFORE_RELOAD_MS = 15000;
    const RELOAD_COOLDOWN_MS = 30000;
    const BACKOFF_STEPS_MS = [30000, 60000, 120000, 240000, 300000];
    const TOMBSTONE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
    const MAX_SINGLE_KEY_BYTES = 250000;

    // Whitelist صریح کلیدهای اصلی وب‌اپ tilo
    const EXPLICIT_WHITELIST = new Set([
        'sp_pro_parts',
        'tilo_martell_planner',
        'tilo_notes',
        'tilo_habits_v1',
        'tilo_habits_colors_v1'
    ]);

    // کلیدهای موقت، UI، راهنما، کش و داخلی sync هرگز همگام نمی‌شوند
    const EXCLUDED_PATTERN = /(?:^|_|-)(?:sync|temp|tmp|cache|ui|guide|tour|hint|onboarding|intro|welcome|modal|toast|tooltip|scroll|debug|draft|banner|collapsed|lasttab|activetab|reload)(?:$|_|-)/i;

    function isSyncableKey(key) {
        if (!key || typeof key !== 'string') return false;
        if (key.startsWith('tilo_sync_') || key.startsWith('__')) return false;
        if (EXPLICIT_WHITELIST.has(key)) return true;
        if (EXCLUDED_PATTERN.test(key)) return false;
        return key.startsWith('tilo_') || key.startsWith('sp_pro_');
    }

    const ICONS = {
        cloud: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>',
        sync: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 1-15.3 6.36L3 16"/><path d="M3 12a9 9 0 0 1 15.3-6.36L21 8"/><path d="M3 21v-5h5"/><path d="M21 3v5h-5"/></svg>',
        close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>',
        check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
        up: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
        down: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>',
        logout: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>'
    };

    /* ==================== Native Storage References ==================== */

    const nativeSetItem = Storage.prototype.setItem;
    const nativeRemoveItem = Storage.prototype.removeItem;
    const nativeClear = Storage.prototype.clear;

    function rawSet(k, v) { try { nativeSetItem.call(window.localStorage, k, v); } catch (_) {} }
    function rawRemove(k) { try { nativeRemoveItem.call(window.localStorage, k); } catch (_) {} }
    function rawGet(k) { try { return window.localStorage.getItem(k); } catch (_) { return null; } }

    /* ==================== Runtime State ==================== */

    const state = {
        isOpen: false,
        syncing: false,
        queuedSync: false,
        queuedAllowReload: false,
        statusKind: 'idle',
        statusText: 'اتصال ابر',
        lastError: '',
        pushTimer: null,
        pollTimer: null,
        pushFirstQueuedAt: 0,
        applyingRemote: false,
        reloading: false,
        needsReloadBanner: false,
        pendingRemoteSummary: '',
        lastUserGestureAt: 0,
        clockOffset: 0,
        etag: '',
        backoffLevel: 0,
        backoffUntil: 0,
        lastPayloadBytes: 0,
        seqCounter: 0,
        keyWriteSeq: {},
        remoteProtectedKeys: {}
    };

    function bumpKeySeq(key) {
        state.seqCounter += 1;
        state.keyWriteSeq[key] = state.seqCounter;
        return state.seqCounter;
    }

    function snapshotAllSeqs() {
        return Object.assign({}, state.keyWriteSeq);
    }

    function syncedNow(minFloor) {
        const meta = loadMeta();
        const floor = Math.max(Number(minFloor) || 0, Number(meta.lastSyncedRemoteAt) || 0);
        const est = Date.now() + (state.clockOffset || 0);
        return est > floor ? est : floor + 5;
    }

    function calibrateClockFromHeader(res, remoteTs) {
        try {
            const dateHdr = res && res.headers && res.headers.get('date');
            if (dateHdr) {
                const srvMs = Date.parse(dateHdr);
                if (!Number.isNaN(srvMs)) {
                    state.clockOffset = srvMs - Date.now();
                    return;
                }
            }
        } catch (_) {}
        if (remoteTs && remoteTs > Date.now() + 3000) {
            state.clockOffset = Math.max(state.clockOffset, remoteTs - Date.now());
        }
    }

    function isRecentUserGesture() {
        return state.lastUserGestureAt > 0 && (Date.now() - state.lastUserGestureAt) <= USER_GESTURE_WINDOW_MS;
    }

    function isUserActiveRecently() {
        return state.lastUserGestureAt > 0 && (Date.now() - state.lastUserGestureAt) < IDLE_BEFORE_RELOAD_MS;
    }

    /* ==================== Config & Per-Key Meta ==================== */

    function clampPollInterval(val) {
        const n = Number(val);
        if (!Number.isFinite(n)) return DEFAULT_POLL_INTERVAL_MS;
        return Math.min(MAX_POLL_INTERVAL_MS, Math.max(MIN_POLL_INTERVAL_MS, Math.round(n)));
    }

    function loadCfg() {
        try {
            const raw = rawGet(CFG_KEY);
            const p = raw ? JSON.parse(raw) : {};
            const isLegacyVer = !p || Number(p.cfgVer) < CFG_VERSION;
            const cfg = {
                cfgVer: CFG_VERSION,
                token: typeof p.token === 'string' ? p.token.trim() : '',
                gistId: typeof p.gistId === 'string' ? p.gistId.trim() : '',
                username: typeof p.username === 'string' ? p.username.trim() : '',
                autoSync: p.autoSync !== false,
                autoReload: isLegacyVer ? false : Boolean(p.autoReload === true),
                pollIntervalMs: clampPollInterval(isLegacyVer ? DEFAULT_POLL_INTERVAL_MS : p.pollIntervalMs)
            };
            if (raw && isLegacyVer) saveCfg(cfg);
            return cfg;
        } catch (_) {
            return {
                cfgVer: CFG_VERSION,
                token: '',
                gistId: '',
                username: '',
                autoSync: true,
                autoReload: false,
                pollIntervalMs: DEFAULT_POLL_INTERVAL_MS
            };
        }
    }

    function saveCfg(cfg) {
        rawSet(CFG_KEY, JSON.stringify({
            cfgVer: CFG_VERSION,
            token: String(cfg.token || '').trim(),
            gistId: String(cfg.gistId || '').trim(),
            username: String(cfg.username || '').trim(),
            autoSync: cfg.autoSync !== false,
            autoReload: Boolean(cfg.autoReload === true),
            pollIntervalMs: clampPollInterval(cfg.pollIntervalMs)
        }));
    }

    function makeDeviceId() {
        return `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    }

    function loadMeta() {
        try {
            const raw = rawGet(META_KEY);
            if (raw) {
                const p = JSON.parse(raw);
                return {
                    deviceId: typeof p.deviceId === 'string' && p.deviceId ? p.deviceId : makeDeviceId(),
                    lastSyncedRemoteAt: Number(p.lastSyncedRemoteAt) || 0,
                    lastSyncLabel: typeof p.lastSyncLabel === 'string' ? p.lastSyncLabel : '',
                    lastWriterLabel: typeof p.lastWriterLabel === 'string' ? p.lastWriterLabel : '',
                    hasSyncedOnce: Boolean(p.hasSyncedOnce),
                    keys: (p.keys && typeof p.keys === 'object' && !Array.isArray(p.keys)) ? p.keys : {}
                };
            }
            const oldRaw = rawGet(OLD_META_KEY);
            if (oldRaw) {
                const o = JSON.parse(oldRaw);
                const migrated = {
                    deviceId: (o && o.deviceId) ? String(o.deviceId) : makeDeviceId(),
                    lastSyncedRemoteAt: Number(o && o.lastSyncedRemoteAt) || 0,
                    lastSyncLabel: (o && o.lastSyncLabel) ? String(o.lastSyncLabel) : '',
                    lastWriterLabel: '',
                    hasSyncedOnce: Boolean(o && o.lastSyncedHash),
                    keys: {}
                };
                saveMeta(migrated);
                return migrated;
            }
        } catch (_) {}
        const fresh = {
            deviceId: makeDeviceId(),
            lastSyncedRemoteAt: 0,
            lastSyncLabel: '',
            lastWriterLabel: '',
            hasSyncedOnce: false,
            keys: {}
        };
        saveMeta(fresh);
        return fresh;
    }

    function saveMeta(meta) {
        const now = Date.now() + (state.clockOffset || 0);
        const cleanedKeys = {};
        const src = (meta && meta.keys && typeof meta.keys === 'object') ? meta.keys : {};
        Object.keys(src).forEach(k => {
            if (!isSyncableKey(k)) return;
            const e = src[k];
            if (!e || typeof e !== 'object') return;
            if (e.del && e.t && (now - e.t > TOMBSTONE_TTL_MS)) return;
            cleanedKeys[k] = {
                t: Number(e.t) || 0,
                uAt: Number(e.uAt) || 0,
                d: String(e.d || ''),
                del: Boolean(e.del),
                h: String(e.h || ''),
                dirty: Boolean(e.dirty),
                dirtyUser: Boolean(e.dirtyUser)
            };
        });
        rawSet(META_KEY, JSON.stringify({
            deviceId: meta.deviceId || makeDeviceId(),
            lastSyncedRemoteAt: Number(meta.lastSyncedRemoteAt) || 0,
            lastSyncLabel: String(meta.lastSyncLabel || ''),
            lastWriterLabel: String(meta.lastWriterLabel || ''),
            hasSyncedOnce: Boolean(meta.hasSyncedOnce),
            keys: cleanedKeys
        }));
    }

    function hasAnyDirtyUserKeys(meta) {
        const m = meta || loadMeta();
        return Object.keys(m.keys || {}).some(k => m.keys[k] && m.keys[k].dirtyUser);
    }

    function hashString(str) {
        const s = String(str ?? '');
        let h = 2166136261;
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return (h >>> 0).toString(36) + '_' + s.length;
    }

    function collectLocalData() {
        const data = {};
        try {
            const keys = [];
            for (let i = 0; i < window.localStorage.length; i++) {
                const k = window.localStorage.key(i);
                if (k && isSyncableKey(k)) keys.push(k);
            }
            keys.sort();
            for (const k of keys) {
                const val = rawGet(k);
                if (val !== null && val.length <= MAX_SINGLE_KEY_BYTES) {
                    data[k] = val;
                }
            }
        } catch (_) {}
        return data;
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function formatTehranTime(ts) {
        if (!ts) return 'هنوز انجام نشده';
        try {
            return new Intl.DateTimeFormat('fa-IR', {
                timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', second: '2-digit'
            }).format(new Date(ts));
        } catch (_) { return new Date(ts).toLocaleTimeString(); }
    }

    function formatKB(bytes) {
        if (!bytes) return '—';
        if (bytes < 1024) return `${bytes} B`;
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    /* ==================== Active Timer / Modal / Input Safety Check ==================== */

    function isTimerRunningNow() {
        try {
            for (let i = 0; i < window.localStorage.length; i++) {
                const k = window.localStorage.key(i);
                if (!k) continue;
                if (k === 'sp_pro_parts' || /timer|pomodoro|stopwatch/i.test(k)) {
                    const v = rawGet(k);
                    if (v && /"(?:isRunning|running|timerRunning|isActive)"\s*:\s*true/i.test(v)) {
                        return true;
                    }
                }
            }
        } catch (_) {}
        return false;
    }

    function isUserBusyInUI() {
        const el = document.activeElement;
        const tag = el && el.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el && el.isContentEditable)) {
            return true;
        }
        if (state.isOpen) return true;
        const body = document.body;
        if (body && (body.classList.contains('thb-open') || body.classList.contains('tltb-planner-open') || body.classList.contains('modal-open'))) {
            return true;
        }
        if (isTimerRunningNow()) return true;
        return false;
    }

    /* ==================== Recording Local Changes ==================== */

    function recordLocalKeyChange(key, newVal, isDelete, isUserAct) {
        if (!isSyncableKey(key)) return;
        bumpKeySeq(key);
        const meta = loadMeta();
        const prev = meta.keys[key] || { t: 0, uAt: 0, d: '', del: false, h: '', dirty: false, dirtyUser: false };
        const now = syncedNow(Math.max(prev.t, prev.uAt));

        meta.keys[key] = {
            t: now,
            uAt: isUserAct ? now : (prev.uAt || 0),
            d: isUserAct ? meta.deviceId : (prev.d || meta.deviceId),
            del: Boolean(isDelete),
            h: isDelete ? '' : hashString(newVal),
            dirty: true,
            dirtyUser: Boolean(isUserAct || prev.dirtyUser)
        };
        saveMeta(meta);
    }

    function reconcileUntrackedLocalKeys() {
        const meta = loadMeta();
        const localData = collectLocalData();
        let changed = false;

        Object.keys(localData).forEach(k => {
            const h = hashString(localData[k]);
            const entry = meta.keys[k];
            if (!entry) {
                const ts = meta.hasSyncedOnce ? syncedNow(0) : 1;
                meta.keys[k] = {
                    t: ts,
                    uAt: meta.hasSyncedOnce ? ts : 0,
                    d: meta.deviceId,
                    del: false,
                    h,
                    dirty: meta.hasSyncedOnce,
                    dirtyUser: meta.hasSyncedOnce
                };
                changed = true;
            } else if (!entry.del && entry.h && entry.h !== h) {
                const ts = syncedNow(entry.t);
                entry.t = ts;
                entry.h = h;
                entry.dirty = true;
                changed = true;
            }
        });

        Object.keys(meta.keys).forEach(k => {
            const entry = meta.keys[k];
            if (entry && !entry.del && !(k in localData)) {
                const ts = syncedNow(entry.t);
                meta.keys[k] = {
                    t: ts, uAt: ts, d: meta.deviceId, del: true, h: '',
                    dirty: true, dirtyUser: true
                };
                changed = true;
            }
        });

        if (changed) saveMeta(meta);
        return meta;
    }

    /* ==================== Payload v2 Compatible Parser & Compact Builder ==================== */

    function parseRemotePayload(rawText) {
        state.lastPayloadBytes = rawText ? rawText.length : 0;
        let parsed = null;
        try { parsed = JSON.parse(rawText); } catch (_) { parsed = null; }
        if (!parsed || typeof parsed !== 'object') {
            return { version: 2, updatedAt: 0, lastWriterDevice: '', keys: {} };
        }

        if (parsed.version === 2 && parsed.keys && typeof parsed.keys === 'object') {
            const cleanKeys = {};
            Object.keys(parsed.keys).forEach(k => {
                if (!isSyncableKey(k)) return;
                const e = parsed.keys[k];
                if (!e || typeof e !== 'object') return;
                cleanKeys[k] = {
                    v: e.del ? null : (e.v === null || e.v === undefined ? null : String(e.v)),
                    t: Number(e.t) || Number(parsed.updatedAt) || 0,
                    uAt: Number(e.uAt) || 0,
                    d: String(e.d || parsed.lastWriterDevice || ''),
                    del: Boolean(e.del)
                };
            });
            return {
                version: 2,
                updatedAt: Number(parsed.updatedAt) || 0,
                lastWriterDevice: String(parsed.lastWriterDevice || ''),
                keys: cleanKeys
            };
        }

        // سازگاری کامل با payload قدیمی v1
        const v1Data = (parsed.data && typeof parsed.data === 'object') ? parsed.data : {};
        const v1Ts = Number(parsed.updatedAt) || 0;
        const v1Dev = String(parsed.deviceId || '');
        const cleanKeys = {};
        Object.keys(v1Data).forEach(k => {
            if (!isSyncableKey(k) || v1Data[k] === null || v1Data[k] === undefined) return;
            cleanKeys[k] = { v: String(v1Data[k]), t: v1Ts, uAt: v1Ts, d: v1Dev, del: false };
        });
        return { version: 2, updatedAt: v1Ts, lastWriterDevice: v1Dev, keys: cleanKeys };
    }

    function buildV2Payload(meta, localData, mergedKeysMap) {
        const keysOut = {};
        const now = syncedNow(0);

        if (mergedKeysMap) {
            Object.keys(mergedKeysMap).sort().forEach(k => {
                if (!isSyncableKey(k)) return;
                const e = mergedKeysMap[k];
                if (!e) return;
                if (e.del && e.t && (now - e.t > TOMBSTONE_TTL_MS)) return;
                keysOut[k] = {
                    v: e.del ? null : String(e.v ?? ''),
                    t: Number(e.t) || now,
                    uAt: Number(e.uAt) || 0,
                    d: String(e.d || meta.deviceId),
                    del: Boolean(e.del)
                };
            });
        } else {
            const allKeys = new Set([...Object.keys(localData), ...Object.keys(meta.keys || {})]);
            Array.from(allKeys).sort().forEach(k => {
                if (!isSyncableKey(k)) return;
                const hasL = Object.prototype.hasOwnProperty.call(localData, k);
                const m = meta.keys && meta.keys[k];
                if (hasL) {
                    keysOut[k] = {
                        v: String(localData[k]),
                        t: (m && m.t) || now,
                        uAt: (m && m.uAt) || 0,
                        d: (m && m.d) || meta.deviceId,
                        del: false
                    };
                } else if (m && m.del && (now - m.t <= TOMBSTONE_TTL_MS)) {
                    keysOut[k] = {
                        v: null,
                        t: m.t || now,
                        uAt: m.uAt || m.t || now,
                        d: m.d || meta.deviceId,
                        del: true
                    };
                }
            });
        }

        return {
            version: 2,
            updatedAt: now,
            lastWriterDevice: meta.deviceId,
            keys: keysOut
        };
    }

    /* ==================== Fetch with Timeout, ETag & Backoff ==================== */

    function createSyncError(message, code, isRateLimit) {
        const err = new Error(message);
        err.statusCode = code || 0;
        err.isRateLimit = Boolean(isRateLimit);
        return err;
    }

    function applyBackoff(retryAfterSec) {
        const idx = Math.min(state.backoffLevel, BACKOFF_STEPS_MS.length - 1);
        const stepMs = BACKOFF_STEPS_MS[idx];
        const retryMs = (retryAfterSec && retryAfterSec > 0) ? Math.min(MAX_POLL_INTERVAL_MS, retryAfterSec * 1000) : stepMs;
        const delayMs = Math.max(stepMs, retryMs);
        state.backoffLevel = Math.min(state.backoffLevel + 1, BACKOFF_STEPS_MS.length - 1);
        state.backoffUntil = Date.now() + delayMs;
        return delayMs;
    }

    function resetBackoff() {
        state.backoffLevel = 0;
        state.backoffUntil = 0;
    }

    async function fetchWithTimeout(url, options, timeoutMs) {
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timerId = controller ? setTimeout(() => controller.abort(), timeoutMs || FETCH_TIMEOUT_MS) : null;
        try {
            const opts = Object.assign({}, options);
            if (controller) opts.signal = controller.signal;
            return await fetch(url, opts);
        } catch (err) {
            if (err && err.name === 'AbortError') {
                throw createSyncError('زمان اتصال به گیت‌هاب تمام شد (۱۴ ثانیه) — اینترنت یا VPN را بررسی کن', 408, false);
            }
            throw createSyncError('اتصال به سرور گیت‌هاب برقرار نشد — اینترنت یا فیلترشکن را بررسی کن', 0, false);
        } finally {
            if (timerId) clearTimeout(timerId);
        }
    }

    async function ghFetch(token, path, options = {}) {
        const url = path.startsWith('http') ? path : `https://api.github.com${path}`;
        const headers = Object.assign({
            'Accept': 'application/vnd.github+json',
            'Authorization': `Bearer ${token}`,
            'X-GitHub-Api-Version': '2022-11-28'
        }, options.headers || {});

        if (options.body && !headers['Content-Type']) {
            headers['Content-Type'] = 'application/json';
        }

        const fetchOpts = {
            method: options.method || 'GET',
            headers,
            body: options.body,
            cache: 'no-store'
        };
        if (options.keepalive && (!options.body || options.body.length < 55000)) {
            fetchOpts.keepalive = true;
        }

        const res = await fetchWithTimeout(url, fetchOpts, options.timeoutMs || FETCH_TIMEOUT_MS);
        calibrateClockFromHeader(res, 0);

        if (res.status === 304) return { notModified: true, data: null, res };

        if (!res.ok) {
            let detail = '';
            try {
                const errJson = await res.json();
                detail = errJson && errJson.message ? errJson.message : '';
            } catch (_) {}

            const rem = res.headers && res.headers.get('x-ratelimit-remaining');
            const retryAfter = Number(res.headers && res.headers.get('retry-after')) || 0;
            const isRate = res.status === 429 || (res.status === 403 && (rem === '0' || /rate limit|abuse/i.test(detail)));

            if (res.status === 401) {
                throw createSyncError('توکن گیت‌هاب نامعتبر یا منقضی است (401) — دوباره وارد کن', 401, false);
            }
            if (isRate) {
                const waitMs = applyBackoff(retryAfter);
                const waitSec = Math.round(waitMs / 1000);
                throw createSyncError(`محدودیت موقت گیت‌هاب (${res.status}) — تلاش بعدی تا ${waitSec} ثانیه دیگر`, res.status, true);
            }
            if (res.status === 403) {
                applyBackoff(0);
                throw createSyncError('دسترسی گیت‌هاب رد شد (403) — مطمئن شو تیک gist برای توکن فعال است', 403, true);
            }
            if (res.status === 404) {
                throw createSyncError('فایل همگام‌سازی (Gist) پیدا نشد (404)', 404, false);
            }
            throw createSyncError(`خطای سرور گیت‌هاب (${res.status})${detail ? ': ' + detail : ''}`, res.status, false);
        }

        const data = await res.json();
        return { notModified: false, data, res };
    }

    async function findExistingTiloGist(token) {
        const { data: gists } = await ghFetch(token, '/gists?per_page=100');
        if (!Array.isArray(gists)) return null;
        for (const g of gists) {
            if (g && g.files && g.files[GIST_FILENAME]) return g;
        }
        return null;
    }

    async function fetchRemoteGist(token, gistId, useEtag) {
        const headers = {};
        if (useEtag && state.etag) headers['If-None-Match'] = state.etag;

        let out;
        try {
            out = await ghFetch(token, `/gists/${encodeURIComponent(gistId)}`, { headers });
        } catch (err) {
            if (useEtag && state.etag && err.statusCode !== 401 && err.statusCode !== 403 && err.statusCode !== 404 && err.statusCode !== 429) {
                state.etag = '';
                out = await ghFetch(token, `/gists/${encodeURIComponent(gistId)}`);
            } else {
                throw err;
            }
        }

        if (out.notModified) return { notModified: true, payload: null };

        const newEtag = out.res && out.res.headers && out.res.headers.get('etag');
        if (newEtag) state.etag = newEtag;

        const gist = out.data;
        const file = gist && gist.files && gist.files[GIST_FILENAME];
        if (!file) throw createSyncError('فایل همگام‌سازی داخل Gist پیدا نشد (404)', 404, false);

        let content = file.content || '';
        if (file.truncated && file.raw_url) {
            const rawRes = await fetchWithTimeout(file.raw_url, { cache: 'no-store' }, FETCH_TIMEOUT_MS);
            if (!rawRes.ok) throw createSyncError('خطا در دریافت فایل کامل از گیت‌هاب', rawRes.status, false);
            content = await rawRes.text();
        }
        const payload = parseRemotePayload(content);
        calibrateClockFromHeader(out.res, payload.updatedAt);
        return { notModified: false, payload };
    }

    async function createTiloGist(token, payload) {
        const compactContent = JSON.stringify(payload);
        state.lastPayloadBytes = compactContent.length;
        const body = JSON.stringify({
            description: GIST_DESCRIPTION,
            public: false,
            files: { [GIST_FILENAME]: { content: compactContent } }
        });
        const out = await ghFetch(token, '/gists', { method: 'POST', body });
        const et = out.res && out.res.headers && out.res.headers.get('etag');
        if (et) state.etag = et;
        return out.data;
    }

    async function updateTiloGist(token, gistId, payload, keepalive = false) {
        const compactContent = JSON.stringify(payload);
        state.lastPayloadBytes = compactContent.length;
        const body = JSON.stringify({
            description: GIST_DESCRIPTION,
            files: { [GIST_FILENAME]: { content: compactContent } }
        });
        const out = await ghFetch(token, `/gists/${encodeURIComponent(gistId)}`, {
            method: 'PATCH', body, keepalive
        });
        const et = out.res && out.res.headers && out.res.headers.get('etag');
        if (et) state.etag = et;
        return out.data;
    }

    /* ==================== Conflict Resolution & Soft Apply ==================== */

    function decideKeyWinner(localEntry, remoteEntry, localWasEditedInFlight) {
        if (localWasEditedInFlight && localEntry) return 'local';
        if (!remoteEntry) return 'local';
        if (!localEntry) return 'remote';

        if (localEntry.del === remoteEntry.del && (localEntry.del || localEntry.v === remoteEntry.v)) {
            return (remoteEntry.uAt >= localEntry.uAt) ? 'same-remote' : 'same-local';
        }

        const lU = Number(localEntry.uAt) || 0;
        const rU = Number(remoteEntry.uAt) || 0;
        if (rU !== lU) return rU > lU ? 'remote' : 'local';

        if (localEntry.dirtyUser && !remoteEntry.del) return 'local';
        return 'local-passive';
    }

    function applyMergedToLocal(mergedKeysMap, meta, seqAtMergeStart) {
        const remoteAppliedChanges = [];
        const current = collectLocalData();

        state.applyingRemote = true;
        try {
            Object.keys(mergedKeysMap).forEach(k => {
                if (!isSyncableKey(k)) return;
                if ((state.keyWriteSeq[k] || 0) !== (seqAtMergeStart[k] || 0)) return;

                const entry = mergedKeysMap[k];
                const isFromOtherDevice = Boolean(entry.d && entry.d !== meta.deviceId);
                if (!isFromOtherDevice && !entry._forceApply) return;

                const hasNow = Object.prototype.hasOwnProperty.call(current, k);
                const oldVal = hasNow ? current[k] : null;
                const prevMeta = meta.keys && meta.keys[k];
                const isNewUserAction = Boolean((entry.uAt || 0) > ((prevMeta && prevMeta.uAt) || 0) || entry._forceApply);

                if (entry.del) {
                    if (hasNow) {
                        rawRemove(k);
                        remoteAppliedChanges.push({ key: k, oldValue: oldVal, newValue: null, isNewUserAction });
                    }
                    state.remoteProtectedKeys[k] = entry.uAt || entry.t || Date.now();
                } else {
                    const newVal = String(entry.v ?? '');
                    if (!hasNow || oldVal !== newVal) {
                        rawSet(k, newVal);
                        remoteAppliedChanges.push({ key: k, oldValue: oldVal, newValue: newVal, isNewUserAction });
                    }
                    state.remoteProtectedKeys[k] = entry.uAt || entry.t || Date.now();
                }
            });
        } finally {
            state.applyingRemote = false;
        }
        return remoteAppliedChanges;
    }

    function softNotifyModules(remoteChanges) {
        const changedKeyNames = remoteChanges.map(x => x.key);

        remoteChanges.forEach(ch => {
            try {
                window.dispatchEvent(new StorageEvent('storage', {
                    key: ch.key,
                    oldValue: ch.oldValue,
                    newValue: ch.newValue,
                    storageArea: window.localStorage,
                    url: window.location.href
                }));
            } catch (_) {}
        });

        try {
            window.dispatchEvent(new CustomEvent('tilo:sync-applied', {
                detail: { keys: changedKeyNames, changes: remoteChanges }
            }));
            if (changedKeyNames.includes('tilo_martell_planner')) {
                window.dispatchEvent(new CustomEvent('tilo:planner-updated'));
                if (window.tiloMartellPlanner && typeof window.tiloMartellPlanner.refresh === 'function') {
                    window.tiloMartellPlanner.refresh();
                }
            }
            if (window.tiloHabits && typeof window.tiloHabits.refresh === 'function' && changedKeyNames.some(k => k.startsWith('tilo_habits'))) {
                window.tiloHabits.refresh();
            }
            if (window.tiloNotes && typeof window.tiloNotes.refresh === 'function' && changedKeyNames.includes('tilo_notes')) {
                window.tiloNotes.refresh();
            }
        } catch (_) {}
    }

    function handleRemoteChanges(remoteChanges, remoteRevTs, allowAutoReload) {
        if (!remoteChanges || !remoteChanges.length) return;

        softNotifyModules(remoteChanges);

        const hasRealUserRemoteChange = remoteChanges.some(ch => ch.isNewUserAction);
        if (!hasRealUserRemoteChange) return;

        const onlySoftPlanner = remoteChanges.every(ch => ch.key === 'tilo_martell_planner') &&
            window.tiloMartellPlanner && typeof window.tiloMartellPlanner.refresh === 'function';
        if (onlySoftPlanner) return;

        const cfg = loadCfg();
        const hasPendingLocal = Boolean(state.pushTimer) || hasAnyDirtyUserKeys();
        const safeToAutoReload = Boolean(
            allowAutoReload &&
            cfg.autoReload === true &&
            !isUserActiveRecently() &&
            !isUserBusyInUI() &&
            !hasPendingLocal
        );

        if (safeToAutoReload) {
            const lastReloadTs = Number(window.sessionStorage.getItem(RELOAD_GUARD_TS_KEY) || '0');
            const lastReloadRev = String(window.sessionStorage.getItem(RELOAD_GUARD_REV_KEY) || '');
            const revStr = String(remoteRevTs || '');

            if ((Date.now() - lastReloadTs >= RELOAD_COOLDOWN_MS) && (!revStr || revStr !== lastReloadRev)) {
                try {
                    window.sessionStorage.setItem(RELOAD_GUARD_TS_KEY, String(Date.now()));
                    if (revStr) window.sessionStorage.setItem(RELOAD_GUARD_REV_KEY, revStr);
                } catch (_) {}
                state.reloading = true;
                setTimeout(() => { state.reloading = false; }, 3000);
                window.location.reload();
                return;
            }
        }

        state.needsReloadBanner = true;
        state.pendingRemoteSummary = `${remoteChanges.length} بخش جدید از دستگاه دیگر`;
        renderReloadBanner();
        if (state.isOpen) renderModalBody();
    }

    /* ==================== Core Sync Engine (Single-Request Fast Path!) ==================== */

    function setStatus(kind, text, errMsg) {
        state.statusKind = kind;
        state.statusText = text;
        if (errMsg !== undefined) state.lastError = errMsg;
        updateBadgeUI();
        if (state.isOpen) renderModalBody();
    }

    async function connectOrCreateGist(cfg) {
        if (!cfg.token) throw createSyncError('ابتدا توکن گیت‌هاب را وارد کن', 0, false);

        if (!cfg.username) {
            const { data: user } = await ghFetch(cfg.token, '/user');
            cfg.username = (user && user.login) ? user.login : '';
            saveCfg(cfg);
        }

        const existing = await findExistingTiloGist(cfg.token);
        if (existing && existing.id) {
            cfg.gistId = existing.id;
            saveCfg(cfg);
            return { cfg, justCreated: false };
        }

        const meta = reconcileUntrackedLocalKeys();
        const localData = collectLocalData();
        const now = syncedNow(0);
        Object.keys(localData).forEach(k => {
            meta.keys[k] = {
                t: now, uAt: now, d: meta.deviceId, del: false,
                h: hashString(localData[k]), dirty: false, dirtyUser: false
            };
        });
        const payload = buildV2Payload(meta, localData, null);
        const created = await createTiloGist(cfg.token, payload);
        cfg.gistId = created.id;
        saveCfg(cfg);

        meta.hasSyncedOnce = true;
        meta.lastSyncedRemoteAt = payload.updatedAt;
        meta.lastSyncLabel = formatTehranTime(Date.now());
        meta.lastWriterLabel = 'این دستگاه';
        saveMeta(meta);
        return { cfg, justCreated: true };
    }

    async function syncNow(mode = 'smart', allowAutoReload = false, opts = {}) {
        const cfg = loadCfg();
        if (!cfg.token) { setStatus('idle', 'اتصال ابر', ''); return false; }
        if (!navigator.onLine) { setStatus('offline', 'آفلاین'); return false; }

        const isSilentPoll = Boolean(opts.silentPoll);
        if (isSilentPoll && state.backoffUntil && Date.now() < state.backoffUntil) {
            return false;
        }

        if (state.syncing) {
            if (!isSilentPoll) {
                state.queuedSync = true;
                if (allowAutoReload) state.queuedAllowReload = true;
            }
            return false;
        }

        state.syncing = true;
        if (!isSilentPoll) setStatus('syncing', 'در حال همگام‌سازی...', '');

        try {
            if (!cfg.gistId) {
                const { justCreated } = await connectOrCreateGist(cfg);
                resetBackoff();
                if (justCreated) {
                    setStatus('synced', 'همگام ✓', '');
                    return true;
                }
            }

            const preMeta = reconcileUntrackedLocalKeys();
            const preSeqSnapshot = snapshotAllSeqs();
            const hasDirtyBefore = hasAnyDirtyUserKeys(preMeta);

            if (mode === 'push') {
                const freshData = collectLocalData();
                const freshMeta = loadMeta();
                const seqNow = snapshotAllSeqs();
                const now = syncedNow(0);
                const forcedKeys = {};

                Object.keys(freshData).forEach(k => {
                    forcedKeys[k] = { v: freshData[k], t: now, uAt: now, d: freshMeta.deviceId, del: false };
                });
                Object.keys(freshMeta.keys).forEach(k => {
                    if (!(k in freshData) && freshMeta.keys[k]) {
                        forcedKeys[k] = { v: null, t: now, uAt: now, d: freshMeta.deviceId, del: true };
                    }
                });

                const payload = buildV2Payload(freshMeta, freshData, forcedKeys);
                await updateTiloGist(cfg.token, cfg.gistId, payload);
                resetBackoff();

                const afterMeta = loadMeta();
                Object.keys(forcedKeys).forEach(k => {
                    if ((state.keyWriteSeq[k] || 0) === (seqNow[k] || 0)) {
                        const e = forcedKeys[k];
                        afterMeta.keys[k] = { t: e.t, uAt: e.uAt, d: e.d, del: e.del, h: e.del ? '' : hashString(e.v), dirty: false, dirtyUser: false };
                    }
                });
                afterMeta.hasSyncedOnce = true;
                afterMeta.lastSyncedRemoteAt = payload.updatedAt;
                afterMeta.lastSyncLabel = formatTehranTime(Date.now());
                afterMeta.lastWriterLabel = 'این دستگاه';
                saveMeta(afterMeta);
                setStatus('synced', 'همگام ✓', '');
                return true;
            }

            const useEtag = isSilentPoll && !hasDirtyBefore && mode === 'smart';
            let fetched;
            try {
                fetched = await fetchRemoteGist(cfg.token, cfg.gistId, useEtag);
            } catch (err) {
                if (err.statusCode === 404) {
                    cfg.gistId = '';
                    state.etag = '';
                    saveCfg(cfg);
                    const { justCreated } = await connectOrCreateGist(cfg);
                    resetBackoff();
                    if (justCreated) { setStatus('synced', 'همگام ✓', ''); return true; }
                    fetched = await fetchRemoteGist(cfg.token, cfg.gistId, false);
                } else {
                    throw err;
                }
            }

            resetBackoff();

            if (fetched.notModified) {
                if (state.statusKind !== 'synced') setStatus('synced', 'همگام ✓', '');
                return true;
            }

            const remote = fetched.payload;
            const remoteKeys = remote.keys || {};

            if (mode === 'pull') {
                const freshData = collectLocalData();
                const freshMeta = loadMeta();
                const seqAtMerge = snapshotAllSeqs();
                const fullRemoteMap = {};
                Object.keys(remoteKeys).forEach(k => {
                    fullRemoteMap[k] = Object.assign({}, remoteKeys[k], { _forceApply: true });
                });
                Object.keys(freshData).forEach(k => {
                    if (!(k in fullRemoteMap)) {
                        fullRemoteMap[k] = {
                            v: null, t: remote.updatedAt || Date.now(), uAt: remote.updatedAt || Date.now(),
                            d: remote.lastWriterDevice || 'remote', del: true, _forceApply: true
                        };
                    }
                });
                const changed = applyMergedToLocal(fullRemoteMap, freshMeta, seqAtMerge);
                freshMeta.keys = {};
                Object.keys(fullRemoteMap).forEach(k => {
                    const e = fullRemoteMap[k];
                    freshMeta.keys[k] = { t: e.t, uAt: e.uAt, d: e.d, del: e.del, h: e.del ? '' : hashString(e.v), dirty: false, dirtyUser: false };
                });
                freshMeta.hasSyncedOnce = true;
                freshMeta.lastSyncedRemoteAt = Math.max(freshMeta.lastSyncedRemoteAt, remote.updatedAt);
                freshMeta.lastSyncLabel = formatTehranTime(Date.now());
                freshMeta.lastWriterLabel = remote.lastWriterDevice === freshMeta.deviceId ? 'این دستگاه' : 'دستگاه دیگر';
                saveMeta(freshMeta);
                setStatus('synced', 'دریافت شد ✓', '');
                if (changed.length) handleRemoteChanges(changed, remote.updatedAt, allowAutoReload);
                return true;
            }

            const freshMeta = reconcileUntrackedLocalKeys();
            const freshData = collectLocalData();
            const seqAtMerge = snapshotAllSeqs();

            const allKeys = new Set([
                ...Object.keys(freshData),
                ...Object.keys(freshMeta.keys || {}),
                ...Object.keys(remoteKeys)
            ]);

            const mergedMap = {};
            let needPushToRemote = false;

            allKeys.forEach(k => {
                if (!isSyncableKey(k)) return;
                const hasL = Object.prototype.hasOwnProperty.call(freshData, k);
                const lm = freshMeta.keys && freshMeta.keys[k];
                const rm = remoteKeys[k] || null;
                const editedDuringFetch = (seqAtMerge[k] || 0) !== (preSeqSnapshot[k] || 0);

                let localEntry = null;
                if (hasL) {
                    localEntry = {
                        v: freshData[k],
                        t: (lm && lm.t) || 1,
                        uAt: (lm && lm.uAt) || 0,
                        d: (lm && lm.d) || freshMeta.deviceId,
                        del: false,
                        dirtyUser: Boolean(lm && lm.dirtyUser)
                    };
                } else if (lm && lm.del) {
                    localEntry = {
                        v: null,
                        t: lm.t || 1,
                        uAt: lm.uAt || lm.t || 1,
                        d: lm.d || freshMeta.deviceId,
                        del: true,
                        dirtyUser: Boolean(lm && lm.dirtyUser)
                    };
                }

                if (!freshMeta.hasSyncedOnce && rm && !editedDuringFetch) {
                    mergedMap[k] = Object.assign({}, rm, { _forceApply: true });
                    return;
                }

                const winner = decideKeyWinner(localEntry, rm, editedDuringFetch);
                if (winner === 'local') {
                    mergedMap[k] = localEntry;
                    if (!rm || rm.del !== localEntry.del || (!localEntry.del && rm.v !== localEntry.v)) {
                        if (localEntry.dirtyUser || localEntry.uAt > ((rm && rm.uAt) || 0) || !rm) {
                            needPushToRemote = true;
                        }
                    }
                } else if (winner === 'remote') {
                    mergedMap[k] = rm;
                } else if (winner === 'same-remote') {
                    mergedMap[k] = rm;
                } else {
                    mergedMap[k] = localEntry || rm;
                }
            });

            const remoteChanges = applyMergedToLocal(mergedMap, freshMeta, seqAtMerge);

            let finalRemoteTs = Math.max(freshMeta.lastSyncedRemoteAt, remote.updatedAt);
            if (needPushToRemote) {
                const payload = buildV2Payload(freshMeta, collectLocalData(), mergedMap);
                await updateTiloGist(cfg.token, cfg.gistId, payload);
                finalRemoteTs = payload.updatedAt;
            }

            const postMeta = loadMeta();
            let modifiedDuringPatch = false;
            Object.keys(mergedMap).forEach(k => {
                if ((state.keyWriteSeq[k] || 0) !== (seqAtMerge[k] || 0)) {
                    modifiedDuringPatch = true;
                    return;
                }
                const e = mergedMap[k];
                postMeta.keys[k] = {
                    t: e.t, uAt: e.uAt, d: e.d, del: e.del,
                    h: e.del ? '' : hashString(e.v), dirty: false, dirtyUser: false
                };
            });
            postMeta.hasSyncedOnce = true;
            postMeta.lastSyncedRemoteAt = finalRemoteTs;
            postMeta.lastSyncLabel = formatTehranTime(Date.now());
            if (needPushToRemote) postMeta.lastWriterLabel = 'این دستگاه';
            else if (remoteChanges.length) postMeta.lastWriterLabel = 'دستگاه دیگر';
            saveMeta(postMeta);

            if (modifiedDuringPatch) {
                state.queuedSync = true;
                setStatus('pending', 'در حال ذخیره...', '');
            } else {
                setStatus('synced', 'همگام ✓', '');
            }

            if (remoteChanges.length) {
                handleRemoteChanges(remoteChanges, remote.updatedAt, allowAutoReload);
            }
            return true;
        } catch (err) {
            console.warn('[tilo-sync]', err);
            const msg = (err && err.message) ? err.message : 'خطای ارتباط با گیت‌هاب';
            if (err && err.isRateLimit) {
                setStatus('backoff', 'توقف موقت', msg);
            } else {
                setStatus('error', 'خطای همگام‌سازی', msg);
            }
            return false;
        } finally {
            state.syncing = false;
            scheduleNextPoll();
            if (state.queuedSync) {
                const nextAllowReload = state.queuedAllowReload;
                state.queuedSync = false;
                state.queuedAllowReload = false;
                setTimeout(() => syncNow('smart', nextAllowReload, { silentPoll: false }), 800);
            }
        }
    }

    /* ==================== Smart Scheduling (Push + Visibility-Aware Poll) ==================== */

    function scheduleNextPoll() {
        clearTimeout(state.pollTimer);
        state.pollTimer = null;

        const cfg = loadCfg();
        if (!cfg.token || !cfg.autoSync) return;
        if (document.visibilityState !== 'visible') return;

        let delay = clampPollInterval(cfg.pollIntervalMs);
        if (state.backoffUntil && state.backoffUntil > Date.now()) {
            delay = Math.max(delay, state.backoffUntil - Date.now());
        }

        state.pollTimer = setTimeout(() => {
            state.pollTimer = null;
            if (
                document.visibilityState === 'visible' &&
                navigator.onLine &&
                !state.syncing &&
                !state.reloading &&
                !state.pushTimer
            ) {
                const cur = loadCfg();
                if (cur.token && cur.autoSync) {
                    syncNow('smart', Boolean(cur.autoReload), { silentPoll: true });
                    return;
                }
            }
            scheduleNextPoll();
        }, delay);
    }

    function scheduleAutoPush(isUserAct) {
        const cfg = loadCfg();
        if (!cfg.token || !cfg.autoSync || !isUserAct) return;

        const now = Date.now();
        if (state.statusKind !== 'syncing') setStatus('pending', 'در حال ذخیره...');
        if (!state.pushFirstQueuedAt) state.pushFirstQueuedAt = now;

        const elapsed = now - state.pushFirstQueuedAt;
        const waitMs = elapsed >= USER_PUSH_MAX_WAIT_MS ? 300 : USER_PUSH_DEBOUNCE_MS;

        clearTimeout(state.pushTimer);
        state.pushTimer = setTimeout(() => {
            state.pushTimer = null;
            state.pushFirstQueuedAt = 0;
            syncNow('smart', false, { silentPoll: false });
        }, waitMs);
    }

    function flushPendingOnExit() {
        const cfg = loadCfg();
        if (!cfg.token || !cfg.gistId || !cfg.autoSync || !navigator.onLine || state.reloading) return;
        const meta = loadMeta();
        if (!hasAnyDirtyUserKeys(meta)) return;

        try {
            clearTimeout(state.pushTimer);
            state.pushTimer = null;
            const payload = buildV2Payload(meta, collectLocalData(), null);
            updateTiloGist(cfg.token, cfg.gistId, payload, true).catch(() => {});
        } catch (_) {}
    }

    /* ==================== LocalStorage Hook (Whitelisted & No-Op Filtered) ==================== */

    function installStorageHook() {
        Storage.prototype.setItem = function (key, value) {
            if (this === window.localStorage && isSyncableKey(key)) {
                if (state.reloading && !state.applyingRemote) return;
                const strVal = String(value);
                const oldVal = rawGet(key);
                const res = nativeSetItem.apply(this, arguments);

                if (!state.applyingRemote) {
                    if (oldVal === strVal) return res;
                    if (strVal.length > MAX_SINGLE_KEY_BYTES) return res;

                    const isUserAct = isRecentUserGesture();
                    if (!isUserAct && state.remoteProtectedKeys[key]) return res;
                    if (isUserAct && state.remoteProtectedKeys[key]) delete state.remoteProtectedKeys[key];

                    recordLocalKeyChange(key, strVal, false, isUserAct);
                    scheduleAutoPush(isUserAct);
                }
                return res;
            }
            return nativeSetItem.apply(this, arguments);
        };

        Storage.prototype.removeItem = function (key) {
            if (this === window.localStorage && isSyncableKey(key)) {
                if (state.reloading && !state.applyingRemote) return;
                const hadKey = rawGet(key) !== null;
                const res = nativeRemoveItem.apply(this, arguments);

                if (!state.applyingRemote && hadKey) {
                    const isUserAct = isRecentUserGesture();
                    if (!isUserAct && state.remoteProtectedKeys[key]) return res;
                    if (isUserAct && state.remoteProtectedKeys[key]) delete state.remoteProtectedKeys[key];

                    recordLocalKeyChange(key, null, true, isUserAct);
                    scheduleAutoPush(isUserAct);
                }
                return res;
            }
            return nativeRemoveItem.apply(this, arguments);
        };

        Storage.prototype.clear = function () {
            if (this === window.localStorage) {
                if (state.reloading && !state.applyingRemote) return;
                const prevKeys = Object.keys(collectLocalData());
                const savedCfg = rawGet(CFG_KEY);
                const savedMeta = rawGet(META_KEY);
                const res = nativeClear.apply(this, arguments);
                if (savedCfg !== null) rawSet(CFG_KEY, savedCfg);
                if (savedMeta !== null) rawSet(META_KEY, savedMeta);
                if (!state.applyingRemote && prevKeys.length) {
                    const isUserAct = isRecentUserGesture();
                    prevKeys.forEach(k => recordLocalKeyChange(k, null, true, isUserAct));
                    scheduleAutoPush(isUserAct);
                }
                return res;
            }
            return nativeClear.apply(this, arguments);
        };
    }

    /* ==================== Zero Body-Scroll-Lock Cleanup ==================== */

    function forceCleanup() {
        state.isOpen = false;
        const ov = document.getElementById('tsync-overlay');
        if (ov) ov.classList.remove('is-open');
        if (document.body) document.body.classList.remove('tsync-open');
    }

    /* ==================== Styles & Mobile-First RTL UI ==================== */

    function injectStyles() {
        if (document.getElementById('tsync-css')) return;
        const style = document.createElement('style');
        style.id = 'tsync-css';
        style.textContent = `
            #tsync-pill {
                position: fixed;
                top: calc(10px + env(safe-area-inset-top, 0px));
                left: 12px;
                z-index: 99975;
                height: 34px;
                padding: 0 11px;
                border-radius: 999px;
                border: 1px solid var(--t-border, #304137);
                background: var(--t-card, #1B2520);
                color: var(--t-text, #E9EFEB);
                font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                font-size: 11.5px;
                font-weight: 800;
                display: inline-flex;
                align-items: center;
                gap: 6px;
                cursor: pointer;
                direction: rtl;
                box-shadow: 0 3px 10px rgba(0,0,0,0.22);
                touch-action: manipulation;
                transition: transform 140ms ease;
            }
            #tsync-pill:active { transform: scale(0.95); }
            #tsync-pill .ts-dot { width: 8px; height: 8px; border-radius: 50%; background: #84909D; flex-shrink: 0; }
            #tsync-pill[data-kind="synced"] .ts-dot { background: #24cc8f; }
            #tsync-pill[data-kind="syncing"] .ts-dot,
            #tsync-pill[data-kind="pending"] .ts-dot,
            #tsync-pill[data-kind="backoff"] .ts-dot { background: #D99158; }
            #tsync-pill[data-kind="error"] .ts-dot { background: #ff6b6e; }
            body.tilo-theme-day #tsync-pill { background: var(--t-card, #FFFEFB); color: var(--t-text, #223027); border-color: var(--t-border, #D4DDD5); }
            body.thb-open #tsync-pill,
            body.tltb-planner-open #tsync-pill,
            body.tsync-open #tsync-pill { display: none !important; pointer-events: none !important; }

            #tsync-banner {
                position: fixed;
                bottom: calc(16px + env(safe-area-inset-bottom, 0px));
                left: 50%;
                transform: translateX(-50%);
                z-index: 2147483075;
                background: #1B2520;
                color: #E9EFEB;
                border: 1px solid #5F987C;
                border-radius: 12px;
                padding: 8px 11px;
                font-family: Vazirmatn, Tahoma, system-ui, sans-serif;
                font-size: 12px;
                font-weight: 700;
                direction: rtl;
                display: none;
                align-items: center;
                gap: 8px;
                box-shadow: 0 8px 24px rgba(0,0,0,0.35);
                max-width: 94vw;
            }
            #tsync-banner.is-show { display: flex; }
            body.tilo-theme-day #tsync-banner { background: #FFFEFB; color: #223027; border-color: #35634E; }
            #tsync-banner .ts-b-apply {
                border: none; background: #35634E; color: #fff; border-radius: 8px;
                padding: 5px 11px; font-family: inherit; font-size: 11.5px; font-weight: 800; cursor: pointer; white-space: nowrap;
            }
            #tsync-banner .ts-b-dismiss {
                border: 1px solid rgba(158,176,165,0.35); background: transparent; color: inherit; border-radius: 7px;
                width: 26px; height: 26px; display: inline-flex; align-items: center; justify-content: center;
                font-family: inherit; font-size: 14px; cursor: pointer; flex-shrink: 0;
            }

            #tsync-overlay {
                --sy-bg: var(--t-bg, #111916);
                --sy-card: var(--t-card, #1B2520);
                --sy-inset: var(--t-inset, #15201B);
                --sy-text: var(--t-text, #E9EFEB);
                --sy-muted: var(--t-muted, #9EB0A5);
                --sy-border: var(--t-border, #304137);
                --sy-field-border: var(--t-field-border, #55685D);
                --sy-accent: var(--t-accent, #A1CFB6);
                --sy-solid: var(--t-accent-solid, #35634E);
                --sy-danger: var(--t-danger, #FFB4AA);
                --sy-danger-soft: var(--t-danger-soft, #3C2522);
                position: fixed; inset: 0; z-index: 2147483080;
                display: none !important; pointer-events: none !important; opacity: 0;
                background: var(--t-overlay, rgba(8, 14, 11, 0.70));
                align-items: flex-end; justify-content: center;
                direction: rtl; font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                color: var(--sy-text);
                overscroll-behavior: contain;
            }
            #tsync-overlay.is-open { display: flex !important; pointer-events: auto !important; opacity: 1; }
            @media (min-width: 640px) { #tsync-overlay { align-items: center; padding: 16px; } }
            body.tilo-theme-day #tsync-overlay {
                --sy-bg: var(--t-bg, #F4F4EF);
                --sy-card: var(--t-card, #FFFEFB);
                --sy-inset: var(--t-inset, #ECEEE8);
                --sy-text: var(--t-text, #223027);
                --sy-muted: var(--t-muted, #5A6C60);
                --sy-border: var(--t-border, #D4DDD5);
                --sy-field-border: var(--t-field-border, #99A89D);
                --sy-accent: var(--t-accent, #35634E);
                --sy-solid: var(--t-accent-solid, #35634E);
                --sy-danger: var(--t-danger, #A43830);
                --sy-danger-soft: var(--t-danger-soft, #F8E9E5);
            }
            #tsync-overlay *, #tsync-overlay *::before, #tsync-overlay *::after { box-sizing: border-box; }
            #tsync-overlay button, #tsync-overlay input, #tsync-overlay select { font-family: inherit; }

            @keyframes tsyncPop { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
            .tsync-panel {
                width: 100%; max-width: 460px; max-height: 88dvh;
                background: var(--sy-card); border: 1px solid var(--sy-border);
                border-radius: 18px 18px 0 0; overflow: hidden;
                display: flex; flex-direction: column;
                box-shadow: 0 14px 40px rgba(0,0,0,0.35);
                animation: tsyncPop 150ms ease both;
            }
            @media (min-width: 640px) { .tsync-panel { border-radius: 16px; } }
            .tsync-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid var(--sy-border); }
            .tsync-head h3 { margin: 0; font-size: 15px; font-weight: 800; display: flex; align-items: center; gap: 7px; }
            .tsync-x {
                width: 34px; height: 34px; border-radius: 9px; border: 1px solid var(--sy-border);
                background: var(--sy-inset); color: var(--sy-text);
                display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
            }
            .tsync-body {
                padding: 13px 16px 18px; overflow-y: auto; overscroll-behavior: contain;
                -webkit-overflow-scrolling: touch; display: flex; flex-direction: column; gap: 10px;
            }
            .tsync-box { background: var(--sy-inset); border: 1px solid var(--sy-border); border-radius: 11px; padding: 10px 12px; font-size: 12px; line-height: 1.7; }
            .tsync-err { background: var(--sy-danger-soft); border: 1px solid var(--sy-danger); color: var(--sy-danger); border-radius: 10px; padding: 9px 11px; font-size: 12px; font-weight: 700; line-height: 1.6; }
            .tsync-label { display: block; font-size: 12px; font-weight: 700; color: var(--sy-muted); margin-bottom: 5px; }
            .tsync-input, .tsync-select {
                width: 100%; min-height: 40px; padding: 8px 11px; border-radius: 10px;
                border: 1px solid var(--sy-field-border); background: var(--sy-inset);
                color: var(--sy-text); font-size: 13px; outline: none;
            }
            .tsync-input { direction: ltr; }
            .tsync-select { width: auto; min-height: 34px; padding: 4px 8px; font-size: 12px; font-weight: 700; }
            .tsync-input:focus, .tsync-select:focus { border-color: var(--sy-accent); }
            .tsync-toggle-row {
                display: flex; align-items: center; justify-content: space-between; gap: 10px;
                background: var(--sy-inset); border: 1px solid var(--sy-border);
                border-radius: 11px; padding: 9px 12px; font-size: 12px; font-weight: 700; cursor: pointer;
            }
            .tsync-toggle-row input { width: 17px; height: 17px; accent-color: var(--sy-solid); cursor: pointer; flex-shrink: 0; }
            .tsync-btn-row { display: flex; gap: 8px; flex-wrap: wrap; }
            .tsync-btn {
                flex: 1; min-height: 41px; padding: 0 12px; border-radius: 10px;
                border: 1px solid var(--sy-border); background: var(--sy-inset); color: var(--sy-text);
                font-size: 12.5px; font-weight: 800; cursor: pointer;
                display: inline-flex; align-items: center; justify-content: center; gap: 6px;
                touch-action: manipulation;
            }
            .tsync-btn.is-primary { background: var(--sy-solid); border-color: var(--sy-solid); color: #fff; }
            .tsync-btn.is-danger { background: var(--sy-danger-soft); border-color: var(--sy-danger); color: var(--sy-danger); flex: 0 0 auto; }
            .tsync-btn:disabled { opacity: 0.55; cursor: default; }
            .tsync-meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
            .tsync-stat { background: var(--sy-inset); border: 1px solid var(--sy-border); border-radius: 10px; padding: 8px 10px; }
            .tsync-stat span { display: block; font-size: 10.8px; color: var(--sy-muted); }
            .tsync-stat strong { display: block; font-size: 12.2px; margin-top: 2px; color: var(--sy-text); }
            .tsync-steps { margin: 4px 0 0; padding-right: 17px; font-size: 12px; color: var(--sy-muted); line-height: 1.75; }
            @media print { #tsync-pill, #tsync-overlay, #tsync-banner { display: none !important; } }
        `;
        document.head.appendChild(style);
    }

    function updateBadgeUI() {
        const pill = document.getElementById('tsync-pill');
        if (!pill) return;
        pill.setAttribute('data-kind', state.statusKind);
        const lbl = pill.querySelector('.ts-txt');
        if (lbl) lbl.textContent = state.statusText;
    }

    function renderReloadBanner() {
        if (!document.body) return;
        let b = document.getElementById('tsync-banner');
        if (!b) {
            b = document.createElement('div');
            b.id = 'tsync-banner';
            b.setAttribute('role', 'status');
            b.innerHTML = '<span class="ts-b-msg">تغییر از دستگاه دیگر — اعمال</span><button type="button" class="ts-b-apply" data-b-act="apply">اعمال</button><button type="button" class="ts-b-dismiss" data-b-act="dismiss" aria-label="بستن">×</button>';
            b.addEventListener('click', e => {
                const btn = e.target.closest('[data-b-act]');
                if (!btn) return;
                const a = btn.getAttribute('data-b-act');
                if (a === 'apply') {
                    state.reloading = true;
                    window.location.reload();
                } else if (a === 'dismiss') {
                    state.needsReloadBanner = false;
                    renderReloadBanner();
                }
            });
            document.body.appendChild(b);
        }
        const msgEl = b.querySelector('.ts-b-msg');
        if (msgEl) msgEl.textContent = 'تغییر از دستگاه دیگر — اعمال';
        b.classList.toggle('is-show', Boolean(state.needsReloadBanner));
    }

    function ensurePill() {
        if (!document.body) return null;
        let pill = document.getElementById('tsync-pill');
        if (!pill) {
            pill = document.createElement('button');
            pill.type = 'button';
            pill.id = 'tsync-pill';
            pill.setAttribute('aria-label', 'همگام‌سازی ابری گیت‌هاب');
            pill.innerHTML = `<span class="ts-dot"></span>${ICONS.cloud}<span class="ts-txt">${escapeHtml(state.statusText)}</span>`;
            pill.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); open(); });
            document.body.appendChild(pill);
        }
        updateBadgeUI();
        return pill;
    }

    function ensureOverlay() {
        let ov = document.getElementById('tsync-overlay');
        if (ov) return ov;
        ov = document.createElement('section');
        ov.id = 'tsync-overlay';
        ov.setAttribute('role', 'dialog');
        ov.setAttribute('aria-modal', 'true');
        ov.setAttribute('aria-label', 'همگام‌سازی ابری بین گوشی و لپ‌تاپ');
        ov.innerHTML = `
            <div class="tsync-panel">
                <header class="tsync-head">
                    <h3>${ICONS.cloud}<span>همگام‌سازی سبک v4 (گیت‌هاب)</span></h3>
                    <button type="button" class="tsync-x" data-ts-act="close" aria-label="بستن">${ICONS.close}</button>
                </header>
                <div class="tsync-body" id="tsync-body"></div>
            </div>
        `;
        ov.addEventListener('click', handleOverlayClick);
        ov.addEventListener('change', handleOverlayChange);
        document.body.appendChild(ov);
        return ov;
    }

    function renderModalBody() {
        const body = document.getElementById('tsync-body');
        if (!body) return;
        const cfg = loadCfg();
        const meta = loadMeta();
        const localCount = Object.keys(collectLocalData()).length;
        const busy = state.syncing ? 'disabled' : '';

        const errHtml = state.lastError ? `<div class="tsync-err">${escapeHtml(state.lastError)}</div>` : '';
        const reloadHtml = state.needsReloadBanner
            ? `<div class="tsync-box" style="border-color:var(--sy-accent);">
                تغییر جدید از دستگاه دیگر دریافت شد (${escapeHtml(state.pendingRemoteSummary || 'به‌روزرسانی آماده')}). برای نمایش کامل در همه بخش‌ها:
                <div style="margin-top:8px;"><button type="button" class="tsync-btn is-primary" data-ts-act="reload">اعمال تغییرات</button></div>
               </div>`
            : '';

        if (!cfg.token) {
            body.innerHTML = `
                ${errHtml}
                <div class="tsync-box">
                    <strong>فقط یک بار روی گوشی و لپ‌تاپ وارد کن:</strong>
                    <ol class="tsync-steps">
                        <li>از <b>github.com/settings/tokens/new</b> یک توکن Classic بساز و <b>فقط تیک gist</b> را بزن.</li>
                        <li>همان توکن (<code>ghp_...</code>) را اینجا وارد کن.</li>
                    </ol>
                </div>
                <div>
                    <label class="tsync-label" for="tsync-token-in">توکن شخصی گیت‌هاب (فقط دسترسی gist)</label>
                    <input type="password" id="tsync-token-in" class="tsync-input" placeholder="ghp_xxxxxxxxxxxxxxxxxxxx" autocomplete="off" />
                </div>
                <button type="button" class="tsync-btn is-primary" data-ts-act="connect" ${busy}>${ICONS.check}<span>اتصال و همگام‌سازی</span></button>
            `;
        } else {
            const pSec = Math.round(cfg.pollIntervalMs / 1000);
            body.innerHTML = `
                ${errHtml}
                ${reloadHtml}
                <div class="tsync-meta-grid">
                    <div class="tsync-stat"><span>حساب متصل</span><strong>${escapeHtml(cfg.username || 'GitHub')}</strong></div>
                    <div class="tsync-stat"><span>آخرین sync موفق</span><strong>${escapeHtml(meta.lastSyncLabel || '—')}</strong></div>
                    <div class="tsync-stat"><span>آخرین تغییر از</span><strong>${escapeHtml(meta.lastWriterLabel || '—')}</strong></div>
                    <div class="tsync-stat"><span>داده همگام (${localCount} کلید)</span><strong>${escapeHtml(formatKB(state.lastPayloadBytes))}</strong></div>
                </div>

                <label class="tsync-toggle-row">
                    <span>رفرش خودکار پس از تغییر دستگاه دیگر (پیش‌فرض خاموش)</span>
                    <input type="checkbox" id="tsync-auto-reload" ${cfg.autoReload ? 'checked' : ''} />
                </label>

                <div class="tsync-toggle-row" style="cursor:default;">
                    <span>بازه بررسی خودکار در تب فعال</span>
                    <select id="tsync-poll-select" class="tsync-select" aria-label="بازه بررسی خودکار">
                        <option value="30000" ${pSec === 30 ? 'selected' : ''}>۳۰ ثانیه</option>
                        <option value="45000" ${pSec === 45 ? 'selected' : ''}>۴۵ ثانیه (پیشنهادی)</option>
                        <option value="60000" ${pSec === 60 ? 'selected' : ''}>۶۰ ثانیه</option>
                        <option value="90000" ${pSec === 90 ? 'selected' : ''}>۹۰ ثانیه</option>
                    </select>
                </div>

                <button type="button" class="tsync-btn is-primary" data-ts-act="sync-smart" ${busy}>${ICONS.sync}<span>همگام الآن</span></button>
                <div class="tsync-btn-row">
                    <button type="button" class="tsync-btn" data-ts-act="sync-push" ${busy}>${ICONS.up}<span>ارسال این دستگاه</span></button>
                    <button type="button" class="tsync-btn" data-ts-act="sync-pull" ${busy}>${ICONS.down}<span>دریافت از ابر</span></button>
                </div>
                <div class="tsync-btn-row" style="justify-content:flex-end;">
                    <button type="button" class="tsync-btn is-danger" data-ts-act="disconnect" ${busy}>${ICONS.logout}<span>قطع اتصال</span></button>
                </div>
            `;
        }
    }

    function handleOverlayChange(e) {
        if (!e.target) return;
        if (e.target.id === 'tsync-auto-reload') {
            const cfg = loadCfg();
            cfg.autoReload = Boolean(e.target.checked);
            saveCfg(cfg);
        } else if (e.target.id === 'tsync-poll-select') {
            const cfg = loadCfg();
            cfg.pollIntervalMs = clampPollInterval(e.target.value);
            saveCfg(cfg);
            scheduleNextPoll();
        }
    }

    async function handleOverlayClick(e) {
        const ov = document.getElementById('tsync-overlay');
        if (e.target === ov) { e.preventDefault(); e.stopPropagation(); close(); return; }
        const btn = e.target.closest('[data-ts-act]');
        if (!btn) return;
        e.preventDefault(); e.stopPropagation();
        const act = btn.getAttribute('data-ts-act');

        if (act === 'close') {
            close();
        } else if (act === 'reload') {
            state.reloading = true;
            window.location.reload();
        } else if (act === 'connect') {
            const inp = document.getElementById('tsync-token-in');
            const token = (inp ? inp.value : '').trim();
            if (!token || token.length < 10) {
                setStatus('error', 'خطا', 'لطفاً توکن معتبر گیت‌هاب را وارد کن');
                return;
            }
            state.etag = '';
            resetBackoff();
            saveCfg({
                token,
                gistId: '',
                username: '',
                autoSync: true,
                autoReload: false,
                pollIntervalMs: DEFAULT_POLL_INTERVAL_MS
            });
            const ok = await syncNow('smart', false);
            if (!ok && (state.lastError.includes('401') || state.lastError.includes('403'))) {
                saveCfg({ token: '', gistId: '', username: '', autoSync: true, autoReload: false, pollIntervalMs: DEFAULT_POLL_INTERVAL_MS });
                renderModalBody();
            }
        } else if (act === 'sync-smart') {
            state.etag = '';
            resetBackoff();
            await syncNow('smart', false);
        } else if (act === 'sync-push') {
            if (window.confirm('اطلاعات فعلی همین دستگاه جایگزین نسخه ابری شود؟')) {
                state.etag = '';
                resetBackoff();
                await syncNow('push', false);
            }
        } else if (act === 'sync-pull') {
            if (window.confirm('آخرین نسخه ابری جایگزین اطلاعات فعلی این دستگاه شود؟')) {
                state.etag = '';
                resetBackoff();
                await syncNow('pull', false);
            }
        } else if (act === 'disconnect') {
            if (window.confirm('اتصال این دستگاه قطع شود؟ (اطلاعاتت پاک نمی‌شود)')) {
                clearTimeout(state.pushTimer);
                clearTimeout(state.pollTimer);
                state.pushTimer = null;
                state.pollTimer = null;
                state.etag = '';
                resetBackoff();
                state.remoteProtectedKeys = {};
                saveCfg({ token: '', gistId: '', username: '', autoSync: true, autoReload: false, pollIntervalMs: DEFAULT_POLL_INTERVAL_MS });
                rawRemove(META_KEY);
                state.needsReloadBanner = false;
                renderReloadBanner();
                setStatus('idle', 'اتصال ابر', '');
            }
        }
    }

    /* ==================== Open / Close & Public API ==================== */

    function open() {
        try {
            injectStyles();
            const ov = ensureOverlay();
            state.isOpen = true;
            ov.classList.add('is-open');
            if (document.body) document.body.classList.add('tsync-open');
            renderModalBody();
        } catch (err) {
            console.error('[tilo-sync] open error:', err);
            forceCleanup();
        }
    }

    function close() {
        state.isOpen = false;
        const ov = document.getElementById('tsync-overlay');
        if (ov) ov.classList.remove('is-open');
        if (document.body) document.body.classList.remove('tsync-open');
    }

    window.tiloSync = {
        open,
        close,
        syncNow: () => { state.etag = ''; resetBackoff(); return syncNow('smart', false); },
        pushNow: () => { state.etag = ''; resetBackoff(); return syncNow('push', false); },
        pullNow: () => { state.etag = ''; resetBackoff(); return syncNow('pull', false); },
        forceCleanup
    };

    /* ==================== Lazy Boot (Zero First-Paint Blocking) ==================== */

    function markUserGesture() {
        state.lastUserGestureAt = Date.now();
    }

    function scheduleIdleInitialSync() {
        const run = () => {
            const cfg = loadCfg();
            if (cfg.token && cfg.autoSync && document.visibilityState === 'visible') {
                syncNow('smart', Boolean(cfg.autoReload), { silentPoll: true });
            } else {
                scheduleNextPoll();
            }
        };
        if (typeof window.requestIdleCallback === 'function') {
            window.requestIdleCallback(run, { timeout: 2200 });
        } else {
            setTimeout(run, 1200);
        }
    }

    function boot() {
        try {
            injectStyles();
            forceCleanup();

            ['pointerdown', 'keydown', 'touchstart', 'click', 'input'].forEach(ev => {
                window.addEventListener(ev, markUserGesture, { capture: true, passive: true });
            });

            installStorageHook();
            ensureOverlay();
            ensurePill();
            renderReloadBanner();

            const cfg = loadCfg();
            if (cfg.token) {
                setStatus('synced', 'همگام ✓', '');
                scheduleIdleInitialSync();
            } else {
                setStatus('idle', 'اتصال ابر', '');
            }
        } catch (err) {
            console.error('[tilo-sync] boot error:', err);
            forceCleanup();
        }

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && state.isOpen) { e.preventDefault(); close(); }
        });

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                clearTimeout(state.pollTimer);
                state.pollTimer = null;
                flushPendingOnExit();
            } else if (document.visibilityState === 'visible') {
                const cfg = loadCfg();
                if (cfg.token && cfg.autoSync) {
                    if (!state.pushTimer) {
                        syncNow('smart', Boolean(cfg.autoReload), { silentPoll: true });
                    } else {
                        scheduleNextPoll();
                    }
                }
            }
        });

        window.addEventListener('pagehide', flushPendingOnExit);

        window.addEventListener('online', () => {
            resetBackoff();
            const cfg = loadCfg();
            if (cfg.token && cfg.autoSync) syncNow('smart', false, { silentPoll: true });
        });

        window.addEventListener('offline', () => {
            clearTimeout(state.pollTimer);
            state.pollTimer = null;
            const cfg = loadCfg();
            if (cfg.token) setStatus('offline', 'آفلاین');
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
