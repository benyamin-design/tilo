/**
 * tilo-sync.js (v3 — Zero Disruptive Reloads, Race-Free Consecutive Edits & Anti-PingPong Sync)
 * همگام‌سازی خودکار، ایمن و بدون مزاحمت بین گوشی و لپ‌تاپ از طریق GitHub Private Gist
 * - هرگز هنگام کار و تغییرات پشت‌سرهم صفحه را رفرش نمی‌کند
 * - هرگز تغییرات جدیدتر کاربر حین ارسال به ابر را پاک یا بازنویسی نمی‌کند (writeSeq Race-Guard)
 * - تیک‌های پس‌زمینه تایمر باعث رفرش پی‌درپی یا بازگشت تایمر بسته نمی‌شوند
 */
(function () {
    'use strict';

    if (window.__TILO_SYNC_LOADED__) return;
    window.__TILO_SYNC_LOADED__ = true;

    /* ==================== Constants ==================== */

    const CFG_KEY = 'tilo_sync_cfg_v1';
    const META_KEY = 'tilo_sync_meta_v2';
    const OLD_META_KEY = 'tilo_sync_meta_v1';
    const GIST_FILENAME = 'tilo-cloud-sync-v1.json';
    const GIST_DESCRIPTION = 'Tilo Private Cloud Sync v3 (Auto-generated — Keep Private)';
    const RELOAD_GUARD_TS_KEY = 'tilo_sync_reload_ts';
    const RELOAD_GUARD_REV_KEY = 'tilo_sync_reload_rev';

    const USER_PUSH_DEBOUNCE_MS = 2000;
    const USER_PUSH_MAX_WAIT_MS = 6000;
    const AUTO_POLL_INTERVAL_MS = 12000;
    const USER_GESTURE_WINDOW_MS = 4000;
    const IDLE_BEFORE_RELOAD_MS = 12000;
    const RELOAD_COOLDOWN_MS = 20000;
    const TOMBSTONE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

    function isExcludedKey(key) {
        if (!key || typeof key !== 'string') return true;
        return key.startsWith('tilo_sync_') || key.startsWith('__');
    }

    const ICONS = {
        cloud: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>',
        sync: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 1-15.3 6.36L3 16"/><path d="M3 12a9 9 0 0 1 15.3-6.36L21 8"/><path d="M3 21v-5h5"/><path d="M21 3v5h-5"/></svg>',
        close: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>',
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

    /* ==================== State & Sequence Guards ==================== */

    const state = {
        isOpen: false,
        syncing: false,
        queuedSync: false,
        queuedAllowReload: false,
        statusKind: 'idle',
        statusText: 'اتصال ابر',
        lastError: '',
        pushTimer: null,
        pushFirstQueuedAt: 0,
        applyingRemote: false,
        reloading: false,
        needsReloadBanner: false,
        lastUserGestureAt: 0,
        bootedAt: Date.now(),
        clockOffset: 0,
        etag: '',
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

    function loadCfg() {
        try {
            const p = JSON.parse(rawGet(CFG_KEY) || '{}');
            return {
                token: typeof p.token === 'string' ? p.token.trim() : '',
                gistId: typeof p.gistId === 'string' ? p.gistId.trim() : '',
                username: typeof p.username === 'string' ? p.username.trim() : '',
                autoSync: p.autoSync !== false,
                autoReload: p.autoReload !== false
            };
        } catch (_) {
            return { token: '', gistId: '', username: '', autoSync: true, autoReload: true };
        }
    }

    function saveCfg(cfg) {
        rawSet(CFG_KEY, JSON.stringify({
            token: String(cfg.token || '').trim(),
            gistId: String(cfg.gistId || '').trim(),
            username: String(cfg.username || '').trim(),
            autoSync: cfg.autoSync !== false,
            autoReload: cfg.autoReload !== false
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
            if (isExcludedKey(k)) return;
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
                if (k && !isExcludedKey(k)) keys.push(k);
            }
            keys.sort();
            for (const k of keys) {
                const val = rawGet(k);
                if (val !== null) data[k] = val;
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

    /* ==================== Recording Local Changes Precisely ==================== */

    function recordLocalKeyChange(key, newVal, isDelete, isUserAct) {
        if (isExcludedKey(key)) return;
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

    /* ==================== Payload Format v2/v3 (Backward Compatible) ==================== */

    function parseRemotePayload(rawText) {
        let parsed = null;
        try { parsed = JSON.parse(rawText); } catch (_) { parsed = null; }
        if (!parsed || typeof parsed !== 'object') {
            return { version: 2, updatedAt: 0, lastWriterDevice: '', keys: {} };
        }

        if (parsed.version === 2 && parsed.keys && typeof parsed.keys === 'object') {
            const cleanKeys = {};
            Object.keys(parsed.keys).forEach(k => {
                if (isExcludedKey(k)) return;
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

        const v1Data = (parsed.data && typeof parsed.data === 'object') ? parsed.data : {};
        const v1Ts = Number(parsed.updatedAt) || 0;
        const v1Dev = String(parsed.deviceId || '');
        const cleanKeys = {};
        Object.keys(v1Data).forEach(k => {
            if (isExcludedKey(k) || v1Data[k] === null || v1Data[k] === undefined) return;
            cleanKeys[k] = { v: String(v1Data[k]), t: v1Ts, uAt: v1Ts, d: v1Dev, del: false };
        });
        return { version: 2, updatedAt: v1Ts, lastWriterDevice: v1Dev, keys: cleanKeys };
    }

    function buildV2Payload(meta, localData, mergedKeysMap) {
        const keysOut = {};
        const now = syncedNow(0);

        if (mergedKeysMap) {
            Object.keys(mergedKeysMap).sort().forEach(k => {
                if (isExcludedKey(k)) return;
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
                if (isExcludedKey(k)) return;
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

    /* ==================== GitHub Gist API (ETag 304 Support) ==================== */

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

        const res = await fetch(url, fetchOpts);
        calibrateClockFromHeader(res, 0);

        if (res.status === 304) return { notModified: true, data: null, res };

        if (!res.ok) {
            let detail = '';
            try {
                const errJson = await res.json();
                detail = errJson && errJson.message ? errJson.message : '';
            } catch (_) {}
            if (res.status === 401) throw new Error('توکن گیت‌هاب نامعتبر یا منقضی شده است (401)');
            if (res.status === 403) throw new Error('دسترسی رد شد؛ مطمئن شو تیک gist را زده‌ای (403)');
            if (res.status === 404) throw new Error('فایل همگام‌سازی پیدا نشد (404)');
            throw new Error(`خطای گیت‌هاب (${res.status})${detail ? ': ' + detail : ''}`);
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
            if (useEtag && state.etag && !String(err.message || '').includes('401') && !String(err.message || '').includes('403') && !String(err.message || '').includes('404')) {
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
        if (!file) throw new Error('فایل همگام‌سازی داخل Gist پیدا نشد');

        let content = file.content || '';
        if (file.truncated && file.raw_url) {
            const rawRes = await fetch(file.raw_url, { cache: 'no-store' });
            if (!rawRes.ok) throw new Error('خطا در دریافت محتوای کامل فایل ابر');
            content = await rawRes.text();
        }
        const payload = parseRemotePayload(content);
        calibrateClockFromHeader(out.res, payload.updatedAt);
        return { notModified: false, payload };
    }

    async function createTiloGist(token, payload) {
        const body = JSON.stringify({
            description: GIST_DESCRIPTION,
            public: false,
            files: { [GIST_FILENAME]: { content: JSON.stringify(payload, null, 2) } }
        });
        const out = await ghFetch(token, '/gists', { method: 'POST', body });
        const et = out.res && out.res.headers && out.res.headers.get('etag');
        if (et) state.etag = et;
        return out.data;
    }

    async function updateTiloGist(token, gistId, payload, keepalive = false) {
        const body = JSON.stringify({
            description: GIST_DESCRIPTION,
            files: { [GIST_FILENAME]: { content: JSON.stringify(payload, null, 2) } }
        });
        const out = await ghFetch(token, `/gists/${encodeURIComponent(gistId)}`, {
            method: 'PATCH', body, keepalive
        });
        const et = out.res && out.res.headers && out.res.headers.get('etag');
        if (et) state.etag = et;
        return out.data;
    }

    /* ==================== Conflict Resolution (Anti-Zombie + Anti-PingPong) ==================== */

    function decideKeyWinner(localEntry, remoteEntry, localWasEditedInFlight) {
        if (localWasEditedInFlight && localEntry) return 'local';
        if (!remoteEntry) return 'local';
        if (!localEntry) return 'remote';

        if (localEntry.del === remoteEntry.del && (localEntry.del || localEntry.v === remoteEntry.v)) {
            return (remoteEntry.uAt >= localEntry.uAt) ? 'same-remote' : 'same-local';
        }

        const lU = Number(localEntry.uAt) || 0;
        const rU = Number(remoteEntry.uAt) || 0;
        if (rU !== lU) {
            return rU > lU ? 'remote' : 'local';
        }

        if (localEntry.dirtyUser && !remoteEntry.del) return 'local';
        return 'local-passive';
    }

    function applyMergedToLocal(mergedKeysMap, meta, seqAtMergeStart) {
        const remoteAppliedChanges = [];
        const current = collectLocalData();

        state.applyingRemote = true;
        try {
            Object.keys(mergedKeysMap).forEach(k => {
                if (isExcludedKey(k)) return;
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

    function handleRemoteChanges(remoteChanges, remoteRevTs, allowAutoReload, isVisibilityWake) {
        if (!remoteChanges || !remoteChanges.length) return;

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
            window.dispatchEvent(new CustomEvent('tilo:sync-applied', { detail: { keys: remoteChanges.map(x => x.key) } }));
            window.dispatchEvent(new CustomEvent('tilo:planner-updated'));
            if (window.tiloMartellPlanner && typeof window.tiloMartellPlanner.refresh === 'function') {
                window.tiloMartellPlanner.refresh();
            }
        } catch (_) {}

        const hasRealUserRemoteChange = remoteChanges.some(ch => ch.isNewUserAction);
        if (!hasRealUserRemoteChange) return;

        const cfg = loadCfg();
        const activeEl = document.activeElement;
        const activeTag = activeEl && activeEl.tagName;
        const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT' || (activeEl && activeEl.isContentEditable);
        const hasOpenModal = state.isOpen || document.body.classList.contains('thb-open') || document.body.classList.contains('tltb-planner-open');
        const hasPendingLocal = Boolean(state.pushTimer) || hasAnyDirtyUserKeys();
        const userIsIdle = !isUserActiveRecently() || Boolean(isVisibilityWake && !isRecentUserGesture());

        if (allowAutoReload && cfg.autoReload && userIsIdle && !isTyping && !hasOpenModal && !hasPendingLocal) {
            const lastReloadTs = Number(window.sessionStorage.getItem(RELOAD_GUARD_TS_KEY) || '0');
            const lastReloadRev = String(window.sessionStorage.getItem(RELOAD_GUARD_REV_KEY) || '');
            const revStr = String(remoteRevTs || '');

            if ((Date.now() - lastReloadTs > RELOAD_COOLDOWN_MS) && (!revStr || revStr !== lastReloadRev)) {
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
        renderReloadBanner();
        if (state.isOpen) renderModalBody();
    }

    /* ==================== Core Sync Engine ==================== */

    function setStatus(kind, text, errMsg = '') {
        state.statusKind = kind;
        state.statusText = text;
        state.lastError = errMsg;
        updateBadgeUI();
        if (state.isOpen) renderModalBody();
    }

    async function ensureGistConnected(cfg) {
        if (!cfg.token) throw new Error('ابتدا توکن گیت‌هاب را وارد کن');

        if (!cfg.username) {
            const { data: user } = await ghFetch(cfg.token, '/user');
            cfg.username = (user && user.login) ? user.login : '';
            saveCfg(cfg);
        }

        if (cfg.gistId) {
            try {
                await ghFetch(cfg.token, `/gists/${encodeURIComponent(cfg.gistId)}`);
                return cfg;
            } catch (e) {
                if (!String(e.message || '').includes('404')) throw e;
                cfg.gistId = '';
                state.etag = '';
            }
        }

        const existing = await findExistingTiloGist(cfg.token);
        if (existing && existing.id) {
            cfg.gistId = existing.id;
            saveCfg(cfg);
            return cfg;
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
        return cfg;
    }

    async function syncNow(mode = 'smart', allowAutoReload = false, opts = {}) {
        const cfg = loadCfg();
        if (!cfg.token) { setStatus('idle', 'اتصال ابر'); return false; }
        if (!navigator.onLine) { setStatus('offline', 'آفلاین'); return false; }
        if (state.syncing) {
            state.queuedSync = true;
            if (allowAutoReload) state.queuedAllowReload = true;
            return false;
        }

        state.syncing = true;
        const isSilentPoll = Boolean(opts.silentPoll);
        const isVisibilityWake = Boolean(opts.visibilityWake);
        if (!isSilentPoll) setStatus('syncing', 'همگام‌سازی...');

        try {
            await ensureGistConnected(cfg);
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
                setStatus('synced', 'همگام ✓');
                return true;
            }

            const useEtag = isSilentPoll && !hasDirtyBefore && mode === 'smart';
            const fetched = await fetchRemoteGist(cfg.token, cfg.gistId, useEtag);
            if (fetched.notModified) {
                setStatus('synced', 'همگام ✓');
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
                setStatus('synced', 'دریافت شد ✓');
                if (changed.length) handleRemoteChanges(changed, remote.updatedAt, allowAutoReload, false);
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
                if (isExcludedKey(k)) return;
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
                setStatus('pending', 'در حال ذخیره...');
            } else {
                setStatus('synced', 'همگام ✓');
            }

            if (remoteChanges.length) {
                handleRemoteChanges(remoteChanges, remote.updatedAt, allowAutoReload, isVisibilityWake);
            }
            return true;
        } catch (err) {
            console.warn('[tilo-sync]', err);
            setStatus('error', 'خطای همگام‌سازی', err && err.message ? err.message : 'خطای ارتباط با گیت‌هاب');
            return false;
        } finally {
            state.syncing = false;
            if (state.queuedSync) {
                const nextAllowReload = state.queuedAllowReload;
                state.queuedSync = false;
                state.queuedAllowReload = false;
                setTimeout(() => syncNow('smart', nextAllowReload, { silentPoll: false }), 700);
            }
        }
    }

    function scheduleAutoPush(isUserAct) {
        const cfg = loadCfg();
        if (!cfg.token || !cfg.autoSync) return;
        if (!isUserAct) return;

        const now = Date.now();
        if (state.statusKind !== 'syncing') setStatus('pending', 'در حال ذخیره...');
        if (!state.pushFirstQueuedAt) state.pushFirstQueuedAt = now;

        const elapsed = now - state.pushFirstQueuedAt;
        const waitMs = elapsed >= USER_PUSH_MAX_WAIT_MS ? 250 : USER_PUSH_DEBOUNCE_MS;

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

    /* ==================== LocalStorage Hook (Race-Safe + No-Op Filter) ==================== */

    function installStorageHook() {
        Storage.prototype.setItem = function (key, value) {
            if (this === window.localStorage && !isExcludedKey(key)) {
                if (state.reloading && !state.applyingRemote) return;
                const strVal = String(value);
                const oldVal = rawGet(key);
                const res = nativeSetItem.apply(this, arguments);

                if (!state.applyingRemote) {
                    if (oldVal === strVal) return res;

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
            if (this === window.localStorage && !isExcludedKey(key)) {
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

    /* ==================== Safe Overlay & Scroll Lock ==================== */

    const scrollLock = { lockedByUs: false, y: 0, prev: null };

    function lockBodyScroll() {
        if (scrollLock.lockedByUs) return;
        const body = document.body;
        if (!body) return;
        if (body.style.position === 'fixed' && body.dataset.tsyncLocked !== '1') return;

        scrollLock.y = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
        const bs = body.style;
        scrollLock.prev = { position: bs.position, top: bs.top, left: bs.left, right: bs.right, width: bs.width, overflow: bs.overflow };
        scrollLock.lockedByUs = true;
        body.dataset.tsyncLocked = '1';
        bs.position = 'fixed'; bs.top = `-${scrollLock.y}px`; bs.left = '0'; bs.right = '0'; bs.width = '100%'; bs.overflow = 'hidden';
    }

    function unlockBodyScroll() {
        const body = document.body;
        if (!body) return;
        if (!scrollLock.lockedByUs && body.dataset.tsyncLocked !== '1') return;

        const bs = body.style;
        const p = scrollLock.prev;
        const savedY = scrollLock.lockedByUs ? scrollLock.y : Math.abs(parseInt(bs.top || '0', 10) || 0);
        scrollLock.lockedByUs = false;
        scrollLock.prev = null;
        delete body.dataset.tsyncLocked;

        bs.position = p ? (p.position || '') : '';
        bs.top = p ? (p.top || '') : '';
        bs.left = p ? (p.left || '') : '';
        bs.right = p ? (p.right || '') : '';
        bs.width = p ? (p.width || '') : '';
        bs.overflow = p ? (p.overflow || '') : '';

        if (savedY > 0) {
            try { window.scrollTo({ top: savedY, left: 0, behavior: 'instant' }); } catch (_) { window.scrollTo(0, savedY); }
        }
    }

    function forceCleanup() {
        state.isOpen = false;
        const ov = document.getElementById('tsync-overlay');
        if (ov) ov.classList.remove('is-open');
        if (document.body) document.body.classList.remove('tsync-open');
        unlockBodyScroll();
    }

    /* ==================== Styles & UI ==================== */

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
                transition: transform 140ms ease, opacity 140ms ease;
            }
            #tsync-pill:active { transform: scale(0.95); }
            #tsync-pill .ts-dot { width: 8px; height: 8px; border-radius: 50%; background: #84909D; flex-shrink: 0; }
            #tsync-pill[data-kind="synced"] .ts-dot { background: #24cc8f; }
            #tsync-pill[data-kind="syncing"] .ts-dot,
            #tsync-pill[data-kind="pending"] .ts-dot { background: #D99158; }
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
            #tsync-banner .ts-b-apply {
                border: none; background: #35634E; color: #fff; border-radius: 8px;
                padding: 5px 10px; font-family: inherit; font-size: 11.5px; font-weight: 800; cursor: pointer;
            }
            #tsync-banner .ts-b-dismiss {
                border: 1px solid #304137; background: transparent; color: #9EB0A5; border-radius: 7px;
                width: 26px; height: 26px; display: inline-flex; align-items: center; justify-content: center;
                font-family: inherit; font-size: 14px; cursor: pointer;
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
                background: var(--t-overlay, rgba(8, 14, 11, 0.72));
                align-items: flex-end; justify-content: center;
                direction: rtl; font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                color: var(--sy-text);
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
            #tsync-overlay button, #tsync-overlay input { font-family: inherit; }

            @keyframes tsyncPop { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
            .tsync-panel {
                width: 100%; max-width: 470px; max-height: 90dvh;
                background: var(--sy-card); border: 1px solid var(--sy-border);
                border-radius: 18px 18px 0 0; overflow: hidden;
                display: flex; flex-direction: column;
                box-shadow: 0 14px 40px rgba(0,0,0,0.35);
                animation: tsyncPop 160ms ease both;
            }
            @media (min-width: 640px) { .tsync-panel { border-radius: 16px; } }
            .tsync-head { display: flex; align-items: center; justify-content: space-between; padding: 13px 16px; border-bottom: 1px solid var(--sy-border); }
            .tsync-head h3 { margin: 0; font-size: 15.5px; font-weight: 800; display: flex; align-items: center; gap: 7px; }
            .tsync-x {
                width: 34px; height: 34px; border-radius: 9px; border: 1px solid var(--sy-border);
                background: var(--sy-inset); color: var(--sy-text);
                display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
            }
            .tsync-body { padding: 14px 16px 18px; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 11px; }
            .tsync-box { background: var(--sy-inset); border: 1px solid var(--sy-border); border-radius: 12px; padding: 10px 12px; font-size: 12.2px; line-height: 1.7; }
            .tsync-err { background: var(--sy-danger-soft); border: 1px solid var(--sy-danger); color: var(--sy-danger); border-radius: 10px; padding: 9px 11px; font-size: 12px; font-weight: 700; }
            .tsync-label { display: block; font-size: 12px; font-weight: 700; color: var(--sy-muted); margin-bottom: 5px; }
            .tsync-input {
                width: 100%; min-height: 42px; padding: 9px 11px; border-radius: 10px;
                border: 1px solid var(--sy-field-border); background: var(--sy-inset);
                color: var(--sy-text); font-size: 13.5px; outline: none; direction: ltr;
            }
            .tsync-input:focus { border-color: var(--sy-accent); }
            .tsync-toggle-row {
                display: flex; align-items: center; justify-content: space-between; gap: 10px;
                background: var(--sy-inset); border: 1px solid var(--sy-border);
                border-radius: 11px; padding: 9px 12px; font-size: 12.2px; font-weight: 700; cursor: pointer;
            }
            .tsync-toggle-row input { width: 17px; height: 17px; accent-color: var(--sy-solid); cursor: pointer; flex-shrink: 0; }
            .tsync-btn-row { display: flex; gap: 8px; flex-wrap: wrap; }
            .tsync-btn {
                flex: 1; min-height: 42px; padding: 0 12px; border-radius: 10px;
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
            .tsync-stat span { display: block; font-size: 11px; color: var(--sy-muted); }
            .tsync-stat strong { display: block; font-size: 12.5px; margin-top: 2px; color: var(--sy-text); }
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
            b.innerHTML = '<span>تغییر جدید از دستگاه دیگر رسید</span><button type="button" class="ts-b-apply" data-b-act="apply">به‌روزرسانی</button><button type="button" class="ts-b-dismiss" data-b-act="dismiss" aria-label="بستن">×</button>';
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
                    <h3>${ICONS.cloud}<span>همگام‌سازی خودکار v3 (گیت‌هاب)</span></h3>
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
                تغییر جدیدی از دستگاه دیگر دریافت شده است:
                <div style="margin-top:8px;"><button type="button" class="tsync-btn is-primary" data-ts-act="reload">اعمال و تازه‌سازی صفحه</button></div>
               </div>`
            : '';

        if (!cfg.token) {
            body.innerHTML = `
                ${errHtml}
                <div class="tsync-box">
                    <strong>فقط یک بار روی گوشی و لپ‌تاپ وارد کن:</strong>
                    <ol class="tsync-steps">
                        <li>از صفحه <b>github.com/settings/tokens/new</b> یک توکن Classic بساز و <b>فقط تیک gist</b> را بزن.</li>
                        <li>همان توکن (<code>ghp_...</code>) را اینجا وارد کن.</li>
                    </ol>
                </div>
                <div>
                    <label class="tsync-label" for="tsync-token-in">توکن شخصی گیت‌هاب (فقط دسترسی gist)</label>
                    <input type="password" id="tsync-token-in" class="tsync-input" placeholder="ghp_xxxxxxxxxxxxxxxxxxxx" autocomplete="off" />
                </div>
                <button type="button" class="tsync-btn is-primary" data-ts-act="connect" ${busy}>${ICONS.check}<span>اتصال و همگام‌سازی خودکار</span></button>
            `;
        } else {
            body.innerHTML = `
                ${errHtml}
                ${reloadHtml}
                <div class="tsync-meta-grid">
                    <div class="tsync-stat"><span>حساب متصل</span><strong>${escapeHtml(cfg.username || 'GitHub')}</strong></div>
                    <div class="tsync-stat"><span>وضعیت فعلی</span><strong>${escapeHtml(state.statusText)}</strong></div>
                    <div class="tsync-stat"><span>آخرین همگام‌سازی</span><strong>${escapeHtml(meta.lastSyncLabel || '—')}</strong></div>
                    <div class="tsync-stat"><span>آخرین منبع تغییر</span><strong>${escapeHtml(meta.lastWriterLabel || `${localCount} کلید`)}</strong></div>
                </div>
                <label class="tsync-toggle-row">
                    <span>رفرش خودکار پس از تغییر از دستگاه دیگر (فقط وقتی بیکاری)</span>
                    <input type="checkbox" id="tsync-auto-reload" ${cfg.autoReload ? 'checked' : ''} />
                </label>
                <div class="tsync-box" style="font-size:11.8px;color:var(--sy-muted);">
                    تغییرات خودت هرگز باعث رفرش صفحه نمی‌شوند و تا زمانی که پشت‌سرهم کار می‌کنی صفحه کاملاً آرام می‌ماند.
                </div>
                <button type="button" class="tsync-btn is-primary" data-ts-act="sync-smart" ${busy}>${ICONS.sync}<span>همگام‌سازی هوشمند الان</span></button>
                <div class="tsync-btn-row">
                    <button type="button" class="tsync-btn" data-ts-act="sync-push" ${busy}>${ICONS.up}<span>ارسال این دستگاه</span></button>
                    <button type="button" class="tsync-btn" data-ts-act="sync-pull" ${busy}>${ICONS.down}<span>دریافت از ابر</span></button>
                </div>
                <div class="tsync-btn-row" style="justify-content:flex-end;">
                    <button type="button" class="tsync-btn is-danger" data-ts-act="disconnect" ${busy}>${ICONS.logout}<span>قطع اتصال این دستگاه</span></button>
                </div>
            `;
        }
    }

    function handleOverlayChange(e) {
        if (e.target && e.target.id === 'tsync-auto-reload') {
            const cfg = loadCfg();
            cfg.autoReload = Boolean(e.target.checked);
            saveCfg(cfg);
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
            saveCfg({ token, gistId: '', username: '', autoSync: true, autoReload: true });
            const ok = await syncNow('smart', true);
            if (!ok && (state.lastError.includes('401') || state.lastError.includes('403'))) {
                saveCfg({ token: '', gistId: '', username: '', autoSync: true, autoReload: true });
                renderModalBody();
            }
        } else if (act === 'sync-smart') {
            state.etag = '';
            await syncNow('smart', false);
        } else if (act === 'sync-push') {
            if (window.confirm('اطلاعات فعلی همین دستگاه جایگزین نسخه ابری شود؟')) {
                state.etag = '';
                await syncNow('push', false);
            }
        } else if (act === 'sync-pull') {
            if (window.confirm('آخرین نسخه ابری جایگزین اطلاعات فعلی این دستگاه شود؟')) {
                state.etag = '';
                await syncNow('pull', true);
            }
        } else if (act === 'disconnect') {
            if (window.confirm('اتصال این دستگاه قطع شود؟ (اطلاعاتت پاک نمی‌شود)')) {
                clearTimeout(state.pushTimer);
                state.pushTimer = null;
                state.etag = '';
                state.remoteProtectedKeys = {};
                saveCfg({ token: '', gistId: '', username: '', autoSync: true, autoReload: true });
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
            lockBodyScroll();
            ov.classList.add('is-open');
            if (document.body) document.body.classList.add('tsync-open');
            renderModalBody();
        } catch (err) {
            console.error('[tilo-sync] open error:', err);
            forceCleanup();
        }
    }

    function close() {
        try {
            state.isOpen = false;
            const ov = document.getElementById('tsync-overlay');
            if (ov) ov.classList.remove('is-open');
            if (document.body) document.body.classList.remove('tsync-open');
        } finally {
            unlockBodyScroll();
        }
    }

    window.tiloSync = {
        open,
        close,
        syncNow: () => { state.etag = ''; return syncNow('smart', false); },
        pushNow: () => { state.etag = ''; return syncNow('push', false); },
        pullNow: () => { state.etag = ''; return syncNow('pull', true); },
        forceCleanup
    };

    /* ==================== Boot ==================== */

    function markUserGesture() {
        state.lastUserGestureAt = Date.now();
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
                setStatus('synced', 'همگام ✓');
                syncNow('smart', true, { visibilityWake: true });
            } else {
                setStatus('idle', 'اتصال ابر');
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
                flushPendingOnExit();
            } else if (document.visibilityState === 'visible') {
                const cfg = loadCfg();
                if (cfg.token && cfg.autoSync && !state.pushTimer) {
                    syncNow('smart', true, { silentPoll: true, visibilityWake: true });
                }
            }
        });

        window.addEventListener('pagehide', flushPendingOnExit);

        window.addEventListener('online', () => {
            const cfg = loadCfg();
            if (cfg.token && cfg.autoSync) syncNow('smart', false);
        });

        window.addEventListener('offline', () => {
            const cfg = loadCfg();
            if (cfg.token) setStatus('offline', 'آفلاین');
        });

        setInterval(() => {
            if (
                document.visibilityState === 'visible' &&
                navigator.onLine &&
                !state.syncing &&
                !state.reloading &&
                !state.pushTimer &&
                !isUserActiveRecently()
            ) {
                const cfg = loadCfg();
                if (cfg.token && cfg.autoSync) {
                    syncNow('smart', true, { silentPoll: true });
                }
            }
        }, AUTO_POLL_INTERVAL_MS);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
