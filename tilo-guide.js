/**
 * tilo-guide.js (v2)
 * ماژول مستقل راهنمای شروع سریع، تور ۳ مرحله‌ای، سوالات پرتکرار و ادغام در «بخش‌های بیشتر» برای وب‌اپ فارسی tilo
 * کلید ذخیره‌سازی اختصاصی: tilo_guide_v1 (بدون خواندن یا تغییر کلیدهای دیگر tilo)
 */
(function () {
    'use strict';

    if (window.__TILO_GUIDE_LOADED__) return;
    window.__TILO_GUIDE_LOADED__ = true;

    const STORAGE_KEY = 'tilo_guide_v1';
    const SCHEMA_VERSION = 1;
    const MORE_BTN_ID = 'tgd-more-item';

    const ICONS = {
        help: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.3a2.7 2.7 0 0 1 5.1 1c0 1.8-2.5 2.4-2.5 4"/><circle cx="12" cy="17.5" r="0.9" fill="currentColor" stroke="none"/></svg>',
        close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>',
        part: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 4.5-9 4.5-9-4.5L12 3z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 16.5L12 21l9-4.5"/></svg>',
        timer: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 2.5h5M12 2.5v3.5"/></svg>',
        map: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M8 2.5v4M16 2.5v4M3 9.5h18"/><path d="M8 14h3M13.5 14H16M8 17h8"/></svg>',
        reset: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
        chevDown: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
    };

    const TOUR_STEPS = [
        {
            id: 'part',
            icon: ICONS.part,
            tag: 'قدم ۱ از ۳',
            title: 'ثبت اولین پارت',
            desc: 'هر درس یا کاری که می‌خواهی امروز انجام دهی را به‌صورت یک «پارت» ثبت کن تا صف امروزت مشخص شود.',
            hint: 'از دکمه «+ پارت مطالعه جدید» در صفحه امروز یا تب «پارت‌ها» پایین استفاده کن.'
        },
        {
            id: 'timer',
            icon: ICONS.timer,
            tag: 'قدم ۲ از ۳',
            title: 'شروع تمرکز',
            desc: 'وقتی آماده خواندن شدی، تایمر را روشن کن تا زمان واقعی تمرکزت خودش در آمار و رکورد روزانه ثبت شود.',
            hint: 'دکمه «شروع تمرکز» بالا و میانبرهای ۲۵ یا ۵۰ دقیقه، همگی همین تایمر را اجرا می‌کنند.'
        },
        {
            id: 'map',
            icon: ICONS.map,
            tag: 'قدم ۳ از ۳',
            title: 'نقشه ابزارها و راهنما',
            desc: 'برای اینکه صفحه اصلی خلوت بماند، بقیه ابزارها این‌جا قرار دارند:',
            bullets: [
                { label: 'برنامه / تایم‌بلاک زندگی', text: 'چینش ساعتی روز و هفته (نوار پایین یا منوی بیشتر).' },
                { label: 'عادت‌ها و روزانه', text: 'داخل بخش «برنامه»، دکمه گوشه سمت راست پایین.' },
                { label: 'یادداشت سریع', text: 'آیکن سبز دفترچه در گوشه سمت چپ صفحه.' },
                { label: 'این راهنما (برای همیشه)', text: 'تب «بیشتر» ← «راهنمای Tilo و سوالات پرتکرار».' }
            ]
        }
    ];

    const CHEAT_SHEET = [
        { title: 'پارت', desc: 'واحد کار یا مطالعه که برای امروز ثبت می‌کنی.' },
        { title: 'تایمر', desc: 'زمان واقعی تمرکز و ثبت خودکار دقیقه مطالعه.' },
        { title: 'برنامه (تایم‌بلاک)', desc: 'چینش ساعتی روز و هفته.' },
        { title: 'عادت / روزانه / کارها', desc: 'تکرارهای روزانه و لیست فرعی، جدا از ساعت‌بندی.' }
    ];

    const FAQ_ITEMS = [
        {
            q: 'اطلاعات من کجا ذخیره می‌شود؟ نیاز به ثبت‌نام هست؟',
            a: 'ثبت‌نام لازم نیست؛ اطلاعات فقط روی مرورگر همین گوشی یا سیستم ذخیره می‌شود. اگر حافظه مرورگر را پاک کنی یا با دستگاه دیگری وارد شوی، داده‌های قبلی منتقل نمی‌شوند.'
        },
        {
            q: 'هر وقت خواستم دوباره راهنما را ببینم از کجا بازش کنم؟',
            a: 'همه کاربران (چه تازه‌وارد و چه قدیمی) می‌توانند از نوار پایین روی «بیشتر» بزنند و گزینه «راهنمای Tilo و سوالات پرتکرار» را باز کنند.'
        },
        {
            q: 'فرق «شروع تمرکز» با دکمه‌های ۲۵ و ۵۰ دقیقه چیست؟',
            a: 'هر دو یک تایمر را اجرا می‌کنند. دکمه‌های ۲۵ و ۵۰ دقیقه فقط میانبر سریع برای شروع با زمان آماده هستند.'
        },
        {
            q: 'عادت‌ها و کارهای روزانه کجا هستند؟',
            a: 'وارد بخش «برنامه» (تایم‌بلاک زندگی) شو؛ دکمه «عادت‌ها» گوشه سمت راست پایین همان بخش قرار دارد و داده‌اش از برنامه ساعتی جداست.'
        },
        {
            q: 'دکمه سبز شناور سمت چپ چیست؟',
            a: 'یادداشت سریع است. وسط مطالعه اگر نکته‌ای یادت آمد، بدون ترک صفحه همان‌جا بنویس.'
        },
        {
            q: 'برای اولین بار همه‌چیز صفر است؛ از کجا شروع کنم؟',
            a: 'فقط یک پارت کوتاه ثبت کن (مثلاً ۲۵ دقیقه مرور)، تایمرش را بزن و بعد از تمام شدن، آمار صفحه «امروز» خودکار به‌روز می‌شود.'
        }
    ];

    /* ==================== ذخیره‌سازی اختصاصی (فقط tilo_guide_v1) ==================== */

    function createDefaultStore() {
        return {
            version: SCHEMA_VERSION,
            seenOnboarding: false,
            seenTooltips: { notes: false, habits: false, martell: false, more: false },
            seenTooltipsAt: null,
            dismissedEmptyHint: false,
            updatedAt: Date.now()
        };
    }

    function normalizeStore(raw) {
        let parsed = raw;
        if (typeof raw === 'string') {
            try { parsed = JSON.parse(raw); } catch (_) { parsed = null; }
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return createDefaultStore();
        const tt = parsed.seenTooltips && typeof parsed.seenTooltips === 'object' ? parsed.seenTooltips : {};
        return {
            version: SCHEMA_VERSION,
            seenOnboarding: Boolean(parsed.seenOnboarding),
            seenTooltips: {
                notes: Boolean(tt.notes),
                habits: Boolean(tt.habits),
                martell: Boolean(tt.martell),
                more: Boolean(tt.more)
            },
            seenTooltipsAt: typeof parsed.seenTooltipsAt === 'string' ? parsed.seenTooltipsAt : null,
            dismissedEmptyHint: Boolean(parsed.dismissedEmptyHint),
            updatedAt: Number(parsed.updatedAt) || Date.now()
        };
    }

    function loadStore() {
        try { return normalizeStore(window.localStorage.getItem(STORAGE_KEY)); }
        catch (_) { return createDefaultStore(); }
    }

    function saveStore(next) {
        const clean = normalizeStore(next);
        clean.updatedAt = Date.now();
        state.store = clean;
        try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean)); } catch (_) {}
        return clean;
    }

    /* ==================== وضعیت و ابزارهای تشخیص امن DOM ==================== */

    const state = {
        store: loadStore(),
        mode: null, // 'tour' | 'help' | null
        helpTab: 'start',
        tourStep: 0,
        activeTooltipKey: null,
        tooltipDismissTimer: null,
        tooltipQueueTimer: null,
        closeTimer: null
    };

    const scrollLock = { lockedByUs: false, y: 0, mainTop: 0, prev: null };

    function toFaDigits(v) {
        return String(v ?? '').replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
    }

    function toEnDigits(v) {
        return String(v ?? '')
            .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
            .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    }

    function normFa(str) {
        return String(str ?? '')
            .replace(/[\u200c\u200d\u200e\u200f\u0640]/g, '')
            .replace(/ي/g, 'ی')
            .replace(/ك/g, 'ک')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function isElVisible(el) {
        if (!el || !el.isConnected) return false;
        const st = window.getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
    }

    function isCalendarOpen() {
        return document.body.classList.contains('tltb-planner-open') ||
            Boolean(document.querySelector('#tltb-overlay.open'));
    }

    function isHabitsOpen() {
        return document.body.classList.contains('thb-open') ||
            Boolean(document.querySelector('#thb-overlay.is-visible, #thb-overlay.is-mounted'));
    }

    function isNotesOpen() {
        const n = document.getElementById('tn2-root');
        return Boolean(n && (n.classList.contains('tn2-on') || n.classList.contains('tn2-open') || n.classList.contains('open')));
    }

    function findMoreMenuContext() {
        try {
            const knownKeywords = ['دفترچه مشکلات', 'درصدگیر', 'تنظیمات و پشتیبان', 'تنظیمات', 'پشتیبان', 'تایم بلاک', 'تایمبلاک', 'نمای ساعتی'];

            // ۱) مسیر دقیق و بومی tilo: .tilo-more-sheet
            let sheet = document.querySelector('.tilo-more-sheet');
            if (sheet && (!isElVisible(sheet) || sheet.closest('#tgd-overlay'))) sheet = null;

            // ۲) مسیر پشتیبان بر اساس عنوان «بخش‌های بیشتر»
            if (!sheet) {
                const headings = document.querySelectorAll('h1, h2, h3, h4, strong, p, div, span');
                for (const h of headings) {
                    if (h.closest('#tgd-overlay, #tgd-tooltip, #tgd-empty-hint')) continue;
                    if (h.children.length > 1) continue;
                    const t = normFa(h.textContent);
                    if (t !== 'بخشهای بیشتر' && t !== 'بخش های بیشتر') continue;
                    if (!isElVisible(h)) continue;

                    let cur = h.parentElement;
                    for (let depth = 0; depth < 6 && cur && cur !== document.body; depth++) {
                        const btns = Array.from(cur.querySelectorAll('button, a, [role="button"]')).filter(b => {
                            if (b.id === MORE_BTN_ID || !isElVisible(b)) return false;
                            const bt = normFa(b.textContent);
                            return knownKeywords.some(kw => bt.includes(normFa(kw)));
                        });
                        if (btns.length >= 2) {
                            sheet = cur;
                            break;
                        }
                        cur = cur.parentElement;
                    }
                    if (sheet) break;
                }
            }

            if (!sheet) return null;

            // پیدا کردن دکمه‌های منو داخل شیت
            let menuBtns = Array.from(sheet.querySelectorAll('.tilo-more-item')).filter(b => b.id !== MORE_BTN_ID && isElVisible(b));
            if (!menuBtns.length) {
                menuBtns = Array.from(sheet.querySelectorAll('button, a, [role="button"]')).filter(b => {
                    if (b.id === MORE_BTN_ID || !isElVisible(b)) return false;
                    const bt = normFa(b.textContent);
                    return knownKeywords.some(kw => bt.includes(normFa(kw)));
                });
            }
            if (!menuBtns.length) return null;

            const sampleBtn = menuBtns[menuBtns.length - 1];
            let listContainer = sampleBtn.parentElement;
            let insertWrapper = false;
            let wrapperClass = '';

            // اگر هر دکمه داخل یک wrapper تک‌فرزند قرار دارد
            if (listContainer && menuBtns.length >= 2 && !listContainer.contains(menuBtns[0])) {
                const parent = listContainer.parentElement;
                if (parent && parent.contains(menuBtns[0])) {
                    insertWrapper = true;
                    wrapperClass = listContainer.className || '';
                    listContainer = parent;
                }
            }

            // دکمه بستن (×) در هدر شیت
            let closeBtn = null;
            const nonItemBtns = Array.from(sheet.querySelectorAll('button')).filter(b => {
                if (b.id === MORE_BTN_ID || b.classList.contains('tilo-more-item') || menuBtns.includes(b)) return false;
                return isElVisible(b);
            });
            for (const b of nonItemBtns) {
                const bt = (b.textContent || '').trim();
                const al = normFa(b.getAttribute('aria-label') || '');
                if (bt === '×' || bt === '✕' || bt === 'x' || al.includes('بستن') || al.includes('close')) {
                    closeBtn = b;
                    break;
                }
            }
            if (!closeBtn && nonItemBtns.length) {
                closeBtn = nonItemBtns[0];
            }

            const backdrop = sheet.closest('.tilo-more-backdrop') || (sheet.parentElement !== document.body ? sheet.parentElement : null);
            return { sheet, listContainer, sampleBtn, insertWrapper, wrapperClass, closeBtn, backdrop };
        } catch (_) {
            return null;
        }
    }

    function isMoreMenuOpen() {
        return Boolean(findMoreMenuContext());
    }

    function isOtherOverlayOpen() {
        return isCalendarOpen() || isHabitsOpen() || isNotesOpen() || isMoreMenuOpen();
    }

    function lockBodyScroll() {
        if (scrollLock.lockedByUs || document.body.style.position === 'fixed') return;
        scrollLock.lockedByUs = true;
        scrollLock.y = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
        const mainEl = document.querySelector('main');
        scrollLock.mainTop = mainEl ? mainEl.scrollTop : 0;
        const bs = document.body.style;
        scrollLock.prev = { position: bs.position, top: bs.top, left: bs.left, right: bs.right, width: bs.width, overflow: bs.overflow };
        bs.position = 'fixed'; bs.top = `-${scrollLock.y}px`; bs.left = '0'; bs.right = '0'; bs.width = '100%'; bs.overflow = 'hidden';
    }

    function unlockBodyScroll() {
        if (!scrollLock.lockedByUs) return;
        scrollLock.lockedByUs = false;
        const bs = document.body.style;
        const p = scrollLock.prev || {};
        bs.position = p.position || ''; bs.top = p.top || ''; bs.left = p.left || ''; bs.right = p.right || ''; bs.width = p.width || ''; bs.overflow = p.overflow || '';
        const y = scrollLock.y;
        try { window.scrollTo({ top: y, left: 0, behavior: 'instant' }); } catch (_) { window.scrollTo(0, y); }
        const mainEl = document.querySelector('main');
        if (mainEl) mainEl.scrollTop = scrollLock.mainTop;
    }

    function closeMoreMenu(ctx) {
        try {
            if (ctx && ctx.closeBtn && isElVisible(ctx.closeBtn)) {
                ctx.closeBtn.click();
                return true;
            }
            if (ctx && ctx.backdrop && isElVisible(ctx.backdrop)) {
                ctx.backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
                return true;
            }
        } catch (_) {}
        return false;
    }

    function softClickByText(selectors, keywords) {
        try {
            const list = document.querySelectorAll(selectors);
            for (const el of list) {
                if (el.closest('#tgd-overlay, #tgd-empty-hint, .tilo-more-sheet')) continue;
                const txt = normFa(el.textContent);
                if (txt && keywords.some(kw => txt.includes(normFa(kw))) && isElVisible(el)) {
                    el.click();
                    return true;
                }
            }
        } catch (_) {}
        return false;
    }

    function findMoreNavButton() {
        try {
            const btns = document.querySelectorAll('nav.soft-card button, nav button');
            for (const b of btns) {
                if (b.closest('#tgd-overlay')) continue;
                if (normFa(b.textContent).includes('بیشتر') && isElVisible(b)) return b;
            }
        } catch (_) {}
        return null;
    }

    function navigateSoft(target) {
        close();
        setTimeout(() => {
            if (target === 'new-part') {
                if (!softClickByText('main button, button', ['پارت مطالعه جدید'])) {
                    softClickByText('nav.soft-card button, nav button', ['پارت‌ها', 'پارت ها']);
                }
            } else if (target === 'parts') {
                softClickByText('nav.soft-card button, nav button', ['پارت‌ها', 'پارت ها']);
            } else if (target === 'timer') {
                if (!softClickByText('nav.soft-card button, nav button', ['تایمر'])) {
                    softClickByText('header button, main button, button', ['شروع تمرکز']);
                }
            } else if (target === 'schedule') {
                if (!softClickByText('nav.soft-card button, nav button', ['برنامه'])) {
                    if (window.tiloMartellPlanner && typeof window.tiloMartellPlanner.open === 'function') {
                        window.tiloMartellPlanner.open();
                    }
                }
            } else if (target === 'habits') {
                if (window.tiloHabits && typeof window.tiloHabits.open === 'function') {
                    window.tiloHabits.open('dailies');
                }
            }
        }, 180);
    }

    /* ==================== استایل‌های CSS (هماهنگ با تم روز/شب tilo و منوی بیشتر) ==================== */

    function injectStyles() {
        if (document.getElementById('tgd-css')) return;
        const style = document.createElement('style');
        style.id = 'tgd-css';
        style.textContent = `
            /* جلوگیری از باقی‌ماندن دکمه شناور قدیمی روی صفحه اصلی */
            #tgd-fab { display: none !important; pointer-events: none !important; }

            /* آیتم تزریق‌شده داخل «بخش‌های بیشتر» (کاملاً هم‌شکل با .tilo-more-item) */
            #${MORE_BTN_ID}:not(.tilo-more-item) {
                width: 100%;
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 11px 12px;
                border-radius: var(--t-control-radius, 11px);
                background: var(--t-inset, #15201b);
                border: 1px solid var(--t-border, #304137);
                color: var(--t-text, #e9efeb);
                font-family: inherit;
                font-size: 13px;
                font-weight: 700;
                cursor: pointer;
                text-align: right;
            }
            #${MORE_BTN_ID} {
                transition: transform 120ms cubic-bezier(0.2,0,0,1), border-color 140ms ease, background-color 140ms ease;
            }
            #${MORE_BTN_ID}:active { transform: scale(0.985); }
            #${MORE_BTN_ID} svg { flex-shrink: 0; }
            #${MORE_BTN_ID} span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

            /* مخفی‌سازی نوار خالی در هنگام باز بودن پنل‌های دیگر */
            #tgd-empty-hint.is-hidden-other,
            body.tltb-planner-open #tgd-empty-hint,
            body.thb-open #tgd-empty-hint,
            body.tgd-open #tgd-empty-hint,
            body:has(#tn2-root.tn2-on) #tgd-empty-hint,
            body:has(.tilo-more-sheet) #tgd-empty-hint {
                display: none !important; pointer-events: none !important;
            }

            html body > #tgd-empty-hint {
                position: fixed !important; left: 50%; transform: translateX(-50%);
                bottom: calc(var(--t-nav-height, 4.75rem) + 14px + env(safe-area-inset-bottom, 0px));
                z-index: 99976 !important; width: min(92vw, 430px); padding: 9px 11px; border-radius: 12px;
                background: var(--t-card, #1b2520); border: 1px solid var(--t-border, #304137);
                box-shadow: 0 6px 18px rgba(0,0,0,.24); color: var(--t-text, #e9efeb);
                font-family: Vazirmatn, Tahoma, system-ui, sans-serif; direction: rtl;
                display: none !important; align-items: center; justify-content: space-between; gap: 8px;
            }
            html body > #tgd-empty-hint.is-show { display: flex !important; }
            .tgd-eh-txt { font-size: 11.5px; line-height: 1.5; color: var(--t-muted, #9eb0a5); min-width: 0; }
            .tgd-eh-txt strong { color: var(--t-text, #e9efeb); font-weight: 800; }
            .tgd-eh-acts { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }
            .tgd-eh-btn { border: none; background: var(--t-accent-soft, #24382d); color: var(--t-accent, #a1cfb6); border-radius: 8px; padding: 5px 9px; font-family: inherit; font-size: 11px; font-weight: 800; cursor: pointer; white-space: nowrap; }
            .tgd-eh-close { width: 26px; height: 26px; border: none; border-radius: 7px; background: transparent; color: var(--t-muted, #9eb0a5); font-size: 16px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }

            html body > #tgd-tooltip {
                --g-tip-bg: var(--t-accent-solid, #35634e); --g-tip-fg: var(--t-on-accent, #ffffff);
                position: fixed !important; z-index: 2147483020 !important; max-width: 235px;
                padding: 7px 11px; border-radius: 10px; background: var(--g-tip-bg); color: var(--g-tip-fg);
                font-family: Vazirmatn, Tahoma, system-ui, sans-serif; font-size: 11.5px; font-weight: 700;
                line-height: 1.45; direction: rtl; box-shadow: 0 6px 20px rgba(0,0,0,.28);
                display: inline-flex !important; align-items: center; gap: 7px; cursor: pointer;
                opacity: 0; transform: translateY(6px); pointer-events: none;
                transition: opacity 180ms ease, transform 200ms cubic-bezier(0.2,0,0,1);
            }
            html body > #tgd-tooltip.is-show { opacity: 1; transform: translateY(0); pointer-events: auto; }
            #tgd-tooltip .tgd-tip-arrow { position: absolute; width: 9px; height: 9px; background: var(--g-tip-bg); transform: rotate(45deg); bottom: -4px; }
            #tgd-tooltip.is-left .tgd-tip-arrow { left: 18px; }
            #tgd-tooltip.is-right .tgd-tip-arrow { right: 18px; }
            #tgd-tooltip .tgd-tip-x { opacity: .82; font-size: 14px; line-height: 1; flex-shrink: 0; }

            html body > #tgd-overlay {
                --g-card: var(--t-card, #1b2520); --g-inset: var(--t-inset, #15201b);
                --g-text: var(--t-text, #e9efeb); --g-muted: var(--t-muted, #9eb0a5);
                --g-accent: var(--t-accent, #a1cfb6); --g-solid: var(--t-accent-solid, #35634e);
                --g-solid-hover: var(--t-accent-hover, #2c5442); --g-on-accent: var(--t-on-accent, #ffffff);
                --g-soft: var(--t-accent-soft, #24382d); --g-border: var(--t-border, #304137);
                --g-scrim: var(--t-overlay, rgba(6,12,9,.72)); --g-ease: cubic-bezier(0.2,0,0,1);
                position: fixed !important; inset: 0 !important; z-index: 2147483090 !important;
                background: var(--g-scrim); display: none !important; align-items: flex-end; justify-content: center;
                direction: rtl; font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;
                opacity: 0; transition: opacity 190ms ease;
            }
            @media (min-width: 600px) { html body > #tgd-overlay { align-items: center; padding: 20px; } }
            html body > #tgd-overlay.is-mounted { display: flex !important; }
            html body > #tgd-overlay.is-visible { opacity: 1; }
            body.tilo-theme-day #tgd-overlay {
                --g-card: var(--t-card, #fffefb); --g-inset: var(--t-inset, #eceee8);
                --g-text: var(--t-text, #223027); --g-muted: var(--t-muted, #5a6c60);
                --g-accent: var(--t-accent, #35634e); --g-solid: var(--t-accent-solid, #35634e);
                --g-solid-hover: var(--t-accent-hover, #2b5240); --g-on-accent: var(--t-on-accent, #ffffff);
                --g-soft: var(--t-accent-soft, #e2ede5); --g-border: var(--t-border, #d4ddd5);
                --g-scrim: var(--t-overlay, rgba(16,26,20,.45));
            }
            #tgd-overlay *, #tgd-overlay *::before, #tgd-overlay *::after { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
            #tgd-overlay button { font-family: inherit; }

            .tgd-dialog {
                width: 100%; max-width: 460px; max-height: 90dvh; background: var(--g-card); color: var(--g-text);
                border: 1px solid var(--g-border); border-radius: 20px 20px 0 0; display: flex; flex-direction: column;
                overflow: hidden; transform: translateY(18px) scale(0.985); transition: transform 240ms var(--g-ease);
                box-shadow: 0 12px 32px rgba(0,0,0,.34);
            }
            @media (min-width: 600px) { .tgd-dialog { border-radius: 18px; } }
            #tgd-overlay.is-visible .tgd-dialog { transform: translateY(0) scale(1); }

            .tgd-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 13px 16px 10px; border-bottom: 1px solid var(--g-border); flex-shrink: 0; }
            .tgd-head-title { margin: 0; font-size: 15px; font-weight: 800; color: var(--g-text); }
            .tgd-head-sub { margin: 2px 0 0; font-size: 11px; color: var(--g-muted); }
            .tgd-icon-btn { width: 34px; height: 34px; border-radius: 9px; border: 1px solid var(--g-border); background: var(--g-inset); color: var(--g-text); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }
            .tgd-icon-btn:active { transform: scale(0.95); }

            .tgd-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 16px; display: flex; flex-direction: column; gap: 13px; }
            .tgd-step-badge { display: inline-flex; align-self: flex-start; padding: 4px 10px; border-radius: 999px; background: var(--g-soft); color: var(--g-accent); font-size: 11.5px; font-weight: 800; }
            .tgd-hero-row { display: flex; align-items: center; gap: 12px; }
            .tgd-hero-ic { width: 46px; height: 46px; border-radius: 13px; background: var(--g-soft); color: var(--g-accent); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
            .tgd-step-title { margin: 0; font-size: 17px; font-weight: 800; color: var(--g-text); }
            .tgd-step-desc { margin: 0; font-size: 13.5px; line-height: 1.7; color: var(--g-text); }
            .tgd-step-hint { padding: 10px 12px; border-radius: 11px; background: var(--g-inset); border: 1px solid var(--g-border); font-size: 12px; line-height: 1.65; color: var(--g-muted); }
            .tgd-map-list { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
            .tgd-map-item { padding: 9px 12px; border-radius: 11px; background: var(--g-inset); border: 1px solid var(--g-border); font-size: 12.5px; line-height: 1.6; color: var(--g-muted); }
            .tgd-map-item strong { color: var(--g-text); font-weight: 800; }
            .tgd-dots { display: flex; align-items: center; justify-content: center; gap: 6px; padding-top: 2px; }
            .tgd-dot { width: 7px; height: 7px; border-radius: 99px; background: var(--g-border); transition: width 180ms var(--g-ease), background-color 180ms ease; }
            .tgd-dot.active { width: 22px; background: var(--g-solid); }

            .tgd-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border-radius: 11px; background: var(--g-inset); border: 1px solid var(--g-border); margin: 10px 16px 0; flex-shrink: 0; }
            .tgd-tab { min-height: 36px; border: none; border-radius: 8px; background: transparent; color: var(--g-muted); font-size: 12px; font-weight: 800; cursor: pointer; transition: background-color 150ms ease, color 150ms ease; }
            .tgd-tab.active { background: var(--g-solid); color: var(--g-on-accent); }

            .tgd-mini-step { display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px; border-radius: 12px; background: var(--g-inset); border: 1px solid var(--g-border); }
            .tgd-num { width: 24px; height: 24px; border-radius: 8px; background: var(--g-soft); color: var(--g-accent); font-size: 12px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 1px; }
            .tgd-mini-step strong { display: block; font-size: 13px; color: var(--g-text); margin-bottom: 2px; }
            .tgd-mini-step span { font-size: 12px; color: var(--g-muted); line-height: 1.55; }

            .tgd-cheat-box { display: flex; flex-direction: column; gap: 7px; padding: 11px 12px; border-radius: 12px; background: var(--g-soft); border: 1px solid var(--g-border); }
            .tgd-cheat-row { font-size: 12.2px; line-height: 1.6; color: var(--g-text); }
            .tgd-cheat-row strong { color: var(--g-accent); font-weight: 800; }

            .tgd-quick-links { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
            .tgd-quick-links.cols4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .tgd-ql-btn { min-height: 36px; border-radius: 9px; border: 1px solid var(--g-border); background: var(--g-inset); color: var(--g-text); font-size: 11.5px; font-weight: 700; cursor: pointer; padding: 4px 6px; }
            .tgd-ql-btn:active { transform: scale(0.96); }

            .tgd-faq-item { border: 1px solid var(--g-border); border-radius: 11px; background: var(--g-inset); overflow: hidden; }
            .tgd-faq-q { width: 100%; border: none; background: transparent; color: var(--g-text); padding: 10px 12px; text-align: right; font-size: 12.5px; font-weight: 800; line-height: 1.5; display: flex; align-items: center; justify-content: space-between; gap: 8px; cursor: pointer; }
            .tgd-faq-q svg { flex-shrink: 0; color: var(--g-muted); transition: transform 180ms var(--g-ease); }
            .tgd-faq-item.open .tgd-faq-q svg { transform: rotate(180deg); color: var(--g-accent); }
            .tgd-faq-a { display: none; padding: 0 12px 11px; font-size: 12px; line-height: 1.7; color: var(--g-muted); }
            .tgd-faq-item.open .tgd-faq-a { display: block; }

            .tgd-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 11px 16px calc(12px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--g-border); background: var(--g-card); flex-shrink: 0; }
            .tgd-btn { min-height: 42px; padding: 0 15px; border-radius: 11px; border: 1px solid var(--g-border); background: var(--g-inset); color: var(--g-text); font-size: 13px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; touch-action: manipulation; }
            .tgd-btn:active { transform: scale(0.97); }
            .tgd-btn.primary { flex: 1; background: var(--g-solid); border-color: var(--g-solid); color: var(--g-on-accent); }
            .tgd-btn.primary:hover { background: var(--g-solid-hover); }
            .tgd-btn.ghost { background: transparent; border-color: transparent; color: var(--g-muted); padding: 0 10px; }

            @media (prefers-reduced-motion: reduce) {
                #tgd-overlay, #tgd-overlay *, #tgd-tooltip, #tgd-empty-hint, #${MORE_BTN_ID} { animation: none !important; transition-duration: 0.01ms !important; }
            }
            @media print { #tgd-overlay, #tgd-tooltip, #tgd-empty-hint, #${MORE_BTN_ID} { display: none !important; } }
        `;
        document.head.appendChild(style);
    }

    /* ==================== تزریق دکمه راهنما داخل «بخش‌های بیشتر» ==================== */

    function injectIntoMoreMenu() {
        const ctx = findMoreMenuContext();
        if (!ctx || !ctx.listContainer || !ctx.sampleBtn) return false;

        // اگر کاربر خودش «بخش‌های بیشتر» را باز کرد، تولتیپ یک‌باره روی تب «بیشتر» را ببند و ثبت کن
        if (state.activeTooltipKey === 'more') hideTooltip(true);
        else if (!state.store.seenTooltips.more) markTooltipSeen('more');

        const existing = document.getElementById(MORE_BTN_ID);
        if (existing && ctx.listContainer.contains(existing)) return true;
        if (existing) existing.remove();

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = MORE_BTN_ID;
        btn.setAttribute('data-tgd-more', '1');
        // کپی کلاس‌های بومی آیتم‌های «بخش‌های بیشتر» (بدون حالت is-active)
        const cleanCls = (ctx.sampleBtn.className || '')
            .split(/\s+/)
            .filter(c => c && c !== 'is-active' && c !== 'active')
            .join(' ');
        if (cleanCls) btn.className = cleanCls;
        btn.innerHTML = `${ICONS.help}<span>راهنمای Tilo و سوالات پرتکرار</span>`;

        // اگر دکمه نمونه استایل غیرمعمول یا آیکن با ابعاد خاص دارد، به‌صورت امن هماهنگ شود
        const sampleSvg = ctx.sampleBtn.querySelector('svg');
        const ourSvg = btn.querySelector('svg');
        if (sampleSvg && ourSvg) {
            const sr = sampleSvg.getBoundingClientRect();
            if (sr.width >= 14 && sr.width <= 26) {
                ourSvg.setAttribute('width', String(Math.round(sr.width)));
                ourSvg.setAttribute('height', String(Math.round(sr.height)));
            }
        }

        btn.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            const liveCtx = findMoreMenuContext();
            const closedHost = closeMoreMenu(liveCtx);
            if (closedHost) {
                setTimeout(() => open('start'), 45);
            } else {
                open('start');
            }
        });

        if (ctx.insertWrapper) {
            const wrap = document.createElement('div');
            if (ctx.wrapperClass) wrap.className = ctx.wrapperClass;
            wrap.appendChild(btn);
            ctx.listContainer.appendChild(wrap);
        } else {
            ctx.listContainer.appendChild(btn);
        }
        return true;
    }

    /* ==================== رندر Onboarding و پنل راهنما ==================== */

    function ensureOverlay() {
        let ov = document.getElementById('tgd-overlay');
        if (ov) return ov;
        ov = document.createElement('section');
        ov.id = 'tgd-overlay';
        ov.setAttribute('aria-label', 'راهنمای سریع tilo');
        ov.addEventListener('click', handleOverlayClick);
        document.body.appendChild(ov);
        return ov;
    }

    function renderTourView(ov) {
        const idx = Math.max(0, Math.min(TOUR_STEPS.length - 1, state.tourStep));
        const step = TOUR_STEPS[idx];
        const isLast = idx === TOUR_STEPS.length - 1;
        const extraHtml = step.bullets
            ? `<ul class="tgd-map-list">${step.bullets.map(b => `<li class="tgd-map-item"><strong>${b.label}:</strong> ${b.text}</li>`).join('')}</ul>`
            : `<div class="tgd-step-hint">${step.hint}</div>`;

        ov.innerHTML = `<div class="tgd-dialog" role="dialog" aria-modal="true" aria-label="شروع سریع در tilo">
            <div class="tgd-head">
                <div><h2 class="tgd-head-title">شروع سریع با Tilo</h2><p class="tgd-head-sub">راهنمای کوتاه ۳۰ ثانیه‌ای</p></div>
                <button type="button" class="tgd-icon-btn" data-tgd="skip-tour" aria-label="بستن راهنما">${ICONS.close}</button>
            </div>
            <div class="tgd-body">
                <span class="tgd-step-badge">${step.tag}</span>
                <div class="tgd-hero-row"><span class="tgd-hero-ic">${step.icon}</span><h3 class="tgd-step-title">${step.title}</h3></div>
                <p class="tgd-step-desc">${step.desc}</p>
                ${extraHtml}
                <div class="tgd-dots" aria-hidden="true">${TOUR_STEPS.map((_, i) => `<span class="tgd-dot ${i === idx ? 'active' : ''}"></span>`).join('')}</div>
            </div>
            <div class="tgd-foot">
                ${idx > 0
                    ? `<button type="button" class="tgd-btn ghost" data-tgd="tour-prev">قبلی</button>`
                    : `<button type="button" class="tgd-btn ghost" data-tgd="skip-tour">رد کردن</button>`}
                ${isLast
                    ? `<button type="button" class="tgd-btn" data-tgd="tour-go-part">ساخت پارت</button>
                       <button type="button" class="tgd-btn primary" data-tgd="finish-tour">متوجه شدم</button>`
                    : `<button type="button" class="tgd-btn primary" data-tgd="tour-next">بعدی</button>`}
            </div>
        </div>`;
    }

    function renderHelpView(ov) {
        const isStart = state.helpTab === 'start';
        const hasHabits = Boolean(window.tiloHabits && typeof window.tiloHabits.open === 'function');
        const bodyHtml = isStart
            ? `${TOUR_STEPS.map((s, i) => `<div class="tgd-mini-step"><span class="tgd-num">${toFaDigits(i + 1)}</span><div><strong>${s.title}</strong><span>${s.bullets ? 'برنامه ساعتی در «برنامه» · عادت‌ها گوشه راست داخل برنامه · یادداشت سریع آیکن سبز سمت چپ · این راهنما داخل «بخش‌های بیشتر».' : s.desc}</span></div></div>`).join('')}
               <div class="tgd-cheat-box" aria-label="تفاوت بخش‌ها">${CHEAT_SHEET.map(c => `<div class="tgd-cheat-row"><strong>${c.title}</strong> = ${c.desc}</div>`).join('')}</div>
               <div class="tgd-quick-links ${hasHabits ? 'cols4' : ''}">
                   <button type="button" class="tgd-ql-btn" data-tgd="nav-parts">رفتن به پارت‌ها</button>
                   <button type="button" class="tgd-ql-btn" data-tgd="nav-timer">باز کردن تایمر</button>
                   <button type="button" class="tgd-ql-btn" data-tgd="nav-schedule">رفتن به برنامه</button>
                   ${hasHabits ? `<button type="button" class="tgd-ql-btn" data-tgd="nav-habits">رفتن به عادت‌ها</button>` : ''}
               </div>`
            : `<div class="tgd-cheat-box" aria-label="تفاوت بخش‌ها">${CHEAT_SHEET.map(c => `<div class="tgd-cheat-row"><strong>${c.title}</strong> = ${c.desc}</div>`).join('')}</div>
               <div style="display:flex;flex-direction:column;gap:8px;">${FAQ_ITEMS.map((item, idx) => `<div class="tgd-faq-item ${idx === 0 ? 'open' : ''}"><button type="button" class="tgd-faq-q" data-tgd="toggle-faq"><span>${item.q}</span>${ICONS.chevDown}</button><div class="tgd-faq-a">${item.a}</div></div>`).join('')}</div>`;

        ov.innerHTML = `<div class="tgd-dialog" role="dialog" aria-modal="true" aria-label="راهنما و سوالات پرتکرار tilo">
            <div class="tgd-head">
                <div><h2 class="tgd-head-title">راهنمای Tilo</h2><p class="tgd-head-sub">شروع سریع و تفاوت ابزارها</p></div>
                <button type="button" class="tgd-icon-btn" data-tgd="close-help" aria-label="بستن">${ICONS.close}</button>
            </div>
            <div class="tgd-tabs" role="tablist">
                <button type="button" role="tab" class="tgd-tab ${isStart ? 'active' : ''}" data-tgd="help-tab" data-val="start" aria-selected="${isStart}">شروع در ۳۰ ثانیه</button>
                <button type="button" role="tab" class="tgd-tab ${!isStart ? 'active' : ''}" data-tgd="help-tab" data-val="faq" aria-selected="${!isStart}">سوالات پرتکرار</button>
            </div>
            <div class="tgd-body">${bodyHtml}</div>
            <div class="tgd-foot">
                <button type="button" class="tgd-btn" data-tgd="restart-tour">${ICONS.reset}<span>نمایش تور</span></button>
                <button type="button" class="tgd-btn primary" data-tgd="close-help">بستن</button>
            </div>
        </div>`;
    }

    function markOnboardingDone() {
        saveStore(Object.assign({}, state.store, { seenOnboarding: true }));
    }

    function handleOverlayClick(e) {
        if (e.target.id === 'tgd-overlay') {
            if (state.mode === 'tour') markOnboardingDone();
            close();
            return;
        }
        const btn = e.target.closest('[data-tgd]');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();

        const act = btn.getAttribute('data-tgd');
        if (act === 'skip-tour' || act === 'finish-tour') {
            markOnboardingDone();
            close();
            queueContextualTooltip(500);
        } else if (act === 'tour-next') {
            state.tourStep = Math.min(TOUR_STEPS.length - 1, state.tourStep + 1);
            renderTourView(ensureOverlay());
        } else if (act === 'tour-prev') {
            state.tourStep = Math.max(0, state.tourStep - 1);
            renderTourView(ensureOverlay());
        } else if (act === 'tour-go-part') {
            markOnboardingDone();
            navigateSoft('new-part');
        } else if (act === 'close-help') {
            close();
        } else if (act === 'help-tab') {
            state.helpTab = btn.getAttribute('data-val') === 'faq' ? 'faq' : 'start';
            renderHelpView(ensureOverlay());
        } else if (act === 'restart-tour') {
            startTour();
        } else if (act === 'toggle-faq') {
            const box = btn.closest('.tgd-faq-item');
            if (box) box.classList.toggle('open');
        } else if (act === 'nav-parts') navigateSoft('parts');
        else if (act === 'nav-timer') navigateSoft('timer');
        else if (act === 'nav-schedule') navigateSoft('schedule');
        else if (act === 'nav-habits') navigateSoft('habits');
    }

    function showOverlay(mode) {
        injectStyles();
        clearTimeout(state.closeTimer);
        hideTooltip(false);
        const ov = ensureOverlay();
        state.mode = mode;
        if (mode === 'tour') renderTourView(ov);
        else renderHelpView(ov);
        lockBodyScroll();
        try { document.body.classList.add('tgd-open'); } catch (_) {}
        ov.classList.add('is-mounted');
        requestAnimationFrame(() => ov.classList.add('is-visible'));
    }

    function open(initialTab) {
        if (initialTab === 'faq' || initialTab === 'start') state.helpTab = initialTab;
        showOverlay('help');
    }

    function startTour() {
        state.tourStep = 0;
        showOverlay('tour');
    }

    function close() {
        if (!state.mode) return;
        state.mode = null;
        const ov = document.getElementById('tgd-overlay');
        if (ov) {
            ov.classList.remove('is-visible');
            clearTimeout(state.closeTimer);
            state.closeTimer = setTimeout(() => { if (!state.mode) ov.classList.remove('is-mounted'); }, 220);
        }
        try { document.body.classList.remove('tgd-open'); } catch (_) {}
        unlockBodyScroll();
        syncEmptyHintVisibility();
    }

    function reset() {
        saveStore(createDefaultStore());
        hideTooltip(false);
        updateEmptyHint();
        startTour();
    }

    /* ==================== Tooltip یک‌باره برای آیکن‌های مبهم ==================== */

    function markTooltipSeen(key) {
        if (!key || !state.store.seenTooltips || state.store.seenTooltips[key]) return;
        saveStore(Object.assign({}, state.store, {
            seenTooltips: Object.assign({}, state.store.seenTooltips, { [key]: true }),
            seenTooltipsAt: new Date().toISOString()
        }));
    }

    function hideTooltip(markSeen = true) {
        clearTimeout(state.tooltipDismissTimer);
        if (markSeen && state.activeTooltipKey) markTooltipSeen(state.activeTooltipKey);
        state.activeTooltipKey = null;
        const tip = document.getElementById('tgd-tooltip');
        if (tip) {
            tip.classList.remove('is-show');
            setTimeout(() => { if (!state.activeTooltipKey && tip.parentNode) tip.remove(); }, 200);
        }
    }

    function showTooltipFor(el, key, text) {
        if (!el || !isElVisible(el) || state.store.seenTooltips[key]) return false;
        if (state.activeTooltipKey === key) return true;
        injectStyles();
        hideTooltip(false);

        const rect = el.getBoundingClientRect();
        const winW = window.innerWidth || 390;
        const isLeft = (rect.left + rect.width / 2) < winW / 2;

        const tip = document.createElement('aside');
        tip.id = 'tgd-tooltip';
        tip.className = isLeft ? 'is-left' : 'is-right';
        tip.setAttribute('role', 'status');
        tip.innerHTML = `<span>${text}</span><span class="tgd-tip-x">×</span><span class="tgd-tip-arrow"></span>`;
        tip.style.bottom = `${Math.max(12, Math.round((window.innerHeight || 700) - rect.top) + 10)}px`;
        if (isLeft) { tip.style.left = `${Math.max(10, Math.round(rect.left))}px`; tip.style.right = 'auto'; }
        else { tip.style.right = `${Math.max(10, Math.round(winW - rect.right))}px`; tip.style.left = 'auto'; }

        tip.addEventListener('click', e => { e.stopPropagation(); hideTooltip(true); });
        el.addEventListener('click', () => { if (state.activeTooltipKey === key) hideTooltip(true); }, { once: true });

        document.body.appendChild(tip);
        state.activeTooltipKey = key;
        requestAnimationFrame(() => tip.classList.add('is-show'));
        state.tooltipDismissTimer = setTimeout(() => hideTooltip(true), 8500);
        return true;
    }

    function maybeShowContextualTooltip() {
        if (state.mode) return;
        if (isCalendarOpen() && !isHabitsOpen()) {
            const habFab = document.getElementById('thb-cal-fab');
            if (habFab && !state.store.seenTooltips.habits && isElVisible(habFab)) {
                showTooltipFor(habFab, 'habits', 'عادت‌ها، روزانه و کارها اینجاست');
            }
            return;
        }
        if (!state.store.seenOnboarding || isOtherOverlayOpen()) return;

        const notesBtn = document.getElementById('tn2-fab') || document.querySelector('.tn2-fab');
        if (notesBtn && !state.store.seenTooltips.notes && isElVisible(notesBtn)) {
            showTooltipFor(notesBtn, 'notes', 'یادداشت سریع');
            return;
        }
        const moreNavBtn = findMoreNavButton();
        if (moreNavBtn && !state.store.seenTooltips.more && isElVisible(moreNavBtn)) {
            showTooltipFor(moreNavBtn, 'more', 'راهنما و سوالات پرتکرار اینجاست');
            return;
        }
        const martellBtn = document.getElementById('tilo-martell-launcher') || document.getElementById('tltb-floating-launcher');
        if (martellBtn && !state.store.seenTooltips.martell && isElVisible(martellBtn)) {
            showTooltipFor(martellBtn, 'martell', 'برنامه ساعتی روز و هفته');
        }
    }

    function queueContextualTooltip(delayMs = 380) {
        clearTimeout(state.tooltipQueueTimer);
        state.tooltipQueueTimer = setTimeout(maybeShowContextualTooltip, delayMs);
    }

    /* ==================== Empty-state helper (محافظه‌کارانه و بدون داده نمونه) ==================== */

    function syncEmptyHintVisibility() {
        const eh = document.getElementById('tgd-empty-hint');
        if (!eh) return;
        const hide = Boolean(state.mode) || isOtherOverlayOpen();
        eh.classList.toggle('is-hidden-other', hide);
    }

    function isDashboardClearlyEmpty() {
        try {
            if (isOtherOverlayOpen() || state.mode) return false;
            const main = document.querySelector('main');
            if (!main) return false;
            const txt = toEnDigits((main.textContent || '').replace(/\s+/g, ' '));
            if (!(txt.includes('پارت') && txt.includes('دقیقه') && txt.includes('امروز'))) return false;
            const zeroDone = /(?:^|[^\d])0\s*انجام/.test(txt);
            const zeroQueue = /(?:^|[^\d])0\s*(?:باقی|مورد در صف)/.test(txt);
            return zeroDone && zeroQueue;
        } catch (_) {
            return false;
        }
    }

    function updateEmptyHint() {
        if (!document.body) return;
        syncEmptyHintVisibility();
        const shouldShow = state.store.seenOnboarding && !state.store.dismissedEmptyHint && isDashboardClearlyEmpty();
        let bar = document.getElementById('tgd-empty-hint');
        if (!shouldShow) {
            if (bar) bar.classList.remove('is-show');
            return;
        }
        injectStyles();
        if (!bar) {
            bar = document.createElement('aside');
            bar.id = 'tgd-empty-hint';
            bar.setAttribute('aria-label', 'راهنمای شروع');
            bar.innerHTML = `<span class="tgd-eh-txt"><strong>تازه شروع کردی؟</strong> اولین درس امروزت را ثبت کن تا آمار پر شود.</span>
                <div class="tgd-eh-acts">
                    <button type="button" class="tgd-eh-btn" data-tgd-eh="add">ثبت پارت</button>
                    <button type="button" class="tgd-eh-close" data-tgd-eh="dismiss" aria-label="بستن">×</button>
                </div>`;
            bar.addEventListener('click', e => {
                const act = e.target.closest('[data-tgd-eh]')?.getAttribute('data-tgd-eh');
                if (!act) return;
                e.preventDefault(); e.stopPropagation();
                saveStore(Object.assign({}, state.store, { dismissedEmptyHint: true }));
                bar.classList.remove('is-show');
                if (act === 'add') navigateSoft('new-part');
            });
            document.body.appendChild(bar);
        }
        bar.classList.add('is-show');
    }

    /* ==================== API عمومی و راه‌اندازی ==================== */

    window.tiloGuide = { open, close, reset, startTour };

    let syncQueued = false;
    function scheduleSync() {
        if (syncQueued) return;
        syncQueued = true;
        requestAnimationFrame(() => {
            syncQueued = false;
            injectIntoMoreMenu();
            updateEmptyHint();

            if (state.activeTooltipKey === 'habits' && (!isCalendarOpen() || isHabitsOpen())) {
                hideTooltip(false);
            } else if ((state.activeTooltipKey === 'notes' || state.activeTooltipKey === 'martell' || state.activeTooltipKey === 'more') && isOtherOverlayOpen()) {
                hideTooltip(state.activeTooltipKey === 'more' && isMoreMenuOpen());
            }

            if (isCalendarOpen() && !isHabitsOpen() && !state.store.seenTooltips.habits && !state.activeTooltipKey) {
                queueContextualTooltip(380);
            }
        });
    }

    function boot() {
        injectStyles();
        const oldFab = document.getElementById('tgd-fab');
        if (oldFab) oldFab.remove();
        injectIntoMoreMenu();
        updateEmptyHint();

        if (!state.store.seenOnboarding) {
            setTimeout(() => {
                if (!state.store.seenOnboarding && !state.mode && !isOtherOverlayOpen()) startTour();
            }, 520);
        } else {
            queueContextualTooltip(900);
        }

        const obs = new MutationObserver(muts => {
            for (const m of muts) {
                const t = m.target;
                if (!t) continue;
                if (t.id === 'tgd-overlay' || t.id === 'tgd-tooltip' || t.id === 'tgd-empty-hint' || t.id === MORE_BTN_ID) continue;
                if (t.closest && (t.closest('#tgd-overlay') || t.closest('#tgd-tooltip') || t.closest('#tgd-empty-hint'))) continue;
                if (m.addedNodes && m.addedNodes.length === 1 && m.addedNodes[0].id === MORE_BTN_ID) continue;
                scheduleSync();
                break;
            }
        });
        if (document.body) {
            obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
        }

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && state.mode) {
                e.preventDefault();
                if (state.mode === 'tour') markOnboardingDone();
                close();
            }
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
