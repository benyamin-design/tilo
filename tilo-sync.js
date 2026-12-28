/**
 * tilo-sync.js (v1 — GitHub Private Gist Auto-Sync for tilo)
 * همگام‌سازی خودکار و رایگان اطلاعات بین گوشی و لپ‌تاپ از طریق GitHub Private Gist
 * کاملاً مستقل، بدون نیاز به سرور، بدون تغییر در فایل‌های دیگر، با قفل‌نشوی ضدباگ
 */
(function () {
    'use strict';

    if (window.__TILO_SYNC_LOADED__) return;
    window.__TILO_SYNC_LOADED__ = true;

    /* ==================== Constants ==================== */

    const CFG_KEY = 'tilo_sync_cfg_v1';
    const META_KEY = 'tilo_sync_meta_v1';
    const GIST_FILENAME = 'tilo-cloud-sync-v1.json';
    const GIST_DESCRIPTION = 'Tilo Private Cloud Sync (Auto-generated — Do not make public)';
    const RELOAD_GUARD_KEY = 'tilo_sync_reload_ts';
    const PUSH_DEBOUNCE_MS = 2500;
    const AUTO_PULL_INTERVAL_MS = 45000;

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

    /* ==================== Config, Meta & Hashing ==================== */

    function loadCfg() {
        try {
            const p = JSON.parse(rawGet(CFG_KEY) || '{}');
            return {
                token: typeof p.token === 'string' ? p.token.trim() : '',
                gistId: typeof p.gistId === 'string' ? p.gistId.trim() : '',
                username: typeof p.username === 'string' ? p.username.trim() : '',
                autoSync: p.autoSync !== false
            };
        } catch (_) {
            return { token: '', gistId: '', username: '', autoSync: true };
        }
    }

    function saveCfg(cfg) {
        rawSet(CFG_KEY, JSON.stringify({
            token: String(cfg.token || '').trim(),
            gistId: String(cfg.gistId || '').trim(),
            username: String(cfg.username || '').trim(),
            autoSync: cfg.autoSync !== false
        }));
    }

    function loadMeta() {
        try {
            const p = JSON.parse(rawGet(META_KEY) || '{}');
            return {
                localUpdatedAt: Number(p.localUpdatedAt) || 0,
                lastSyncedRemoteAt: Number(p.lastSyncedRemoteAt) || 0,
                lastSyncedHash: typeof p.lastSyncedHash === 'string' ? p.lastSyncedHash : '',
                lastSyncLabel: typeof p.lastSyncLabel === 'string' ? p.lastSyncLabel : '',
                deviceId: typeof p.deviceId === 'string' && p.deviceId ? p.deviceId : `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
            };
        } catch (_) {
            return {
                localUpdatedAt: 0, lastSyncedRemoteAt: 0, lastSyncedHash: '', lastSyncLabel: '',
                deviceId: `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
            };
        }
    }

    function saveMeta(meta) { rawSet(META_KEY, JSON.stringify(meta)); }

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

    function stableStringifyData(dataObj) {
        const keys = Object.keys(dataObj || {}).filter(k => !isExcludedKey(k)).sort();
        const ordered = {};
        for (const k of keys) ordered[k] = String(dataObj[k]);
        return JSON.stringify(ordered);
    }

    function hashString(str) {
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return (h >>> 0).toString(36) + '_' + str.length;
    }

    function getLocalDataHash(dataObj) {
        return hashString(stableStringifyData(dataObj || collectLocalData()));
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
                timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short'
            }).format(new Date(ts));
        } catch (_) { return new Date(ts).toLocaleTimeString(); }
    }

    function extractInnerUpdatedAt(jsonStr) {
        try {
            const o = JSON.parse(jsonStr);
            if (o && typeof o === 'object' && typeof o.updatedAt === 'number') return o.updatedAt;
        } catch (_) {}
        return 0;
    }

    /* ==================== GitHub Gist API Helpers ==================== */

    async function ghRequest(token, path, options = {}) {
        const url = path.startsWith('http') ? path : `https://api.github.com${path}`;
        const headers = Object.assign({
            'Accept': 'application/vnd.github+json',
            'Authorization': `Bearer ${token}`,
            'X-GitHub-Api-Version': '2022-11-28'
        }, options.headers || {});

        if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';

        const res = await fetch(url, {
            method: options.method || 'GET',
            headers,
            body: options.body,
            cache: 'no-store'
        });

        if (!res.ok) {
            let detail = '';
            try {
                const errJson = await res.json();
                detail = errJson && errJson.message ? errJson.message : '';
            } catch (_) {}
            if (res.status === 401) throw new Error('توکن گیت‌هاب نامعتبر یا منقضی شده است (401)');
            if (res.status === 403) throw new Error('دسترسی گیت‌هاب رد شد؛ مطمئن شو تیک gist را زده‌ای (403)');
            if (res.status === 404) throw new Error('فایل همگام‌سازی پیدا نشد (404)');
            throw new Error(`خطای گیت‌هاب (${res.status})${detail ? ': ' + detail : ''}`);
        }
        return res.json();
    }

    async function findExistingTiloGist(token) {
        const gists = await ghRequest(token, '/gists?per_page=100');
        if (!Array.isArray(gists)) return null;
        for (const g of gists) {
            if (g && g.files && g.files[GIST_FILENAME]) return g;
        }
        return null;
    }

    async function fetchGistPayload(token, gistId) {
        const gist = await ghRequest(token, `/gists/${encodeURIComponent(gistId)}`);
        const file = gist && gist.files && gist.files[GIST_FILENAME];
        if (!file) throw new Error('فایل همگام‌سازی داخل Gist پیدا نشد');

        let content = file.content || '';
        if (file.truncated && file.raw_url) {
            const rawRes = await fetch(file.raw_url, { cache: 'no-store' });
            if (!rawRes.ok) throw new Error('خطا در دریافت محتوای کامل فایل ابر');
            content = await rawRes.text();
        }

        let parsed = null;
        try { parsed = JSON.parse(content); } catch (_) { parsed = null; }
        if (!parsed || typeof parsed !== 'object' || !parsed.data || typeof parsed.data !== 'object') {
            return { updatedAt: 0, deviceId: '', data: {} };
        }
        return {
            updatedAt: Number(parsed.updatedAt) || 0,
            deviceId: String(parsed.deviceId || ''),
            data: parsed.data
        };
    }

    async function createTiloGist(token, payload) {
        const body = JSON.stringify({
            description: GIST_DESCRIPTION,
            public: false,
            files: { [GIST_FILENAME]: { content: JSON.stringify(payload, null, 2) } }
        });
        return ghRequest(token, '/gists', { method: 'POST', body });
    }

    async function updateTiloGist(token, gistId, payload) {
        const body = JSON.stringify({
            description: GIST_DESCRIPTION,
            files: { [GIST_FILENAME]: { content: JSON.stringify(payload, null, 2) } }
        });
        return ghRequest(token, `/gists/${encodeURIComponent(gistId)}`, { method: 'PATCH', body });
    }

    /* ==================== Core Sync Engine ==================== */

    const state = {
        isOpen: false,
        syncing: false,
        statusKind: 'idle',
        statusText: 'اتصال ابر',
        lastError: '',
        pushTimer: null,
        applyingRemote: false,
        needsReloadHint: false
    };

    function setStatus(kind, text, errMsg = '') {
        state.statusKind = kind;
        state.statusText = text;
        state.lastError = errMsg;
        updateBadgeUI();
        if (state.isOpen) renderModalBody();
    }

    function applyDataToLocalStorage(newDataObj) {
        const current = collectLocalData();
        const beforeHash = getLocalDataHash(current);
        const cleanRemote = {};

        Object.keys(newDataObj || {}).forEach(k => {
            if (!isExcludedKey(k) && newDataObj[k] !== null && newDataObj[k] !== undefined) {
                cleanRemote[k] = String(newDataObj[k]);
            }
        });

        const afterHash = getLocalDataHash(cleanRemote);
        if (beforeHash === afterHash) return false;

        state.applyingRemote = true;
        try {
            Object.keys(current).forEach(k => {
                if (!(k in cleanRemote) && !isExcludedKey(k)) rawRemove(k);
            });
            Object.keys(cleanRemote).forEach(k => rawSet(k, cleanRemote[k]));
        } finally {
            state.applyingRemote = false;
        }
        return true;
    }

    function notifyAppAfterPull(allowAutoReload) {
        try {
            window.dispatchEvent(new CustomEvent('tilo:sync-applied'));
            window.dispatchEvent(new CustomEvent('tilo:planner-updated'));
            if (window.tiloMartellPlanner && typeof window.tiloMartellPlanner.refresh === 'function') {
                window.tiloMartellPlanner.refresh();
            }
        } catch (_) {}

        const activeTag = document.activeElement && document.activeElement.tagName;
        const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';
        const hasOpenModal = document.body.classList.contains('thb-open') || document.body.classList.contains('tltb-planner-open');

        if (allowAutoReload && !isTyping && !hasOpenModal) {
            const lastReload = Number(window.sessionStorage.getItem(RELOAD_GUARD_KEY) || '0');
            if (Date.now() - lastReload > 6000) {
                try { window.sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now())); } catch (_) {}
                window.location.reload();
                return;
            }
        }
        state.needsReloadHint = true;
        if (state.isOpen) renderModalBody();
    }

    function mergeDataSmart(localData, remoteData, localUpdatedAt, remoteUpdatedAt) {
        const merged = Object.assign({}, remoteData);
        const allKeys = new Set([...Object.keys(localData), ...Object.keys(remoteData)]);

        allKeys.forEach(k => {
            if (isExcludedKey(k)) return;
            const hasL = Object.prototype.hasOwnProperty.call(localData, k);
            const hasR = Object.prototype.hasOwnProperty.call(remoteData, k);

            if (hasL && !hasR) {
                if (localUpdatedAt >= remoteUpdatedAt) merged[k] = localData[k];
            } else if (!hasL && hasR) {
                merged[k] = remoteData[k];
            } else if (hasL && hasR && localData[k] !== remoteData[k]) {
                const lInner = extractInnerUpdatedAt(localData[k]);
                const rInner = extractInnerUpdatedAt(remoteData[k]);
                if (lInner && rInner) merged[k] = lInner >= rInner ? localData[k] : remoteData[k];
                else merged[k] = localUpdatedAt >= remoteUpdatedAt ? localData[k] : remoteData[k];
            }
        });
        return merged;
    }

    async function ensureGistConnected(cfg) {
        if (!cfg.token) throw new Error('ابتدا توکن گیت‌هاب را وارد کن');

        if (!cfg.username) {
            const user = await ghRequest(cfg.token, '/user');
            cfg.username = (user && user.login) ? user.login : '';
            saveCfg(cfg);
        }

        if (cfg.gistId) {
            try {
                await ghRequest(cfg.token, `/gists/${encodeURIComponent(cfg.gistId)}`);
                return cfg;
            } catch (e) {
                if (!String(e.message || '').includes('404')) throw e;
                cfg.gistId = '';
            }
        }

        const existing = await findExistingTiloGist(cfg.token);
        if (existing && existing.id) {
            cfg.gistId = existing.id;
            saveCfg(cfg);
            return cfg;
        }

        const meta = loadMeta();
        const localData = collectLocalData();
        const now = Date.now();
        const created = await createTiloGist(cfg.token, {
            version: 1, updatedAt: now, deviceId: meta.deviceId, data: localData
        });
        cfg.gistId = created.id;
        saveCfg(cfg);

        meta.localUpdatedAt = now;
        meta.lastSyncedRemoteAt = now;
        meta.lastSyncedHash = getLocalDataHash(localData);
        meta.lastSyncLabel = formatTehranTime(now);
        saveMeta(meta);
        return cfg;
    }

    async function syncNow(mode = 'smart', allowAutoReload = true) {
        const cfg = loadCfg();
        if (!cfg.token) { setStatus('idle', 'اتصال ابر'); return false; }
        if (!navigator.onLine) { setStatus('offline', 'آفلاین'); return false; }
        if (state.syncing) return false;

        state.syncing = true;
        setStatus('syncing', 'در حال همگام‌سازی...');

        try {
            await ensureGistConnected(cfg);
            const meta = loadMeta();
            const localData = collectLocalData();
            const localHash = getLocalDataHash(localData);
            const localChangedSinceSync = Boolean(meta.lastSyncedHash && localHash !== meta.lastSyncedHash);

            if (mode === 'push') {
                const now = Date.now();
                await updateTiloGist(cfg.token, cfg.gistId, {
                    version: 1, updatedAt: now, deviceId: meta.deviceId, data: localData
                });
                meta.localUpdatedAt = now;
                meta.lastSyncedRemoteAt = now;
                meta.lastSyncedHash = localHash;
                meta.lastSyncLabel = formatTehranTime(now);
                saveMeta(meta);
                setStatus('synced', 'همگام ✓');
                return true;
            }

            const remote = await fetchGistPayload(cfg.token, cfg.gistId);
            const remoteHash = getLocalDataHash(remote.data);
            const remoteKeysCount = Object.keys(remote.data || {}).length;
            const localKeysCount = Object.keys(localData || {}).length;

            if (mode === 'pull') {
                const changed = applyDataToLocalStorage(remote.data);
                const ts = remote.updatedAt || Date.now();
                meta.localUpdatedAt = ts;
                meta.lastSyncedRemoteAt = ts;
                meta.lastSyncedHash = remoteHash;
                meta.lastSyncLabel = formatTehranTime(Date.now());
                saveMeta(meta);
                setStatus('synced', 'دریافت شد ✓');
                if (changed) notifyAppAfterPull(allowAutoReload);
                return true;
            }

            if (localHash === remoteHash) {
                meta.lastSyncedRemoteAt = Math.max(meta.lastSyncedRemoteAt, remote.updatedAt);
                meta.lastSyncedHash = localHash;
                meta.lastSyncLabel = formatTehranTime(Date.now());
                saveMeta(meta);
                setStatus('synced', 'همگام ✓');
                return true;
            }

            const remoteIsNewer = remote.updatedAt > meta.lastSyncedRemoteAt;
            const isFirstConnectOnThisDevice = !meta.lastSyncedHash;

            if (isFirstConnectOnThisDevice && remoteKeysCount > 0) {
                const finalData = localKeysCount === 0
                    ? remote.data
                    : mergeDataSmart(localData, remote.data, meta.localUpdatedAt, remote.updatedAt);
                const finalHash = getLocalDataHash(finalData);
                const changedLocal = applyDataToLocalStorage(finalData);

                let finalTs = remote.updatedAt || Date.now();
                if (finalHash !== remoteHash) {
                    finalTs = Date.now();
                    await updateTiloGist(cfg.token, cfg.gistId, {
                        version: 1, updatedAt: finalTs, deviceId: meta.deviceId, data: finalData
                    });
                }
                meta.localUpdatedAt = finalTs;
                meta.lastSyncedRemoteAt = finalTs;
                meta.lastSyncedHash = finalHash;
                meta.lastSyncLabel = formatTehranTime(Date.now());
                saveMeta(meta);
                setStatus('synced', 'همگام ✓');
                if (changedLocal) notifyAppAfterPull(allowAutoReload);
                return true;
            }

            if (remoteIsNewer && !localChangedSinceSync) {
                const changed = applyDataToLocalStorage(remote.data);
                meta.localUpdatedAt = remote.updatedAt;
                meta.lastSyncedRemoteAt = remote.updatedAt;
                meta.lastSyncedHash = remoteHash;
                meta.lastSyncLabel = formatTehranTime(Date.now());
                saveMeta(meta);
                setStatus('synced', 'همگام ✓');
                if (changed) notifyAppAfterPull(allowAutoReload);
                return true;
            }

            if (!remoteIsNewer && (localChangedSinceSync || localKeysCount > 0)) {
                const now = Date.now();
                await updateTiloGist(cfg.token, cfg.gistId, {
                    version: 1, updatedAt: now, deviceId: meta.deviceId, data: localData
                });
                meta.localUpdatedAt = now;
                meta.lastSyncedRemoteAt = now;
                meta.lastSyncedHash = localHash;
                meta.lastSyncLabel = formatTehranTime(Date.now());
                saveMeta(meta);
                setStatus('synced', 'همگام ✓');
                return true;
            }

            const merged = mergeDataSmart(localData, remote.data, meta.localUpdatedAt || Date.now(), remote.updatedAt);
            const mergedHash = getLocalDataHash(merged);
            const now = Date.now();
            const changedLocal = applyDataToLocalStorage(merged);
            await updateTiloGist(cfg.token, cfg.gistId, {
                version: 1, updatedAt: now, deviceId: meta.deviceId, data: merged
            });
            meta.localUpdatedAt = now;
            meta.lastSyncedRemoteAt = now;
            meta.lastSyncedHash = mergedHash;
            meta.lastSyncLabel = formatTehranTime(Date.now());
            saveMeta(meta);
            setStatus('synced', 'همگام ✓');
            if (changedLocal) notifyAppAfterPull(allowAutoReload);
            return true;
        } catch (err) {
            console.warn('[tilo-sync]', err);
            setStatus('error', 'خطای همگام‌سازی', err && err.message ? err.message : 'خطای ارتباط با گیت‌هاب');
            return false;
        } finally {
            state.syncing = false;
        }
    }

    function scheduleAutoPush() {
        const cfg = loadCfg();
        if (!cfg.token || !cfg.autoSync) return;
        const meta = loadMeta();
        meta.localUpdatedAt = Date.now();
        saveMeta(meta);

        if (state.statusKind !== 'syncing') setStatus('pending', 'در انتظار ذخیره...');
        clearTimeout(state.pushTimer);
        state.pushTimer = setTimeout(() => { syncNow('smart', false); }, PUSH_DEBOUNCE_MS);
    }

    /* ==================== LocalStorage Change Watcher ==================== */

    function installStorageHook() {
        Storage.prototype.setItem = function (key, value) {
            const res = nativeSetItem.apply(this, arguments);
            if (this === window.localStorage && !state.applyingRemote && !isExcludedKey(key)) scheduleAutoPush();
            return res;
        };
        Storage.prototype.removeItem = function (key) {
            const res = nativeRemoveItem.apply(this, arguments);
            if (this === window.localStorage && !state.applyingRemote && !isExcludedKey(key)) scheduleAutoPush();
            return res;
        };
        Storage.prototype.clear = function () {
            const savedCfg = rawGet(CFG_KEY);
            const savedMeta = rawGet(META_KEY);
            const res = nativeClear.apply(this, arguments);
            if (this === window.localStorage) {
                if (savedCfg !== null) rawSet(CFG_KEY, savedCfg);
                if (savedMeta !== null) rawSet(META_KEY, savedMeta);
                if (!state.applyingRemote) scheduleAutoPush();
            }
            return res;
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

    /* ==================== Styles ==================== */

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
            body.tilo-theme-day #tsync-pill {
                background: var(--t-card, #FFFEFB);
                color: var(--t-text, #223027);
                border-color: var(--t-border, #D4DDD5);
            }
            body.thb-open #tsync-pill,
            body.tltb-planner-open #tsync-pill,
            body.tsync-open #tsync-pill { display: none !important; pointer-events: none !important; }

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
            .tsync-body { padding: 14px 16px 18px; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 12px; }
            .tsync-box { background: var(--sy-inset); border: 1px solid var(--sy-border); border-radius: 12px; padding: 11px 12px; font-size: 12.5px; line-height: 1.7; }
            .tsync-err { background: var(--sy-danger-soft); border: 1px solid var(--sy-danger); color: var(--sy-danger); border-radius: 10px; padding: 9px 11px; font-size: 12px; font-weight: 700; }
            .tsync-label { display: block; font-size: 12px; font-weight: 700; color: var(--sy-muted); margin-bottom: 5px; }
            .tsync-input {
                width: 100%; min-height: 42px; padding: 9px 11px; border-radius: 10px;
                border: 1px solid var(--sy-field-border); background: var(--sy-inset);
                color: var(--sy-text); font-size: 13.5px; outline: none; direction: ltr;
            }
            .tsync-input:focus { border-color: var(--sy-accent); }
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
            @media print { #tsync-pill, #tsync-overlay { display: none !important; } }
        `;
        document.head.appendChild(style);
    }

    /* ==================== UI Rendering ==================== */

    function updateBadgeUI() {
        const pill = document.getElementById('tsync-pill');
        if (!pill) return;
        pill.setAttribute('data-kind', state.statusKind);
        const lbl = pill.querySelector('.ts-txt');
        if (lbl) lbl.textContent = state.statusText;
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
                    <h3>${ICONS.cloud}<span>همگام‌سازی خودکار (گیت‌هاب)</span></h3>
                    <button type="button" class="tsync-x" data-ts-act="close" aria-label="بستن">${ICONS.close}</button>
                </header>
                <div class="tsync-body" id="tsync-body"></div>
            </div>
        `;
        ov.addEventListener('click', handleOverlayClick);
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
        const reloadHtml = state.needsReloadHint
            ? `<div class="tsync-box" style="border-color:var(--sy-accent);">
                اطلاعات جدید از دستگاه دیگر دریافت شد. برای دیدن تغییرات در همه بخش‌ها صفحه را تازه‌سازی کن:
                <div style="margin-top:8px;"><button type="button" class="tsync-btn is-primary" data-ts-act="reload">تازه‌سازی صفحه</button></div>
               </div>`
            : '';

        if (!cfg.token) {
            body.innerHTML = `
                ${errHtml}
                <div class="tsync-box">
                    <strong>فقط یک بار روی گوشی و لپ‌تاپ انجام بده:</strong>
                    <ol class="tsync-steps">
                        <li>در گیت‌هاب برو به: <b>Settings ← Developer settings ← Personal access tokens ← Tokens (classic)</b></li>
                        <li>روی <b>Generate new token (classic)</b> بزن، فقط تیک گزینه <b>gist</b> را بزن و توکن را بساز.</li>
                        <li>همان توکن را یک بار اینجا روی لپ‌تاپ و یک بار روی گوشی وارد کن؛ از آن به بعد همه چیز خودکار سینک می‌شود.</li>
                    </ol>
                </div>
                <div>
                    <label class="tsync-label" for="tsync-token-in">توکن شخصی گیت‌هاب (فقط با دسترسی gist)</label>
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
                    <div class="tsync-stat"><span>بخش‌های ذخیره‌شده</span><strong>${localCount} کلید</strong></div>
                </div>
                <div class="tsync-box" style="font-size:12px;color:var(--sy-muted);">
                    هر تغییری در عادت‌ها، برنامه‌ریزی، یادداشت‌ها یا تنظیمات بدهی، حدود ۲ ثانیه بعد به‌صورت خودکار در فایل خصوصی (Private Gist) گیت‌هاب ذخیره می‌شود و روی دستگاه دیگرت هم خودکار بالا می‌آید.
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
            window.location.reload();
        } else if (act === 'connect') {
            const inp = document.getElementById('tsync-token-in');
            const token = (inp ? inp.value : '').trim();
            if (!token || token.length < 10) {
                setStatus('error', 'خطا', 'لطفاً توکن معتبر گیت‌هاب را وارد کن');
                return;
            }
            saveCfg({ token, gistId: '', username: '', autoSync: true });
            const ok = await syncNow('smart', true);
            if (!ok && (state.lastError.includes('401') || state.lastError.includes('403'))) {
                saveCfg({ token: '', gistId: '', username: '', autoSync: true });
                renderModalBody();
            }
        } else if (act === 'sync-smart') {
            await syncNow('smart', true);
        } else if (act === 'sync-push') {
            if (window.confirm('اطلاعات فعلی همین دستگاه جایگزین نسخه ابری شود؟')) await syncNow('push', false);
        } else if (act === 'sync-pull') {
            if (window.confirm('آخرین نسخه ابری جایگزین اطلاعات فعلی این دستگاه شود؟')) await syncNow('pull', true);
        } else if (act === 'disconnect') {
            if (window.confirm('اتصال این دستگاه قطع شود؟ (اطلاعاتت پاک نمی‌شود)')) {
                clearTimeout(state.pushTimer);
                saveCfg({ token: '', gistId: '', username: '', autoSync: true });
                rawRemove(META_KEY);
                state.needsReloadHint = false;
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
        syncNow: () => syncNow('smart', true),
        pushNow: () => syncNow('push', false),
        pullNow: () => syncNow('pull', true),
        forceCleanup
    };

    /* ==================== Boot ==================== */

    function boot() {
        try {
            injectStyles();
            forceCleanup();
            installStorageHook();
            ensureOverlay();
            ensurePill();

            const cfg = loadCfg();
            if (cfg.token) {
                setStatus('synced', 'همگام ✓');
                syncNow('smart', true);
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
            if (document.visibilityState === 'visible') {
                const cfg = loadCfg();
                if (cfg.token && cfg.autoSync) syncNow('smart', true);
            }
        });

        window.addEventListener('online', () => {
            const cfg = loadCfg();
            if (cfg.token && cfg.autoSync) syncNow('smart', false);
        });

        window.addEventListener('offline', () => {
            const cfg = loadCfg();
            if (cfg.token) setStatus('offline', 'آفلاین');
        });

        setInterval(() => {
            if (document.visibilityState === 'visible' && navigator.onLine && !state.syncing) {
                const cfg = loadCfg();
                if (cfg.token && cfg.autoSync) syncNow('smart', false);
            }
        }, AUTO_PULL_INTERVAL_MS);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
