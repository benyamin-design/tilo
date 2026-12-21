/**
 * tilo-guide.js (v3 — Fixed Skip/Next + Role-Based Onboarding + Real Spotlight Tour)
 * ماژول مستقل راهنمای نقش‌محور، تور spotlight روی بخش‌های واقعی صفحه، FAQ و دکمه «؟» برای tilo
 * کلید اختصاصی localStorage: tilo_guide_v1 (بدون دستکاری سایر کلیدها و فایل‌های tilo)
 */
(function () {
    'use strict';

    if (window.__TILO_GUIDE_LOADED__) return;
    window.__TILO_GUIDE_LOADED__ = true;

    const STORAGE_KEY = 'tilo_guide_v1';
    const SCHEMA_VERSION = 2;
    const VALID_ROLES = ['student', 'university', 'work', 'personal'];
    const MORE_BTN_ID = 'tgd-more-item';

    const ICONS = {
        help: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.3a2.7 2.7 0 0 1 5.1 1c0 1.8-2.5 2.4-2.5 4"/><circle cx="12" cy="17.5" r="0.95" fill="currentColor" stroke="none"/></svg>',
        close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>',
        check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
        checkSm: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
        reset: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
        chevDown: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
        student: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
        university: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>',
        work: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/></svg>',
        personal: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>'
    };

    const ROLES = [
        { id: 'student', icon: ICONS.student, title: 'دانش‌آموز کنکور / مدرسه', desc: 'پارت مطالعه، درس، تایمر تمرکز و برنامه هفتگی' },
        { id: 'university', icon: ICONS.university, title: 'دانشجو', desc: 'واحد و مبحث، مطالعه عمیق، پروژه و برنامه هفته' },
        { id: 'work', icon: ICONS.work, title: 'کار / شغل', desc: 'کار و تسک، فوکوس عمیق، جلسه و بلوک زمانی روز' },
        { id: 'personal', icon: ICONS.personal, title: 'رشد شخصی / آزاد', desc: 'عادت، هدف روزانه، تمرکز و برنامه روز' }
    ];

    const ROLE_DATA = {
        student: {
            shortLabel: 'دانش‌آموز',
            startActionLabel: 'ثبت اولین پارت مطالعه',
            summaryLines: [
                'پارت‌های مطالعه امروزت را ثبت کن و با تایمر تمرکز زمان واقعی هر درس را ذخیره کن.',
                'برای چینش ساعتی روز و مرورهای تکراری، بخش «برنامه هفتگی» و «عادت‌ها» آماده است.'
            ],
            steps: {
                today: { title: 'نمای امروز و آمار مطالعه', what: 'خلاصه ساعت مطالعه، تعداد پارت‌های انجام‌شده و رکورد پیوسته‌ات اینجاست.', when: 'ابتدای روز برای دیدن هدف و پایان روز برای بررسی پیشرفت درس‌ها.' },
                parts: { title: 'پارت‌های مطالعه', what: 'اینجا پارت‌های مطالعه امروز را می‌سازی؛ بعد با تایمر زمان واقعی را ثبت می‌کنی.', when: 'قبل از شروع هر درس یا هنگام چیدن لیست پارت‌های روز.' },
                timer: { title: 'تایمر تمرکز', what: 'زمان واقعی مطالعه هر درس را می‌سنجد و خودش در آمار ثبت می‌کند.', when: 'وقتی کتاب یا تست را باز کردی؛ دکمه‌های ۲۵ و ۵۰ دقیقه میانبر همین تایمر هستند.' },
                schedule: { title: 'برنامه هفتگی (تایم‌بلاک)', what: 'چینش ساعتی درس‌ها، مدرسه و سالن مطالعه در طول روز و هفته.', when: 'شب قبل یا صبح برای اینکه بدانی در چه ساعتی کدام درس را بخوانی.' },
                habits: { title: 'عادت‌ها و مرورهای روزانه', what: 'لیست جداگانه برای کارهای تکراری مثل مرور لغت یا خلاصه‌نویسی بدون ساعت دقیق.', when: 'داخل بخش «برنامه»، دکمه «عادت‌ها» در گوشه سمت راست پایین قرار دارد.' },
                notes: { title: 'یادداشت سریع', what: 'دفترچه جمع‌وجور برای نکات درسی، سوال‌های گیرکرده یا چیزهایی که وسط درس یادت می‌آید.', when: 'وسط پارت مطالعه، بدون خروج از تایمر یا صفحه اصلی.' },
                more: { title: 'بخش‌های بیشتر و راهنما', what: 'دفترچه مشکلات، درصدگیر، پشتیبان‌گیری و همین راهنما این‌جا هستند.', when: 'هر وقت گزارش، پشتیبان، تغییر نقش یا مرور دوباره تور را خواستی.' }
            },
            cheatSheet: [
                { title: 'پارت مطالعه', desc: 'واحد درس یا تست که برای امروز ثبت می‌کنی.' },
                { title: 'تایمر تمرکز', desc: 'زمان واقعی خواندن را ثبت می‌کند.' },
                { title: 'برنامه هفتگی', desc: 'چینش ساعتی روز و هفته (تایم‌بلاک).' },
                { title: 'عادت‌ها / روزانه', desc: 'مرورها و تیک‌های روزانه، جدا از ساعت‌بندی.' }
            ],
            faqExtra: { q: 'تست و تشریحی هر درس را کجا پیگیری کنم؟', a: 'در ثبت پارت مطالعه می‌توانی جزئیات را بزنی و از بخش «بیشتر» به دفترچه مشکلات و درصدگیر برسی.' }
        },
        university: {
            shortLabel: 'دانشجو',
            startActionLabel: 'ثبت اولین واحد / مبحث',
            summaryLines: [
                'مباحث درسی و تکه‌های پروژه را به‌شکل واحدهای مشخص ثبت کن و با مطالعه عمیق جلو ببر.',
                'در «برنامه هفته» کلاس‌ها و تحویل‌ها را ساعتی بچین و روتین‌ها را در «عادت‌ها» نگه دار.'
            ],
            steps: {
                today: { title: 'نمای امروز و وضعیت مباحث', what: 'خلاصه ساعت مطالعه عمیق، واحدهای انجام‌شده و باقی‌مانده‌های امروز اینجاست.', when: 'شروع روز برای اولویت‌بندی مباحث و تحویل‌های نزدیک.' },
                parts: { title: 'واحد / مبحث و پروژه', what: 'اینجا مباحث درسی یا بخش‌های پروژه امروزت را ثبت می‌کنی تا دقیق بدانی روی چه کاری تمرکز داری.', when: 'قبل از رفتن سراغ جزوه، مقاله یا کار روی پروژه.' },
                timer: { title: 'تایمر مطالعه عمیق', what: 'مدت واقعی مطالعه عمیق یا کار روی پروژه را اندازه می‌گیرد و ذخیره می‌کند.', when: 'هنگام خواندن مبحث سنگین، تمرین یا کار پروژه‌ای.' },
                schedule: { title: 'برنامه هفته (تایم‌بلاک)', what: 'تقویم ساعتی برای چیدن کلاس‌ها، جلسات پروژه و بازه‌های مطالعه هفته.', when: 'ابتدای هفته یا شب قبل از امتحان‌ها و ددلاین‌ها.' },
                habits: { title: 'روتین‌ها و چک‌لیست پروژه', what: 'کارهای تکرارشونده و لیست کارهای یک‌باره جدا از برنامه ساعتی.', when: 'داخل بخش «برنامه»، دکمه «عادت‌ها» در گوشه سمت راست پایین.' },
                notes: { title: 'یادداشت سریع', what: 'جای سریع برای ذخیره ایده پروژه، رفرنس یا سوالی که باید از استاد بپرسی.', when: 'در حین مطالعه عمیق یا سر کلاس، بدون از دست دادن تمرکز.' },
                more: { title: 'بخش‌های بیشتر و راهنما', what: 'ابزارهای جانبی، تنظیمات، پشتیبان و همین راهنمای نقش‌محور این‌جاست.', when: 'وقتی به پشتیبان‌گیری، تغییر نقش یا مرور دوباره تور نیاز داشتی.' }
            },
            cheatSheet: [
                { title: 'واحد / مبحث', desc: 'بخش مشخص از درس یا پروژه برای امروز.' },
                { title: 'مطالعه عمیق', desc: 'تایمری که زمان تمرکز واقعی‌ات را ثبت می‌کند.' },
                { title: 'برنامه هفته', desc: 'ساعت‌بندی کلاس‌ها، پروژه و مطالعه.' },
                { title: 'عادت‌ها / کارها', desc: 'پیگیری کارهای تکراری و تسک‌های بدون ساعت ثابت.' }
            ],
            faqExtra: { q: 'پروژه‌های چندروزه را چطور تقسیم کنم؟', a: 'هر پروژه را به چند واحد/مبحث کوتاه بشکن تا در یک جلسه مطالعه عمیق تمام شوند و ریزکارها را داخل تب «کارها» در عادت‌ها نگه دار.' }
        },
        work: {
            shortLabel: 'کار / شغل',
            startActionLabel: 'رفتن به برنامه روز کاری',
            summaryLines: [
                'کارها و پیگیری‌ها را ثبت کن و بدون پیچیدگی اضافی، با بلوک زمانی روز و فوکوس عمیق جلو ببر.',
                'لیست کارهای فرعی و جلسات یا پیگیری‌های تکراری را از بخش «عادت‌ها» داخل «برنامه» مدیریت کن.'
            ],
            steps: {
                today: { title: 'نمای امروز و پیشرفت کاری', what: 'آمار فوکوس امروز، کارهای تمام‌شده و باقی‌مانده‌ها یک‌جا نمایش داده می‌شوند.', when: 'اول صبح برای دیدن حجم کار روز و عصر برای جمع‌بندی.' },
                parts: { title: 'ثبت کار / تسک', what: 'اینجا کارهای امروزت را ثبت می‌کنی؛ لازم نیست از اول برنامه‌ریزی ساعتی کامل داشته باشی.', when: 'هر وقت یک تسک جدید، جلسه یا پیگیری مهم برای امروز مشخص می‌شود.' },
                timer: { title: 'تایمر فوکوس عمیق', what: 'زمان کار واقعی بدون حواس‌پرتی را ثبت می‌کند و گزارش روزانه می‌سازد.', when: 'قبل از شروع کارهای اصلی؛ ۲۵ و ۵۰ دقیقه میانبر شروع سریع هستند.' },
                schedule: { title: 'بلوک زمانی روز (تایم‌بلاک)', what: 'تقویم ساعتی برای چیدن جلسات، پیگیری‌ها و بازه‌های فوکوس عمیق در روز.', when: 'وقتی می‌خواهی بین جلسات و کارهای عمیق مرز زمانی مشخص بگذاری.' },
                habits: { title: 'پیگیری‌ها، عادت‌ها و لیست کارها', what: 'محیط چک‌لیستی برای تسک‌های بدون ساعت ثابت و پیگیری‌های تکراری هفتگی.', when: 'داخل بخش «برنامه»، دکمه «عادت‌ها» گوشه سمت راست پایین را باز کن.' },
                notes: { title: 'یادداشت سریع', what: 'محل دم‌دست برای ثبت نکات جلسه، لینک یا موردی که بعداً باید پیگیری شود.', when: 'وسط تماس یا فوکوس عمیق، بدون خروج از صفحه‌ای که در آن هستی.' },
                more: { title: 'بخش‌های بیشتر و راهنما', what: 'تنظیمات، پشتیبان‌گیری داده‌ها، ابزارها و همین راهنما این‌جا قرار دارند.', when: 'برای تغییر نقش، خروجی پشتیبان یا دیدن دوباره تور راهنما.' }
            },
            cheatSheet: [
                { title: 'کار / تسک', desc: 'مورد کاری مشخص که برای امروز تعریف می‌کنی.' },
                { title: 'فوکوس عمیق', desc: 'تایمر کار بدون وقفه و ثبت ساعت واقعی.' },
                { title: 'بلوک زمانی روز', desc: 'چیدن جلسات و کارهای اصلی روی محور ساعت.' },
                { title: 'عادت‌ها / کارها', desc: 'پیگیری‌های تکراری و چک‌لیست بدون ساعت ثابت.' }
            ],
            faqExtra: { q: 'اگر برنامه وسط روز به‌هم بخورد چطور مدیریتش کنم؟', a: 'کارهای بدون ساعت دقیق را در تب «کارها» (داخل عادت‌ها) نگه دار و فقط جلسه‌ها و ۲ تا ۳ بلوک فوکوس اصلی را در تایم‌بلاک بگذار.' }
        },
        personal: {
            shortLabel: 'رشد شخصی',
            startActionLabel: 'باز کردن عادت‌ها و اهداف',
            summaryLines: [
                'عادت‌ها و اهداف روزانه‌ات را در بخش «عادت‌ها» تیک بزن و با برنامه روز نظم آرام بساز.',
                'هر وقت روی کار خاصی تمرکز می‌کنی، تایمر زمان واقعی‌اش را بدون شلوغی ثبت می‌کند.'
            ],
            steps: {
                today: { title: 'نمای امروز و تداوم', what: 'میزان پیشرفت روزانه، زمان تمرکز و زنجیره پیوستگی‌ات را نشان می‌دهد.', when: 'صبح برای شروع با دید روشن و شب برای مرور سریع روز.' },
                parts: { title: 'ثبت هدف روزانه', what: 'اینجا کار یا هدف مشخص امروزت را ثبت می‌کنی تا جلوی چشمت بماند.', when: 'وقتی می‌خواهی برای امروز یک یا چند هدف واقعی و ساده تعیین کنی.' },
                timer: { title: 'تایمر تمرکز', what: 'زمان فعالیت‌های مهمت (مثل کتاب‌خوانی، تمرین یا یادگیری) را ثبت می‌کند.', when: 'وقتی می‌خواهی چند دقیقه بدون حواس‌پرتی روی یک هدف بمانی.' },
                schedule: { title: 'برنامه روز (تایم‌بلاک)', what: 'نمایش ساعتی برای چیدن زمان‌های آرام، ورزش یا یادگیری در طول روز.', when: 'اگر برای یک هدف خاص می‌خواهی ساعت مشخصی در روز کنار بگذاری.' },
                habits: { title: 'عادت‌ها و کارهای روزانه', what: 'فضای اصلی برای ثبت عادت‌های مثبت/منفی، هدف روزانه تکراری و لیست کارها.', when: 'داخل بخش «برنامه»، دکمه «عادت‌ها» در گوشه سمت راست پایین.' },
                notes: { title: 'یادداشت سریع', what: 'جای سریع برای ایده‌ها، جملات مهم یا افکاری که نمی‌خواهی فراموش شوند.', when: 'هر لحظه از روز، تنها با یک لمس بدون جابه‌جایی صفحه.' },
                more: { title: 'بخش‌های بیشتر و راهنما', what: 'تنظیمات، پشتیبان‌گیری، ابزارها و همین راهنما این‌جا قرار دارند.', when: 'برای تغییر نقش یا مرور دوباره تور راهنما در هر زمان.' }
            },
            cheatSheet: [
                { title: 'عادت / روزانه', desc: 'کارهای تکرارشونده و شمارنده انجام روزانه.' },
                { title: 'هدف روزانه', desc: 'واحد مشخص که در صفحه امروز ثبت می‌کنی.' },
                { title: 'تمرکز', desc: 'تایمر برای ثبت زمان واقعی روی هدف‌ها.' },
                { title: 'برنامه روز', desc: 'چینش ساعتی اختیاری وقتی زمان‌بندی دقیق می‌خواهی.' }
            ],
            faqExtra: { q: 'فرق «عادت‌ها» با «روزانه» داخل بخش عادت‌ها چیست؟', a: '«عادت» زمان ثابت ندارد و هرچند بار بخواهی ثبت می‌شود؛ «روزانه» در روزهای مشخص هفته یک بار تیک می‌خورد و زنجیره می‌سازد.' }
        }
    };

    const COMMON_FAQS = [
        { q: 'اطلاعات من کجا ذخیره می‌شود؟ نیاز به ثبت‌نام هست؟', a: 'ثبت‌نام لازم نیست؛ اطلاعات فقط روی مرورگر همین دستگاه ذخیره می‌شود. با پاک شدن حافظه مرورگر یا تعویض دستگاه، داده‌ها منتقل نمی‌شوند.' },
        { q: 'چطور بعداً نقش یا تور راهنما را عوض کنم؟', a: 'از دکمه «؟» پایین صفحه یا تب «بیشتر» ← «راهنمای Tilo و تغییر نقش»، نقش جدید یا «شروع تور» را بزن.' },
        { q: 'عادت‌ها و کارهای روزانه دقیقاً کجا هستند؟', a: 'وارد تب «برنامه» شو؛ دکمه «عادت‌ها» گوشه سمت راست پایین همان بخش است و داده‌اش از برنامه ساعتی جداست.' }
    ];

    /* ==================== مدیریت ذخیره اختصاصی (فقط tilo_guide_v1) ==================== */

    function createDefaultStore() {
        return { version: SCHEMA_VERSION, seenOnboarding: false, role: null, seenTooltips: {}, tourCompletedAt: null };
    }
    function normalizeRole(r) { return VALID_ROLES.includes(r) ? r : null; }
    function normalizeStore(raw) {
        let parsed = raw;
        if (typeof raw === 'string') {
            try { parsed = JSON.parse(raw); } catch (_) { parsed = null; }
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return createDefaultStore();
        const tt = parsed.seenTooltips && typeof parsed.seenTooltips === 'object' && !Array.isArray(parsed.seenTooltips)
            ? Object.assign({}, parsed.seenTooltips) : {};
        const completed = Number(parsed.tourCompletedAt);
        return {
            version: SCHEMA_VERSION,
            seenOnboarding: Boolean(parsed.seenOnboarding),
            role: normalizeRole(parsed.role),
            seenTooltips: tt,
            tourCompletedAt: Number.isFinite(completed) && completed > 0 ? completed : null
        };
    }
    function loadStore() {
        try { return normalizeStore(window.localStorage.getItem(STORAGE_KEY)); }
        catch (_) { return createDefaultStore(); }
    }
    function saveStore(next) {
        const clean = normalizeStore(next);
        state.store = clean;
        try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean)); } catch (_) {}
        return clean;
    }

    /* ==================== وضعیت و ابزارهای DOM ==================== */

    const state = {
        store: loadStore(),
        view: null, // null | 'role' | 'tour' | 'summary' | 'help'
        draftRole: null,
        tourSteps: [],
        tourIndex: 0,
        activeTarget: null,
        spotFirstPaint: true,
        lastRingRect: null,
        helpTab: 'start',
        activeTooltipKey: null,
        tooltipTimer: null,
        toastTimer: null,
        closeTimer: null,
        spotRaf: 0,
        spotTimers: []
    };
    const scrollLock = { lockedByUs: false, y: 0, mainTop: 0, prev: null };

    function toFaDigits(v) { return String(v ?? '').replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]); }
    function normFa(str) {
        return String(str ?? '')
            .replace(/[\u200c\u200d\u200e\u200f\u0640]/g, '')
            .replace(/ي/g, 'ی')
            .replace(/ك/g, 'ک')
            .replace(/\s+/g, ' ')
            .trim();
    }
    function prefersReducedMotion() {
        try { return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
        catch (_) { return false; }
    }
    function getViewport() {
        const vv = window.visualViewport;
        return {
            w: Math.round((vv && vv.width) || window.innerWidth || 390),
            h: Math.round((vv && vv.height) || window.innerHeight || 700),
            offsetTop: Math.round((vv && vv.offsetTop) || 0),
            offsetLeft: Math.round((vv && vv.offsetLeft) || 0)
        };
    }
    function getActiveRoleId() { return normalizeRole(state.draftRole) || normalizeRole(state.store.role) || 'student'; }
    function getRoleData(roleId) { return ROLE_DATA[normalizeRole(roleId) || 'student'] || ROLE_DATA.student; }

    function isElVisible(el) {
        if (!el || !el.isConnected) return false;
        const st = window.getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && el.getClientRects().length > 0;
    }
    function isOwnEl(el) {
        return Boolean(el && el.closest && el.closest('#tgd-overlay, #tgd-spot-root, #tgd-fab, #tgd-tooltip, #tgd-toast'));
    }
    function isFixedOrInFixed(el) {
        let cur = el;
        while (cur && cur !== document.body && cur !== document.documentElement) {
            if (window.getComputedStyle(cur).position === 'fixed') return true;
            cur = cur.parentElement;
        }
        return false;
    }
    function isCalendarOpen() {
        return document.body.classList.contains('tltb-planner-open') || Boolean(document.querySelector('#tltb-overlay.open'));
    }
    function isHabitsOpen() {
        return document.body.classList.contains('thb-open') || Boolean(document.querySelector('#thb-overlay.is-visible, #thb-overlay.is-mounted'));
    }
    function isNotesOpen() {
        const n = document.getElementById('tn2-root');
        return Boolean(n && (n.classList.contains('tn2-on') || n.classList.contains('tn2-open') || n.classList.contains('open')));
    }
    function isAnyHostOverlayOpen() { return isCalendarOpen() || isHabitsOpen() || isNotesOpen(); }

    function findMoreMenuContext() {
        try {
            const knownKeywords = ['دفترچه مشکلات', 'درصدگیر', 'تنظیمات و پشتیبان', 'تنظیمات', 'پشتیبان', 'تایم بلاک', 'تایمبلاک', 'نمای ساعتی'];
            let sheet = document.querySelector('.tilo-more-sheet');
            if (sheet && (!isElVisible(sheet) || sheet.closest('#tgd-overlay'))) sheet = null;

            if (!sheet && document.querySelector('.tilo-more-backdrop, [role="dialog"], .fixed.inset-0')) {
                const headings = document.querySelectorAll('h1, h2, h3, h4, strong, p, div, span');
                for (const h of headings) {
                    if (isOwnEl(h) || h.children.length > 1) continue;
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
                        if (btns.length >= 2) { sheet = cur; break; }
                        cur = cur.parentElement;
                    }
                    if (sheet) break;
                }
            }
            if (!sheet) return null;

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
            let insertWrapper = false, wrapperClass = '';
            if (listContainer && menuBtns.length >= 2 && !listContainer.contains(menuBtns[0])) {
                const parent = listContainer.parentElement;
                if (parent && parent.contains(menuBtns[0])) {
                    insertWrapper = true;
                    wrapperClass = listContainer.className || '';
                    listContainer = parent;
                }
            }

            let closeBtn = null;
            const nonItemBtns = Array.from(sheet.querySelectorAll('button')).filter(b => b.id !== MORE_BTN_ID && !b.classList.contains('tilo-more-item') && !menuBtns.includes(b) && isElVisible(b));
            for (const b of nonItemBtns) {
                const bt = (b.textContent || '').trim();
                const al = normFa(b.getAttribute('aria-label') || '');
                if (bt === '×' || bt === '✕' || bt === 'x' || al.includes('بستن') || al.includes('close')) { closeBtn = b; break; }
            }
            if (!closeBtn && nonItemBtns.length) closeBtn = nonItemBtns[0];
            const backdrop = sheet.closest('.tilo-more-backdrop') || (sheet.parentElement !== document.body ? sheet.parentElement : null);
            return { sheet, listContainer, sampleBtn, insertWrapper, wrapperClass, closeBtn, backdrop };
        } catch (_) { return null; }
    }
    function isMoreMenuOpen() { return Boolean(findMoreMenuContext()); }

    function closeMoreMenu(ctx) {
        try {
            if (ctx && ctx.closeBtn && isElVisible(ctx.closeBtn)) { ctx.closeBtn.click(); return true; }
            if (ctx && ctx.backdrop && isElVisible(ctx.backdrop)) {
                ctx.backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
                return true;
            }
        } catch (_) {}
        return false;
    }

    function findButtonByText(selectors, keywords) {
        const els = document.querySelectorAll(selectors);
        for (const el of els) {
            if (isOwnEl(el) || el.closest('.tilo-more-sheet')) continue;
            const hay = `${normFa(el.textContent)} ${normFa(el.getAttribute('aria-label') || '')} ${normFa(el.getAttribute('title') || '')}`;
            if (hay.trim() && keywords.some(kw => hay.includes(normFa(kw))) && isElVisible(el)) return el;
        }
        return null;
    }

    function findTargetForStep(stepKey) {
        if (stepKey === 'today') {
            const main = document.querySelector('main');
            if (main) {
                const pickBestCard = selector => {
                    let best = null, bestArea = Infinity;
                    for (const c of main.querySelectorAll(selector)) {
                        if (isOwnEl(c) || !isElVisible(c)) continue;
                        const r = c.getBoundingClientRect();
                        if (r.height < 44 || r.height > 230 || r.width < 160) continue;
                        const txt = normFa(c.textContent);
                        if (txt.includes('امروز') && (txt.includes('دقیقه') || txt.includes('انجام') || txt.includes('پارت'))) {
                            const area = r.width * r.height;
                            if (area < bestArea) { best = c; bestArea = area; }
                        }
                    }
                    return best;
                };
                const card = pickBestCard('.soft-card') || pickBestCard('section, article, div');
                if (card) return card;
            }
            return findButtonByText('nav.soft-card button, nav button, [role="tab"]', ['امروز']);
        }
        if (stepKey === 'parts') {
            return findButtonByText('main button, button', ['پارت مطالعه جدید', 'افزودن پارت', 'پارت جدید']) ||
                findButtonByText('nav.soft-card button, nav button, [role="tab"]', ['پارتها', 'پارت ها']);
        }
        if (stepKey === 'timer') {
            return findButtonByText('header button, main button, button', ['شروع تمرکز']) ||
                findButtonByText('nav.soft-card button, nav button, [role="tab"]', ['تایمر']);
        }
        if (stepKey === 'schedule') {
            return findButtonByText('nav.soft-card button, nav button, [role="tab"]', ['برنامه']) ||
                (isElVisible(document.getElementById('tilo-martell-launcher')) ? document.getElementById('tilo-martell-launcher') : null) ||
                (isElVisible(document.getElementById('tltb-floating-launcher')) ? document.getElementById('tltb-floating-launcher') : null);
        }
        if (stepKey === 'habits') {
            const calFab = document.getElementById('thb-cal-fab');
            if (calFab && isElVisible(calFab)) return calFab;
            const oldFab = document.getElementById('thb-fab');
            if (oldFab && isElVisible(oldFab)) return oldFab;
            return findButtonByText('button, [role="button"]', ['عادت', 'روزانه']);
        }
        if (stepKey === 'notes') {
            const n = document.getElementById('tn2-fab') || document.querySelector('.tn2-fab');
            if (n && isElVisible(n)) return n;
            return findButtonByText('button, [role="button"]', ['یادداشت سریع', 'یادداشت', 'نوت']);
        }
        if (stepKey === 'more') {
            return findButtonByText('nav.soft-card button, nav button, [role="tab"]', ['بیشتر']) ||
                (isElVisible(document.getElementById('tgd-fab')) ? document.getElementById('tgd-fab') : null);
        }
        return null;
    }

    function buildTourStepKeys() {
        const keys = ['today', 'parts', 'timer', 'schedule'];
        const hasHabits = Boolean(
            (window.tiloHabits && typeof window.tiloHabits.open === 'function') ||
            document.getElementById('thb-cal-fab') ||
            document.getElementById('thb-fab') ||
            findTargetForStep('habits')
        );
        if (hasHabits) keys.push('habits');
        if (findTargetForStep('notes')) keys.push('notes');
        keys.push('more');
        return keys;
    }

    /* ==================== قفل اسکرول بدنه ==================== */

    function lockBodyScroll() {
        if (scrollLock.lockedByUs || document.body.style.position === 'fixed') return;
        scrollLock.lockedByUs = true;
        scrollLock.y = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
        const mainEl = document.querySelector('main');
        scrollLock.mainTop = mainEl ? mainEl.scrollTop : 0;
        const bs = document.body.style;
        scrollLock.prev = { position: bs.position, top: bs.top, left: bs.left, right: bs.right, width: bs.width, overflow: bs.overflow };
        bs.position = 'fixed';
        bs.top = `-${scrollLock.y}px`;
        bs.left = '0';
        bs.right = '0';
        bs.width = '100%';
        bs.overflow = 'hidden';
    }
    function unlockBodyScroll() {
        if (!scrollLock.lockedByUs) return;
        scrollLock.lockedByUs = false;
        const bs = document.body.style;
        const p = scrollLock.prev || {};
        bs.position = p.position || '';
        bs.top = p.top || '';
        bs.left = p.left || '';
        bs.right = p.right || '';
        bs.width = p.width || '';
        bs.overflow = p.overflow || '';
        try { window.scrollTo({ top: scrollLock.y, left: 0, behavior: 'instant' }); } catch (_) { window.scrollTo(0, scrollLock.y); }
        const mainEl = document.querySelector('main');
        if (mainEl) mainEl.scrollTop = scrollLock.mainTop;
    }

    function showToast(msg) {
        injectStyles();
        let el = document.getElementById('tgd-toast');
        if (!el) {
            el = document.createElement('aside');
            el.id = 'tgd-toast';
            el.setAttribute('role', 'status');
            document.body.appendChild(el);
        }
        el.textContent = msg;
        clearTimeout(state.toastTimer);
        requestAnimationFrame(() => el.classList.add('is-show'));
        state.toastTimer = setTimeout(() => el.classList.remove('is-show'), 2800);
    }

    function performRoleStartAction(roleId) {
        const tryClick = (sel, kws) => {
            const el = findButtonByText(sel, kws);
            if (el) { try { el.click(); return true; } catch (_) {} }
            return false;
        };
        if (roleId === 'student' || roleId === 'university') {
            return tryClick('main button, button', ['پارت مطالعه جدید', 'افزودن پارت', 'پارت جدید']) ||
                tryClick('nav.soft-card button, nav button, [role="tab"]', ['پارتها', 'پارت ها']);
        }
        if (roleId === 'work') {
            if (tryClick('nav.soft-card button, nav button, [role="tab"]', ['برنامه'])) return true;
            if (window.tiloMartellPlanner && typeof window.tiloMartellPlanner.open === 'function') {
                try { window.tiloMartellPlanner.open(); return true; } catch (_) {}
            }
            if (window.tiloHabits && typeof window.tiloHabits.open === 'function') {
                try { window.tiloHabits.open('todos'); return true; } catch (_) {}
            }
            return false;
        }
        if (roleId === 'personal') {
            if (window.tiloHabits && typeof window.tiloHabits.open === 'function') {
                try { window.tiloHabits.open('dailies'); return true; } catch (_) {}
            }
            return tryClick('nav.soft-card button, nav button, [role="tab"]', ['برنامه']);
        }
        return false;
    }

    /* ==================== استایل‌های CSS ==================== */

    function injectStyles() {
        if (document.getElementById('tgd-css')) return;
        const style = document.createElement('style');
        style.id = 'tgd-css';
        style.textContent = `
            html body > #tgd-fab {
                position: fixed !important; right: 14px;
                bottom: calc(var(--t-nav-height, 4.75rem) + 14px + env(safe-area-inset-bottom, 0px));
                z-index: 99978 !important; width: 38px; height: 38px; padding: 0; border-radius: 50%;
                border: 1px solid var(--t-border, #304137); background: var(--t-card, #1b2520);
                color: var(--t-accent, #a1cfb6); display: inline-flex !important;
                align-items: center; justify-content: center; cursor: pointer;
                box-shadow: var(--t-shadow, 0 2px 10px rgba(0,0,0,.24)); touch-action: manipulation;
                opacity: .94; transition: transform 150ms cubic-bezier(.2,0,0,1), opacity 160ms ease;
            }
            html body > #tgd-fab:active { transform: scale(.94); }
            body.tilo-theme-day #tgd-fab { background: var(--t-card, #fffefb); color: var(--t-accent, #35634e); border-color: var(--t-border, #d4ddd5); }
            @media (min-width: 768px) { html body > #tgd-fab { right: 22px; bottom: 22px; } }

            #tgd-fab.is-hidden, #tgd-spot-root.is-paused,
            body.tltb-planner-open #tgd-fab, body.thb-open #tgd-fab,
            body.tgd-open #tgd-fab, body.tgd-spot-open #tgd-fab,
            body.tltb-planner-open #tgd-spot-root, body.thb-open #tgd-spot-root,
            body:has(#tn2-root.tn2-on) #tgd-fab, body:has(#tn2-root.tn2-open) #tgd-fab,
            body:has(#tn2-root.tn2-on) #tgd-spot-root, body:has(#tn2-root.tn2-open) #tgd-spot-root,
            body:has(.tilo-more-sheet) #tgd-fab {
                display: none !important; pointer-events: none !important;
            }

            #${MORE_BTN_ID}:not(.tilo-more-item) {
                width: 100%; display: flex; align-items: center; gap: 10px; padding: 11px 12px;
                border-radius: var(--t-control-radius, 11px); background: var(--t-inset, #15201b);
                border: 1px solid var(--t-border, #304137); color: var(--t-text, #e9efeb);
                font-family: inherit; font-size: 13px; font-weight: 700; cursor: pointer; text-align: right;
            }
            #${MORE_BTN_ID} svg { flex-shrink: 0; }
            #${MORE_BTN_ID} span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

            html body > #tgd-overlay, html body > #tgd-spot-root {
                --g-card: var(--t-card, #1b2520); --g-inset: var(--t-inset, #15201b);
                --g-text: var(--t-text, #e9efeb); --g-muted: var(--t-muted, #9eb0a5);
                --g-accent: var(--t-accent, #a1cfb6); --g-solid: var(--t-accent-solid, #35634e);
                --g-solid-hover: var(--t-accent-hover, #2c5442); --g-on-accent: var(--t-on-accent, #fff);
                --g-soft: var(--t-accent-soft, #24382d); --g-border: var(--t-border, #304137);
                --g-scrim: var(--t-overlay, rgba(6,12,9,.72)); --g-danger: var(--t-danger, #ffb4aa);
                --g-ease: cubic-bezier(.2,0,0,1);
                font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif; direction: rtl;
            }
            body.tilo-theme-day #tgd-overlay, body.tilo-theme-day #tgd-spot-root {
                --g-card: var(--t-card, #fffefb); --g-inset: var(--t-inset, #eceee8);
                --g-text: var(--t-text, #223027); --g-muted: var(--t-muted, #5a6c60);
                --g-accent: var(--t-accent, #35634e); --g-solid: var(--t-accent-solid, #35634e);
                --g-solid-hover: var(--t-accent-hover, #2b5240); --g-on-accent: var(--t-on-accent, #fff);
                --g-soft: var(--t-accent-soft, #e2ede5); --g-border: var(--t-border, #d4ddd5);
                --g-scrim: rgba(16,26,20,.56); --g-danger: var(--t-danger, #a43830);
            }

            html body > #tgd-spot-root {
                position: fixed !important; inset: 0 !important; z-index: 2147483095 !important;
                display: none !important; pointer-events: none !important; isolation: isolate;
            }
            html body > #tgd-spot-root.is-mounted { display: block !important; pointer-events: auto !important; }
            #tgd-spot-root *, #tgd-spot-root *::before, #tgd-spot-root *::after { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
            #tgd-spot-root button { font-family: inherit; pointer-events: auto !important; position: relative; z-index: 2; }

            .tgd-spot-backdrop { position: fixed; inset: 0; z-index: 1; pointer-events: auto; background: transparent; transition: background-color 220ms ease; }
            #tgd-spot-root.is-fallback .tgd-spot-backdrop { background: var(--g-scrim); }

            .tgd-spot-ring {
                position: fixed; z-index: 2; border-radius: 14px; pointer-events: none !important; opacity: 0;
                box-shadow: 0 0 0 9999px var(--g-scrim), 0 0 0 2px var(--g-accent);
                transition: top 240ms var(--g-ease), left 240ms var(--g-ease), width 240ms var(--g-ease), height 240ms var(--g-ease), border-radius 220ms ease, opacity 190ms ease;
            }
            #tgd-spot-root.is-targeted .tgd-spot-ring { opacity: 1; }

            .tgd-spot-card {
                position: fixed; z-index: 10 !important; width: min(calc(100vw - 24px), 390px); max-height: min(65dvh, 420px);
                background: var(--g-card); color: var(--g-text); border: 1px solid var(--g-border); border-radius: 16px;
                padding: 14px 15px 13px; box-shadow: 0 12px 32px rgba(0,0,0,.36);
                display: flex; flex-direction: column; gap: 10px; overflow-y: auto; pointer-events: auto !important;
                opacity: 0; transform: translateY(8px);
                transition: top 220ms var(--g-ease), left 220ms var(--g-ease), opacity 180ms ease, transform 200ms var(--g-ease);
            }
            #tgd-spot-root.is-visible .tgd-spot-card { opacity: 1; transform: translateY(0); }
            #tgd-spot-root.is-fallback .tgd-spot-card { top: 50% !important; left: 50% !important; transform: translate(-50%, -46%); }
            #tgd-spot-root.is-fallback.is-visible .tgd-spot-card { transform: translate(-50%, -50%); }

            .tgd-sc-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
            .tgd-sc-meta { display: inline-flex; align-items: center; gap: 6px; padding: 3px 9px; border-radius: 999px; background: var(--g-soft); color: var(--g-accent); font-size: 11px; font-weight: 800; font-variant-numeric: tabular-nums; }
            .tgd-sc-title { margin: 0; font-size: 15.5px; font-weight: 800; color: var(--g-text); line-height: 1.4; }
            .tgd-sc-what { margin: 0; font-size: 13px; line-height: 1.65; color: var(--g-text); }
            .tgd-sc-when { margin: 0; padding: 8px 10px; border-radius: 10px; background: var(--g-inset); border: 1px solid var(--g-border); font-size: 12px; line-height: 1.6; color: var(--g-muted); }
            .tgd-sc-when strong { color: var(--g-text); font-weight: 700; }
            .tgd-sc-dots { display: flex; align-items: center; justify-content: center; gap: 5px; padding-top: 2px; }
            .tgd-sc-foot { display: flex; align-items: center; justify-content: space-between; gap: 7px; padding-top: 2px; }
            .tgd-sc-foot-right { display: flex; align-items: center; gap: 6px; }

            html body > #tgd-overlay {
                position: fixed !important; inset: 0 !important; z-index: 2147483090 !important;
                background: var(--g-scrim); display: none !important; align-items: flex-end; justify-content: center;
                opacity: 0; pointer-events: none !important; transition: opacity 180ms ease;
            }
            @media (min-width: 600px) { html body > #tgd-overlay { align-items: center; padding: 20px; } }
            html body > #tgd-overlay.is-mounted { display: flex !important; }
            html body > #tgd-overlay.is-mounted.is-visible { opacity: 1; pointer-events: auto !important; }
            #tgd-overlay *, #tgd-overlay *::before, #tgd-overlay *::after { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
            #tgd-overlay button { font-family: inherit; pointer-events: auto !important; position: relative; z-index: 2; }

            .tgd-dialog {
                width: 100%; max-width: 460px; max-height: 92dvh; background: var(--g-card); color: var(--g-text);
                border: 1px solid var(--g-border); border-radius: 20px 20px 0 0; display: flex; flex-direction: column;
                overflow: hidden; transform: translateY(18px) scale(.985); transition: transform 220ms var(--g-ease);
                box-shadow: 0 12px 32px rgba(0,0,0,.34); pointer-events: auto;
            }
            @media (min-width: 600px) { .tgd-dialog { border-radius: 18px; } }
            #tgd-overlay.is-visible .tgd-dialog { transform: translateY(0) scale(1); }

            .tgd-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 13px 16px 10px; border-bottom: 1px solid var(--g-border); flex-shrink: 0; }
            .tgd-head-title { margin: 0; font-size: 15.5px; font-weight: 800; color: var(--g-text); }
            .tgd-head-sub { margin: 2px 0 0; font-size: 11.5px; color: var(--g-muted); }
            .tgd-icon-btn { width: 34px; height: 34px; border-radius: 9px; border: 1px solid var(--g-border); background: var(--g-inset); color: var(--g-text); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; touch-action: manipulation; }
            .tgd-icon-btn:active { transform: scale(.95); }

            .tgd-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 15px 16px; display: flex; flex-direction: column; gap: 12px; }
            .tgd-role-intro { margin: 0; font-size: 13px; line-height: 1.65; color: var(--g-muted); }
            .tgd-role-grid { display: flex; flex-direction: column; gap: 8px; }
            .tgd-role-card {
                width: 100%; display: flex; align-items: center; gap: 11px; padding: 11px 12px; border-radius: 13px;
                border: 1px solid var(--g-border); background: var(--g-inset); color: var(--g-text);
                text-align: right; cursor: pointer; min-height: 60px; touch-action: manipulation;
                transition: border-color 150ms ease, background-color 150ms ease, transform 110ms ease;
            }
            .tgd-role-card:active { transform: scale(.985); }
            .tgd-role-card.is-selected { border-color: var(--g-accent); background: var(--g-soft); box-shadow: inset 0 0 0 1px var(--g-accent); }
            .tgd-role-ic { width: 40px; height: 40px; border-radius: 11px; background: var(--g-card); border: 1px solid var(--g-border); color: var(--g-accent); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
            .tgd-role-card.is-selected .tgd-role-ic { background: var(--g-solid); border-color: var(--g-solid); color: var(--g-on-accent); }
            .tgd-role-txt { flex: 1; min-width: 0; }
            .tgd-role-txt strong { display: block; font-size: 13.5px; font-weight: 800; color: var(--g-text); margin-bottom: 2px; }
            .tgd-role-txt span { display: block; font-size: 11.5px; color: var(--g-muted); line-height: 1.45; }
            .tgd-role-radio { width: 20px; height: 20px; border-radius: 50%; border: 2px solid var(--g-border); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; color: transparent; }
            .tgd-role-card.is-selected .tgd-role-radio { border-color: var(--g-solid); background: var(--g-solid); color: var(--g-on-accent); }
            .tgd-role-err { margin: 0; font-size: 12px; font-weight: 700; color: var(--g-danger); min-height: 16px; }
            @keyframes tgdShake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 55% { transform: translateX(6px); } 80% { transform: translateX(-3px); } }
            .tgd-shake { animation: tgdShake 280ms var(--g-ease); }

            .tgd-sum-hero { display: flex; align-items: center; gap: 12px; }
            .tgd-sum-ic { width: 44px; height: 44px; border-radius: 13px; background: var(--g-soft); color: var(--g-accent); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
            .tgd-sum-title { margin: 0; font-size: 16.5px; font-weight: 800; color: var(--g-text); }
            .tgd-sum-box { padding: 12px; border-radius: 12px; background: var(--g-inset); border: 1px solid var(--g-border); display: flex; flex-direction: column; gap: 7px; font-size: 13px; line-height: 1.65; color: var(--g-text); }
            .tgd-sum-box p { margin: 0; }
            .tgd-sum-next { padding: 9px 12px; border-radius: 11px; background: var(--g-soft); border: 1px solid var(--g-border); font-size: 12px; line-height: 1.55; color: var(--g-text); }
            .tgd-sum-next strong { color: var(--g-accent); font-weight: 800; }

            .tgd-role-pill-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 11px; border-radius: 11px; background: var(--g-inset); border: 1px solid var(--g-border); font-size: 12px; color: var(--g-muted); }
            .tgd-role-pill-row strong { color: var(--g-text); font-weight: 800; }
            .tgd-mini-link { border: 1px solid var(--g-border); background: var(--g-card); color: var(--g-accent); border-radius: 8px; padding: 4px 10px; font-size: 11.5px; font-weight: 800; cursor: pointer; }

            .tgd-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border-radius: 11px; background: var(--g-inset); border: 1px solid var(--g-border); margin: 10px 16px 0; flex-shrink: 0; }
            .tgd-tab { min-height: 38px; border: none; border-radius: 8px; background: transparent; color: var(--g-muted); font-size: 12.5px; font-weight: 800; cursor: pointer; }
            .tgd-tab.active { background: var(--g-solid); color: var(--g-on-accent); }

            .tgd-cheat-box { display: flex; flex-direction: column; gap: 7px; padding: 11px 12px; border-radius: 12px; background: var(--g-soft); border: 1px solid var(--g-border); }
            .tgd-cheat-row { font-size: 12.3px; line-height: 1.6; color: var(--g-text); }
            .tgd-cheat-row strong { color: var(--g-accent); font-weight: 800; }

            .tgd-faq-item { border: 1px solid var(--g-border); border-radius: 11px; background: var(--g-inset); overflow: hidden; }
            .tgd-faq-q { width: 100%; border: none; background: transparent; color: var(--g-text); padding: 11px 12px; text-align: right; font-size: 12.5px; font-weight: 800; line-height: 1.5; display: flex; align-items: center; justify-content: space-between; gap: 8px; cursor: pointer; }
            .tgd-faq-q svg { flex-shrink: 0; color: var(--g-muted); transition: transform 180ms var(--g-ease); }
            .tgd-faq-item.open .tgd-faq-q svg { transform: rotate(180deg); color: var(--g-accent); }
            .tgd-faq-a { display: none; padding: 0 12px 11px; font-size: 12px; line-height: 1.7; color: var(--g-muted); }
            .tgd-faq-item.open .tgd-faq-a { display: block; }

            .tgd-dots { display: flex; align-items: center; justify-content: center; gap: 5px; }
            .tgd-dot { width: 6px; height: 6px; border-radius: 99px; background: var(--g-border); transition: width 180ms var(--g-ease), background-color 180ms ease; }
            .tgd-dot.active { width: 18px; background: var(--g-solid); }

            .tgd-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 11px 16px calc(12px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--g-border); background: var(--g-card); flex-shrink: 0; }
            .tgd-btn { min-height: 44px; padding: 0 14px; border-radius: 11px; border: 1px solid var(--g-border); background: var(--g-inset); color: var(--g-text); font-size: 13px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; touch-action: manipulation; white-space: nowrap; transition: transform 120ms var(--g-ease), background-color 140ms ease; }
            .tgd-btn.sm { min-height: 38px; padding: 0 12px; font-size: 12.5px; border-radius: 10px; }
            .tgd-btn:active { transform: scale(.97); }
            .tgd-btn.primary { flex: 1; background: var(--g-solid); border-color: var(--g-solid); color: var(--g-on-accent); }
            .tgd-btn.primary:hover { background: var(--g-solid-hover); }
            .tgd-btn.ghost { background: transparent; border-color: transparent; color: var(--g-muted); padding: 0 9px; }

            html body > #tgd-tooltip {
                --g-tip-bg: var(--t-accent-solid, #35634e); --g-tip-fg: var(--t-on-accent, #fff);
                position: fixed !important; z-index: 2147483020 !important; max-width: 230px; padding: 7px 11px; border-radius: 10px;
                background: var(--g-tip-bg); color: var(--g-tip-fg); font-family: Vazirmatn, Tahoma, system-ui, sans-serif;
                font-size: 11.5px; font-weight: 700; line-height: 1.45; direction: rtl; box-shadow: 0 6px 20px rgba(0,0,0,.28);
                display: inline-flex !important; align-items: center; gap: 7px; cursor: pointer;
                opacity: 0; transform: translateY(6px); pointer-events: none; transition: opacity 180ms ease, transform 200ms var(--g-ease);
            }
            html body > #tgd-tooltip.is-show { opacity: 1; transform: translateY(0); pointer-events: auto; }
            #tgd-tooltip .tgd-tip-arrow { position: absolute; width: 9px; height: 9px; background: var(--g-tip-bg); transform: rotate(45deg); bottom: -4px; }
            #tgd-tooltip.is-left .tgd-tip-arrow { left: 16px; }
            #tgd-tooltip.is-right .tgd-tip-arrow { right: 16px; }

            html body > #tgd-toast {
                position: fixed !important; top: calc(16px + env(safe-area-inset-top, 0px)); left: 50%; z-index: 2147483644 !important;
                background: var(--t-card, #1b2520); color: var(--t-accent, #a1cfb6); border: 1px solid var(--t-accent, #a1cfb6);
                padding: 8px 16px; border-radius: 999px; font-family: Vazirmatn, Tahoma, sans-serif; font-size: 12.5px; font-weight: 800;
                box-shadow: 0 6px 20px rgba(0,0,0,.32); direction: rtl; pointer-events: none; opacity: 0; transform: translate(-50%, -10px);
                max-width: 92vw; text-align: center; transition: opacity 180ms ease, transform 200ms var(--g-ease);
            }
            html body > #tgd-toast.is-show { opacity: 1; transform: translate(-50%, 0); }

            @media (prefers-reduced-motion: reduce) {
                #tgd-overlay, #tgd-overlay *, #tgd-spot-root, #tgd-spot-root *, #tgd-fab, #tgd-tooltip, #tgd-toast { animation: none !important; transition-duration: .01ms !important; }
            }
            @media print { #tgd-overlay, #tgd-spot-root, #tgd-fab, #tgd-tooltip, #tgd-toast, #${MORE_BTN_ID} { display: none !important; } }
        `;
        document.head.appendChild(style);
    }

    /* ==================== ایجاد لایه‌های پایدار DOM ==================== */

    function ensureOverlay() {
        let ov = document.getElementById('tgd-overlay');
        if (ov) return ov;
        ov = document.createElement('section');
        ov.id = 'tgd-overlay';
        ov.setAttribute('aria-label', 'راهنمای tilo');
        ov.addEventListener('click', function (e) {
            if (e.target === ov) {
                if (state.view === 'role' || state.view === 'summary') {
                    saveStore(Object.assign({}, state.store, { seenOnboarding: true }));
                }
                close(true);
            }
        });
        document.body.appendChild(ov);
        return ov;
    }

    function ensureSpotRoot() {
        let root = document.getElementById('tgd-spot-root');
        if (root) return root;
        root = document.createElement('section');
        root.id = 'tgd-spot-root';
        root.setAttribute('aria-label', 'تور راهنمای تعاملی');
        root.innerHTML = '<div class="tgd-spot-backdrop"></div><div class="tgd-spot-ring" id="tgd-spot-ring" aria-hidden="true"></div><div class="tgd-spot-card" id="tgd-spot-card" role="dialog" aria-modal="true" aria-label="قدم راهنما"></div>';
        document.body.appendChild(root);
        return root;
    }

    function bindBtn(el, handler) {
        if (!el) return;
        el.onclick = function (e) {
            if (e) { e.preventDefault(); e.stopPropagation(); }
            handler();
        };
    }

    function skipAll() {
        saveStore(Object.assign({}, state.store, {
            seenOnboarding: true,
            role: normalizeRole(state.draftRole) || state.store.role,
            tourCompletedAt: state.store.tourCompletedAt || Date.now()
        }));
        close(true);
    }

    /* ==================== مرحله ۰: انتخاب نقش ==================== */

    function renderRoleView(ov) {
        const selected = normalizeRole(state.draftRole || state.store.role);
        ov.innerHTML = `<div class="tgd-dialog" role="dialog" aria-modal="true" aria-label="انتخاب نقش در Tilo">
            <div class="tgd-head">
                <div><h2 class="tgd-head-title">به Tilo خوش آمدی</h2><p class="tgd-head-sub">برای چی از اپ استفاده می‌کنی؟ راهنما را بر اساس آن می‌چینیم</p></div>
                <button type="button" class="tgd-icon-btn" id="tgd-role-close" aria-label="بستن">${ICONS.close}</button>
            </div>
            <div class="tgd-body">
                <p class="tgd-role-intro">یکی از گزینه‌ها را انتخاب کن تا اصطلاح‌ها و قدم‌های راهنما دقیقاً به درد کارت بخورد:</p>
                <div class="tgd-role-grid" id="tgd-role-grid" role="radiogroup" aria-label="انتخاب نقش">${ROLES.map(r => {
                    const active = selected === r.id;
                    return `<button type="button" role="radio" aria-checked="${active}" class="tgd-role-card ${active ? 'is-selected' : ''}" data-role="${r.id}">
                        <span class="tgd-role-ic">${r.icon}</span>
                        <span class="tgd-role-txt"><strong>${r.title}</strong><span>${r.desc}</span></span>
                        <span class="tgd-role-radio">${active ? ICONS.checkSm : ''}</span>
                    </button>`;
                }).join('')}</div>
                <p class="tgd-role-err" id="tgd-role-err" aria-live="polite"></p>
            </div>
            <div class="tgd-foot">
                <button type="button" class="tgd-btn ghost" id="tgd-role-skip">رد کردن</button>
                <button type="button" class="tgd-btn primary" id="tgd-role-confirm">شروع راهنما</button>
            </div>
        </div>`;

        bindBtn(ov.querySelector('#tgd-role-close'), skipAll);
        bindBtn(ov.querySelector('#tgd-role-skip'), skipAll);
        bindBtn(ov.querySelector('#tgd-role-confirm'), function () {
            const chosen = normalizeRole(state.draftRole || state.store.role);
            if (!chosen) {
                const grid = ov.querySelector('#tgd-role-grid');
                const err = ov.querySelector('#tgd-role-err');
                if (err) err.textContent = 'لطفاً اول یکی از نقش‌ها را انتخاب کن.';
                if (grid) { grid.classList.remove('tgd-shake'); void grid.offsetWidth; grid.classList.add('tgd-shake'); }
                return;
            }
            saveStore(Object.assign({}, state.store, { role: chosen }));
            openSpotlightTour();
        });

        ov.querySelectorAll('.tgd-role-card').forEach(function (cardBtn) {
            bindBtn(cardBtn, function () {
                const roleId = normalizeRole(cardBtn.getAttribute('data-role'));
                if (!roleId) return;
                state.draftRole = roleId;
                ov.querySelectorAll('.tgd-role-card').forEach(function (c) {
                    const isSel = c.getAttribute('data-role') === roleId;
                    c.classList.toggle('is-selected', isSel);
                    c.setAttribute('aria-checked', String(isSel));
                    const rd = c.querySelector('.tgd-role-radio');
                    if (rd) rd.innerHTML = isSel ? ICONS.checkSm : '';
                });
                const err = ov.querySelector('#tgd-role-err');
                if (err) err.textContent = '';
            });
        });
    }

    /* ==================== مرحله ۱: تور Spotlight واقعی ==================== */

    function clearSpotTimers() {
        cancelAnimationFrame(state.spotRaf);
        while (state.spotTimers.length) clearTimeout(state.spotTimers.pop());
    }

    function positionSpotlightElements() {
        const root = document.getElementById('tgd-spot-root');
        const ring = document.getElementById('tgd-spot-ring');
        const card = document.getElementById('tgd-spot-card');
        if (!root || !ring || !card || state.view !== 'tour') return;

        if (isAnyHostOverlayOpen()) { root.classList.add('is-paused'); return; }
        root.classList.remove('is-paused');

        const target = state.activeTarget;
        if (!target || !isElVisible(target)) {
            state.lastRingRect = null;
            root.classList.remove('is-targeted');
            root.classList.add('is-fallback');
            card.style.top = '';
            card.style.left = '';
            return;
        }

        const wasFallback = root.classList.contains('is-fallback');
        const vp = getViewport();
        const tr = target.getBoundingClientRect();
        const pad = 6;
        const rTop = Math.max(4 + vp.offsetTop, Math.round(tr.top - pad));
        const rLeft = Math.max(4 + vp.offsetLeft, Math.round(tr.left - pad));
        const rRight = Math.min(vp.offsetLeft + vp.w - 4, Math.round(tr.right + pad));
        const rBottom = Math.min(vp.offsetTop + vp.h - 4, Math.round(tr.bottom + pad));
        const rW = Math.max(24, rRight - rLeft);
        const rH = Math.max(24, rBottom - rTop);

        if (!state.spotFirstPaint && !wasFallback && state.lastRingRect) {
            const pr = state.lastRingRect;
            if (Math.abs(pr.t - rTop) < 2 && Math.abs(pr.l - rLeft) < 2 && Math.abs(pr.w - rW) < 2 && Math.abs(pr.h - rH) < 2) {
                return;
            }
        }
        state.lastRingRect = { t: rTop, l: rLeft, w: rW, h: rH };

        if (state.spotFirstPaint || wasFallback) {
            ring.style.transition = 'none';
            card.style.transition = 'none';
        }

        ring.style.top = `${rTop}px`;
        ring.style.left = `${rLeft}px`;
        ring.style.width = `${rW}px`;
        ring.style.height = `${rH}px`;
        const br = parseFloat(window.getComputedStyle(target).borderRadius);
        ring.style.borderRadius = `${Number.isFinite(br) && br >= 8 ? Math.min(br + 4, 24) : 14}px`;

        root.classList.remove('is-fallback');
        root.classList.add('is-targeted');

        const cardW = card.offsetWidth || Math.min(vp.w - 24, 390);
        const cardH = card.offsetHeight || 230;
        const gap = 14;
        const minTop = vp.offsetTop + 12;
        const maxTop = vp.offsetTop + vp.h - cardH - 16;
        const spaceAbove = rTop - minTop;
        const spaceBelow = (vp.offsetTop + vp.h - 16) - rBottom;
        let cTop = (spaceBelow >= cardH + gap || spaceBelow >= spaceAbove)
            ? Math.min(maxTop, rBottom + gap)
            : Math.max(minTop, rTop - cardH - gap);
        cTop = Math.max(minTop, Math.min(maxTop, cTop));
        let cLeft = Math.round(rLeft + rW / 2 - cardW / 2);
        cLeft = Math.max(vp.offsetLeft + 12, Math.min(vp.offsetLeft + vp.w - cardW - 12, cLeft));
        card.style.top = `${Math.round(cTop)}px`;
        card.style.left = `${Math.round(cLeft)}px`;

        if (state.spotFirstPaint || wasFallback) {
            void ring.offsetWidth;
            ring.style.transition = '';
            card.style.transition = '';
            state.spotFirstPaint = false;
        }
    }

    function renderSpotlightStep() {
        if (!state.tourSteps || !state.tourSteps.length) {
            showOverlayView('summary');
            return;
        }
        if (state.tourIndex < 0) state.tourIndex = 0;
        if (state.tourIndex >= state.tourSteps.length) {
            showOverlayView('summary');
            return;
        }

        const root = ensureSpotRoot();
        const card = root.querySelector('#tgd-spot-card');
        if (!card) return;

        const key = state.tourSteps[state.tourIndex];
        const roleData = getRoleData(getActiveRoleId());
        const copy = roleData.steps && roleData.steps[key];
        if (!copy) {
            if (state.tourIndex < state.tourSteps.length - 1) {
                state.tourIndex++;
                renderSpotlightStep();
            } else {
                showOverlayView('summary');
            }
            return;
        }

        const total = state.tourSteps.length;
        const isLast = state.tourIndex === total - 1;
        const target = findTargetForStep(key);
        state.activeTarget = target;
        state.lastRingRect = null;

        card.innerHTML = `<div class="tgd-sc-top">
                <span class="tgd-sc-meta">${toFaDigits(state.tourIndex + 1)} از ${toFaDigits(total)} · ${roleData.shortLabel}</span>
                <button type="button" class="tgd-icon-btn" id="tgd-spot-x" style="width:30px;height:30px;" aria-label="رد کردن تور">${ICONS.close}</button>
            </div>
            <h3 class="tgd-sc-title">${copy.title}</h3>
            <p class="tgd-sc-what">${copy.what}</p>
            <p class="tgd-sc-when"><strong>کی استفاده کنی؟</strong> ${copy.when}</p>
            <div class="tgd-sc-dots" aria-hidden="true">${state.tourSteps.map((_, i) => `<span class="tgd-dot ${i === state.tourIndex ? 'active' : ''}"></span>`).join('')}</div>
            <div class="tgd-sc-foot">
                <button type="button" class="tgd-btn sm ghost" id="tgd-spot-skip">رد کردن</button>
                <div class="tgd-sc-foot-right">
                    ${state.tourIndex > 0 ? '<button type="button" class="tgd-btn sm" id="tgd-spot-prev">قبلی</button>' : ''}
                    <button type="button" class="tgd-btn sm primary" id="tgd-spot-next">${isLast ? 'جمع‌بندی' : 'بعدی'}</button>
                </div>
            </div>`;

        bindBtn(card.querySelector('#tgd-spot-x'), skipAll);
        bindBtn(card.querySelector('#tgd-spot-skip'), skipAll);
        bindBtn(card.querySelector('#tgd-spot-prev'), function () {
            if (state.tourIndex > 0) {
                state.tourIndex--;
                renderSpotlightStep();
            }
        });
        bindBtn(card.querySelector('#tgd-spot-next'), function () {
            if (state.tourIndex < state.tourSteps.length - 1) {
                state.tourIndex++;
                renderSpotlightStep();
            } else {
                showOverlayView('summary');
            }
        });

        clearSpotTimers();
        if (target && isElVisible(target) && !isFixedOrInFixed(target)) {
            const tr = target.getBoundingClientRect();
            const vp = getViewport();
            if (tr.top < 60 || tr.bottom > vp.h - 96) {
                try { target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center', inline: 'nearest' }); } catch (_) {}
            }
        }
        positionSpotlightElements();
        requestAnimationFrame(() => {
            root.classList.add('is-visible');
            positionSpotlightElements();
        });
        state.spotTimers.push(setTimeout(positionSpotlightElements, 220));
        state.spotTimers.push(setTimeout(positionSpotlightElements, 460));
    }

    function openSpotlightTour() {
        hideOverlayLayerOnly(true);
        unlockBodyScroll();
        hideTooltip(false);
        clearTimeout(state.closeTimer);
        state.tourSteps = buildTourStepKeys();
        state.tourIndex = 0;
        state.spotFirstPaint = true;
        state.lastRingRect = null;
        state.view = 'tour';
        const root = ensureSpotRoot();
        root.classList.remove('is-paused');
        root.classList.add('is-mounted');
        try { document.body.classList.add('tgd-spot-open'); } catch (_) {}
        syncFabVisibility();
        renderSpotlightStep();
    }

    function hideSpotlightLayerOnly() {
        clearSpotTimers();
        state.activeTarget = null;
        state.lastRingRect = null;
        const root = document.getElementById('tgd-spot-root');
        if (root) root.classList.remove('is-visible', 'is-targeted', 'is-fallback', 'is-paused', 'is-mounted');
        try { document.body.classList.remove('tgd-spot-open'); } catch (_) {}
    }

    /* ==================== مرحله ۲: جمع‌بندی و دکمه شروع ==================== */

    function renderSummaryView(ov) {
        const roleData = getRoleData(getActiveRoleId());
        ov.innerHTML = `<div class="tgd-dialog" role="dialog" aria-modal="true" aria-label="جمع‌بندی و شروع">
            <div class="tgd-head">
                <div><h2 class="tgd-head-title">همه‌چیز آماده است</h2><p class="tgd-head-sub">نقش انتخابی: ${roleData.shortLabel}</p></div>
                <button type="button" class="tgd-icon-btn" id="tgd-sum-close" aria-label="بستن">${ICONS.close}</button>
            </div>
            <div class="tgd-body">
                <div class="tgd-sum-hero"><span class="tgd-sum-ic">${ICONS.check}</span><h3 class="tgd-sum-title">مسیر شروع تو مشخص شد</h3></div>
                <div class="tgd-sum-box"><p>${roleData.summaryLines[0]}</p><p>${roleData.summaryLines[1]}</p></div>
                <div class="tgd-sum-next">قدم اول پیشنهادی: <strong>${roleData.startActionLabel}</strong></div>
            </div>
            <div class="tgd-foot">
                <button type="button" class="tgd-btn ghost" id="tgd-sum-role">تغییر نقش</button>
                <button type="button" class="tgd-btn primary" id="tgd-sum-start">شروع کن</button>
            </div>
        </div>`;

        bindBtn(ov.querySelector('#tgd-sum-close'), skipAll);
        bindBtn(ov.querySelector('#tgd-sum-role'), function () {
            state.draftRole = normalizeRole(state.store.role);
            showOverlayView('role');
        });
        bindBtn(ov.querySelector('#tgd-sum-start'), function () {
            finishOnboarding(true);
        });
    }

    /* ==================== پنل راهنمای همیشگی (بازشده با «؟» یا «بخش‌های بیشتر») ==================== */

    function renderHelpView(ov) {
        const roleId = normalizeRole(state.store.role) || 'student';
        const hasChosenRole = Boolean(normalizeRole(state.store.role));
        const roleData = getRoleData(roleId);
        const roleObj = ROLES.find(r => r.id === roleId) || ROLES[0];
        const isStart = state.helpTab === 'start';
        const allFaqs = [roleData.faqExtra, ...COMMON_FAQS];

        const bodyHtml = isStart
            ? `<div class="tgd-role-pill-row"><span>نقش فعلی: <strong>${hasChosenRole ? roleObj.title : 'انتخاب نشده'}</strong></span><button type="button" class="tgd-mini-link" id="tgd-help-role">تغییر نقش</button></div>
               <div class="tgd-cheat-box" aria-label="تفاوت بخش‌ها">${roleData.cheatSheet.map(c => `<div class="tgd-cheat-row"><strong>${c.title}</strong> = ${c.desc}</div>`).join('')}</div>
               <div class="tgd-sum-box"><p>${roleData.summaryLines[0]}</p><p>${roleData.summaryLines[1]}</p></div>`
            : `<div class="tgd-role-pill-row"><span>پاسخ‌ها برای نقش: <strong>${roleData.shortLabel}</strong></span><button type="button" class="tgd-mini-link" id="tgd-help-role">تغییر نقش</button></div>
               <div style="display:flex;flex-direction:column;gap:8px;">${allFaqs.map((item, i) => `<div class="tgd-faq-item ${i === 0 ? 'open' : ''}"><button type="button" class="tgd-faq-q"><span>${item.q}</span>${ICONS.chevDown}</button><div class="tgd-faq-a">${item.a}</div></div>`).join('')}</div>`;

        ov.innerHTML = `<div class="tgd-dialog" role="dialog" aria-modal="true" aria-label="راهنمای Tilo">
            <div class="tgd-head">
                <div><h2 class="tgd-head-title">راهنمای Tilo</h2><p class="tgd-head-sub">مرجع سریع و تور تعاملی</p></div>
                <button type="button" class="tgd-icon-btn" id="tgd-help-x" aria-label="بستن">${ICONS.close}</button>
            </div>
            <div class="tgd-tabs" role="tablist">
                <button type="button" role="tab" class="tgd-tab ${isStart ? 'active' : ''}" id="tgd-tab-start" aria-selected="${isStart}">خلاصه و ابزارها</button>
                <button type="button" role="tab" class="tgd-tab ${!isStart ? 'active' : ''}" id="tgd-tab-faq" aria-selected="${!isStart}">سوالات پرتکرار</button>
            </div>
            <div class="tgd-body">${bodyHtml}</div>
            <div class="tgd-foot">
                <button type="button" class="tgd-btn" id="tgd-help-tour">${ICONS.reset}<span>شروع تور</span></button>
                <button type="button" class="tgd-btn primary" id="tgd-help-close">بستن</button>
            </div>
        </div>`;

        bindBtn(ov.querySelector('#tgd-help-x'), function () { close(true); });
        bindBtn(ov.querySelector('#tgd-help-close'), function () { close(true); });
        bindBtn(ov.querySelector('#tgd-help-role'), function () {
            state.draftRole = normalizeRole(state.store.role);
            showOverlayView('role');
        });
        bindBtn(ov.querySelector('#tgd-tab-start'), function () {
            state.helpTab = 'start';
            renderHelpView(ov);
        });
        bindBtn(ov.querySelector('#tgd-tab-faq'), function () {
            state.helpTab = 'faq';
            renderHelpView(ov);
        });
        bindBtn(ov.querySelector('#tgd-help-tour'), function () {
            if (normalizeRole(state.store.role)) openSpotlightTour();
            else showOverlayView('role');
        });
        ov.querySelectorAll('.tgd-faq-q').forEach(function (qBtn) {
            bindBtn(qBtn, function () {
                const box = qBtn.closest('.tgd-faq-item');
                if (box) box.classList.toggle('open');
            });
        });
    }

    /* ==================== مدیریت نمایش و API عمومی ==================== */

    function hideOverlayLayerOnly(immediate) {
        clearTimeout(state.closeTimer);
        const ov = document.getElementById('tgd-overlay');
        if (ov) {
            ov.classList.remove('is-visible');
            if (immediate) {
                ov.classList.remove('is-mounted');
            } else {
                state.closeTimer = setTimeout(() => {
                    if (state.view !== 'role' && state.view !== 'summary' && state.view !== 'help') {
                        ov.classList.remove('is-mounted');
                    }
                }, 180);
            }
        }
        try { document.body.classList.remove('tgd-open'); } catch (_) {}
    }

    function showOverlayView(viewName) {
        injectStyles();
        hideSpotlightLayerOnly();
        hideTooltip(false);
        clearTimeout(state.closeTimer);
        const ov = ensureOverlay();
        state.view = viewName;
        if (viewName === 'role') renderRoleView(ov);
        else if (viewName === 'summary') renderSummaryView(ov);
        else renderHelpView(ov);
        lockBodyScroll();
        try { document.body.classList.add('tgd-open'); } catch (_) {}
        ov.classList.add('is-mounted');
        syncFabVisibility();
        requestAnimationFrame(() => ov.classList.add('is-visible'));
    }

    function open(initialTab) {
        if (initialTab === 'faq' || initialTab === 'start') state.helpTab = initialTab;
        showOverlayView('help');
    }

    function startTour(overrideRole) {
        const validOverride = normalizeRole(overrideRole);
        if (validOverride) {
            state.draftRole = validOverride;
            saveStore(Object.assign({}, state.store, { role: validOverride }));
            openSpotlightTour();
            return;
        }
        const existingRole = normalizeRole(state.store.role);
        if (existingRole) { state.draftRole = existingRole; openSpotlightTour(); }
        else { state.draftRole = null; showOverlayView('role'); }
    }

    function close(immediate) {
        state.view = null;
        hideSpotlightLayerOnly();
        hideOverlayLayerOnly(Boolean(immediate));
        unlockBodyScroll();
        syncFabVisibility();
    }

    function reset() {
        saveStore(createDefaultStore());
        state.draftRole = null;
        hideTooltip(false);
        showOverlayView('role');
    }

    function finishOnboarding(runStartAction) {
        const chosen = getActiveRoleId();
        saveStore(Object.assign({}, state.store, { seenOnboarding: true, role: chosen, tourCompletedAt: Date.now() }));
        close(true);
        if (runStartAction) {
            setTimeout(() => {
                if (!performRoleStartAction(chosen)) showToast('از نوار پایین شروع کن');
            }, 220);
        }
    }

    /* ==================== دکمه دائمی «؟» + تزریق در «بخش‌های بیشتر» ==================== */

    function syncFabVisibility() {
        const fab = document.getElementById('tgd-fab');
        if (fab) fab.classList.toggle('is-hidden', Boolean(state.view) || isAnyHostOverlayOpen() || isMoreMenuOpen());
    }

    function positionGuideFab() {
        syncFabVisibility();
        const fab = document.getElementById('tgd-fab');
        if (!fab) return;
        const winH = window.innerHeight || 700, winW = window.innerWidth || 390;
        const navEl = document.querySelector('nav.soft-card');
        const martellEl = document.getElementById('tilo-martell-launcher') || document.getElementById('tltb-floating-launcher');
        const notesEl = document.getElementById('tn2-fab');

        let bottomPx = winW >= 768 ? 22 : 90;
        if (navEl && winW < 768) {
            const nr = navEl.getBoundingClientRect();
            if (nr.height > 0) bottomPx = Math.max(76, Math.round(winH - nr.top) + 12);
        }
        let rightPx = winW >= 768 ? 22 : 14;
        if (martellEl && isElVisible(martellEl)) {
            const mr = martellEl.getBoundingClientRect();
            if (mr.left > winW / 2) {
                bottomPx = Math.max(bottomPx, Math.round(winH - mr.top) + 10);
                rightPx = Math.max(14, Math.round(winW - mr.right));
            }
        }
        if (notesEl && isElVisible(notesEl)) {
            const nrr = notesEl.getBoundingClientRect();
            if (nrr.left > winW / 2) {
                const nTop = Math.round(winH - nrr.top) + 10;
                if (bottomPx < nTop && bottomPx + 38 > (winH - nrr.bottom)) bottomPx = Math.max(bottomPx, nTop);
            }
        }
        fab.style.right = `${rightPx}px`;
        fab.style.left = 'auto';
        fab.style.bottom = `calc(${bottomPx}px + env(safe-area-inset-bottom, 0px))`;
    }

    function mountFab() {
        if (!document.body) return;
        injectStyles();
        let fab = document.getElementById('tgd-fab');
        if (!fab) {
            fab = document.createElement('button');
            fab.type = 'button';
            fab.id = 'tgd-fab';
            fab.setAttribute('aria-label', 'راهنمای Tilo');
            fab.title = 'راهنمای Tilo و تغییر نقش';
            fab.innerHTML = ICONS.help;
            bindBtn(fab, function () { open('start'); });
            document.body.appendChild(fab);
        }
        positionGuideFab();
    }

    function injectIntoMoreMenu() {
        const ctx = findMoreMenuContext();
        if (!ctx || !ctx.listContainer || !ctx.sampleBtn) return false;
        const existing = document.getElementById(MORE_BTN_ID);
        if (existing && ctx.listContainer.contains(existing)) return true;
        if (existing) existing.remove();

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = MORE_BTN_ID;
        btn.setAttribute('data-tgd-more', '1');
        const cleanCls = (ctx.sampleBtn.className || '').split(/\s+/).filter(c => c && c !== 'is-active' && c !== 'active').join(' ');
        if (cleanCls) btn.className = cleanCls;
        btn.innerHTML = `${ICONS.help}<span>راهنمای Tilo و تغییر نقش</span>`;
        bindBtn(btn, function () {
            const closedHost = closeMoreMenu(findMoreMenuContext());
            setTimeout(() => open('start'), closedHost ? 45 : 0);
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

    /* ==================== تولتیپ یک‌باره برای دکمه عادت‌ها داخل تقویم ==================== */

    function hideTooltip(markSeen = true) {
        clearTimeout(state.tooltipTimer);
        if (markSeen && state.activeTooltipKey) {
            const tt = Object.assign({}, state.store.seenTooltips, { [state.activeTooltipKey]: true });
            saveStore(Object.assign({}, state.store, { seenTooltips: tt }));
        }
        state.activeTooltipKey = null;
        const tip = document.getElementById('tgd-tooltip');
        if (tip) {
            tip.classList.remove('is-show');
            setTimeout(() => { if (!state.activeTooltipKey && tip.parentNode) tip.remove(); }, 200);
        }
    }

    function maybeShowHabitsTooltip() {
        if (state.view || !state.store.seenOnboarding || !isCalendarOpen() || isHabitsOpen()) return;
        if (state.store.seenTooltips && state.store.seenTooltips.habits) return;
        const habFab = document.getElementById('thb-cal-fab');
        if (!habFab || !isElVisible(habFab) || state.activeTooltipKey === 'habits') return;

        injectStyles();
        hideTooltip(false);
        const rect = habFab.getBoundingClientRect();
        const vp = getViewport();
        const isLeft = (rect.left + rect.width / 2) < vp.w / 2;
        const tip = document.createElement('aside');
        tip.id = 'tgd-tooltip';
        tip.className = isLeft ? 'is-left' : 'is-right';
        tip.setAttribute('role', 'status');
        tip.innerHTML = '<span>عادت‌ها، روزانه و کارها اینجاست</span><span class="tgd-tip-arrow"></span>';
        tip.style.bottom = `${Math.max(12, Math.round(vp.h - rect.top) + 10)}px`;
        if (isLeft) { tip.style.left = `${Math.max(10, Math.round(rect.left))}px`; tip.style.right = 'auto'; }
        else { tip.style.right = `${Math.max(10, Math.round(vp.w - rect.right))}px`; tip.style.left = 'auto'; }
        tip.addEventListener('click', e => { e.stopPropagation(); hideTooltip(true); });
        habFab.addEventListener('click', () => { if (state.activeTooltipKey === 'habits') hideTooltip(true); }, { once: true });
        document.body.appendChild(tip);
        state.activeTooltipKey = 'habits';
        requestAnimationFrame(() => tip.classList.add('is-show'));
        state.tooltipTimer = setTimeout(() => hideTooltip(true), 7000);
    }

    /* ==================== API عمومی و راه‌اندازی ==================== */

    window.tiloGuide = { open, close, reset, startTour };

    let syncQueued = false;
    function scheduleSync() {
        if (syncQueued) return;
        syncQueued = true;
        requestAnimationFrame(() => {
            syncQueued = false;
            positionGuideFab();
            injectIntoMoreMenu();
            if (state.view === 'tour') positionSpotlightElements();
            if (state.activeTooltipKey === 'habits' && (!isCalendarOpen() || isHabitsOpen())) hideTooltip(false);
            else if (isCalendarOpen() && !isHabitsOpen() && state.store.seenOnboarding && !(state.store.seenTooltips && state.store.seenTooltips.habits)) {
                setTimeout(maybeShowHabitsTooltip, 350);
            }
        });
    }

    function boot() {
        injectStyles();
        mountFab();
        injectIntoMoreMenu();
        if (!state.store.seenOnboarding) {
            setTimeout(() => {
                if (!state.store.seenOnboarding && !state.view && !isAnyHostOverlayOpen()) {
                    state.draftRole = normalizeRole(state.store.role);
                    showOverlayView('role');
                }
            }, 480);
        }

        const obs = new MutationObserver(muts => {
            for (const m of muts) {
                const t = m.target;
                if (!t) continue;
                if (t.id === 'tgd-overlay' || t.id === 'tgd-spot-root' || t.id === 'tgd-fab' || t.id === 'tgd-tooltip' || t.id === 'tgd-toast' || t.id === MORE_BTN_ID) continue;
                if (t.closest && (t.closest('#tgd-overlay') || t.closest('#tgd-spot-root') || t.closest('#tgd-tooltip'))) continue;
                if (m.addedNodes && m.addedNodes.length === 1 && m.addedNodes[0].id === MORE_BTN_ID) continue;
                scheduleSync();
                break;
            }
        });
        if (document.body) obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

        const onViewportMove = e => {
            if (e && e.target && e.target.closest && e.target.closest('#tgd-spot-card')) return;
            positionGuideFab();
            if (state.view === 'tour') {
                cancelAnimationFrame(state.spotRaf);
                state.spotRaf = requestAnimationFrame(positionSpotlightElements);
            }
        };
        window.addEventListener('resize', onViewportMove);
        window.addEventListener('orientationchange', onViewportMove);
        window.addEventListener('scroll', onViewportMove, true);
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', onViewportMove);
        }

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && state.view) {
                e.preventDefault();
                if (state.view === 'role' || state.view === 'tour' || state.view === 'summary') {
                    saveStore(Object.assign({}, state.store, { seenOnboarding: true }));
                }
                close(true);
            }
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
