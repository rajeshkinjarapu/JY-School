// ═════════════════════════════════════════════════════════════════════════════
// SCHOOL WEBSITE — MULTI-PAGE ROUTER & BENCHMARKED SCHOOL MODULES
// Strict Light Theme • 3 Hero Pages • Full Width • Interactive Filters
// ═════════════════════════════════════════════════════════════════════════════

// 1. Mobile Drawer & Hero Slide Controls
window.toggleMobSub = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const isOpen = el.classList.contains('open');
    document.querySelectorAll('.mob-sub').forEach((s) => s.classList.remove('open'));
    if (!isOpen) el.classList.add('open');
};

window.closeMobileMenu = () => {
    const menu = document.getElementById('mobile-menu');
    const backdrop = document.getElementById('mobile-drawer-backdrop');
    const icon = document.getElementById('hamburger-icon');
    if (menu) menu.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
    if (icon) icon.className = 'fa-solid fa-bars text-base';
    document.body.style.overflow = '';
};

window.toggleMobileDrawer = () => {
    const menu = document.getElementById('mobile-menu');
    const backdrop = document.getElementById('mobile-drawer-backdrop');
    const icon = document.getElementById('hamburger-icon');
    if (!menu) return;
    const isOpen = menu.classList.toggle('open');
    if (backdrop) backdrop.classList.toggle('open', isOpen);
    if (icon) icon.className = isOpen ? 'fa-solid fa-xmark text-base' : 'fa-solid fa-bars text-base';
    document.body.style.overflow = isOpen ? 'hidden' : '';
};

let HERO_AUTO_TIMER = null;
let CURRENT_HERO_SLIDE = 1;
const getHeroSlideTotal = () => {
    const els = document.querySelectorAll('#hero-slides-container .hero-slide');
    return els.length > 0 ? els.length : 3;
};
window.switchHeroSlide = (slideNum, isAuto = false) => {
    const total = getHeroSlideTotal();
    const normalized = slideNum > total ? 1 : slideNum < 1 ? total : slideNum;
    CURRENT_HERO_SLIDE = normalized;
    if (!isAuto && HERO_AUTO_TIMER) {
        clearInterval(HERO_AUTO_TIMER);
        HERO_AUTO_TIMER = null;
    }
    for (let n = 1; n <= total; n++) {
        const slide = document.getElementById(`hero-slide-${n}`);
        const btn = document.getElementById(`slide-btn-${n}`);
        const dot = document.getElementById(`slide-dot-${n}`);
        const isCurrent = n === normalized;
        if (slide) {
            slide.classList.toggle('hidden-slide', !isCurrent);
            if (isCurrent && slide.dataset.slideBg) {
                const heroImgEl = document.getElementById('hero-image');
                if (heroImgEl) heroImgEl.src = slide.dataset.slideBg;
            }
        }
        if (btn) {
            btn.classList.toggle('bg-brandBlue', isCurrent);
            btn.classList.toggle('text-white', isCurrent);
            btn.classList.toggle('font-black', isCurrent);
            btn.classList.toggle('text-slate-600', !isCurrent);
            btn.classList.toggle('font-bold', !isCurrent);
        }
        if (dot) {
            dot.classList.toggle('bg-[#FACC15]', isCurrent);
            dot.classList.toggle('w-3.5', isCurrent);
            dot.classList.toggle('h-3.5', isCurrent);
            dot.classList.toggle('ring-2', isCurrent);
            dot.classList.toggle('ring-white/55', isCurrent);
            dot.classList.toggle('bg-white/90', !isCurrent);
            dot.classList.toggle('w-3', !isCurrent);
            dot.classList.toggle('h-3', !isCurrent);
        }
    }
};

window.prevHeroSlide = () => {
    const total = getHeroSlideTotal();
    const prev = CURRENT_HERO_SLIDE <= 1 ? total : CURRENT_HERO_SLIDE - 1;
    window.switchHeroSlide(prev, false);
};

window.nextHeroSlide = () => {
    const total = getHeroSlideTotal();
    const next = CURRENT_HERO_SLIDE >= total ? 1 : CURRENT_HERO_SLIDE + 1;
    window.switchHeroSlide(next, false);
};

// Interactive FAQ & Holiday & Transport Filters
window.toggleFaq = (btn) => {
    const body = btn.nextElementSibling;
    const icon = btn.querySelector('.faq-chevron');
    if (!body) return;
    const hidden = body.classList.toggle('hidden');
    if (icon) icon.style.transform = hidden ? 'rotate(0deg)' : 'rotate(180deg)';
};

let ACTIVE_FAQ_CAT = 'ALL';
window.filterFaqs = (cat) => {
    if (cat) {
        ACTIVE_FAQ_CAT = cat;
        document.querySelectorAll('#faq-cat-pills button').forEach((b) => {
            const match = b.dataset.cat === cat;
            b.classList.toggle('bg-brandBlue', match);
            b.classList.toggle('text-white', match);
            b.classList.toggle('bg-slate-100', !match);
            b.classList.toggle('text-slate-600', !match);
        });
    }
    const q = (document.getElementById('faq-search')?.value || '').trim().toLowerCase();
    document.querySelectorAll('.faq-item').forEach((el) => {
        const cMatch = ACTIVE_FAQ_CAT === 'ALL' || el.dataset.cat === ACTIVE_FAQ_CAT;
        const qMatch = !q || el.textContent.toLowerCase().includes(q);
        el.classList.toggle('hidden', !(cMatch && qMatch));
    });
};

let ACTIVE_HOL_CAT = 'ALL';
window.filterHolidays = (cat) => {
    if (cat) {
        ACTIVE_HOL_CAT = cat;
        document.querySelectorAll('#hol-cat-pills button').forEach((b) => {
            const match = b.dataset.cat === cat;
            b.classList.toggle('bg-brandBlue', match);
            b.classList.toggle('text-white', match);
            b.classList.toggle('bg-slate-100', !match);
            b.classList.toggle('text-slate-600', !match);
        });
    }
    const q = (document.getElementById('hol-search')?.value || '').trim().toLowerCase();
    document.querySelectorAll('#holiday-tbody tr').forEach((tr) => {
        const cMatch = ACTIVE_HOL_CAT === 'ALL' || tr.dataset.cat === ACTIVE_HOL_CAT;
        const qMatch = !q || tr.textContent.toLowerCase().includes(q);
        tr.classList.toggle('hidden', !(cMatch && qMatch));
    });
};

window.filterBusRoutes = () => {
    const q = (document.getElementById('bus-route-search')?.value || '').trim().toLowerCase();
    document.querySelectorAll('.bus-route-chip').forEach((el) => {
        el.classList.toggle('hidden', q && !el.textContent.toLowerCase().includes(q));
    });
};

window.filterSyllabus = (wing) => {
    document.querySelectorAll('#syllabus-cat-pills button').forEach((b) => {
        const match = b.dataset.wing === wing;
        b.classList.toggle('bg-brandBlue', match);
        b.classList.toggle('text-white', match);
        b.classList.toggle('bg-slate-100', !match);
        b.classList.toggle('text-slate-600', !match);
    });
    document.querySelectorAll('.syllabus-card').forEach((el) => {
        el.classList.toggle('hidden', wing !== 'ALL' && el.dataset.wing !== wing);
    });
};

window.filterGalleryMedia = (cat) => {
    document.querySelectorAll('#gallery-cat-pills button').forEach((b) => {
        const match = b.dataset.cat === cat;
        b.classList.toggle('bg-brandBlue', match);
        b.classList.toggle('text-white', match);
        b.classList.toggle('bg-slate-100', !match);
        b.classList.toggle('text-slate-600', !match);
    });
    document.querySelectorAll('#page-media-grid .gallery-media-item').forEach((el) => {
        const tags = String(el.dataset.gcat || '').split(',');
        el.classList.toggle('hidden', cat !== 'ALL' && !tags.includes(cat));
    });
};

// 2. Clean Zero-Waste Sub-Page Top Strip (Disabled completely across all pages)
const pageBanner = () => '';

const FAQ_ITEMS = [
    ['ADMISSIONS', `What classes and academic streams are offered at ${window.SCHOOL_NAME_TITLE}?`, 'We offer English Medium Co-Education from Nursery, LKG, UKG, and Classes I to X, paired with integrated IIT-JEE, NEET, Navodaya (JNVST), and Olympiad foundation batches.'],
    ['ADMISSIONS', 'How can parents apply for admission online?', 'Go to Admission > Admission Registration, fill in student and parent details (with optional passport photo), and submit. You receive an instant Application ID and can track status anytime via mobile number.'],
    ['FEES', 'How do parents pay school fees online from this website?', 'Click "Pay Fees Online" in the header or bottom navigation bar, verify your child using Roll No & Date of Birth, select the fee installment, pay via School UPI QR or Bank Transfer, and submit UTR + payment screenshot.'],
    ['FEES', 'Are merit scholarships and sibling concessions available?', 'Yes! Merit rankers via JY Talent Search Exam (JYTSE), State/Olympiad winners, and families with siblings studying in our campus are eligible for structured fee concessions.'],
    ['ACADEMICS', 'What is the daily school schedule and evaluation system?', 'School operates Monday–Saturday (8:45 AM – 3:45 PM, up to 4:30 PM for senior foundation batches). Evaluation follows AP CCE (FA-1 to FA-4, SA-1 & SA-2) alongside weekly OMR & CBT competitive tests.'],
    ['TRANSPORT', 'Is GPS-tracked school bus transport available for nearby villages?', 'Yes! Our verified bus fleet covers Narasannapeta Town, Polaki, Jalumuru, Kotabommali, Sarubujjili, Urlam, and nearby villages with dedicated drivers and attendants.'],
    ['ACADEMICS', 'How do parents stay updated on attendance, homework, and marks?', `Every family gets access to the ${window.SCHOOL_SHORT_NAME} ERP Web & Mobile App for real-time attendance, daily homework, gate pass notifications, exam marks, and fee receipts.`],
];

const HOLIDAY_ROWS = [
    ['June 12', 'School Re-opening Day (Session Start)', 'ACADEMIC', 'bg-indigo-50 text-brandBlue'],
    ['August 15', 'Independence Day Flag Hoisting & Cultural Event', 'NATIONAL', 'bg-orange-50 text-brandOrange'],
    ['September 05', 'Teachers\' Day & Sri Vinayaka Chavithi', 'FESTIVAL', 'bg-emerald-50 text-emerald-700'],
    ['October 02', 'Mahatma Gandhi Jayanti', 'NATIONAL', 'bg-orange-50 text-brandOrange'],
    ['October (10 Days)', 'Dasara / Vijaya Dashami Term Vacation', 'BREAK', 'bg-amber-50 text-amber-700'],
    ['November', 'Deepavali Festival Holiday', 'FESTIVAL', 'bg-emerald-50 text-emerald-700'],
    ['December 25', 'Christmas Holiday', 'FESTIVAL', 'bg-emerald-50 text-emerald-700'],
    ['January (8 Days)', 'Makar Sankranti / Pongal Holidays', 'BREAK', 'bg-amber-50 text-amber-700'],
    ['January 26', 'Republic Day Parade & Awards Ceremony', 'NATIONAL', 'bg-orange-50 text-brandOrange'],
    ['March / April', 'Ugadi & Annual Final Examinations (SA-2)', 'ACADEMIC', 'bg-indigo-50 text-brandBlue'],
];

const BUS_CORRIDORS = [
    'Narasannapeta Town & Wards', 'Polaki & Priyagraharam', 'Jalumuru & Challavanipeta',
    'Kotabommali', 'Sarubujjili', 'Urlam & Mabagam', 'Madapam & Makivalasa',
    'Komarthi & Satyavaram', 'Karavanja & Nadagam', 'Potnuru & Thamminaidupeta',
    'Susaram & Dola', 'Ampolu & Temburu', 'Komanapalli & Nimzada'
];

// 3. Dedicated Page Templates
const renderEventRegistrationPage = (eventSlug = 'srinivasa-ramanujan-talent-test') => `
        <section class="min-h-screen lg:min-h-[calc(100dvh-var(--site-header-h,114px))] bg-gradient-to-br from-[#F8FAFF] via-[#FFFDF7] to-[#EEF2FF] py-3 sm:py-5" data-event-slug="${eventSlug}">
            <div class="screen-fit space-y-3 sm:space-y-4">
                <!-- Simple Compact Image + Heading Header -->
                <div id="exam-reg-meta" class="bg-white border border-indigo-200/80 rounded-2xl shadow-[0_6px_20px_rgba(12,46,122,0.05)] overflow-hidden">
                    <div id="exam-reg-accent-bar" class="h-1 bg-gradient-to-r from-[#0C2E7A] via-[#F59E0B] to-[#C81E1E]"></div>
                    <div class="px-3.5 py-2.5 sm:px-5 sm:py-3.5 flex items-center justify-between gap-3 sm:gap-4">
                        <div class="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                            <!-- Portrait / Event Image -->
                            <div id="exam-reg-portrait-wrap" class="relative shrink-0">
                                <div class="w-14 h-16 sm:w-20 sm:h-24 rounded-xl overflow-hidden border-2 border-amber-300 bg-gradient-to-b from-[#FFFBEB] to-[#EFF6FF] shadow-xs p-0.5">
                                    <img id="exam-reg-hero-img"
                                         src="${eventSlug === 'srinivasa-ramanujan-talent-test' ? 'https://upload.wikimedia.org/wikipedia/commons/c/c1/Srinivasa_Ramanujan_-_OPC_-_1.jpg' : './ramanujan-tribute.svg'}"
                                         onerror="this.onerror=null; this.src='./ramanujan-tribute.svg';"
                                         alt="Event Portrait"
                                         class="w-full h-full object-cover object-top rounded-[9px]">
                                </div>
                            </div>

                            <!-- Simple Bold Event Heading + Date -->
                            <div class="min-w-0 flex-1 space-y-0.5">
                                <h1 id="exam-reg-title" class="text-[16px] sm:text-2xl font-black text-slate-900 leading-snug tracking-tight">
                                    ${eventSlug === 'srinivasa-ramanujan-talent-test' ? 'Srinivasa Ramanujan Mathematics Talent Test' : 'Loading Event Registration...'}
                                </h1>
                                <p id="exam-reg-mobile-sched" class="text-[11px] sm:text-xs font-bold text-amber-800">
                                    22 Dec 2026 &bull; 10:00 AM - 12:00 PM
                                </p>
                            </div>
                        </div>

                        <!-- Compact Desktop Date Highlight -->
                        <div id="exam-reg-countdown-box" class="hidden md:flex px-4 py-2 rounded-xl bg-amber-50/70 border border-amber-200/80 flex-col items-center justify-center text-center shrink-0">
                            <div class="text-[9px] font-black uppercase tracking-wider text-amber-800">Exam Date</div>
                            <div id="exam-reg-date-badge" class="text-sm font-black text-[#0C2E7A]">22 Dec 2026</div>
                            <div id="exam-reg-time-badge" class="text-[10.5px] font-bold text-slate-700">10:00 AM - 12:00 PM</div>
                        </div>
                    </div>
                </div>

                <!-- Event Not Found Box -->
                <div id="exam-reg-not-found-box" class="hidden bg-white border-2 border-rose-200 rounded-3xl p-8 text-center space-y-3 shadow-xs">
                    <div class="w-12 h-12 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center"><i class="fa-solid fa-triangle-exclamation text-xl"></i></div>
                    <h3 class="text-lg font-black text-slate-900">Registration Event Not Found</h3>
                    <p class="text-xs text-slate-600 max-w-md mx-auto">The requested event link may have expired or been renamed. Browse all currently open events below.</p>
                    <div class="flex flex-wrap justify-center gap-2 pt-1">
                        <a href="#/events" onclick="navigateTo('/events'); return false;" class="px-5 py-2.5 rounded-xl bg-brandBlue text-white text-xs font-black">View Active Events</a>
                        <a href="#/home" onclick="navigateTo('/home'); return false;" class="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-black">Back to Home</a>
                    </div>
                </div>

                <!-- Closed Window Box -->
                <div id="exam-reg-closed-box" class="hidden bg-white border-2 border-amber-200 rounded-3xl p-6 text-center space-y-3 shadow-xs">
                    <div class="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center"><i class="fa-solid fa-lock text-xl"></i></div>
                    <h3 class="text-lg font-black text-slate-900">Registration Window Closed</h3>
                    <p class="text-xs text-slate-600 max-w-lg mx-auto">Online registrations for this event are closed. Already registered candidates can still download their Hall Ticket / Pass below.</p>
                    <div class="flex flex-wrap justify-center gap-2 pt-1">
                        <a href="#/events" onclick="navigateTo('/events'); return false;" class="px-5 py-2.5 rounded-xl bg-brandBlue text-white text-xs font-black">Browse Other Events</a>
                        <a href="#/home" onclick="navigateTo('/home'); return false;" class="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-black">Back to Home</a>
                    </div>
                </div>

                <!-- Open Registration Grid -->
                <div id="exam-reg-open-wrapper" class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <!-- Main Form Card (8 cols, expands to 12 when Free Event!) -->
                    <div id="exam-reg-form-card" class="lg:col-span-8 bg-white border border-slate-200/90 rounded-3xl shadow-sm overflow-hidden">
                        <div class="px-4 py-3.5 sm:px-6 sm:py-4 bg-gradient-to-r from-[#EEF2FF] via-[#F8FAFC] to-[#ECFDF5] border-b border-slate-100 flex items-center justify-between gap-2">
                            <div class="flex items-center gap-3">
                                <span class="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#1E40AF] to-[#4F46E5] text-[#FACC15] flex items-center justify-center shadow-sm shrink-0">
                                    <i class="fa-solid fa-file-pen text-sm"></i>
                                </span>
                                <div>
                                    <h2 class="text-sm sm:text-base font-black text-slate-900 leading-tight">Candidate Registration Form</h2>
                                    <p id="exam-reg-form-sub" class="text-[10.5px] font-semibold text-slate-500">Fill candidate details for your official Hall Ticket</p>
                                </div>
                            </div>
                            <div class="flex items-center gap-2">
                                <a href="#/events" onclick="navigateTo('/events'); return false;" class="hidden sm:inline-flex items-center px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-100 text-brandBlue text-[11px] font-bold hover:bg-indigo-100 transition">
                                    <i class="fa-solid fa-grid-2 mr-1"></i>All Events
                                </a>
                                <a href="#/home" onclick="navigateTo('/home'); return false;" class="hidden sm:inline-flex items-center px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-[11px] font-bold hover:bg-slate-50 transition">
                                    <i class="fa-solid fa-arrow-left mr-1"></i>Home
                                </a>
                            </div>
                        </div>

                        <form id="exam-reg-form" class="p-4 sm:p-6 space-y-4">
                            <!-- Free Registration Info Banner (shown automatically when Free Event) -->
                            <div id="er-free-entry-banner" class="hidden p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-extrabold flex items-center gap-2.5">
                                <i class="fa-solid fa-badge-check text-emerald-600 text-base"></i>
                                <span>Free Open Registration — No fee payment required!</span>
                            </div>

                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div class="sm:col-span-2">
                                    <label class="block text-[11.5px] sm:text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-1.5">
                                        <i class="fa-solid fa-user text-indigo-500 mr-1.5"></i>Student Full Name *
                                    </label>
                                    <input id="er-studentName" required type="text" oninput="this.value = this.value.toUpperCase()" placeholder="Enter student full name" class="w-full px-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-bold uppercase text-slate-900 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition">
                                </div>
                                <div id="er-wrap-gender">
                                    <label class="block text-[11.5px] sm:text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-1.5">
                                        <i class="fa-solid fa-venus-mars text-indigo-500 mr-1.5"></i>Gender
                                    </label>
                                    <select id="er-gender" class="w-full px-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition">
                                        <option value="MALE">Male</option>
                                        <option value="FEMALE">Female</option>
                                    </select>
                                </div>
                                <div id="er-wrap-dob">
                                    <label class="block text-[11.5px] sm:text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-1.5">
                                        <i class="fa-solid fa-cake-candles text-amber-500 mr-1.5"></i>Date of Birth
                                    </label>
                                    <input id="er-dob" type="date" class="w-full px-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition">
                                </div>
                                <div>
                                    <label class="block text-[11.5px] sm:text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-1.5">
                                        <i class="fa-solid fa-user-tie text-indigo-500 mr-1.5"></i>Father / Guardian Name *
                                    </label>
                                    <input id="er-fatherName" required type="text" oninput="this.value = this.value.toUpperCase()" placeholder="Enter father full name" class="w-full px-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-bold uppercase text-slate-900 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition">
                                </div>
                                <div id="er-wrap-motherName">
                                    <label class="block text-[11.5px] sm:text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-1.5">
                                        <i class="fa-solid fa-person-dress text-rose-500 mr-1.5"></i>Mother Name
                                    </label>
                                    <input id="er-motherName" type="text" oninput="this.value = this.value.toUpperCase()" placeholder="Enter mother full name" class="w-full px-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-bold uppercase text-slate-900 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition">
                                </div>
                                <div>
                                    <label class="block text-[11.5px] sm:text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-1.5">
                                        <i class="fa-brands fa-whatsapp text-emerald-600 mr-1.5"></i>Parent Mobile / WhatsApp *
                                    </label>
                                    <input id="er-phone" required type="tel" maxlength="12" placeholder="10-digit WhatsApp number" class="w-full px-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition">
                                </div>
                                <div class="grid grid-cols-2 gap-3" id="er-class-medium-row">
                                    <div id="er-wrap-classStudying" class="col-span-1">
                                        <label class="block text-[11.5px] sm:text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-1.5">
                                            <i class="fa-solid fa-graduation-cap text-indigo-500 mr-1.5"></i>Class *
                                        </label>
                                        <select id="er-classStudying" required class="w-full px-3.5 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15">
                                            <option value="Class 3">Class 3</option><option value="Class 4">Class 4</option>
                                            <option value="Class 5">Class 5</option><option value="Class 6">Class 6</option>
                                            <option value="Class 7">Class 7</option><option value="Class 8">Class 8</option>
                                            <option value="Class 9">Class 9</option><option value="Class 10">Class 10</option>
                                        </select>
                                    </div>
                                    <div id="er-wrap-medium">
                                        <label class="block text-[11.5px] sm:text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-1.5">
                                            <i class="fa-solid fa-book-open text-sky-500 mr-1.5"></i>Medium
                                        </label>
                                        <select id="er-medium" class="w-full px-3.5 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15">
                                            <option value="English">English</option>
                                            <option value="Telugu">Telugu</option>
                                        </select>
                                    </div>
                                </div>
                                <div id="er-wrap-schoolName">
                                    <label class="block text-[11.5px] sm:text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-1.5">
                                        <i class="fa-solid fa-school text-sky-600 mr-1.5"></i>Current School Name *
                                    </label>
                                    <input id="er-schoolName" required type="text" value="" oninput="this.value = this.value.toUpperCase()" placeholder="Enter current school name" class="w-full px-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-bold uppercase text-slate-900 outline-none focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 transition">
                                </div>
                                <div id="er-wrap-village">
                                    <label class="block text-[11.5px] sm:text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-1.5">
                                        <i class="fa-solid fa-location-dot text-rose-500 mr-1.5"></i>Village / Town *
                                    </label>
                                    <input id="er-village" required type="text" oninput="this.value = this.value.toUpperCase()" placeholder="Enter Village / Town name" class="w-full px-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-bold uppercase text-slate-900 outline-none focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 transition">
                                </div>
                                <div id="er-wrap-referenceTeacher" class="sm:col-span-2">
                                    <label class="block text-[11.5px] sm:text-xs font-extrabold text-slate-700 uppercase tracking-wide mb-1.5">
                                        <i class="fa-solid fa-chalkboard-user text-indigo-600 mr-1.5"></i>Reference Teacher Name
                                    </label>
                                    <input id="er-referenceTeacher" type="text" oninput="this.value = this.value.toUpperCase()" placeholder="Enter reference teacher name (Optional)" class="w-full px-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-bold uppercase text-slate-900 outline-none focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 transition">
                                </div>
                            </div>

                            <!-- Dynamic Custom Extra Questions Container -->
                            <div id="er-custom-fields-container" class="hidden grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1"></div>

                            <!-- Inline Mobile-Friendly UPI Quick Pay Bar -->
                            <div id="er-inline-pay-box" class="lg:hidden p-4 rounded-2xl bg-gradient-to-r from-[#ECFDF5] via-[#F0FDF4] to-[#EFF6FF] border border-emerald-200 space-y-3 shadow-2xs">
                                <div class="flex items-center justify-between gap-2">
                                    <div>
                                        <div class="flex items-center gap-1.5">
                                            <i class="fa-solid fa-indian-rupee-sign text-emerald-600 text-xs"></i>
                                            <span class="text-xs font-black uppercase text-emerald-800">Registration Fee</span>
                                        </div>
                                        <div class="text-xs font-bold text-slate-700 mt-1">UPI: <strong id="er-inline-upi-id" class="text-brandBlue">jyschool@upi</strong></div>
                                    </div>
                                    <span id="er-inline-fee" class="px-4 py-1.5 rounded-xl bg-white border border-emerald-200 text-xl font-black text-emerald-700 shadow-2xs">&#8377;50</span>
                                </div>
                                <div class="flex flex-col items-center gap-2 pt-1">
                                    <div id="er-inline-qr-wrap" class="w-44 h-44 bg-white border border-emerald-200 rounded-2xl flex items-center justify-center p-2 shadow-2xs">
                                        <span class="text-xs font-semibold text-slate-500">UPI QR Loading...</span>
                                    </div>
                                    <p class="text-[10.5px] font-bold text-slate-600 text-center"><i class="fa-solid fa-qrcode text-emerald-600 mr-1"></i>Scan this QR with PhonePe / GPay / any UPI app to pay</p>
                                </div>
                            </div>

                            <!-- UTR & Payment Screenshot -->
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div id="er-utr-wrap" class="p-3.5 rounded-2xl bg-[#ECFDF5]/60 border border-emerald-200/80">
                                    <label class="block text-[11.5px] font-black text-emerald-900 uppercase mb-1.5">
                                        <i class="fa-solid fa-hashtag text-emerald-600 mr-1"></i>UTR / Payment Reference No
                                    </label>
                                    <input id="er-utrNumber" type="text" oninput="this.value = this.value.toUpperCase()" placeholder="12-digit UPI / UTR No" class="w-full px-4 py-3 bg-white border border-emerald-200 rounded-xl text-sm font-bold uppercase text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition">
                                </div>

                                <div id="er-screenshot-wrap" class="p-3.5 rounded-2xl bg-[#F8FAFF] border border-dashed border-emerald-300">
                                    <div class="flex items-center justify-between gap-1 mb-1.5">
                                        <label class="text-[11.5px] font-black text-slate-700 uppercase">
                                            <i class="fa-solid fa-receipt text-emerald-600 mr-1"></i>Payment Screenshot *
                                        </label>
                                        <span id="er-screenshot-status" class="text-[10px] font-bold text-emerald-700"></span>
                                    </div>
                                    <input id="er-screenshot-file" type="file" accept="image/*" class="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold cursor-pointer">
                                </div>
                            </div>

                            <button type="submit" id="er-submit-btn" class="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-[#1E40AF] via-[#4F46E5] to-[#0D9488] hover:opacity-95 text-white text-sm sm:text-base font-black shadow-lg shadow-indigo-500/20 transition cursor-pointer flex items-center justify-center gap-2.5">
                                <i class="fa-solid fa-paper-plane"></i><span>Register &amp; Submit Application</span>
                            </button>
                        </form>
                        <div id="exam-reg-result" class="px-4 sm:px-6 pb-5"></div>
                    </div>

                    <!-- Desktop Payment & Info Panel -->
                    <div id="exam-reg-side-panel" class="hidden lg:block lg:col-span-4 space-y-4">
                        <div id="exam-reg-upi-card" class="bg-white border border-emerald-200 rounded-3xl p-5 space-y-3 text-center shadow-xs">
                            <span class="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase">Registration Fee Payment</span>
                            <div id="er-fee-display" class="text-3xl font-black text-emerald-700">&#8377;50</div>
                            <div id="er-qr-wrap" class="mx-auto w-44 h-44 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-center p-2 shadow-2xs">
                                <span class="text-xs font-semibold text-slate-500">UPI QR Loading...</span>
                            </div>
                            <div class="flex items-center justify-center gap-2 pt-1">
                                <span class="px-3 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-black text-brandBlue" id="er-upi-id">jyschool@upi</span>
                                <button id="er-copy-upi-btn" type="button" onclick="copyText(document.getElementById('er-upi-id').textContent, this)" class="px-3 py-1 rounded-lg bg-brandBlue text-white text-[11px] font-black cursor-pointer">
                                    <i class="fa-solid fa-copy mr-1"></i>Copy
                                </button>
                            </div>
                            <a id="er-upi-deeplink" href="#" class="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-2 transition">
                                <i class="fa-solid fa-hand-pointer"></i>Click Here to Pay via UPI App
                            </a>
                        </div>

                        <div id="exam-reg-poster-wrap" class="hidden bg-white border border-indigo-100 rounded-3xl p-3 shadow-xs">
                            <img id="exam-reg-poster-img" src="" alt="Event Poster" class="w-full rounded-2xl object-cover">
                        </div>

                        <div class="bg-gradient-to-br from-[#FFFBEB] via-white to-[#EEF2FF] border border-amber-200/80 rounded-3xl p-4 sm:p-5 space-y-2.5 text-xs">
                            <h4 class="font-black text-slate-900 flex items-center gap-1.5">
                                <i class="fa-solid fa-trophy text-amber-500"></i>Highlights &amp; Merit Awards
                            </h4>
                            <p id="exam-reg-prizes" class="text-slate-600 leading-relaxed">Top rankers receive Cash Prizes, Medals, Merit Certificates &amp; Scholarships.</p>
                            <a id="exam-reg-wa-help" href="https://wa.me/917661811121?text=Hello%20JY%20School!%20I%20need%20help%20with%20Event%20Registration." target="_blank" rel="noopener" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black flex items-center justify-center gap-2 transition">
                                <i class="fa-brands fa-whatsapp text-sm"></i> WhatsApp Event Helpdesk
                            </a>
                        </div>
                    </div>
                </div>

                <!-- Already Registered? Hall Ticket & Result Download by Mobile Number -->
                <div class="bg-white border border-indigo-100 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div>
                            <h3 class="text-xs sm:text-sm font-black text-slate-900">
                                <i class="fa-solid fa-ticket text-brandBlue mr-1.5"></i>Already Registered? Download Verified Hall Ticket
                            </h3>
                            <p class="text-[11px] text-slate-500">Enter your registered 10-digit Mobile Number (or Hall Ticket No) to download your QR-verified Hall Ticket.</p>
                        </div>
                        <form id="er-lookup-form" class="flex items-center gap-2 w-full sm:w-auto">
                            <input id="er-lookup-query" type="text" required placeholder="Enter Mobile Number..." class="flex-1 sm:w-56 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-brandBlue focus:bg-white">
                            <button type="submit" class="px-4 py-2 rounded-xl bg-brandBlue hover:bg-[#082463] text-white text-xs font-black cursor-pointer shrink-0">
                                <i class="fa-solid fa-magnifying-glass mr-1"></i>Get Hall Ticket
                            </button>
                        </form>
                    </div>
                    <div id="er-lookup-result"></div>
                </div>
            </div>
        </section>
    `;

const KNOWN_ANCHORS = new Set(['home', 'hero-page-2', 'hero-page-3', 'about-vision', 'principal-section']);

const resolveEventSlugFromRoute = (route) => {
    if (route === '/srinivasa-ramanujan-talent-test') return 'srinivasa-ramanujan-talent-test';
    if (route.startsWith('/events/')) return route.slice('/events/'.length).replace(/\/+$/, '');
    if (!PAGE_TEMPLATES[route] && route !== '/home') {
        const clean = route.replace(/^\/+|\/+$/g, '');
        if (clean && !clean.includes('/') && !KNOWN_ANCHORS.has(clean)) {
            return clean;
        }
    }
    return null;
};

const PAGE_TEMPLATES = {
    // ─────────────────────────────────────────────────────────────────────
    // ABOUT US SECTION DEDICATED PAGES
    // ─────────────────────────────────────────────────────────────────────
    '/about/vision': () => `
        <section class="vm-screen-section relative overflow-hidden bg-[#F4F7FF]">
            <div class="pointer-events-none absolute inset-0">
                <div class="absolute -top-24 -left-24 w-[24rem] h-[24rem] rounded-full bg-amber-200/35 blur-3xl"></div>
                <div class="absolute -bottom-28 -right-24 w-[26rem] h-[26rem] rounded-full bg-blue-300/35 blur-3xl"></div>
                <div class="absolute inset-0 opacity-[0.3]" style="background-image:radial-gradient(#c7d2fe 1px, transparent 1px); background-size:24px 24px;"></div>
            </div>

            <div class="relative flex-1 grid grid-cols-1 lg:grid-cols-2 gap-3.5 lg:gap-5 lg:min-h-0">

                <!-- OUR VISION -->
                <article class="vm-card-shell relative overflow-hidden bg-gradient-to-br from-[#FFFDF7] via-white to-[#FFF8EB] border border-amber-200/90 shadow-[0_22px_50px_-30px_rgba(180,83,9,0.42)] flex flex-col lg:min-h-0">
                    <div class="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#FDE68A] via-[#F59E0B] to-[#D97706]"></div>
                    <div class="absolute -top-14 -right-14 w-44 h-44 rounded-full bg-amber-100/70 blur-2xl pointer-events-none"></div>
                    <i class="fa-solid fa-eye absolute -bottom-7 -right-5 text-[9rem] leading-none text-amber-100/55 pointer-events-none"></i>

                    <div class="vm-card-inner relative">
                        <!-- Header -->
                        <div class="flex items-center justify-between gap-3 shrink-0">
                            <div class="flex items-center gap-3 min-w-0">
                                <div class="vm-icon-box bg-gradient-to-br from-[#F59E0B] to-[#B45309] text-white flex items-center justify-center shadow-[0_10px_22px_-10px_rgba(245,158,11,0.75)] ring-4 ring-amber-50 shrink-0">
                                    <i class="fa-solid fa-eye"></i>
                                </div>
                                <div class="min-w-0">
                                    <span class="vm-eyebrow block font-black uppercase text-amber-700">Our Direction</span>
                                    <h1 class="vm-heading font-display font-black text-slate-900 mt-0.5 truncate">Our School Vision</h1>
                                </div>
                            </div>
                            <span class="vm-num-badge hidden sm:inline-flex items-center justify-center rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-black shrink-0">01</span>
                        </div>

                        <!-- Highlight Lead Quote -->
                        <div class="vm-quote-box bg-amber-50/85 border-l-4 border-amber-500 shrink-0">
                            <p id="page-vision-text" class="text-slate-900 font-extrabold m-0">
                                Being a benchmark school in Andhra Pradesh for academic excellence, competitive readiness, and smart digital mentorship.
                            </p>
                        </div>

                        <!-- Body Description -->
                        <p class="vm-body-copy text-slate-600 m-0">
                            At JY School, every classroom is built to turn curiosity into understanding. We set high academic standards, use activity-based teaching, and give each child personal attention from Nursery to Class X. Our goal is to prepare every student for competitive exams and for life beyond school.
                        </p>

                        <!-- Focus Pills (Compact 3-Col Grid) -->
                        <div class="shrink-0">
                            <span class="vm-sublabel block font-black uppercase text-amber-700">What We Focus On</span>
                            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                ${[
                                    'Concept clarity before rote learning',
                                    'Smart classrooms and digital labs',
                                    'Personal mentoring for every student'
                                ].map((item) => `
                                    <div class="vm-focus-chip flex items-start gap-2 bg-white/95 border border-amber-200/85 shadow-2xs font-bold text-slate-800">
                                        <i class="fa-solid fa-circle-check text-amber-500 mt-0.5 shrink-0"></i>
                                        <span>${item}</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>

                        <!-- Tags + Card Footer -->
                        <div class="mt-auto shrink-0 space-y-2">
                            <div class="flex flex-wrap gap-1.5">
                                ${['Benchmark Academics', 'Competitive Readiness', 'Digital Mentorship'].map((tag) => `
                                    <span class="vm-tag-pill inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200/80 font-black text-amber-800"><i class="fa-solid fa-star text-[7px]"></i>${tag}</span>
                                `).join('')}
                            </div>
                            <div class="vm-card-foot border-t border-amber-200/70 flex items-center justify-between gap-2">
                                <span class="font-black uppercase tracking-[0.12em] text-slate-400">Est. 2010 &middot; Narasannapeta</span>
                                <span class="inline-flex items-center gap-1.5 font-black text-amber-700"><i class="fa-solid fa-star text-[8px]"></i>Academic Excellence</span>
                            </div>
                        </div>
                    </div>
                </article>

                <!-- OUR MISSION -->
                <article class="vm-card-shell relative overflow-hidden bg-gradient-to-br from-[#F8FBFF] via-white to-[#F0F6FF] border border-blue-200/90 shadow-[0_22px_50px_-30px_rgba(12,46,122,0.48)] flex flex-col lg:min-h-0">
                    <div class="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#60A5FA] via-[#1D4ED8] to-[#0C2E7A]"></div>
                    <div class="absolute -top-14 -left-14 w-44 h-44 rounded-full bg-blue-100/70 blur-2xl pointer-events-none"></div>
                    <i class="fa-solid fa-bullseye absolute -bottom-7 -right-5 text-[9rem] leading-none text-blue-100/55 pointer-events-none"></i>

                    <div class="vm-card-inner relative">
                        <!-- Header -->
                        <div class="flex items-center justify-between gap-3 shrink-0">
                            <div class="flex items-center gap-3 min-w-0">
                                <div class="vm-icon-box bg-gradient-to-br from-[#1D4ED8] to-[#0C2E7A] text-white flex items-center justify-center shadow-[0_10px_22px_-10px_rgba(29,78,216,0.75)] ring-4 ring-blue-50 shrink-0">
                                    <i class="fa-solid fa-bullseye"></i>
                                </div>
                                <div class="min-w-0">
                                    <span class="vm-eyebrow block font-black uppercase text-[#C81E1E]">Our Purpose</span>
                                    <h2 class="vm-heading font-display font-black text-slate-900 mt-0.5 truncate">Our School Mission</h2>
                                </div>
                            </div>
                            <span class="vm-num-badge hidden sm:inline-flex items-center justify-center rounded-full bg-blue-50 border border-blue-200 text-[#0C2E7A] font-black shrink-0">02</span>
                        </div>

                        <!-- Highlight Lead Quote -->
                        <div class="vm-quote-box bg-blue-50/85 border-l-4 border-blue-600 shrink-0">
                            <p id="page-mission-text" class="text-slate-900 font-extrabold m-0">
                                Nurturing curious learners into confident, disciplined achievers through conceptual clarity, foundation coaching, and moral values.
                            </p>
                        </div>

                        <!-- Body Description -->
                        <p class="vm-body-copy text-slate-600 m-0">
                            Our teaching is structured, child-friendly, and goal-oriented. Strong reading and numeracy habits begin early, and concept-first coaching in high school prepares students for IIT-JEE, NEET, Navodaya, and Olympiad exams. Regular assessment, clear feedback, and a strong parent partnership help every child grow. Along with academics, we build discipline, confidence, and respect for others.
                        </p>

                        <!-- Achieve Pills (Compact 3-Col Grid) -->
                        <div class="shrink-0">
                            <span class="vm-sublabel block font-black uppercase text-[#0C2E7A]">How We Achieve It</span>
                            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                ${[
                                    'Structured daily learning and practice',
                                    'Foundation coaching within school hours',
                                    'Values, discipline and confidence'
                                ].map((item) => `
                                    <div class="vm-focus-chip flex items-start gap-2 bg-white/95 border border-blue-200/85 shadow-2xs font-bold text-slate-800">
                                        <i class="fa-solid fa-circle-check text-blue-500 mt-0.5 shrink-0"></i>
                                        <span>${item}</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>

                        <!-- Tags + Card Footer -->
                        <div class="mt-auto shrink-0 space-y-2">
                            <div class="flex flex-wrap gap-1.5">
                                ${['Conceptual Clarity', 'Foundation Coaching', 'Moral Values'].map((tag) => `
                                    <span class="vm-tag-pill inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200/80 font-black text-[#0C2E7A]"><i class="fa-solid fa-star text-[7px]"></i>${tag}</span>
                                `).join('')}
                            </div>
                            <div class="vm-card-foot border-t border-blue-200/70 flex items-center justify-between gap-2">
                                <span class="font-black uppercase tracking-[0.12em] text-slate-400">Nursery &ndash; Class X &middot; English Medium</span>
                                <span class="inline-flex items-center gap-1.5 font-black text-[#0C2E7A]"><i class="fa-solid fa-star text-[8px]"></i>Future Ready</span>
                            </div>
                        </div>
                    </div>
                </article>

            </div>
        </section>
    `,

    '/about/principal': () => `
        <section class="pr-screen-section relative overflow-hidden bg-[#F4F7FF]">
            <div class="pointer-events-none absolute inset-0">
                <div class="absolute -top-24 -left-24 w-[24rem] h-[24rem] rounded-full bg-amber-200/30 blur-3xl"></div>
                <div class="absolute -bottom-28 -right-24 w-[26rem] h-[26rem] rounded-full bg-blue-300/30 blur-3xl"></div>
                <div class="absolute inset-0 opacity-[0.28]" style="background-image:radial-gradient(#c7d2fe 1px, transparent 1px); background-size:24px 24px;"></div>
            </div>

            <div class="relative flex-1 grid grid-cols-1 lg:grid-cols-12 rounded-[24px] overflow-hidden bg-white border border-indigo-100/90 shadow-[0_24px_60px_-30px_rgba(12,46,122,0.38)] lg:min-h-0">
                <!-- Left Royal Navy Portrait Panel -->
                <aside class="lg:col-span-4 relative overflow-hidden bg-gradient-to-br from-[#071E54] via-[#0C2E7A] to-[#173E99] text-white flex flex-col lg:min-h-0">
                    <div class="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#FDE68A] via-[#FACC15] to-[#D97706]"></div>
                    <div class="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-amber-400/15 blur-2xl"></div>
                    <div class="pointer-events-none absolute -bottom-20 -left-20 w-52 h-52 rounded-full bg-sky-400/15 blur-2xl"></div>

                    <div class="pr-left-inner relative text-center">
                        <!-- Top Campus Tag -->
                        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[10px] font-black uppercase tracking-[0.14em] text-[#FDE68A] shrink-0">
                            <i class="fa-solid fa-award text-[10px]"></i> Leadership Desk
                        </span>

                        <!-- Principal Portrait Photo -->
                        <div class="relative mx-auto shrink-0">
                            <div class="absolute -inset-2 rounded-[26px] bg-gradient-to-br from-[#FACC15]/45 via-transparent to-sky-300/30 blur-md"></div>
                            <div class="pr-photo-frame relative overflow-hidden border-[3px] border-[#FACC15]/95 shadow-[0_18px_36px_-10px_rgba(0,0,0,0.5)] bg-slate-100">
                                <img id="page-principal-photo"
                                     src="./principal.jpg"
                                     onerror="this.onerror=null; this.src='./logo_.png';"
                                     alt="Principal, ${window.SCHOOL_NAME_TITLE}"
                                     class="w-full h-full object-cover object-top">
                            </div>
                        </div>

                        <!-- Name, Title & Credential Chips -->
                        <div class="space-y-1.5 shrink-0">
                            <span class="inline-block px-3 py-0.5 rounded-full bg-[#FACC15] text-[#071E54] text-[10px] font-black uppercase tracking-wider">Principal &amp; Academic Head</span>
                            <h2 id="page-principal-name" class="font-display text-lg sm:text-xl font-black text-white leading-tight pt-0.5">Principal, ${window.SCHOOL_SHORT_NAME}</h2>
                            <p class="text-[11px] font-semibold text-blue-100/90">${window.SCHOOL_NAME_TITLE}, Narasannapeta</p>
                            <div class="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                                <span class="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-[9.5px] font-bold text-blue-50">English Medium</span>
                                <span class="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-[9.5px] font-bold text-blue-50">Nursery &ndash; Class X</span>
                                <span class="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-[9.5px] font-bold text-amber-200">IIT-JEE / NEET</span>
                            </div>
                        </div>

                        <!-- Quick Stats + Faculty & Contact Actions -->
                        <div class="w-full space-y-2 shrink-0">
                            <div class="grid grid-cols-3 gap-2">
                                <div class="rounded-xl bg-white/10 border border-white/15 py-2 px-1">
                                    <div class="text-xs font-black text-[#FACC15]">2010</div>
                                    <div class="text-[9px] font-bold text-blue-100 uppercase">Since</div>
                                </div>
                                <div class="rounded-xl bg-white/10 border border-white/15 py-2 px-1">
                                    <div class="text-xs font-black text-[#FACC15]">16+ Yrs</div>
                                    <div class="text-[9px] font-bold text-blue-100 uppercase">Legacy</div>
                                </div>
                                <div class="rounded-xl bg-white/10 border border-white/15 py-2 px-1">
                                    <div class="text-xs font-black text-[#FACC15]">100%</div>
                                    <div class="text-[9px] font-bold text-blue-100 uppercase">SSC Pass</div>
                                </div>
                            </div>
                            <a href="#/staffs" onclick="navigateTo('/staffs'); return false;" class="w-full py-2 px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[11.5px] font-extrabold flex items-center justify-center gap-2 transition">
                                <i class="fa-solid fa-chalkboard-user text-[#FACC15]"></i>
                                <span>Meet Our Faculty &amp; Staff</span>
                                <i class="fa-solid fa-arrow-right text-[10px]"></i>
                            </a>
                        </div>
                    </div>
                </aside>

                <!-- Right White Executive Message Panel -->
                <div class="lg:col-span-8 flex flex-col lg:min-h-0">
                    <div class="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#0C2E7A] via-[#1D4ED8] to-[#FACC15] hidden lg:block"></div>
                    <div class="pr-right-inner">
                        <!-- Top Heading Row -->
                        <div class="flex flex-wrap items-center justify-between gap-2 shrink-0 pb-2 border-b border-slate-100">
                            <div>
                                <span class="block text-[10px] font-black text-[#C81E1E] uppercase tracking-[0.18em]">
                                    <i class="fa-solid fa-quote-left mr-1.5"></i>Leadership Message
                                </span>
                                <h1 class="pr-title font-display font-black text-slate-900 mt-0.5">From the Principal&rsquo;s Desk</h1>
                            </div>
                            <div class="hidden sm:flex items-center gap-2">
                                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-black text-amber-800">
                                    <i class="fa-solid fa-calendar-check"></i> Session 2026&ndash;27
                                </span>
                                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-[10px] font-black text-[#0C2E7A]">
                                    <i class="fa-solid fa-graduation-cap"></i> Nursery &ndash; Class X
                                </span>
                            </div>
                        </div>

                        <!-- Highlighted Lead Quote -->
                        <blockquote id="page-principal-message" class="pr-quote font-bold text-slate-900 italic bg-gradient-to-r from-amber-50/90 to-white border-l-4 border-[#F59E0B] rounded-r-xl m-0 shrink-0">
                            &ldquo;Education is not merely memorizing facts, but training young minds to think critically, act ethically, and excel fearlessly.&rdquo;
                        </blockquote>

                        <!-- Substantial 3-Paragraph Leadership Letter -->
                        <div class="space-y-1.5 shrink-0">
                            <p class="pr-copy text-slate-700 font-semibold m-0">
                                Dear Parents, Guardians, and Dear Students &mdash; at <strong class="text-slate-900">${window.SCHOOL_NAME_TITLE}</strong>, we believe every child carries unique potential waiting to be discovered. From Nursery to Class X, our classrooms combine conceptual clarity, activity-based teaching, and caring individual mentorship so students truly understand every subject rather than memorizing answers.
                            </p>
                            <p class="pr-copy text-slate-600 m-0">
                                Our dedicated faculty guides learners through disciplined daily practice, weekly OMR/CBT diagnostics, and integrated <strong class="text-slate-800">IIT-JEE, NEET, Navodaya (JNVST), and Olympiad</strong> foundation coaching within regular school hours. Each student receives structured feedback, timely doubt-clearing sessions, and focused revision support tailored to their individual pace.
                            </p>
                            <p class="pr-copy text-slate-600 m-0">
                                True education balances strong academic results with strong character. Along with SSC board excellence, we nurture discipline, curiosity, leadership, and respect for others. Through open parent partnership and our real-time <strong class="text-slate-800">Digital School ERP &amp; Parent App</strong>, families stay informed about attendance, homework, exam performance, and campus growth every single day.
                            </p>
                        </div>

                        <!-- 2x2 Principal's Promise Grid -->
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0">
                            <div class="pr-pillar bg-gradient-to-br from-blue-50/90 to-white border border-blue-200/80 flex items-start gap-2.5">
                                <span class="w-7 h-7 rounded-lg bg-[#0C2E7A] text-white text-[11px] flex items-center justify-center shrink-0 mt-0.5"><i class="fa-solid fa-lightbulb"></i></span>
                                <div class="min-w-0">
                                    <h3 class="pr-pillar-title font-black text-slate-900">Concept-First Academics</h3>
                                    <p class="pr-pillar-desc text-slate-600 m-0 mt-0.5">Deep mastery in Maths, Science &amp; Languages before exam drilling.</p>
                                </div>
                            </div>
                            <div class="pr-pillar bg-gradient-to-br from-amber-50/90 to-white border border-amber-200/80 flex items-start gap-2.5">
                                <span class="w-7 h-7 rounded-lg bg-amber-500 text-white text-[11px] flex items-center justify-center shrink-0 mt-0.5"><i class="fa-solid fa-user-check"></i></span>
                                <div class="min-w-0">
                                    <h3 class="pr-pillar-title font-black text-slate-900">Individual Mentorship</h3>
                                    <p class="pr-pillar-desc text-slate-600 m-0 mt-0.5">Personal progress tracking, doubt-clearing &amp; confidence building.</p>
                                </div>
                            </div>
                            <div class="pr-pillar bg-gradient-to-br from-emerald-50/90 to-white border border-emerald-200/80 flex items-start gap-2.5">
                                <span class="w-7 h-7 rounded-lg bg-emerald-600 text-white text-[11px] flex items-center justify-center shrink-0 mt-0.5"><i class="fa-solid fa-trophy"></i></span>
                                <div class="min-w-0">
                                    <h3 class="pr-pillar-title font-black text-slate-900">Integrated Foundation Track</h3>
                                    <p class="pr-pillar-desc text-slate-600 m-0 mt-0.5">Weekly OMR/CBT practice for IIT-JEE, NEET &amp; Olympiads.</p>
                                </div>
                            </div>
                            <div class="pr-pillar bg-gradient-to-br from-purple-50/90 to-white border border-purple-200/80 flex items-start gap-2.5">
                                <span class="w-7 h-7 rounded-lg bg-purple-600 text-white text-[11px] flex items-center justify-center shrink-0 mt-0.5"><i class="fa-solid fa-mobile-screen-button"></i></span>
                                <div class="min-w-0">
                                    <h3 class="pr-pillar-title font-black text-slate-900">Transparent Parent Connect</h3>
                                    <p class="pr-pillar-desc text-slate-600 m-0 mt-0.5">Live attendance, marks, homework &amp; alerts via School App.</p>
                                </div>
                            </div>
                        </div>

                        <!-- 4 Key Highlights Strip -->
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0">
                            <div class="pr-stat-box bg-blue-50/90 border border-blue-100 text-center">
                                <div class="font-black text-[#0C2E7A] text-xs sm:text-sm">Est. 2010</div>
                                <div class="text-[10px] font-bold text-slate-600">Trusted Legacy</div>
                            </div>
                            <div class="pr-stat-box bg-emerald-50/90 border border-emerald-100 text-center">
                                <div class="font-black text-emerald-700 text-xs sm:text-sm">100% Pass</div>
                                <div class="text-[10px] font-bold text-slate-600">SSC Board Track</div>
                            </div>
                            <div class="pr-stat-box bg-amber-50/90 border border-amber-100 text-center">
                                <div class="font-black text-amber-700 text-xs sm:text-sm">IIT / NEET</div>
                                <div class="text-[10px] font-bold text-slate-600">Integrated Wing</div>
                            </div>
                            <div class="pr-stat-box bg-purple-50/90 border border-purple-100 text-center">
                                <div class="font-black text-purple-700 text-xs sm:text-sm">Parent App</div>
                                <div class="text-[10px] font-bold text-slate-600">Daily Updates</div>
                            </div>
                        </div>

                        <!-- Executive Sign-Off Footer -->
                        <div class="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 shrink-0">
                            <div class="text-[11px] font-semibold text-slate-500">
                                With warm regards &amp; best wishes, <strong class="text-slate-900">Principal &amp; Academic Leadership Team</strong>
                            </div>
                            <div class="flex items-center gap-2">
                                <a href="#/contact" onclick="navigateTo('/contact'); return false;" class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-extrabold transition">
                                    <i class="fa-solid fa-phone text-[9px]"></i><span>Contact Office</span>
                                </a>
                                <a href="#/admission/register" onclick="navigateTo('/admission/register'); return false;" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0C2E7A] hover:bg-blue-900 text-white text-[10.5px] font-black transition">
                                    <span>Admissions 2026&ndash;27</span>
                                    <i class="fa-solid fa-arrow-right text-[9.5px]"></i>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    `,

    '/about/history': () => `
        ${pageBanner({
            category: 'About Us',
            title: `History & Milestones of ${window.SCHOOL_SHORT_NAME}`,
            subtitle: 'Serving families in Narasannapeta & Srikakulam district since 2010 with conceptual education, discipline, and steady growth.',
            badgeColor: 'bg-indigo-100 text-brandBlue',
            ctaHtml: `<a href="#/about/vision" onclick="navigateTo('/about/vision'); return false;" class="px-5 py-2.5 rounded-full bg-white border border-indigo-200 text-brandBlue text-xs font-black hover:bg-indigo-50 transition">Vision &amp; Mission</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-3.5">
                <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
                    <span class="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase">Established 2010 &bull; Narasannapeta</span>
                    <h2 id="page-history-heading" class="text-xl font-black text-slate-900">Rooted in Values, Growing With Innovation</h2>
                    <p id="page-history-text" class="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        ${window.SCHOOL_NAME_TITLE} was founded in 2010 at Narasannapeta with a clear mission: bringing structured English-medium education, strong Mathematics and Science foundations, and personal moral guidance within reach of rural and town families across Srikakulam District. Over the past 16+ years, the school expanded from Primary classes to a complete Nursery–Class X campus with dedicated IIT-JEE, NEET, Navodaya, and Olympiad coaching alongside modern digital School ERP transparency.
                    </p>
                </div>
                <div id="page-fee-cards-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    ${[
                        ['2010', 'bg-[#0C2E7A]', 'Campus Foundation', 'Inaugurated at Narasannapeta with core Primary classrooms and child-friendly teaching.'],
                        ['2015', 'bg-emerald-600', 'High School SSC Wing', 'Received Govt. of AP High School recognition and achieved consistent 100% SSC board results.'],
                        ['2020', 'bg-brandOrange', 'IIT-JEE &amp; NEET Wing', 'Launched integrated VI–X competitive foundation, Navodaya (JNVST), and Science/CBT Labs.'],
                        ['2026', 'bg-purple-600', 'Smart Campus &amp; ERP', 'Full digital parent app, live attendance/homework, online fee UPI portal, and smart boards.']
                    ].map(([yr, bg, t, d]) => `
                        <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-2.5">
                            <span class="inline-block px-3 py-1 rounded-xl ${bg} text-white text-xs font-black">${yr}</span>
                            <h3 class="text-base font-black text-slate-900">${t}</h3>
                            <p class="text-xs text-slate-600 leading-relaxed">${d}</p>
                        </div>
                    `).join('')}
                </div>
            </div>
        </section>
    `,

    '/about/management': () => `
        ${pageBanner({
            category: 'About Us',
            title: 'School Management Committee',
            subtitle: 'Dedicated educational leadership guiding institutional governance, academic standards, student welfare, and transparency.',
            badgeColor: 'bg-purple-100 text-purple-800',
            ctaHtml: `<a href="#/staffs" onclick="navigateTo('/staffs'); return false;" class="px-5 py-2.5 rounded-full bg-brandBlue text-white text-xs font-black hover:bg-blue-900 transition">View Teaching Faculty</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-3.5">
                <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    <div class="bg-white border border-indigo-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                        <div class="w-12 h-12 rounded-2xl bg-[#0C2E7A] text-white flex items-center justify-center"><i class="fa-solid fa-building-shield text-xl"></i></div>
                        <span class="px-2.5 py-0.5 rounded-full bg-indigo-50 text-brandBlue text-[10px] font-black uppercase">Executive Board</span>
                        <h3 class="text-base font-black text-slate-900">Chairman &amp; Correspondent</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">Oversees campus infrastructure investment, transparent fee governance, staff welfare, and long-term educational vision.</p>
                    </div>
                    <div class="bg-white border border-amber-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                        <div class="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center"><i class="fa-solid fa-user-tie text-xl"></i></div>
                        <span class="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-black uppercase">Academic Head</span>
                        <h3 class="text-base font-black text-slate-900">Principal &amp; Vice Principal</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">Leads daily classroom instruction, CCE assessments, teacher training, student discipline, and parent feedback reviews.</p>
                    </div>
                    <div class="bg-white border border-emerald-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                        <div class="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center"><i class="fa-solid fa-atom text-xl"></i></div>
                        <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase">Foundation Advisory</span>
                        <h3 class="text-base font-black text-slate-900">Foundation &amp; Parent Representatives</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">Coordinates IIT-JEE/NEET/Olympiad test series, transport safety audits, and parent-teacher collaboration.</p>
                    </div>
                </div>
                <div class="bg-gradient-to-r from-[#EEF2FF] via-white to-[#FFFBEB] border border-indigo-100 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div>
                        <h3 class="text-base font-black text-slate-900">Connect Directly With School Leadership</h3>
                        <p class="text-xs text-slate-600 mt-0.5">Parents are welcome to meet the Principal or Management Desk during office hours (Mon–Sat).</p>
                    </div>
                    <div class="flex flex-wrap gap-2.5 shrink-0">
                        <a href="#/about/principal" onclick="navigateTo('/about/principal'); return false;" class="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-black hover:border-brandBlue">Principal's Desk</a>
                        <a href="#/contact/enquiry" onclick="navigateTo('/contact/enquiry'); return false;" class="px-5 py-2.5 rounded-xl bg-brandBlue text-white text-xs font-black hover:bg-blue-900">Send Enquiry</a>
                    </div>
                </div>
            </div>
        </section>
    `,

    '/student-life/holidays': () => `
        ${pageBanner({
            category: 'Academics & Calendar',
            title: 'Holidays & Academic Calendar 2026–2027',
            subtitle: 'Official public holidays, festival vacations, term assessment windows, and academic reopening dates.',
            badgeColor: 'bg-emerald-100 text-emerald-800',
            ctaHtml: `<a href="#/downloads" onclick="navigateTo('/downloads'); return false;" class="px-5 py-2.5 rounded-full bg-[#0C2E7A] text-white text-xs font-black hover:bg-blue-900 transition"><i class="fa-solid fa-file-pdf mr-1.5"></i>Download Official Circulars</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-3.5">
                <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div class="flex flex-wrap gap-1.5" id="hol-cat-pills">
                            <button type="button" data-cat="ALL" onclick="filterHolidays('ALL')" class="px-3.5 py-1.5 rounded-full text-xs font-black bg-brandBlue text-white cursor-pointer">All</button>
                            <button type="button" data-cat="ACADEMIC" onclick="filterHolidays('ACADEMIC')" class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-indigo-50 cursor-pointer">Academic</button>
                            <button type="button" data-cat="FESTIVAL" onclick="filterHolidays('FESTIVAL')" class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-indigo-50 cursor-pointer">Festivals</button>
                            <button type="button" data-cat="NATIONAL" onclick="filterHolidays('NATIONAL')" class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-indigo-50 cursor-pointer">National Days</button>
                            <button type="button" data-cat="BREAK" onclick="filterHolidays('BREAK')" class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-indigo-50 cursor-pointer">Term Vacations</button>
                        </div>
                        <input id="hol-search" type="text" oninput="filterHolidays()" placeholder="Search holiday or month..." class="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue sm:w-64">
                    </div>
                    <div class="overflow-x-auto rounded-2xl border border-slate-200">
                        <table class="w-full text-left border-collapse text-xs">
                            <thead class="bg-slate-50 text-slate-600 font-black uppercase text-[10px]">
                                <tr>
                                    <th class="px-4 py-3 border-b border-slate-200">Date / Period</th>
                                    <th class="px-4 py-3 border-b border-slate-200">Occasion / Academic Event</th>
                                    <th class="px-4 py-3 border-b border-slate-200">Category</th>
                                </tr>
                            </thead>
                            <tbody id="holiday-tbody" class="divide-y divide-slate-100 bg-white">
                                ${HOLIDAY_ROWS.map(([dt, name, cat, badge]) => `
                                    <tr data-cat="${cat}" class="hover:bg-blue-50/40">
                                        <td class="px-4 py-3 font-black text-[#0C2E7A] whitespace-nowrap">${dt}</td>
                                        <td class="px-4 py-3 font-bold text-slate-800">${name}</td>
                                        <td class="px-4 py-3"><span class="px-2.5 py-0.5 rounded-full text-[10px] font-black ${badge}">${cat}</span></td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </section>
    `,

    // ─────────────────────────────────────────────────────────────────────
    // ADMISSION SECTION PAGES
    // ─────────────────────────────────────────────────────────────────────
    '/academics/syllabus': () => `
        ${pageBanner({
            category: 'Academics',
            title: 'Class-wise Syllabus & Study Framework',
            subtitle: 'Structured AP State Board (SSC) + NCERT/CBSE Foundation alignment across Pre-Primary, Primary, Middle, and High School.',
            badgeColor: 'bg-indigo-100 text-brandBlue',
            ctaHtml: `<a href="#/downloads" onclick="navigateTo('/downloads'); return false;" class="px-5 py-2.5 rounded-full bg-brandBlue text-white text-xs font-black"><i class="fa-solid fa-file-pdf mr-1.5"></i>Download Syllabus PDFs</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-3.5">
                <div class="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap gap-2" id="syllabus-cat-pills">
                    <button type="button" data-wing="ALL" onclick="filterSyllabus('ALL')" class="px-4 py-1.5 rounded-full text-xs font-black bg-brandBlue text-white cursor-pointer">All Wings</button>
                    <button type="button" data-wing="PREPRIMARY" onclick="filterSyllabus('PREPRIMARY')" class="px-4 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-indigo-50 cursor-pointer">Pre-Primary (Nursery–UKG)</button>
                    <button type="button" data-wing="PRIMARY" onclick="filterSyllabus('PRIMARY')" class="px-4 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-indigo-50 cursor-pointer">Primary (Classes I–V)</button>
                    <button type="button" data-wing="MIDDLE" onclick="filterSyllabus('MIDDLE')" class="px-4 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-indigo-50 cursor-pointer">Middle Foundation (VI–VIII)</button>
                    <button type="button" data-wing="HIGH" onclick="filterSyllabus('HIGH')" class="px-4 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-indigo-50 cursor-pointer">High School SSC (IX–X)</button>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    ${[
                        ['PREPRIMARY', 'bg-sky-50 text-sky-700', 'Nursery, LKG &amp; UKG', ['Phonics, Pre-Writing &amp; Storytelling', 'Basic Number Concepts &amp; Shapes', 'Rhymes, Drawing, Craft &amp; Motor Play', 'Good Habits, General Awareness &amp; Speaking']],
                        ['PRIMARY', 'bg-amber-50 text-amber-800', 'Primary Wing (Classes I – V)', ['English Grammar, Comprehension &amp; Creative Writing', 'Telugu &amp; Hindi Language Fluency', 'Mathematics + Mental Maths / Abacus Drills', 'EVS / General Science &amp; Computer Basics']],
                        ['MIDDLE', 'bg-emerald-50 text-emerald-700', 'Middle &amp; Foundation (Classes VI – VIII)', ['AP SCERT + NCERT Bridge Curriculum', 'Mathematics, Physics, Chemistry &amp; Biology Modules', 'IIT-JEE, NEET, Navodaya &amp; IMO Olympiad Practice', 'English, Telugu, Hindi, Social Studies &amp; Coding']],
                        ['HIGH', 'bg-purple-50 text-purple-700', 'High School SSC (Classes IX – X)', ['Complete AP SSC Board Syllabus Coverage', 'Physics, Chemistry &amp; Biology Lab Practicals', 'Weekly OMR Objective + CBT Mock Examinations', 'SSC Pre-Final Grand Tests &amp; Revision Workshops']]
                    ].map(([wing, pill, title, pts]) => `
                        <div class="syllabus-card bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3" data-wing="${wing}">
                            <span class="px-3 py-1 rounded-full ${pill} text-[10px] font-black uppercase">${wing}</span>
                            <h3 class="text-lg font-black text-slate-900">${title}</h3>
                            <ul class="space-y-2 text-xs text-slate-600">
                                ${pts.map((p) => `<li class="flex items-start gap-2"><i class="fa-solid fa-circle-check text-emerald-600 mt-0.5 shrink-0"></i><span>${p}</span></li>`).join('')}
                            </ul>
                        </div>
                    `).join('')}
                </div>
            </div>
        </section>
    `,

    '/academics/exams': () => `
        ${pageBanner({
            category: 'Academics',
            title: 'Exam Schedule & Results Portal',
            subtitle: 'Annual Formative (FA), Summative (SA), and Weekly OMR/CBT Foundation Exam cycles with instant digital result access.',
            badgeColor: 'bg-amber-100 text-amber-800',
            ctaHtml: `
                <a href="#/admission/existing-student" onclick="navigateTo('/admission/existing-student'); return false;" class="px-5 py-2.5 rounded-full bg-brandBlue text-white text-xs font-black"><i class="fa-solid fa-award mr-1.5"></i>Check Live Results</a>
                <a href="#/admission/existing-student" onclick="navigateTo('/admission/existing-student', 'hallticket'); return false;" class="px-5 py-2.5 rounded-full bg-emerald-600 text-white text-xs font-black"><i class="fa-solid fa-ticket mr-1.5"></i>Download Hall Ticket</a>
            `
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-3.5">
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    ${[
                        ['FA-1 &amp; FA-2', 'July &amp; September', 'Formative Assessments with project work &amp; unit slip tests.', 'bg-indigo-50 text-brandBlue'],
                        ['SA-1 (Half-Yearly)', 'October / November', 'Mid-term comprehensive evaluation across all core subjects.', 'bg-amber-50 text-amber-700'],
                        ['FA-3 &amp; FA-4', 'December &amp; February', 'Term-2 conceptual checkpoints &amp; pre-board practice.', 'bg-emerald-50 text-emerald-700'],
                        ['SA-2 / SSC Final', 'March &amp; April', 'Annual promotional examinations &amp; Class X Board schedule.', 'bg-rose-50 text-[#C81E1E]']
                    ].map(([title, win, desc, cls]) => `
                        <div class="bg-white border border-slate-200 rounded-2xl p-4 hover-lift space-y-2">
                            <span class="px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${cls}">${win}</span>
                            <h3 class="text-base font-black text-slate-900">${title}</h3>
                            <p class="text-xs text-slate-600 leading-relaxed">${desc}</p>
                        </div>
                    `).join('')}
                </div>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <a href="#/admission/existing-student" onclick="navigateTo('/admission/existing-student', 'results'); return false;" class="bg-white border border-indigo-200 rounded-2xl p-5 hover-lift flex items-center gap-4">
                        <div class="w-11 h-11 rounded-xl bg-indigo-100 text-brandBlue flex items-center justify-center shrink-0"><i class="fa-solid fa-square-poll-vertical text-lg"></i></div>
                        <div><h4 class="text-sm font-black text-slate-900">View Student Marks Memo</h4><p class="text-xs text-slate-500">Enter Roll No &amp; DOB for instant marks</p></div>
                    </a>
                    <a href="#/admission/existing-student" onclick="navigateTo('/admission/existing-student', 'hallticket'); return false;" class="bg-white border border-emerald-200 rounded-2xl p-5 hover-lift flex items-center gap-4">
                        <div class="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0"><i class="fa-solid fa-ticket text-lg"></i></div>
                        <div><h4 class="text-sm font-black text-slate-900">Download Admit Card</h4><p class="text-xs text-slate-500">Print official exam hall ticket &amp; timetable</p></div>
                    </a>
                    <a href="#/downloads" onclick="navigateTo('/downloads'); return false;" class="bg-white border border-amber-200 rounded-2xl p-5 hover-lift flex items-center gap-4">
                        <div class="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0"><i class="fa-solid fa-calendar-check text-lg"></i></div>
                        <div><h4 class="text-sm font-black text-slate-900">Exam Time Tables (PDF)</h4><p class="text-xs text-slate-500">Download class-wise exam circulars</p></div>
                    </a>
                </div>
            </div>
        </section>
    `,

    '/academics/library-labs': () => `
        ${pageBanner({
            category: 'Academics',
            title: 'Library & Laboratory Details',
            subtitle: 'Hands-on Physics, Chemistry, Biology, Digital CBT Computer Labs paired with our 5,000+ Volume Central Reference Library.',
            badgeColor: 'bg-sky-100 text-sky-800',
            ctaHtml: `
                <a href="#/facilities/laboratory" onclick="navigateTo('/facilities/laboratory'); return false;" class="px-5 py-2.5 rounded-full bg-brandBlue text-white text-xs font-black">Explore STEM Labs</a>
                <a href="#/facilities/library" onclick="navigateTo('/facilities/library'); return false;" class="px-5 py-2.5 rounded-full bg-white border border-slate-200 text-slate-800 text-xs font-black">Library Rules &amp; Collection</a>
            `
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div class="bg-white border border-indigo-200 rounded-2xl p-4 sm:p-5 space-y-4">
                    <div class="flex items-center gap-3">
                        <div class="w-12 h-12 rounded-2xl bg-[#0C2E7A] text-white flex items-center justify-center"><i class="fa-solid fa-flask text-xl"></i></div>
                        <div><span class="text-[10px] font-black uppercase text-brandBlue">Practical STEM &amp; CBT</span><h3 class="text-lg font-black text-slate-900">Science &amp; Computer Laboratories</h3></div>
                    </div>
                    <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Weekly guided lab sessions allow every student from Class VI to X to perform experiments firsthand and practice online CBT mock tests.</p>
                    <div class="grid grid-cols-2 gap-3 text-xs">
                        <div class="p-3 rounded-xl bg-slate-50 border border-slate-100"><strong class="text-slate-900 block">Physics &amp; Chemistry Lab</strong><span class="text-slate-500">Optics, circuits, titration benches</span></div>
                        <div class="p-3 rounded-xl bg-slate-50 border border-slate-100"><strong class="text-slate-900 block">Biology &amp; CBT Lab</strong><span class="text-slate-500">Microscopes &amp; NTA mock workstations</span></div>
                    </div>
                </div>
                <div class="bg-white border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-4">
                    <div class="flex items-center gap-3">
                        <div class="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center"><i class="fa-solid fa-book-bookmark text-xl"></i></div>
                        <div><span class="text-[10px] font-black uppercase text-amber-700">Reading &amp; Reference</span><h3 class="text-lg font-black text-slate-900">Central &amp; Digital Library</h3></div>
                    </div>
                    <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Stocked with 5,000+ academic textbooks, IIT-JEE/NEET foundation guides, Olympiad question banks, encyclopedias, and storybooks.</p>
                    <div class="grid grid-cols-2 gap-3 text-xs">
                        <div class="p-3 rounded-xl bg-amber-50/60 border border-amber-100"><strong class="text-slate-900 block">5,000+ Volumes</strong><span class="text-slate-600">Reference, NCERT &amp; Fiction</span></div>
                        <div class="p-3 rounded-xl bg-amber-50/60 border border-amber-100"><strong class="text-slate-900 block">7-Day Lending</strong><span class="text-slate-600">Via Student ID Card weekly</span></div>
                    </div>
                </div>
            </div>
        </section>
    `,

    '/admission/eligibility': () => `
        ${pageBanner({
            category: 'Admissions',
            title: 'Admission Eligibility & Age Criteria',
            subtitle: 'Clear minimum age guidelines (as of June 1st) and class-wise academic prerequisites for Nursery to Class X.',
            ctaHtml: `<a href="#/admission/register" onclick="navigateTo('/admission/register'); return false;" class="px-6 py-2.5 rounded-full bg-brandBlue text-white text-xs font-black">Apply Online Now</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-3.5">
                <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs overflow-x-auto">
                    <table class="w-full text-xs text-left border-collapse">
                        <thead>
                            <tr class="bg-indigo-50 text-brandBlue uppercase text-[11px] font-black">
                                <th class="p-3.5 rounded-tl-xl">Grade / Class</th>
                                <th class="p-3.5">Minimum Age (as on June 1)</th>
                                <th class="p-3.5 rounded-tr-xl">Academic &amp; Assessment Requirement</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100">
                            <tr><td class="p-3.5 font-black text-slate-900">Nursery</td><td class="p-3.5 font-semibold">3+ Years</td><td class="p-3.5 text-slate-600">Original Birth Certificate &amp; Friendly Child Readiness Interaction</td></tr>
                            <tr><td class="p-3.5 font-black text-slate-900">LKG &amp; UKG</td><td class="p-3.5 font-semibold">4+ / 5+ Years</td><td class="p-3.5 text-slate-600">Birth Certificate &amp; Basic Recognition Interaction</td></tr>
                            <tr><td class="p-3.5 font-black text-slate-900">Classes I – V</td><td class="p-3.5 font-semibold">6+ to 10+ Years</td><td class="p-3.5 text-slate-600">Previous Class Report Card &amp; Original TC (from Class II onwards)</td></tr>
                            <tr><td class="p-3.5 font-black text-slate-900">Classes VI – VIII</td><td class="p-3.5 font-semibold">11+ to 13+ Years</td><td class="p-3.5 text-slate-600">English &amp; Maths Baseline Assessment + Original TC + PEN/APAAR ID</td></tr>
                            <tr><td class="p-3.5 font-black text-slate-900">Classes IX – X</td><td class="p-3.5 font-semibold">14+ to 15+ Years</td><td class="p-3.5 text-slate-600">Entrance Assessment, Original TC &amp; AP SSC Transfer Compliance</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </section>
    `,

    '/admission/documents': () => `
        ${pageBanner({
            category: 'Admissions',
            title: 'Required Documents Checklist',
            subtitle: 'Please keep the following official student & parent documents ready at the time of admission verification.',
            badgeColor: 'bg-emerald-100 text-emerald-800',
            ctaHtml: `<a href="#/admission/register" onclick="navigateTo('/admission/register'); return false;" class="px-6 py-2.5 rounded-full bg-brandBlue text-white text-xs font-black">Proceed to Application Form</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                ${[
                    ['01', 'Birth Certificate', 'Original Birth Certificate issued by Municipal / Gram Panchayat authority (mandatory for Nursery – Class I).', 'bg-blue-50 text-[#0C2E7A]'],
                    ['02', 'Transfer Certificate (TC)', 'Original countersigned Transfer Certificate &amp; Study / Conduct Certificate (Class II – X transfers).', 'bg-amber-50 text-amber-700'],
                    ['03', 'Previous Marks Progress Card', 'Promoted report card / marks memo from the previous school academic year.', 'bg-emerald-50 text-emerald-700'],
                    ['04', 'Aadhar Card Copies', 'Photocopies of Student Aadhar along with Father &amp; Mother / Guardian Aadhar cards.', 'bg-indigo-50 text-indigo-700'],
                    ['05', 'PEN / APAAR / Child ID', 'Permanent Education Number (UDISE+ PEN) &amp; APAAR ID record for smooth portal transfer.', 'bg-purple-50 text-purple-700'],
                    ['06', 'Passport Size Photos', '4 recent color passport-size photographs of the student &amp; 2 parent/guardian pickup photos.', 'bg-rose-50 text-rose-700']
                ].map(([num, title, desc, cls]) => `
                    <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-2.5">
                        <span class="inline-flex px-3 py-1 rounded-xl ${cls} text-xs font-black">Doc ${num}</span>
                        <h3 class="text-base font-black text-slate-900">${title}</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">${desc}</p>
                    </div>
                `).join('')}
            </div>
        </section>
    `,

    '/admission/existing-student': () => `
        ${pageBanner({
            category: 'Admission & Parent Portals',
            title: 'Existing Student Self-Service Portal',
            subtitle: 'Check Published Exam Results, Print Official Hall Tickets, Track Admission Applications, or Open Online Fee Payment.',
            ctaHtml: `
                <a href="#/pay-fees" onclick="navigateTo('/pay-fees'); return false;" class="px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm transition"><i class="fa-solid fa-indian-rupee-sign mr-1.5"></i>Pay Fees Online</a>
                <a href="http://66.116.252.191:19999/login" class="px-5 py-2.5 rounded-full bg-brandBlue hover:bg-blue-900 text-white text-xs font-black shadow-sm transition"><i class="fa-solid fa-right-to-bracket mr-1.5"></i>ERP Student Login</a>
            `
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-3.5">
                <div class="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                    <div class="flex flex-wrap border-b border-slate-200 bg-slate-50 p-2.5 gap-2">
                        <button id="ptab-results" type="button" onclick="switchPortalTab('results')" class="portal-tab-btn flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-xs font-black bg-brandBlue text-white cursor-pointer transition">
                            <i class="fa-solid fa-award mr-1.5"></i> Check Exam Results
                        </button>
                        <button id="ptab-hallticket" type="button" onclick="switchPortalTab('hallticket')" class="portal-tab-btn flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-xs font-black text-slate-600 hover:bg-indigo-50 cursor-pointer transition">
                            <i class="fa-solid fa-ticket mr-1.5"></i> Download Hall Ticket
                        </button>
                        <button id="ptab-attendance" type="button" onclick="switchPortalTab('attendance')" class="portal-tab-btn flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-xs font-black text-slate-600 hover:bg-indigo-50 cursor-pointer transition">
                            <i class="fa-solid fa-calendar-check mr-1.5"></i> Attendance Report
                        </button>
                        <button id="ptab-admission" type="button" onclick="switchPortalTab('admission')" class="portal-tab-btn flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-xs font-black text-slate-600 hover:bg-indigo-50 cursor-pointer transition">
                            <i class="fa-solid fa-user-check mr-1.5"></i> Track Admission Status
                        </button>
                    </div>

                    <div class="p-5 sm:p-8">
                        <div id="portal-panel-results" class="portal-panel space-y-3.5">
                            <form id="results-lookup-form" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                                <div>
                                    <label class="block text-[11px] font-black text-slate-500 uppercase mb-1.5">Published Exam</label>
                                    <select id="res-exam-id" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-brandBlue">
                                        <option value="">All Published Exams</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-[11px] font-black text-slate-500 uppercase mb-1.5">Student Roll No *</label>
                                    <input id="res-roll" required type="text" placeholder="e.g. JY26-0001" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-brandBlue">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-black text-slate-500 uppercase mb-1.5">Date of Birth *</label>
                                    <input id="res-dob" required type="date" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-brandBlue">
                                </div>
                                <button type="submit" class="py-2.5 px-5 rounded-xl bg-brandBlue hover:bg-blue-900 text-white text-xs font-black shadow-sm cursor-pointer w-full">
                                    <i class="fa-solid fa-magnifying-glass mr-1.5"></i>Get Marks Memo
                                </button>
                            </form>
                            <div id="results-output"></div>
                        </div>

                        <div id="portal-panel-hallticket" class="portal-panel hidden space-y-3.5">
                            <form id="hallticket-lookup-form" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                                <div>
                                    <label class="block text-[11px] font-black text-slate-500 uppercase mb-1.5">Exam (Admit Card Open) *</label>
                                    <select id="ht-exam-id" required class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-emerald-600">
                                        <option value="">-- Select Exam --</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-[11px] font-black text-slate-500 uppercase mb-1.5">Student Roll No *</label>
                                    <input id="ht-roll" required type="text" placeholder="e.g. JY26-0001" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-emerald-600">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-black text-slate-500 uppercase mb-1.5">Date of Birth *</label>
                                    <input id="ht-dob" required type="date" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-emerald-600">
                                </div>
                                <button type="submit" class="py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm cursor-pointer w-full">
                                    <i class="fa-solid fa-ticket mr-1.5"></i>Generate Hall Ticket
                                </button>
                            </form>
                            <div id="hallticket-output"></div>
                        </div>

                        <div id="portal-panel-admission" class="portal-panel hidden space-y-3.5">
                            <form id="admission-lookup-form" class="flex flex-col sm:flex-row gap-3 max-w-xl">
                                <input id="adm-phone" required type="text" placeholder="Enter Registered Mobile Number (e.g. 9502924437)" class="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-brandOrange">
                                <button type="submit" class="px-6 py-2.5 rounded-xl bg-brandOrange hover:bg-orange-600 text-white text-xs font-black cursor-pointer">
                                    Check Status
                                </button>
                            </form>
                            <div id="admission-output"></div>
                        </div>

                        <div id="portal-panel-attendance" class="portal-panel hidden space-y-3.5">
                            <form id="attendance-lookup-form" class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                                <div>
                                    <label class="block text-[11px] font-black text-slate-500 uppercase mb-1.5">Student Roll No *</label>
                                    <input id="att-roll" required type="text" placeholder="e.g. JY26-0001" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-purple-600">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-black text-slate-500 uppercase mb-1.5">Student Date of Birth *</label>
                                    <input id="att-dob" required type="date" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-purple-600">
                                </div>
                                <button type="submit" class="py-2.5 px-5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-black shadow-sm cursor-pointer w-full">
                                    <i class="fa-solid fa-calendar-check mr-1.5"></i>View Attendance Report
                                </button>
                            </form>
                            <div id="attendance-output"></div>
                        </div>
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <a href="#/pay-fees" onclick="navigateTo('/pay-fees'); return false;" class="bg-white border border-emerald-200 rounded-2xl p-5 hover-lift flex items-center gap-4">
                        <div class="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0"><i class="fa-solid fa-qrcode text-xl"></i></div>
                        <div><h3 class="text-sm font-black text-slate-900">Pay School Fees Online</h3><p class="text-xs text-slate-500 mt-0.5">Instant due check &amp; UPI QR receipt upload</p></div>
                    </a>
                    <a href="#/downloads" onclick="navigateTo('/downloads'); return false;" class="bg-white border border-indigo-200 rounded-2xl p-5 hover-lift flex items-center gap-4">
                        <div class="w-12 h-12 rounded-2xl bg-indigo-100 text-brandBlue flex items-center justify-center shrink-0"><i class="fa-solid fa-file-pdf text-xl"></i></div>
                        <div><h3 class="text-sm font-black text-slate-900">Syllabus &amp; Exam Time Tables</h3><p class="text-xs text-slate-500 mt-0.5">Download official notices and term schedules</p></div>
                    </a>
                    <a href="http://66.116.252.191:19999/login" class="bg-white border border-amber-200 rounded-2xl p-5 hover-lift flex items-center gap-4">
                        <div class="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0"><i class="fa-solid fa-mobile-screen text-xl"></i></div>
                        <div><h3 class="text-sm font-black text-slate-900">Parent / Student App ERP</h3><p class="text-xs text-slate-500 mt-0.5">Daily attendance, homework &amp; gate passes</p></div>
                    </a>
                </div>
            </div>
        </section>
    `,

    '/admission/procedure': () => `
        ${pageBanner({
            category: 'Admission',
            title: 'Admission Procedure & Eligibility',
            subtitle: 'Transparent 4-step enrollment process for Nursery to Class X (2026–2027 & 2027–2028 Sessions).',
            ctaHtml: `
                <a href="#/admission/register" onclick="navigateTo('/admission/register'); return false;" class="px-6 py-2.5 rounded-full bg-brandBlue text-white text-xs font-black shadow-md hover:bg-blue-900 transition">Apply Online Now <i class="fa-solid fa-arrow-right ml-1"></i></a>
                <a href="#/admission/fee-structure" onclick="navigateTo('/admission/fee-structure'); return false;" class="px-5 py-2.5 rounded-full bg-white border border-indigo-200 text-brandBlue text-xs font-black hover:bg-indigo-50 transition">Fee Structure</a>
            `
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-4">
                <div id="page-fee-cards-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div class="bg-white border border-indigo-100 rounded-2xl p-6 hover-lift">
                        <span class="w-9 h-9 rounded-xl bg-brandBlue text-white font-black text-sm flex items-center justify-center mb-4">01</span>
                        <h3 class="text-base font-black text-slate-900 mb-2">Online Registration</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">Complete the digital Admission Registration form or visit SVL Paradise Campus Admission Desk.</p>
                    </div>
                    <div class="bg-white border border-orange-100 rounded-2xl p-6 hover-lift">
                        <span class="w-9 h-9 rounded-xl bg-brandOrange text-white font-black text-sm flex items-center justify-center mb-4">02</span>
                        <h3 class="text-base font-black text-slate-900 mb-2">Interaction / Assessment</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">Friendly readiness chat for Nursery–II and foundational Maths/English baseline test for Classes III–X.</p>
                    </div>
                    <div class="bg-white border border-emerald-100 rounded-2xl p-6 hover-lift">
                        <span class="w-9 h-9 rounded-xl bg-emerald-600 text-white font-black text-sm flex items-center justify-center mb-4">03</span>
                        <h3 class="text-base font-black text-slate-900 mb-2">Document Verification</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">Submit Birth Certificate, Student/Parent Aadhar copies, Progress Card, and Transfer Certificate (TC).</p>
                    </div>
                    <div class="bg-white border border-violet-100 rounded-2xl p-6 hover-lift">
                        <span class="w-9 h-9 rounded-xl bg-violet-600 text-white font-black text-sm flex items-center justify-center mb-4">04</span>
                        <h3 class="text-base font-black text-slate-900 mb-2">Fee Confirmation &amp; ERP ID</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">Complete Term-1 fee payment online or at office to receive Student Roll No, ERP Login &amp; Bus Pass.</p>
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div class="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
                        <h3 class="text-lg font-black text-slate-900 mb-4"><i class="fa-solid fa-child text-brandBlue mr-2"></i>Class-Wise Age &amp; Eligibility</h3>
                        <div class="overflow-x-auto">
                            <table class="w-full text-xs text-left border-collapse">
                                <thead>
                                    <tr class="bg-indigo-50 text-brandBlue uppercase text-[11px] font-black">
                                        <th class="p-3 rounded-tl-xl">Grade / Class</th>
                                        <th class="p-3">Minimum Age (June 1)</th>
                                        <th class="p-3 rounded-tr-xl">Requirement</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-100">
                                    <tr><td class="p-3 font-bold text-slate-900">Nursery</td><td class="p-3">3+ Years</td><td class="p-3 text-slate-600">Birth Certificate + Child Readiness</td></tr>
                                    <tr><td class="p-3 font-bold text-slate-900">LKG &amp; UKG</td><td class="p-3">4+ / 5+ Years</td><td class="p-3 text-slate-600">Birth Certificate + Basic Interaction</td></tr>
                                    <tr><td class="p-3 font-bold text-slate-900">Classes I – V</td><td class="p-3">6+ to 10+ Years</td><td class="p-3 text-slate-600">Previous Report + Original TC (II+)</td></tr>
                                    <tr><td class="p-3 font-bold text-slate-900">Classes VI – VIII</td><td class="p-3">11+ to 13+ Years</td><td class="p-3 text-slate-600">Baseline Test + TC + PEN/APAAR</td></tr>
                                    <tr><td class="p-3 font-bold text-slate-900">Classes IX – X</td><td class="p-3">14+ to 15+ Years</td><td class="p-3 text-slate-600">Entrance Test + Board Transfer Norms</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div class="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
                        <h3 class="text-lg font-black text-slate-900"><i class="fa-solid fa-folder-open text-brandOrange mr-2"></i>Documents Required</h3>
                        <ul class="space-y-2.5 text-xs text-slate-700">
                            <li class="flex items-start gap-2.5"><i class="fa-solid fa-circle-check text-emerald-600 mt-0.5"></i><span>Original Birth Certificate (Nursery – Class I)</span></li>
                            <li class="flex items-start gap-2.5"><i class="fa-solid fa-circle-check text-emerald-600 mt-0.5"></i><span>Original Transfer Certificate (TC) &amp; Bonafide (Class II – X)</span></li>
                            <li class="flex items-start gap-2.5"><i class="fa-solid fa-circle-check text-emerald-600 mt-0.5"></i><span>Previous Academic Year Progress Card</span></li>
                            <li class="flex items-start gap-2.5"><i class="fa-solid fa-circle-check text-emerald-600 mt-0.5"></i><span>Student, Father &amp; Mother Aadhar Card Copies</span></li>
                            <li class="flex items-start gap-2.5"><i class="fa-solid fa-circle-check text-emerald-600 mt-0.5"></i><span>Student PEN Number / APAAR ID / Child ID (if allotted)</span></li>
                            <li class="flex items-start gap-2.5"><i class="fa-solid fa-circle-check text-emerald-600 mt-0.5"></i><span>4 Recent Passport Size Color Photographs</span></li>
                        </ul>
                        <a href="#/admission/register" onclick="navigateTo('/admission/register'); return false;" class="w-full py-3 rounded-xl bg-brandBlue text-white text-xs font-black flex items-center justify-center gap-2 hover:bg-blue-900 transition">
                            Start Online Registration <i class="fa-solid fa-arrow-right"></i>
                        </a>
                    </div>
                </div>
            </div>
        </section>
    `,

    '/admission/campus': () => `
        ${pageBanner({
            category: 'Admission & Campus',
            title: 'School Campus & Virtual Gallery',
            subtitle: 'Explore SVL Paradise Campus, Narasannapeta — smart classrooms, science & CBT labs, play arenas, and event memories.',
            ctaHtml: `<a href="#/contact" onclick="navigateTo('/contact'); return false;" class="px-5 py-2.5 rounded-full bg-brandBlue text-white text-xs font-black">Schedule Campus Visit</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-4">
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-white border border-slate-200 rounded-2xl p-4 sm:p-7 shadow-xs">
                    <div class="lg:col-span-6"><img src="./image.png" alt="${window.SCHOOL_SHORT_NAME} Campus" class="w-full h-64 sm:h-80 object-cover rounded-2xl shadow-md"></div>
                    <div class="lg:col-span-6 space-y-4">
                        <span class="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase">SVL Paradise Campus</span>
                        <h2 class="text-2xl font-black text-slate-900">Safe, Spacious &amp; Digitally Equipped Campus</h2>
                        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            Located opposite Hero Showroom in Narasannapeta, our academic complex houses ventilated smart classrooms, dedicated Physics/Chemistry/Biology &amp; CBT Computer Labs, 24/7 CCTV surveillance, chilled RO water stations, and spacious outdoor playgrounds.
                        </p>
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div class="p-3 rounded-xl bg-indigo-50 text-center"><div class="text-lg font-black text-brandBlue">24/7</div><div class="text-[10px] font-bold text-slate-600">CCTV Campus</div></div>
                            <div class="p-3 rounded-xl bg-emerald-50 text-center"><div class="text-lg font-black text-emerald-700">100%</div><div class="text-[10px] font-bold text-slate-600">Smart Class</div></div>
                            <div class="p-3 rounded-xl bg-amber-50 text-center"><div class="text-lg font-black text-amber-700">4 Labs</div><div class="text-[10px] font-bold text-slate-600">STEM &amp; CBT</div></div>
                            <div class="p-3 rounded-xl bg-sky-50 text-center"><div class="text-lg font-black text-sky-700">GPS</div><div class="text-[10px] font-bold text-slate-600">Bus Fleet</div></div>
                        </div>
                    </div>
                </div>
                <div>
                    <h3 class="text-xl font-black text-slate-900 mb-5"><i class="fa-solid fa-photo-film text-brandBlue mr-2"></i>Campus Videos &amp; Photo Gallery</h3>
                    <div id="page-media-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        <div class="bg-white rounded-3xl overflow-hidden border border-slate-200 hover-lift">
                            <img src="./image.png" alt="Main Block" class="w-full h-52 object-cover">
                            <div class="p-4"><span class="text-[10px] font-black uppercase text-brandBlue">Campus Block</span><h4 class="font-black text-slate-900 text-sm mt-1">Main Academic &amp; Administrative Wing</h4></div>
                        </div>
                        <div class="bg-gradient-to-br from-indigo-50 to-white rounded-3xl border border-indigo-100 p-6 flex flex-col justify-between hover-lift">
                            <div class="w-12 h-12 rounded-2xl bg-brandBlue text-white flex items-center justify-center mb-4"><i class="fa-solid fa-flask text-lg"></i></div>
                            <div><span class="text-[10px] font-black uppercase text-brandBlue">STEM &amp; Digital Lab</span><h4 class="font-black text-slate-900 text-base mt-1">Science &amp; CBT Computer Labs</h4><p class="text-xs text-slate-600 mt-1">Hands-on Physics, Chemistry &amp; weekly NTA-pattern mock test lab.</p></div>
                        </div>
                        <div class="bg-gradient-to-br from-emerald-50 to-white rounded-3xl border border-emerald-100 p-6 flex flex-col justify-between hover-lift">
                            <div class="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mb-4"><i class="fa-solid fa-futbol text-lg"></i></div>
                            <div><span class="text-[10px] font-black uppercase text-emerald-700">Sports &amp; Yoga</span><h4 class="font-black text-slate-900 text-base mt-1">Playground &amp; Physical Fitness Arena</h4><p class="text-xs text-slate-600 mt-1">Dedicated sports coaching, assembly drills &amp; inter-house athletics.</p></div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    `,

    '/admission/register': () => `
        ${pageBanner({
            category: 'Admission',
            title: 'Online Admission Registration',
            subtitle: 'Submit your child\'s admission application directly to the ' + window.SCHOOL_SHORT_NAME + ' ERP Admissions Office with optional student photo upload.',
            badgeColor: 'bg-emerald-100 text-emerald-800',
            ctaHtml: `<a href="#/admission/existing-student" onclick="navigateTo('/admission/existing-student', 'admission'); return false;" class="px-5 py-2.5 rounded-full bg-white border border-slate-200 text-slate-800 text-xs font-black hover:border-brandBlue">Track Application Status</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div class="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
                    <form id="public-admission-form" class="space-y-3.5">
                        <div>
                            <h3 class="text-base font-black text-brandBlue border-b border-slate-100 pb-2 mb-4"><i class="fa-solid fa-user-graduate mr-2"></i>1. Student Particulars</h3>
                            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                <div class="sm:col-span-2">
                                    <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Student Full Name *</label>
                                    <input id="adm-studentName" required type="text" placeholder="Enter student full name" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Academic Year *</label>
                                    <select id="adm-academicYear" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue">
                                        <option value="2027-2028">2027 – 2028</option>
                                        <option value="2026-2027">2026 – 2027</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Class Applying For *</label>
                                    <select id="adm-classApplied" required class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue">
                                        <option value="Nursery">Nursery</option><option value="LKG">LKG</option><option value="UKG">UKG</option>
                                        <option value="Class 1" selected>Class 1</option><option value="Class 2">Class 2</option><option value="Class 3">Class 3</option>
                                        <option value="Class 4">Class 4</option><option value="Class 5">Class 5</option><option value="Class 6">Class 6</option>
                                        <option value="Class 7">Class 7</option><option value="Class 8">Class 8</option><option value="Class 9">Class 9</option>
                                        <option value="Class 10">Class 10</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Gender *</label>
                                    <select id="adm-gender" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue">
                                        <option value="MALE">Male</option><option value="FEMALE">Female</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Date of Birth *</label>
                                    <input id="adm-dob" required type="date" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Student Aadhar No</label>
                                    <input id="adm-aadharNo" type="text" maxlength="12" placeholder="12-digit Aadhar (optional)" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Previous School</label>
                                    <input id="adm-previousSchool" type="text" placeholder="Previous school &amp; town" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Student Photo (Optional)</label>
                                    <input id="adm-photo-file" type="file" accept="image/*" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-semibold">
                                </div>
                            </div>
                        </div>

                        <div>
                            <h3 class="text-base font-black text-brandBlue border-b border-slate-100 pb-2 mb-4"><i class="fa-solid fa-users mr-2"></i>2. Parent Details &amp; Address</h3>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Father / Guardian Name *</label>
                                    <input id="adm-fatherName" required type="text" placeholder="Father full name" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Primary Mobile Number *</label>
                                    <input id="adm-fatherPhone" required type="tel" maxlength="10" placeholder="10-digit WhatsApp / Mobile No" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Mother Name</label>
                                    <input id="adm-motherName" type="text" placeholder="Mother full name" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Village / Mandal / District *</label>
                                    <input id="adm-address" required type="text" placeholder="Door No, Village, Mandal, Srikakulam" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue">
                                </div>
                            </div>
                        </div>

                        <label class="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                            <input id="adm-terms" type="checkbox" required class="mt-0.5 accent-brandBlue">
                            <span>I confirm that the above particulars are true and authorize ${window.SCHOOL_NAME_TITLE} Admissions Office to contact me regarding assessment &amp; verification.</span>
                        </label>

                        <button type="submit" id="adm-submit-btn" class="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-brandBlue hover:bg-blue-900 text-white text-xs sm:text-sm font-black shadow-lg transition cursor-pointer">
                            <i class="fa-solid fa-paper-plane mr-2"></i>Submit Admission Application
                        </button>
                    </form>
                    <div id="public-admission-result" class="mt-6"></div>
                </div>

                <div class="lg:col-span-4 space-y-4">
                    <div class="bg-gradient-to-br from-indigo-50 to-white border border-indigo-100 rounded-2xl p-4 sm:p-5 space-y-3">
                        <h3 class="text-base font-black text-slate-900"><i class="fa-solid fa-headset text-brandBlue mr-2"></i>Admissions Desk</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">Questions about Foundation batches, scholarships, or school bus stops?</p>
                        <div class="text-xs font-bold text-slate-800 space-y-1.5 pt-1">
                            <div><i class="fa-solid fa-phone text-brandBlue mr-2"></i> +91 95029 24437</div>
                            <div><i class="fa-solid fa-clock text-brandOrange mr-2"></i> Mon–Sat: 8:30 AM – 4:30 PM</div>
                        </div>
                        <a href="https://wa.me/919502924437?text=Hello!%20I%20need%20help%20with%20JY%20School%20Admission." target="_blank" rel="noopener"
                           class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-2 transition">
                            <i class="fa-brands fa-whatsapp text-base"></i> Chat on WhatsApp
                        </a>
                    </div>
                    <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
                        <h3 class="text-sm font-black text-slate-900">Track Submitted Form</h3>
                        <p class="text-xs text-slate-500">Check live approval status using your registered mobile number.</p>
                        <a href="#/admission/existing-student" onclick="navigateTo('/admission/existing-student', 'admission'); return false;"
                           class="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-indigo-50 text-brandBlue text-xs font-black flex items-center justify-center gap-2 transition">
                            Open Status Tracker &rarr;
                        </a>
                    </div>
                </div>
            </div>
        </section>
    `,

    '/admission/fee-structure': () => `
        ${pageBanner({
            category: 'Admission & Finance',
            title: 'Fee Structure & Installment Schedule',
            subtitle: 'Transparent term-wise fee framework across Pre-Primary, Primary, Foundation Middle School, and High School SSC.',
            ctaHtml: `<a href="#/pay-fees" onclick="navigateTo('/pay-fees'); return false;" class="px-6 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md transition"><i class="fa-solid fa-indian-rupee-sign mr-1.5"></i>Pay Fees Online</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-4">
                <div id="page-fee-cards-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div class="bg-white border border-blue-200 rounded-2xl p-4 sm:p-5 hover-lift flex flex-col justify-between">
                        <div>
                            <span class="px-2.5 py-1 rounded-full bg-blue-50 text-brandBlue text-[10px] font-black">PRE-PRIMARY</span>
                            <h3 class="text-lg font-black text-slate-900 mt-3">Nursery, LKG &amp; UKG</h3>
                            <p class="text-xs text-slate-500 mt-1">Activity kits, phonics material &amp; smart class support</p>
                            <div class="my-4 py-3 border-y border-slate-100"><div class="text-xs text-slate-500">3 Term Installments</div><div class="text-base font-black text-brandBlue mt-0.5">Counsel on Inquiry</div></div>
                        </div>
                        <a href="#/admission/register" onclick="navigateTo('/admission/register'); return false;" class="py-2.5 rounded-xl bg-indigo-50 text-brandBlue text-xs font-black text-center hover:bg-brandBlue hover:text-white transition">Apply Pre-Primary</a>
                    </div>
                    <div class="bg-white border border-orange-200 rounded-2xl p-4 sm:p-5 hover-lift flex flex-col justify-between">
                        <div>
                            <span class="px-2.5 py-1 rounded-full bg-orange-50 text-brandOrange text-[10px] font-black">PRIMARY WING</span>
                            <h3 class="text-lg font-black text-slate-900 mt-3">Classes I to V</h3>
                            <p class="text-xs text-slate-500 mt-1">Core State syllabus, Abacus/Olympiad &amp; reading labs</p>
                            <div class="my-4 py-3 border-y border-slate-100"><div class="text-xs text-slate-500">Scholarships Eligible</div><div class="text-base font-black text-brandOrange mt-0.5">3 Term Schedule</div></div>
                        </div>
                        <a href="#/admission/register" onclick="navigateTo('/admission/register'); return false;" class="py-2.5 rounded-xl bg-orange-50 text-brandOrange text-xs font-black text-center hover:bg-brandOrange hover:text-white transition">Apply Primary</a>
                    </div>
                    <div class="bg-white border border-emerald-200 rounded-2xl p-4 sm:p-5 hover-lift flex flex-col justify-between">
                        <div>
                            <span class="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black">MIDDLE FOUNDATION</span>
                            <h3 class="text-lg font-black text-slate-900 mt-3">Classes VI to VIII</h3>
                            <p class="text-xs text-slate-500 mt-1">IIT-JEE / NEET / Navodaya Foundation + CBT Exams</p>
                            <div class="my-4 py-3 border-y border-slate-100"><div class="text-xs text-slate-500">Merit Waivers Up to 50%</div><div class="text-base font-black text-emerald-700 mt-0.5">Live ERP Ledger</div></div>
                        </div>
                        <a href="#/pay-fees" onclick="navigateTo('/pay-fees'); return false;" class="py-2.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-black text-center hover:bg-emerald-600 hover:text-white transition">Check Student Fee</a>
                    </div>
                    <div class="bg-white border border-purple-200 rounded-2xl p-4 sm:p-5 hover-lift flex flex-col justify-between">
                        <div>
                            <span class="px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 text-[10px] font-black">HIGH SCHOOL</span>
                            <h3 class="text-lg font-black text-slate-900 mt-3">Classes IX &amp; X (SSC)</h3>
                            <p class="text-xs text-slate-500 mt-1">Board mentorship, Grand Tests &amp; Study Material</p>
                            <div class="my-4 py-3 border-y border-slate-100"><div class="text-xs text-slate-500">Topper Concessions</div><div class="text-base font-black text-purple-700 mt-0.5">Instant UPI Pay</div></div>
                        </div>
                        <a href="#/pay-fees" onclick="navigateTo('/pay-fees'); return false;" class="py-2.5 rounded-xl bg-purple-50 text-purple-700 text-xs font-black text-center hover:bg-purple-600 hover:text-white transition">Pay High School Fee</a>
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div class="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 text-xs">
                        <h3 class="text-base font-black text-slate-900 mb-2"><i class="fa-solid fa-calendar-check text-brandBlue mr-2"></i>Term Installment Windows</h3>
                        <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                            <div><strong class="text-slate-900 block">Term 1 (Opening / Admission)</strong><span class="text-slate-500">40% Tuition + Books/Kit</span></div>
                            <span class="px-3 py-1 rounded-full bg-indigo-100 text-brandBlue font-black">June 1 – June 20</span>
                        </div>
                        <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                            <div><strong class="text-slate-900 block">Term 2 (Mid-Term)</strong><span class="text-slate-500">35% Tuition + Exam Fee</span></div>
                            <span class="px-3 py-1 rounded-full bg-orange-100 text-brandOrange font-black">Oct 1 – Oct 20</span>
                        </div>
                        <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                            <div><strong class="text-slate-900 block">Term 3 (Final Term)</strong><span class="text-slate-500">25% Final Tuition Balance</span></div>
                            <span class="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-black">Jan 1 – Jan 20</span>
                        </div>
                    </div>
                    <div class="lg:col-span-5 bg-gradient-to-br from-emerald-50 to-white border border-emerald-200 rounded-2xl p-4 sm:p-5 space-y-4">
                        <h3 class="text-base font-black text-slate-900"><i class="fa-solid fa-shield-check text-emerald-600 mr-2"></i>Direct Online Payment</h3>
                        <ul class="space-y-2 text-xs text-slate-700">
                            <li><i class="fa-solid fa-check text-emerald-600 mr-2"></i>Verify live pending dues via Student Roll No &amp; DOB</li>
                            <li><i class="fa-solid fa-check text-emerald-600 mr-2"></i>Pay using PhonePe, GPay, Paytm UPI QR or Bank NEFT</li>
                            <li><i class="fa-solid fa-check text-emerald-600 mr-2"></i>Auto-syncs with Finance ERP + Printable Payment Slip</li>
                        </ul>
                        <a href="#/pay-fees" onclick="navigateTo('/pay-fees'); return false;" class="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-2 transition">
                            Open Pay Fees Online <i class="fa-solid fa-arrow-right"></i>
                        </a>
                    </div>
                </div>
            </div>
        </section>
    `,

    '/admission/scholarships': () => `
        ${pageBanner({
            category: 'Admission',
            title: 'Scholarships & Merit Concessions',
            subtitle: `Supporting high-potential learners, Olympiad qualifiers, and siblings studying at ${window.SCHOOL_NAME_TITLE}.`,
            badgeColor: 'bg-amber-100 text-amber-800'
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div class="bg-white border border-amber-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                    <div class="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center"><i class="fa-solid fa-medal text-xl"></i></div>
                    <h3 class="text-lg font-black text-slate-900">JY Talent Search Exam (JYTSE)</h3>
                    <p class="text-xs text-slate-600 leading-relaxed">Top performers in the annual scholarship screening test earn 25% to 100% tuition fee waivers.</p>
                    <span class="inline-block px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-[10px] font-black">Up to 100% Waiver</span>
                </div>
                <div class="bg-white border border-indigo-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                    <div class="w-12 h-12 rounded-2xl bg-indigo-100 text-brandBlue flex items-center justify-center"><i class="fa-solid fa-users text-xl"></i></div>
                    <h3 class="text-lg font-black text-slate-900">Sibling Fee Concession</h3>
                    <p class="text-xs text-slate-600 leading-relaxed">Families enrolling two or more children at ${window.SCHOOL_SHORT_NAME} receive annual tuition concession for younger siblings.</p>
                    <span class="inline-block px-3 py-1 rounded-full bg-indigo-50 text-brandBlue text-[10px] font-black">Family Support</span>
                </div>
                <div class="bg-white border border-emerald-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                    <div class="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center"><i class="fa-solid fa-trophy text-xl"></i></div>
                    <h3 class="text-lg font-black text-slate-900">Olympiad &amp; Sports Honors</h3>
                    <p class="text-xs text-slate-600 leading-relaxed">District &amp; State rankers in Science/Maths Olympiads, JNVST &amp; Sports receive special merit grants.</p>
                    <span class="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black">Merit Recognition</span>
                </div>
            </div>
        </section>
    `,

    '/admission/faqs': () => `
        ${pageBanner({
            category: 'Admission',
            title: "Frequently Asked Questions (FAQ's)",
            subtitle: 'Search answers about Admissions, IIT-JEE/NEET Foundation, Online Fee Payments, Transport & School ERP.'
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit max-w-5xl space-y-5">
                <div class="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
                    <div id="faq-cat-pills" class="flex flex-wrap gap-1.5">
                        <button type="button" data-cat="ALL" onclick="filterFaqs('ALL')" class="px-3.5 py-1.5 rounded-full text-xs font-black bg-brandBlue text-white">All</button>
                        <button type="button" data-cat="ADMISSIONS" onclick="filterFaqs('ADMISSIONS')" class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600">Admissions</button>
                        <button type="button" data-cat="FEES" onclick="filterFaqs('FEES')" class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600">Fees &amp; Online Pay</button>
                        <button type="button" data-cat="ACADEMICS" onclick="filterFaqs('ACADEMICS')" class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600">Academics &amp; ERP</button>
                        <button type="button" data-cat="TRANSPORT" onclick="filterFaqs('TRANSPORT')" class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600">Transport</button>
                    </div>
                    <input id="faq-search" type="text" oninput="filterFaqs()" placeholder="Search questions..." class="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue sm:w-64">
                </div>

                <div id="page-faqs-list" class="space-y-3">
                    ${FAQ_ITEMS.map(([cat, q, a]) => `
                        <div class="faq-item bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs" data-cat="${cat}">
                            <button type="button" onclick="toggleFaq(this)" class="w-full flex items-center justify-between gap-4 p-4 sm:p-5 text-left hover:bg-slate-50 transition cursor-pointer">
                                <span class="text-xs sm:text-sm font-black text-slate-900">${q}</span>
                                <i class="fa-solid fa-chevron-down text-xs text-brandBlue faq-chevron transition-transform shrink-0"></i>
                            </button>
                            <div class="hidden px-4 sm:px-5 pb-4 text-xs sm:text-[13px] text-slate-600 leading-relaxed border-t border-slate-100 pt-3">${a}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </section>
    `,

    // ─────────────────────────────────────────────────────────────────────
    // STUDENT LIFE SECTION PAGES
    // ─────────────────────────────────────────────────────────────────────
    '/student-life/holidays': () => `
        ${pageBanner({
            category: 'Student Life',
            title: 'Academic Calendar & Holiday List',
            subtitle: 'Filterable public holidays, festival vacations, and term examination schedule for Session 2026–2027.',
            ctaHtml: `<a href="#/downloads" onclick="navigateTo('/downloads'); return false;" class="px-5 py-2.5 rounded-full bg-brandBlue text-white text-xs font-black">Download Circular PDFs</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-5">
                <div class="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
                    <div id="hol-cat-pills" class="flex flex-wrap gap-1.5">
                        <button type="button" data-cat="ALL" onclick="filterHolidays('ALL')" class="px-3.5 py-1.5 rounded-full text-xs font-black bg-brandBlue text-white">All</button>
                        <button type="button" data-cat="FESTIVAL" onclick="filterHolidays('FESTIVAL')" class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600">Festivals</button>
                        <button type="button" data-cat="NATIONAL" onclick="filterHolidays('NATIONAL')" class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600">National Events</button>
                        <button type="button" data-cat="BREAK" onclick="filterHolidays('BREAK')" class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600">Term Breaks</button>
                    </div>
                    <input id="hol-search" type="text" oninput="filterHolidays()" placeholder="Search month or holiday..." class="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue sm:w-64">
                </div>

                <div class="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
                    <div class="overflow-x-auto">
                        <table class="w-full text-xs text-left border-collapse">
                            <thead>
                                <tr class="bg-slate-50 text-slate-600 uppercase text-[10px] font-black border-b border-slate-200">
                                    <th class="p-3.5">Date / Window</th>
                                    <th class="p-3.5">Occasion / Holiday</th>
                                    <th class="p-3.5">Category</th>
                                </tr>
                            </thead>
                            <tbody id="holiday-tbody" class="divide-y divide-slate-100">
                                ${HOLIDAY_ROWS.map(([dt, title, cat, cls]) => `
                                    <tr data-cat="${cat}">
                                        <td class="p-3.5 font-bold whitespace-nowrap">${dt}</td>
                                        <td class="p-3.5 font-semibold text-slate-900">${title}</td>
                                        <td class="p-3.5"><span class="px-2.5 py-0.5 rounded-full font-bold text-[10px] ${cls}">${cat}</span></td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </section>
    `,

    '/student-life/academics': () => `
        ${pageBanner({
            category: 'Student Life',
            title: 'Academics, Curriculum & Disclosure',
            subtitle: 'State Board / SSC curriculum enriched with IIT-JEE, NEET, Navodaya coaching, CCE assessments, and weekly CBT practice.',
            ctaHtml: `<a href="#/admission/existing-student" onclick="navigateTo('/admission/existing-student'); return false;" class="px-5 py-2.5 rounded-full bg-brandBlue text-white text-xs font-black">Results &amp; Hall Tickets</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-4">
                <div id="page-programs-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"></div>

                <!-- School Profile & Assessment System -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div class="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
                        <span class="px-3 py-1 rounded-full bg-indigo-50 text-brandBlue text-[10px] font-black uppercase">Assessment &amp; Grading</span>
                        <h3 class="text-lg font-black text-slate-900">CCE Framework + Weekly OMR &amp; CBT Mock Tests</h3>
                        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Formative Assessments (FA-1 to FA-4) and Summative Exams (SA-1, SA-2) combined with weekly objective tests track accuracy, conceptual clarity, and competitive rank growth.</p>
                        <div class="grid grid-cols-3 gap-3 text-center text-xs pt-2">
                            <div class="p-3 rounded-2xl bg-indigo-50"><div class="font-black text-brandBlue text-sm">FA-1 to 4</div><div class="text-slate-600 text-[11px]">Formative</div></div>
                            <div class="p-3 rounded-2xl bg-emerald-50"><div class="font-black text-emerald-700 text-sm">SA-1 &amp; 2</div><div class="text-slate-600 text-[11px]">Summative</div></div>
                            <div class="p-3 rounded-2xl bg-amber-50"><div class="font-black text-amber-700 text-sm">Weekly CBT</div><div class="text-slate-600 text-[11px]">JEE / NEET</div></div>
                        </div>
                    </div>
                    <div class="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
                        <span class="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase">Public Disclosure</span>
                        <h3 class="text-base font-black text-slate-900">School Profile Snapshot</h3>
                        <div class="grid grid-cols-2 gap-2.5 text-xs">
                            <div class="p-3 rounded-xl bg-slate-50"><span class="text-slate-400 block text-[10px]">Recognition</span><strong>Govt. of AP</strong></div>
                            <div class="p-3 rounded-xl bg-slate-50"><span class="text-slate-400 block text-[10px]">Medium</span><strong>English (Co-Ed)</strong></div>
                            <div class="p-3 rounded-xl bg-slate-50"><span class="text-slate-400 block text-[10px]">Classes</span><strong>Nursery – Class X</strong></div>
                            <div class="p-3 rounded-xl bg-slate-50"><span class="text-slate-400 block text-[10px]">Campus</span><strong>Narasannapeta</strong></div>
                        </div>
                    </div>
                </div>

                <div>
                    <h3 class="text-lg font-black text-slate-900 mb-4"><i class="fa-solid fa-book-open text-brandBlue mr-2"></i>Academic Policies &amp; Guides</h3>
                    <div id="page-custom-pages-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"></div>
                </div>
            </div>
        </section>
    `,

    '/student-life/sports': () => `
        ${pageBanner({ category: 'Student Life', title: 'Sports & Physical Education', subtitle: 'Building stamina, teamwork, and sportsmanship through daily games, yoga, and annual championships.', badgeColor: 'bg-emerald-100 text-emerald-800' })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 md:grid-cols-3 gap-3.5">
                ${[
                    ['fa-person-running', 'bg-emerald-600', 'Athletics & Track', 'Morning drills, sprint tracks, relay races, and inter-house athletic championships.'],
                    ['fa-volleyball', 'bg-brandBlue', 'Outdoor Team Sports', 'Volleyball, Kho-Kho, Kabaddi, and Cricket coaching led by trained PT mentors.'],
                    ['fa-chess', 'bg-brandOrange', 'Indoor Games & Yoga', 'Chess, Carroms, Table Tennis &amp; daily Yoga/Pranayama for sharp focus.']
                ].map(([ic, bg, t, d]) => `
                    <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                        <div class="w-12 h-12 rounded-2xl ${bg} text-white flex items-center justify-center"><i class="fa-solid ${ic} text-xl"></i></div>
                        <h3 class="text-base font-black text-slate-900">${t}</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">${d}</p>
                    </div>
                `).join('')}
            </div>
        </section>
    `,

    '/student-life/cultural': () => `
        ${pageBanner({ category: 'Student Life', title: 'Cultural, Arts & Literary Life', subtitle: 'Annual Day galas, Science Expos, Debate clubs, music, dance, and festival celebrations.', badgeColor: 'bg-rose-100 text-rose-800' })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                ${[
                    ['fa-masks-theater', 'text-rose-600 bg-rose-50', 'Annual Day & Stage Arts', 'Drama, classical &amp; folk dance, and stage anchoring confidence.'],
                    ['fa-microphone-lines', 'text-brandBlue bg-indigo-50', 'Debate & Elocution', 'English &amp; Telugu public speaking, essay writing &amp; literary quizzes.'],
                    ['fa-flask-vial', 'text-emerald-700 bg-emerald-50', 'Science & STEM Expo', 'Student working science models, robotics demos &amp; innovation fairs.'],
                    ['fa-palette', 'text-amber-700 bg-amber-50', 'Fine Arts & Festivals', 'Drawing, craft, Sankranti, Teachers\' Day, and Children\'s Day celebrations.']
                ].map(([ic, cls, t, d]) => `
                    <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                        <div class="w-12 h-12 rounded-2xl ${cls} flex items-center justify-center"><i class="fa-solid ${ic} text-xl"></i></div>
                        <h3 class="text-base font-black text-slate-900">${t}</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">${d}</p>
                    </div>
                `).join('')}
            </div>
        </section>
    `,

    '/student-life/services': () => `
        ${pageBanner({ category: 'Student Life', title: 'In-School Student Services', subtitle: 'Campus conveniences engineered for student health, security, and instant parent transparency.' })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                ${[
                    ['fa-tv', 'text-brandBlue bg-indigo-50', 'Interactive Smart Classrooms', 'Audio-visual digital boards simplifying Maths, Physics &amp; Biology concepts.'],
                    ['fa-droplet', 'text-sky-600 bg-sky-50', 'Purified RO Drinking Water', 'Chilled UV+RO purified water points across all campus floors.'],
                    ['fa-mobile-screen-button', 'text-emerald-700 bg-emerald-50', `${window.SCHOOL_SHORT_NAME} ERP & Parent App`, 'Real-time attendance alerts, homework, exam marks &amp; fee receipts.'],
                    ['fa-book', 'text-brandOrange bg-orange-50', 'Books & Stationery Counter', 'On-campus availability of notebooks, foundation modules &amp; diaries.'],
                    ['fa-id-badge', 'text-purple-700 bg-purple-50', 'Digital ID & Gate Pass Security', 'Verified campus pickups with digital gate pass approvals.'],
                    ['fa-utensils', 'text-amber-700 bg-amber-50', 'Clean Supervised Dining Hall', 'Hygienic lunch zones encouraging nutritious home-cooked meals.']
                ].map(([ic, cls, t, d]) => `
                    <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                        <div class="w-12 h-12 rounded-2xl ${cls} flex items-center justify-center"><i class="fa-solid ${ic} text-xl"></i></div>
                        <h3 class="text-base font-black text-slate-900">${t}</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">${d}</p>
                    </div>
                `).join('')}
            </div>
        </section>
    `,

    '/student-life/uniform': () => `
        ${pageBanner({ category: 'Student Life', title: 'School Uniform & Dress Code', subtitle: 'Neat institutional attire promoting equality, pride, and discipline across all wings.' })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div class="bg-white border border-indigo-200 rounded-2xl p-4 sm:p-5 space-y-3">
                    <span class="px-3 py-1 rounded-full bg-indigo-50 text-brandBlue text-[10px] font-black uppercase">Mon, Tue, Thu &amp; Fri</span>
                    <h3 class="text-lg font-black text-slate-900">Regular Academic Uniform</h3>
                    <ul class="space-y-2 text-xs text-slate-700">
                        <li><strong>Boys (Nursery – V):</strong> Check shirt with emblem, shorts, tie, belt, black shoes &amp; white socks.</li>
                        <li><strong>Boys (VI – X):</strong> Tailored check shirt, formal full trousers, tie, belt, black shoes &amp; ID card.</li>
                        <li><strong>Girls (Nursery – V):</strong> School blouse &amp; pinafore/skirt, tie, belt, black shoes &amp; neat ribbons.</li>
                        <li><strong>Girls (VI – X):</strong> Tunic / Salwar Kurta with waistcoat/dupatta, black shoes &amp; braided hair.</li>
                    </ul>
                </div>
                <div class="bg-white border border-emerald-200 rounded-2xl p-4 sm:p-5 space-y-3">
                    <span class="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase">Wednesday &amp; Saturday</span>
                    <h3 class="text-lg font-black text-slate-900">House &amp; Sports Uniform + Grooming</h3>
                    <ul class="space-y-2 text-xs text-slate-700">
                        <li><strong>House T-Shirt:</strong> Color-coded Polo T-shirt (Blue, Gold, Green, Red) with House crest.</li>
                        <li><strong>Sports Lower &amp; Shoes:</strong> Navy/white track pants paired with clean white canvas PT shoes.</li>
                        <li><strong>Mandatory ID Card:</strong> Official barcode/QR School ID card must be worn daily.</li>
                        <li><strong>Grooming:</strong> Neat trimmed hair for boys; cleanly plaited hair for girls.</li>
                    </ul>
                </div>
            </div>
        </section>
    `,

    '/student-life/co-curricular': () => `
        ${pageBanner({ category: 'Student Life', title: 'Co-Curricular Clubs & Skill Labs', subtitle: 'Robotics, Coding, Abacus, Olympiads, Eco Club, and Spoken English for well-rounded growth.' })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                ${[
                    ['fa-robot', 'bg-brandBlue', 'Robotics & Coding Club', 'Hands-on logic building, electronics tinkering &amp; programming fluency.'],
                    ['fa-calculator', 'bg-brandOrange', 'Abacus & Vedic Maths', 'Rapid mental calculation speed boosting Olympiad accuracy.'],
                    ['fa-brain', 'bg-emerald-600', 'Olympiad & Quiz Society', 'Weekly IMO/NSO reasoning practice &amp; inter-school quiz challenges.'],
                    ['fa-leaf', 'bg-teal-600', 'Eco & Green Club', 'Tree plantation, water conservation &amp; campus sustainability.'],
                    ['fa-comments', 'bg-violet-600', 'Spoken English Studio', 'Pronunciation, vocabulary, reading fluency &amp; stage communication.'],
                    ['fa-hands-holding-child', 'bg-rose-600', 'Value Education & Leadership', 'Civic responsibility, empathy &amp; Student Council prefectship.']
                ].map(([ic, bg, t, d]) => `
                    <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                        <div class="w-12 h-12 rounded-2xl ${bg} text-white flex items-center justify-center"><i class="fa-solid ${ic} text-xl"></i></div>
                        <h3 class="text-base font-black text-slate-900">${t}</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">${d}</p>
                    </div>
                `).join('')}
            </div>
        </section>
    `,

    '/student-life/houses': () => `
        ${pageBanner({ category: 'Student Life', title: 'Student Houses & Leadership', subtitle: 'Four spirited Houses building camaraderie, healthy competition, and student leadership.' })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div class="bg-gradient-to-br from-blue-50 to-white border border-blue-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                    <div class="w-12 h-12 rounded-2xl bg-blue-700 text-white flex items-center justify-center font-black text-lg">V</div>
                    <h3 class="text-lg font-black text-blue-900">Vivekananda House</h3>
                    <p class="text-[11px] font-black text-blue-700 uppercase">Arise, Awake &amp; Excel</p>
                    <p class="text-xs text-slate-600">Champions fearlessness, moral strength, and focused academic excellence.</p>
                </div>
                <div class="bg-gradient-to-br from-amber-50 to-white border border-amber-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                    <div class="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-black text-lg">K</div>
                    <h3 class="text-lg font-black text-amber-900">APJ Kalam House</h3>
                    <p class="text-[11px] font-black text-amber-700 uppercase">Dream, Innovate, Achieve</p>
                    <p class="text-xs text-slate-600">Inspires scientific curiosity, STEM creativity, and perseverance.</p>
                </div>
                <div class="bg-gradient-to-br from-emerald-50 to-white border border-emerald-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                    <div class="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-lg">T</div>
                    <h3 class="text-lg font-black text-emerald-900">Tagore House</h3>
                    <p class="text-[11px] font-black text-emerald-700 uppercase">Harmony, Art &amp; Wisdom</p>
                    <p class="text-xs text-slate-600">Celebrates arts, literature, music, and compassionate teamwork.</p>
                </div>
                <div class="bg-gradient-to-br from-rose-50 to-white border border-rose-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                    <div class="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center font-black text-lg">R</div>
                    <h3 class="text-lg font-black text-rose-900">CV Raman House</h3>
                    <p class="text-[11px] font-black text-rose-700 uppercase">Discover Through Inquiry</p>
                    <p class="text-xs text-slate-600">Drives analytical experimentation and Olympiad mastery.</p>
                </div>
            </div>
        </section>
    `,

    '/facilities/smart-classrooms': () => `
        ${pageBanner({
            category: 'Facilities',
            title: 'Interactive Smart Classrooms',
            subtitle: 'Digitally equipped, airy classrooms bringing Science diagrams, Mathematics concepts & visual learning to life.',
            badgeColor: 'bg-indigo-100 text-brandBlue'
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 md:grid-cols-3 gap-3.5">
                ${[
                    ['fa-display', 'bg-[#0C2E7A]', 'Audio-Visual Smart Panels', 'Animated 3D STEM explanations, interactive quizzes, and visual concept demonstrations.'],
                    ['fa-wind', 'bg-emerald-600', 'Spacious &amp; Ventilated Rooms', 'Natural cross-ventilation, ergonomic benches, clean whiteboards, and bright lighting.'],
                    ['fa-chalkboard-user', 'bg-brandOrange', 'Personal Student Attention', 'Optimal section strength so teachers track every student\'s notebook and conceptual progress.']
                ].map(([ic, bg, t, d]) => `
                    <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                        <div class="w-12 h-12 rounded-2xl ${bg} text-white flex items-center justify-center"><i class="fa-solid ${ic} text-xl"></i></div>
                        <h3 class="text-base font-black text-slate-900">${t}</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">${d}</p>
                    </div>
                `).join('')}
            </div>
        </section>
    `,

    '/facilities/hostel': () => `
        ${pageBanner({
            category: 'Facilities',
            title: 'Hostel Availability & Extended Study Care',
            subtitle: 'Day-scholar campus with supervised foundation study hours, dining care, and village GPS bus connectivity.',
            badgeColor: 'bg-amber-100 text-amber-800',
            ctaHtml: `<a href="#/contact/enquiry" onclick="navigateTo('/contact/enquiry'); return false;" class="px-5 py-2.5 rounded-full bg-brandBlue text-white text-xs font-black">Enquire About Study Care</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div class="bg-white border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-3">
                    <span class="px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-[10px] font-black uppercase">Campus Accommodation Status</span>
                    <h3 class="text-lg font-black text-slate-900">Day-Scholar &amp; Extended Foundation Campus</h3>
                    <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        Currently, ${window.SCHOOL_NAME_TITLE} operates as a dedicated <strong>Day Campus</strong> in Narasannapeta — supported by our GPS Bus Fleet covering 15+ surrounding villages so students commute safely from home daily. For senior Foundation &amp; Class X board students, extended supervised study hours are conducted on campus.
                    </p>
                </div>
                <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
                    <span class="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase">Daily Student Support</span>
                    <h3 class="text-lg font-black text-slate-900">Supervised Study, Dining &amp; Transport</h3>
                    <ul class="space-y-2 text-xs text-slate-600">
                        <li><i class="fa-solid fa-check text-emerald-600 mr-2"></i>Supervised evening study hours for IIT-JEE, NEET &amp; Class X batches.</li>
                        <li><i class="fa-solid fa-check text-emerald-600 mr-2"></i>Clean, supervised lunch dining zone &amp; RO purified water stations.</li>
                        <li><i class="fa-solid fa-check text-emerald-600 mr-2"></i>Dedicated GPS buses serving Narasannapeta, Polaki, Jalumuru &amp; Kotabommali.</li>
                    </ul>
                </div>
            </div>
        </section>
    `,

    '/facilities/safety': () => `
        ${pageBanner({
            category: 'Facilities',
            title: 'Campus Safety, Security & Wellness',
            subtitle: '24/7 HD CCTV surveillance, digital QR gate passes, verified bus staff, and on-campus medical care.',
            badgeColor: 'bg-rose-100 text-rose-800',
            ctaHtml: `<a href="#/facilities/medical" onclick="navigateTo('/facilities/medical'); return false;" class="px-5 py-2.5 rounded-full bg-white border border-rose-200 text-rose-700 text-xs font-black">View Medical Infirmary</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                ${[
                    ['fa-video', 'bg-[#0C2E7A]', '24/7 HD CCTV Network', 'Continuous monitoring across corridors, entry gates, staircases &amp; grounds.'],
                    ['fa-id-badge', 'bg-emerald-600', 'Digital Gate Pass ERP', 'Parent-verified early pickup permissions logged securely via School ERP.'],
                    ['fa-bus-simple', 'bg-sky-600', 'GPS Buses &amp; Attendants', 'Speed-governed fleet with licensed drivers and trained bus attendants.'],
                    ['fa-kit-medical', 'bg-rose-600', 'First-Aid &amp; UV+RO Water', 'Equipped campus first-aid room, fire safety gear &amp; purified drinking water.']
                ].map(([ic, bg, t, d]) => `
                    <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                        <div class="w-12 h-12 rounded-2xl ${bg} text-white flex items-center justify-center"><i class="fa-solid ${ic} text-xl"></i></div>
                        <h3 class="text-base font-black text-slate-900">${t}</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">${d}</p>
                    </div>
                `).join('')}
            </div>
        </section>
    `,

    '/gallery': () => `
        ${pageBanner({
            category: 'Campus Life',
            title: 'School Photo & Video Gallery',
            subtitle: 'Browse campus highlights, video tours, Annual Day celebrations, and Sports Day champions.',
            badgeColor: 'bg-indigo-100 text-brandBlue'
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-3.5">
                <div class="bg-white border border-slate-200 rounded-2xl p-3.5 flex flex-wrap gap-2" id="gallery-cat-pills">
                    <button type="button" data-cat="ALL" onclick="filterGalleryMedia('ALL')" class="px-4 py-1.5 rounded-full text-xs font-black bg-brandBlue text-white cursor-pointer">All Gallery</button>
                    <button type="button" data-cat="PHOTO" onclick="filterGalleryMedia('PHOTO')" class="px-4 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-indigo-50 cursor-pointer">Photo Gallery</button>
                    <button type="button" data-cat="VIDEO" onclick="filterGalleryMedia('VIDEO')" class="px-4 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-indigo-50 cursor-pointer">Video Gallery</button>
                    <button type="button" data-cat="ANNUAL_DAY" onclick="filterGalleryMedia('ANNUAL_DAY')" class="px-4 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-indigo-50 cursor-pointer">Annual Day Photos</button>
                    <button type="button" data-cat="SPORTS_DAY" onclick="filterGalleryMedia('SPORTS_DAY')" class="px-4 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-indigo-50 cursor-pointer">Sports Day Photos</button>
                </div>
                <div id="page-media-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    <div class="gallery-media-item bg-white rounded-3xl overflow-hidden border border-slate-200 hover-lift" data-gcat="PHOTO">
                        <img src="./hero-campus.jpg" onerror="this.src='./image.png'" alt="School Campus" class="w-full h-52 object-cover">
                        <div class="p-4"><span class="text-[10px] font-black uppercase text-brandBlue">Photo Gallery</span><h4 class="font-black text-slate-900 text-sm mt-1">SVL Paradise Main Campus Block</h4></div>
                    </div>
                    <div class="gallery-media-item bg-gradient-to-br from-rose-50 to-white rounded-3xl border border-rose-100 p-6 flex flex-col justify-between hover-lift" data-gcat="PHOTO,ANNUAL_DAY">
                        <div class="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center mb-4"><i class="fa-solid fa-masks-theater text-lg"></i></div>
                        <div><span class="text-[10px] font-black uppercase text-rose-600">Annual Day Photos</span><h4 class="font-black text-slate-900 text-base mt-1">Annual Cultural &amp; Awards Gala</h4><p class="text-xs text-slate-600 mt-1">Stage performances, Academic Gold Medals &amp; classical dances.</p></div>
                    </div>
                    <div class="gallery-media-item bg-gradient-to-br from-emerald-50 to-white rounded-3xl border border-emerald-100 p-6 flex flex-col justify-between hover-lift" data-gcat="PHOTO,SPORTS_DAY">
                        <div class="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mb-4"><i class="fa-solid fa-futbol text-lg"></i></div>
                        <div><span class="text-[10px] font-black uppercase text-emerald-700">Sports Day Photos</span><h4 class="font-black text-slate-900 text-base mt-1">Inter-House Athletics &amp; March Past</h4><p class="text-xs text-slate-600 mt-1">Track events, Kabaddi, Kho-Kho &amp; Championship trophies.</p></div>
                    </div>
                </div>
            </div>
        </section>
    `,

    '/news/events': () => `
        ${pageBanner({
            category: 'News & Events',
            title: 'Upcoming Campus Events 2026–2027',
            subtitle: 'Key academic showcases, talent search exams, cultural fests, and Parent-Teacher interaction schedules.',
            ctaHtml: `<a href="#/student-life/holidays" onclick="navigateTo('/student-life/holidays'); return false;" class="px-5 py-2.5 rounded-full bg-brandBlue text-white text-xs font-black">View Holiday List</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                ${[
                    ['Admissions 2026–27', 'Admissions Open &amp; Campus Counselling', 'Walk-in campus tours and online admissions open for Nursery to Class X.', 'bg-rose-50 text-[#C81E1E]'],
                    ['JYTSE Scholarship Test', 'JY Talent Search Exam &amp; Baseline Screening', 'Merit screening enabling 25%–100% tuition fee scholarships.', 'bg-amber-50 text-amber-800'],
                    ['Science &amp; STEM Expo', 'Annual Innovation &amp; Working Models Fair', 'Student Robotics, Physics &amp; Biology exhibits open to visiting parents.', 'bg-indigo-50 text-brandBlue'],
                    ['Inter-House Sports Meet', 'Annual Athletics &amp; Track Championship', 'Vivekananda, Kalam, Tagore &amp; CV Raman House sports finals.', 'bg-emerald-50 text-emerald-700'],
                    ['Parent-Teacher Meet', 'Quarterly FA/SA Progress Reviews', 'One-on-one academic &amp; attendance feedback with subject mentors.', 'bg-sky-50 text-sky-700'],
                    ['Annual Day Celebration', 'Cultural Fest &amp; Topper Honours Night', 'Gold medal awards for State toppers, Olympiad qualifiers &amp; 100% attendance.', 'bg-purple-50 text-purple-700']
                ].map(([tag, title, desc, cls]) => `
                    <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-2.5">
                        <span class="px-2.5 py-0.5 rounded-full ${cls} text-[10px] font-black uppercase">${tag}</span>
                        <h3 class="text-base font-black text-slate-900">${title}</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">${desc}</p>
                    </div>
                `).join('')}
            </div>
        </section>
    `,

    '/news/announcements': () => `
        ${pageBanner({
            category: 'News & Events',
            title: 'Recent Campus Announcements',
            subtitle: 'Live school bulletins, admission updates, and important parent advisories.',
            badgeColor: 'bg-amber-100 text-amber-800',
            ctaHtml: `<a href="#/downloads" onclick="navigateTo('/downloads'); return false;" class="px-5 py-2.5 rounded-full bg-brandBlue text-white text-xs font-black">Circulars &amp; Notices PDFs</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit">
                <div id="page-announcements-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2">
                        <span class="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0C2E7A] text-[10px] font-black">ADMISSIONS</span>
                        <h3 class="text-base font-black text-slate-900">Admissions Open for 2026–2027 Session</h3>
                        <p class="text-xs text-slate-600">Registrations open for Nursery–Class X &amp; Integrated IIT-JEE/NEET Foundation batches.</p>
                    </div>
                    <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2">
                        <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black">FEE PORTAL</span>
                        <h3 class="text-base font-black text-slate-900">Online UPI QR Fee Payment Active</h3>
                        <p class="text-xs text-slate-600">Parents can verify student dues and pay fees securely using Roll No, Mobile No or Name.</p>
                    </div>
                </div>
            </div>
        </section>
    `,

    '/contact/enquiry': () => `
        ${pageBanner({
            category: 'Contact Us',
            title: 'Online Parent &amp; Admission Enquiry Form',
            subtitle: 'Send your enquiry regarding admissions, fee structure, school bus stops, or campus visit — our office responds promptly.',
            badgeColor: 'bg-emerald-100 text-emerald-800',
            ctaHtml: `<a href="#/contact" onclick="navigateTo('/contact'); return false;" class="px-5 py-2.5 rounded-full bg-white border border-slate-200 text-slate-800 text-xs font-black">Campus Address &amp; Map</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div class="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
                    <h3 class="text-lg font-black text-slate-900 mb-4"><i class="fa-solid fa-envelope-open-text text-brandBlue mr-2"></i>Submit Your Enquiry</h3>
                    <form id="contact-enquiry-form" class="space-y-4">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Parent / Guardian Name *</label>
                                <input id="enq-name" required type="text" placeholder="Full Name" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue">
                            </div>
                            <div>
                                <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Mobile / WhatsApp Number *</label>
                                <input id="enq-phone" required type="tel" maxlength="12" placeholder="10-digit Mobile No" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue">
                            </div>
                            <div>
                                <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Student Class</label>
                                <select id="enq-class" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue">
                                    <option value="Pre-Primary (Nursery–UKG)">Pre-Primary (Nursery – UKG)</option>
                                    <option value="Primary (Classes I–V)">Primary (Classes I – V)</option>
                                    <option value="Middle Foundation (Classes VI–VIII)">Middle Foundation (Classes VI – VIII)</option>
                                    <option value="High School SSC (Classes IX–X)">High School SSC (Classes IX – X)</option>
                                    <option value="General Enquiry">General Enquiry</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Enquiry Topic</label>
                                <select id="enq-topic" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue">
                                    <option value="Admission &amp; Fee Structure">Admission &amp; Fee Structure</option>
                                    <option value="Bus / Transport Route">Bus / Transport Route</option>
                                    <option value="IIT-JEE / NEET Foundation">IIT-JEE / NEET Foundation</option>
                                    <option value="Campus Visit Appointment">Campus Visit Appointment</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Your Message *</label>
                            <textarea id="enq-message" required rows="4" placeholder="Write your question or preferred callback time..." class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue"></textarea>
                        </div>
                        <button type="submit" class="px-7 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-2 transition cursor-pointer">
                            <i class="fa-brands fa-whatsapp text-base"></i> Send Enquiry to School Office
                        </button>
                    </form>
                    <div id="enq-output" class="mt-4"></div>
                </div>
                <div class="lg:col-span-5 bg-white border border-indigo-100 rounded-2xl p-4 sm:p-5 space-y-4">
                    <h3 class="text-base font-black text-slate-900">Campus Helpline</h3>
                    <div class="space-y-3 text-xs text-slate-700">
                        <p class="flex items-start gap-3"><i class="fa-solid fa-location-dot text-[#C81E1E] mt-1"></i><span>Opp. Hero Showroom, SVL Paradise Campus, Narasannapeta, Srikakulam Dist., AP</span></p>
                        <p class="flex items-center gap-3"><i class="fa-solid fa-phone text-brandBlue"></i><a href="tel:+919502924437" class="font-bold hover:text-brandBlue">+91 95029 24437</a></p>
                        <p class="flex items-center gap-3"><i class="fa-solid fa-clock text-emerald-600"></i><span>Mon – Sat: 8:30 AM – 4:30 PM</span></p>
                    </div>
                </div>
            </div>
        </section>
    `,

    // ─────────────────────────────────────────────────────────────────────
    // FACILITIES SECTION PAGES
    // ─────────────────────────────────────────────────────────────────────
    '/facilities/laboratory': () => `
        ${pageBanner({ category: 'Facilities', title: 'Science & CBT Computer Laboratories', subtitle: 'Dedicated Physics, Chemistry, Biology & Computer Mock-Test Labs for experiential STEM learning.' })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 md:grid-cols-2 gap-3.5">
                ${[
                    ['fa-magnet', 'bg-brandBlue', 'Physics Laboratory', 'Optics benches, electrical circuits, mechanics apparatus, and precision measuring setups.'],
                    ['fa-flask-vial', 'bg-brandOrange', 'Chemistry Laboratory', 'Ventilated titration &amp; salt-analysis stations with standard safety glassware.'],
                    ['fa-microscope', 'bg-emerald-600', 'Biology Laboratory', 'Compound microscopes, anatomical models, specimen slides &amp; NEET foundation aids.'],
                    ['fa-desktop', 'bg-indigo-600', 'Digital Computer & CBT Lab', 'Networked workstations for coding literacy and NTA-style online competitive mock tests.']
                ].map(([ic, bg, t, d]) => `
                    <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 hover-lift flex items-start gap-4">
                        <div class="p-3.5 rounded-2xl ${bg} text-white flex items-center justify-center shrink-0"><i class="fa-solid ${ic} text-xl"></i></div>
                        <div><h3 class="text-base font-black text-slate-900 mb-1.5">${t}</h3><p class="text-xs text-slate-600 leading-relaxed">${d}</p></div>
                    </div>
                `).join('')}
            </div>
        </section>
    `,

    '/facilities/library': () => `
        ${pageBanner({ category: 'Facilities', title: 'Central & Digital Reference Library', subtitle: 'Over 5,000 books, IIT-JEE/NEET modules, Olympiad workbooks, storybooks, and reading hall.' })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div class="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                    <h3 class="text-lg font-black text-slate-900">Knowledge Resources for Every Class</h3>
                    <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">Cultivating independent reading from Primary to Class X with curriculum references, NCERT guides, JEE/NEET foundation material, and dailies.</p>
                    <div class="grid grid-cols-3 gap-3 pt-2">
                        <div class="p-4 rounded-2xl bg-indigo-50 text-center"><div class="text-xl font-black text-brandBlue">5,000+</div><div class="text-[10px] font-bold text-slate-600">Books &amp; Guides</div></div>
                        <div class="p-4 rounded-2xl bg-amber-50 text-center"><div class="text-xl font-black text-amber-700">JEE/NEET</div><div class="text-[10px] font-bold text-slate-600">Reference Bank</div></div>
                        <div class="p-4 rounded-2xl bg-emerald-50 text-center"><div class="text-xl font-black text-emerald-700">Weekly</div><div class="text-[10px] font-bold text-slate-600">Library Periods</div></div>
                    </div>
                </div>
                <div class="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
                    <h3 class="text-base font-black text-slate-900">Library Guidelines</h3>
                    <ul class="space-y-2.5 text-xs text-slate-600">
                        <li><i class="fa-solid fa-check text-emerald-600 mr-2"></i>Scheduled weekly library reading &amp; borrowing slots.</li>
                        <li><i class="fa-solid fa-check text-emerald-600 mr-2"></i>Quiet study etiquette inside the central reading hall.</li>
                        <li><i class="fa-solid fa-check text-emerald-600 mr-2"></i>7-day book lending using official Student ID Card.</li>
                    </ul>
                </div>
            </div>
        </section>
    `,

    '/facilities/medical': () => `
        ${pageBanner({ category: 'Facilities', title: 'Medical Care & Student Wellness', subtitle: 'On-campus first-aid bay, annual health checkups, and immediate parent alert system.' })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div class="bg-white border border-rose-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                    <div class="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center"><i class="fa-solid fa-kit-medical text-xl"></i></div>
                    <h3 class="text-base font-black text-slate-900">Campus First-Aid Room</h3>
                    <p class="text-xs text-slate-600">Equipped infirmary with resting beds, digital thermometer, oximeter, and first-aid care.</p>
                </div>
                <div class="bg-white border border-emerald-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                    <div class="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center"><i class="fa-solid fa-stethoscope text-xl"></i></div>
                    <h3 class="text-base font-black text-slate-900">Annual Health &amp; Eye Screening</h3>
                    <p class="text-xs text-slate-600">Regular dental, vision, and general wellness camps conducted on campus.</p>
                </div>
                <div class="bg-white border border-indigo-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-3">
                    <div class="w-12 h-12 rounded-2xl bg-indigo-100 text-brandBlue flex items-center justify-center"><i class="fa-solid fa-phone-volume text-xl"></i></div>
                    <h3 class="text-base font-black text-slate-900">Emergency Rapid Alert</h3>
                    <p class="text-xs text-slate-600">Instant parent notification &amp; nearby hospital tie-up in Narasannapeta.</p>
                </div>
            </div>
        </section>
    `,

    '/facilities/transport': () => `
        ${pageBanner({ category: 'Facilities', title: 'GPS Transport & Bus Routes', subtitle: 'Safe, punctual GPS-monitored school buses across Narasannapeta & surrounding mandals.' })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-3.5">
                <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    <div class="bg-white border border-sky-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-2">
                        <div class="w-11 h-11 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center"><i class="fa-solid fa-location-crosshairs text-lg"></i></div>
                        <h3 class="text-base font-black text-slate-900">Live GPS Fleet</h3>
                        <p class="text-xs text-slate-600">GPS-tracked buses with speed governors, first-aid kits &amp; fire safety gear.</p>
                    </div>
                    <div class="bg-white border border-indigo-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-2">
                        <div class="w-11 h-11 rounded-2xl bg-indigo-100 text-brandBlue flex items-center justify-center"><i class="fa-solid fa-user-shield text-lg"></i></div>
                        <h3 class="text-base font-black text-slate-900">Verified Crew</h3>
                        <p class="text-xs text-slate-600">Experienced licensed drivers and trained bus attendants on every trip.</p>
                    </div>
                    <div class="bg-white border border-emerald-200 rounded-2xl p-4 sm:p-5 hover-lift space-y-2">
                        <div class="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center"><i class="fa-solid fa-id-card text-lg"></i></div>
                        <h3 class="text-base font-black text-slate-900">Digital Boarding Pass</h3>
                        <p class="text-xs text-slate-600">Stop-mapped student transport passes &amp; transparent fee tracking.</p>
                    </div>
                </div>

                <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <h3 class="text-base font-black text-slate-900"><i class="fa-solid fa-route text-brandOrange mr-2"></i>Search Covered Bus Routes &amp; Villages</h3>
                        <input id="bus-route-search" type="text" oninput="filterBusRoutes()" placeholder="Search your village or mandal..." class="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue sm:w-64">
                    </div>
                    <div class="flex flex-wrap gap-2 text-xs font-bold">
                        ${BUS_CORRIDORS.map((r) => `
                            <span class="bus-route-chip px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700"><i class="fa-solid fa-bus text-brandBlue mr-1.5"></i>${r}</span>
                        `).join('')}
                    </div>
                </div>
            </div>
        </section>
    `,

    '/facilities/awards': () => `
        ${pageBanner({ category: 'Facilities & Pride', title: 'Scholarships, Awards & Toppers Hall', subtitle: 'Celebrating State toppers, Olympiad champions, and all-round student achievers.', badgeColor: 'bg-amber-100 text-amber-800' })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-4">
                <div>
                    <h3 class="text-lg font-black text-slate-900 mb-4"><i class="fa-solid fa-crown text-amber-500 mr-2"></i>Academic Toppers Hall of Fame</h3>
                    <div id="page-toppers-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"></div>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    <div class="bg-white border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-2"><h4 class="font-black text-slate-900 text-sm">Academic Gold Medals</h4><p class="text-xs text-slate-600">Honoring class toppers across Primary &amp; High School every Annual Day.</p></div>
                    <div class="bg-white border border-emerald-200 rounded-2xl p-4 sm:p-5 space-y-2"><h4 class="font-black text-slate-900 text-sm">100% Attendance Honors</h4><p class="text-xs text-slate-600">Certificates &amp; trophies recognizing consistency and punctuality.</p></div>
                    <div class="bg-white border border-indigo-200 rounded-2xl p-4 sm:p-5 space-y-2"><h4 class="font-black text-slate-900 text-sm">Best All-Rounder Trophy</h4><p class="text-xs text-slate-600">Celebrating excellence across academics, sports &amp; leadership.</p></div>
                </div>
            </div>
        </section>
    `,

    '/facilities/counselling': () => `
        ${pageBanner({ category: 'Facilities', title: 'Student & Parent Counselling Session', subtitle: 'Career stream selection, exam stress management, and personalized parent-teacher mentorship.' })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div class="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2">
                        <div class="w-10 h-10 rounded-xl bg-indigo-50 text-brandBlue flex items-center justify-center"><i class="fa-solid fa-compass"></i></div>
                        <h3 class="text-sm font-black text-slate-900">Academic &amp; Career Guidance</h3>
                        <p class="text-xs text-slate-600">Guiding Classes VIII–X students on IIT-JEE, NEET &amp; competitive career tracks.</p>
                    </div>
                    <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2">
                        <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center"><i class="fa-solid fa-heart"></i></div>
                        <h3 class="text-sm font-black text-slate-900">Exam Confidence &amp; Study Habits</h3>
                        <p class="text-xs text-slate-600">One-on-one mentoring on time management &amp; stress-free test writing.</p>
                    </div>
                    <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2 sm:col-span-2">
                        <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center"><i class="fa-solid fa-handshake"></i></div>
                        <h3 class="text-sm font-black text-slate-900">Parent-Teacher Progress Reviews</h3>
                        <p class="text-xs text-slate-600">Combining FA/SA analytics, attendance &amp; daily study targets with parents.</p>
                    </div>
                </div>
                <div class="lg:col-span-5 bg-white border border-indigo-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
                    <h3 class="text-base font-black text-slate-900">Book Counselling via WhatsApp</h3>
                    <form id="counselling-form" class="space-y-3">
                        <input id="cns-name" required type="text" placeholder="Parent / Student Name *" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none">
                        <input id="cns-phone" required type="tel" placeholder="Mobile Number *" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none">
                        <select id="cns-topic" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none">
                            <option value="Admission & Class Placement">Admission &amp; Class Placement</option>
                            <option value="IIT-JEE / NEET / Navodaya Track">IIT-JEE / NEET / Navodaya Track</option>
                            <option value="Academic Performance Review">Academic Performance Review</option>
                            <option value="Student Study & Confidence Support">Study Habits &amp; Confidence Support</option>
                        </select>
                        <button type="submit" class="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition cursor-pointer">
                            <i class="fa-brands fa-whatsapp mr-1.5"></i>Request Session via WhatsApp
                        </button>
                    </form>
                </div>
            </div>
        </section>
    `,

    // ─────────────────────────────────────────────────────────────────────
    // STAFFS, DOWNLOADS, CONTACT, PAY FEES ONLINE
    // ─────────────────────────────────────────────────────────────────────
    '/staffs': () => `
        <section class="py-3 bg-[#F4F7FC] min-h-[75vh]">
            <div class="screen-fit">
                <div class="grid grid-cols-1 lg:grid-cols-[242px_minmax(0,1fr)] gap-3.5 items-start">
                    <!-- Left Sidebar: Filter Staff Card -->
                    <aside class="bg-white rounded-2xl border border-slate-200/90 shadow-[0_6px_24px_rgba(11,36,91,0.06)] overflow-hidden lg:sticky lg:top-20">
                        <div class="bg-[#0B245B] px-3.5 py-2 flex items-center justify-between">
                            <div class="flex items-center gap-2 text-white">
                                <i class="fa-solid fa-filter text-xs"></i>
                                <h3 class="text-[13px] font-black tracking-tight">Filter Staff</h3>
                            </div>
                            <button type="button" id="staff-reset-btn" onclick="resetStaffFilters()" class="hidden text-[10px] font-extrabold text-amber-300 hover:text-white uppercase tracking-wider cursor-pointer">
                                Reset
                            </button>
                        </div>

                        <div class="p-3 space-y-2.5">
                            <div>
                                <label for="staff-filter-dept" class="block text-[11px] font-extrabold text-slate-800 mb-1">Department</label>
                                <div class="relative">
                                    <i class="fa-solid fa-users text-[#0B245B] text-[10.5px] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
                                    <select id="staff-filter-dept" onchange="filterStaffDirectory()"
                                            class="w-full appearance-none pl-7 pr-6 py-1.5 bg-white border border-slate-200 rounded-xl text-[11.5px] font-semibold text-slate-700 outline-none focus:border-[#0B245B] cursor-pointer">
                                        <option value="ALL">All Departments</option>
                                        <option value="LEADERSHIP">Leadership &amp; Admin</option>
                                        <option value="STEM">Maths &amp; Sciences</option>
                                        <option value="LANGUAGES">Languages &amp; Literature</option>
                                        <option value="HUMANITIES">Social &amp; General</option>
                                    </select>
                                    <i class="fa-solid fa-chevron-down text-slate-500 text-[10px] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
                                </div>
                            </div>

                            <div>
                                <label for="staff-filter-desig" class="block text-[11px] font-extrabold text-slate-800 mb-1">Designation</label>
                                <div class="relative">
                                    <i class="fa-solid fa-briefcase text-[#0B245B] text-[10.5px] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
                                    <select id="staff-filter-desig" onchange="filterStaffDirectory()"
                                            class="w-full appearance-none pl-7 pr-6 py-1.5 bg-white border border-slate-200 rounded-xl text-[11.5px] font-semibold text-slate-700 outline-none focus:border-[#0B245B] cursor-pointer">
                                        <option value="ALL">All Designations</option>
                                    </select>
                                    <i class="fa-solid fa-chevron-down text-slate-500 text-[10px] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
                                </div>
                            </div>

                            <div>
                                <label for="staff-filter-qual" class="block text-[11px] font-extrabold text-slate-800 mb-1">Qualification</label>
                                <div class="relative">
                                    <i class="fa-solid fa-graduation-cap text-[#0B245B] text-[10.5px] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
                                    <select id="staff-filter-qual" onchange="filterStaffDirectory()"
                                            class="w-full appearance-none pl-7 pr-6 py-1.5 bg-white border border-slate-200 rounded-xl text-[11.5px] font-semibold text-slate-700 outline-none focus:border-[#0B245B] cursor-pointer">
                                        <option value="ALL">All Qualifications</option>
                                    </select>
                                    <i class="fa-solid fa-chevron-down text-slate-500 text-[10px] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
                                </div>
                            </div>

                            <button type="button" onclick="filterStaffDirectory()"
                                    class="w-full py-2 px-4 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-slate-900 font-black text-xs shadow-sm flex items-center justify-center gap-2 transition cursor-pointer">
                                <i class="fa-solid fa-magnifying-glass text-xs"></i>
                                <span>Search</span>
                            </button>
                        </div>
                    </aside>

                    <!-- Right Content: Total Count + Search Bar + 6-Column Full-Photo Staff Grid -->
                    <div class="space-y-2.5 min-w-0">
                        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div class="flex items-center gap-2.5 flex-wrap">
                                <span class="text-sm font-black text-slate-900">Total Staff:</span>
                                <span id="faculty-total-count" class="inline-flex items-center justify-center min-w-[2.1rem] px-2.5 py-0.5 rounded-full bg-[#0B245B] text-white text-xs font-black tabular-nums shadow-xs">
                                    0
                                </span>
                            </div>

                            <div class="relative w-full sm:w-72 md:w-80 bg-white border border-slate-200/90 rounded-full shadow-xs focus-within:border-[#0B245B] focus-within:ring-2 focus-within:ring-[#0B245B]/10 transition">
                                <input id="staff-search-input" type="text" oninput="filterStaffDirectory()" placeholder="Search by Name, ID or Subject..."
                                       class="w-full pl-4 pr-9 py-1.5 bg-transparent text-xs font-semibold text-slate-700 placeholder:text-slate-400 outline-none rounded-full">
                                <i class="fa-solid fa-magnifying-glass text-slate-600 text-xs absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
                            </div>
                        </div>

                        <div id="page-faculty-grid" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5"></div>
                    </div>
                </div>
            </div>
        </section>
    `,

    '/downloads': () => `
        ${pageBanner({
            category: 'Official Repository',
            title: 'Downloads, Circulars & Syllabus',
            subtitle: 'Filter and download official circulars, syllabi, exam timetables, and brochures.',
            badgeColor: 'bg-emerald-100 text-emerald-800',
            ctaHtml: `<a href="#/admission/existing-student" onclick="navigateTo('/admission/existing-student', 'hallticket'); return false;" class="px-5 py-2.5 rounded-full bg-brandOrange text-white text-xs font-black">Download Hall Ticket</a>`
        })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit space-y-3.5">
                <div class="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                    <div class="flex flex-wrap gap-1.5" id="dl-filter-pills">
                        <button type="button" onclick="filterDownloads('ALL')" class="dl-pill px-3.5 py-1.5 rounded-full text-xs font-black bg-brandBlue text-white">All</button>
                        <button type="button" onclick="filterDownloads('CIRCULAR')" class="dl-pill px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-indigo-50">Circulars</button>
                        <button type="button" onclick="filterDownloads('SYLLABUS')" class="dl-pill px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-indigo-50">Syllabus</button>
                        <button type="button" onclick="filterDownloads('TIMETABLE')" class="dl-pill px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 hover:bg-indigo-50">Timetables</button>
                    </div>
                    <input id="dl-search-input" type="text" oninput="filterDownloads()" placeholder="Search circulars or documents..." class="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-brandBlue sm:w-64">
                </div>
                <div id="page-downloads-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"></div>
            </div>
        </section>
    `,

    '/contact': () => `
        ${pageBanner({ category: 'Campus Support', title: 'Contact Us & Visit Campus', subtitle: 'Connect with our Admissions, Principal, or Finance Desk in Narasannapeta.' })}
        <section class="py-2.5 sm:py-3">
            <div class="screen-fit grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div class="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-5">
                    <h3 class="text-lg font-black text-slate-900">Campus Contact Details</h3>
                    <div class="space-y-3.5 text-xs sm:text-sm text-slate-700">
                        <p class="flex items-start gap-3"><i class="fa-solid fa-location-dot text-brandOrange mt-1 shrink-0"></i><span id="contact-address-val">Opp. Hero Showroom, SVL Paradise Campus, Narasannapeta, Srikakulam Dist., AP</span></p>
                        <p class="flex items-center gap-3"><i class="fa-solid fa-phone text-brandBlue shrink-0"></i><a id="contact-phone-val" href="tel:+919502924437" class="font-bold hover:text-brandBlue">+91 95029 24437</a></p>
                        <p class="flex items-center gap-3"><i class="fa-solid fa-envelope text-emerald-600 shrink-0"></i><a id="contact-email-val" href="mailto:info@svjyschool.edu.in" class="font-bold break-all hover:text-emerald-700">info@svjyschool.edu.in</a></p>
                        <p class="flex items-center gap-3"><i class="fa-solid fa-clock text-indigo-600 shrink-0"></i><span>Mon – Sat: 8:30 AM – 4:30 PM</span></p>
                    </div>
                    <div class="pt-2 border-t border-slate-100">
                        <h4 class="text-xs font-black text-slate-900 uppercase mb-3">Quick Inquiry / Callback</h4>
                        <form id="contact-whatsapp-form" class="space-y-3">
                            <input id="cnt-name" required type="text" placeholder="Your Name *" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none">
                            <input id="cnt-phone" required type="tel" placeholder="Mobile Number *" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none">
                            <textarea id="cnt-msg" required rows="3" placeholder="Message (Admissions / Fees / Transport)..." class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none"></textarea>
                            <button type="submit" class="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-2 transition cursor-pointer">
                                <i class="fa-brands fa-whatsapp text-base"></i> Send Inquiry on WhatsApp
                            </button>
                        </form>
                    </div>
                </div>
                <div class="lg:col-span-7">
                    <div id="map-container" class="rounded-3xl overflow-hidden border border-slate-200 shadow-xs h-64 sm:h-[340px] bg-[#EEF2FF] flex flex-col items-center justify-center text-center p-6 text-xs font-bold text-slate-600 gap-2">
                        <i class="fa-solid fa-map-location-dot text-4xl text-brandBlue"></i>
                        <span class="text-sm font-black text-slate-900">SVL Paradise Campus, Narasannapeta</span>
                        <span>Opposite Hero Showroom, Srikakulam District, Andhra Pradesh</span>
                    </div>
                </div>
            </div>
        </section>
    `,

    '/events': () => `
        <section class="min-h-[calc(100dvh-var(--site-header-h,114px))] bg-gradient-to-br from-[#F8FAFF] via-[#FFFDF7] to-[#EEF2FF] py-5 sm:py-8">
            <div class="screen-fit space-y-5">
                <div class="bg-white border border-indigo-100 rounded-3xl p-5 sm:p-7 shadow-[0_10px_30px_rgba(12,46,122,0.06)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div class="space-y-1.5">
                        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-brandBlue text-[10px] font-black uppercase">
                            <i class="fa-solid fa-sparkles"></i> Online Event &amp; Exam Registrations
                        </span>
                        <h1 class="text-xl sm:text-3xl font-black text-slate-900">Active School Tests, Competitions &amp; Events</h1>
                        <p class="text-xs sm:text-sm text-slate-600">Select an active event below to register online, pay fee via UPI (if applicable), or download your Hall Ticket / Pass.</p>
                    </div>
                    <a href="#/home" onclick="navigateTo('/home'); return false;" class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black shrink-0 self-start md:self-center">
                        <i class="fa-solid fa-arrow-left"></i> Back to Home
                    </a>
                </div>

                <div id="public-events-hub-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div class="col-span-full bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs font-bold text-slate-500">
                        <i class="fa-solid fa-spinner fa-spin text-brandBlue mr-2"></i>Loading active registration events...
                    </div>
                </div>
            </div>
        </section>
    `,

    '/srinivasa-ramanujan-talent-test': () => renderEventRegistrationPage('srinivasa-ramanujan-talent-test'),

    '/privacy': () => `
        ${pageBanner({
            category: 'Institutional Policy',
            title: 'Privacy Policy & Parent Data Protection',
            subtitle: `How ${window.SCHOOL_NAME_TITLE} protects student academic records, admission data, and online payments.`
        })}
        <section class="py-2.5 sm:py-3">
            <div id="page-privacy-card" class="screen-fit max-w-4xl bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <h3 class="text-base font-black text-slate-900">1. Student &amp; Parent Information Security</h3>
                <p>All student particulars, Date of Birth verification records, examination results, attendance logs, and admission forms are used strictly for school academic administration and official parent communication.</p>
                <h3 class="text-base font-black text-slate-900">2. Self-Service Portal Access</h3>
                <p>Exam Results, Hall Tickets, Fee Balances, and Student Attendance Reports require Roll Number and Date of Birth verification so only authorized parents and students can access personal records.</p>
                <h3 class="text-base font-black text-slate-900">3. Payment Verification</h3>
                <p>UPI reference numbers and fee payment receipts submitted online are verified directly by the School Finance ERP Office.</p>
            </div>
        </section>
    `,

    '/pay-fees': () => `
        <section class="min-h-[calc(100dvh-var(--site-header-h,114px))] bg-gradient-to-br from-[#F8FAFF] via-[#F4F7FC] to-[#ECFDF5] py-4 sm:py-6 flex flex-col">
            <div class="screen-fit my-auto space-y-4">
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    <!-- Main Search & Verification Card -->
                    <div class="lg:col-span-8 bg-white border border-emerald-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_10px_30px_rgba(12,46,122,0.06)] flex flex-col justify-between gap-4">
                        <div class="space-y-4">
                            <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                                <div class="flex items-center gap-3">
                                    <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-xs shrink-0">
                                        <i class="fa-solid fa-indian-rupee-sign text-base"></i>
                                    </div>
                                    <div>
                                        <span class="block text-[10px] font-black uppercase tracking-wider text-emerald-700">Step 1 &bull; Quick Student Fee Search</span>
                                        <h2 class="text-lg sm:text-xl font-black text-slate-900 leading-tight">Pay School Fees Online</h2>
                                    </div>
                                </div>
                                <div class="flex flex-wrap items-center gap-2">
                                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-[10px] font-black text-brandBlue uppercase">
                                        <i class="fa-solid fa-bolt text-amber-500"></i>No DOB Required
                                    </span>
                                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[10.5px] font-bold text-emerald-800">
                                        <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>Live Finance ERP
                                    </span>
                                </div>
                            </div>

                            <form id="fee-lookup-form" class="space-y-2.5">
                                <label for="fee-query" class="block text-[11px] font-black text-slate-600 uppercase tracking-wide">
                                    Enter Student Roll Number, Parent Mobile Number, or Student Name *
                                </label>
                                <div class="flex flex-col sm:flex-row gap-2.5">
                                    <div class="relative flex-1">
                                        <i class="fa-solid fa-magnifying-glass text-emerald-600 text-sm absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
                                        <input id="fee-query" required type="text" autocomplete="off"
                                               placeholder="e.g. JY26-0001  or  9502924437  or  Student Name"
                                               class="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-500/15 transition">
                                    </div>
                                    <button type="submit" id="fee-lookup-btn" class="py-3 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs sm:text-sm font-black shadow-sm cursor-pointer transition flex items-center justify-center gap-2 shrink-0">
                                        <i class="fa-solid fa-magnifying-glass"></i><span>Check Due &amp; Pay Now</span>
                                    </button>
                                </div>
                                <div class="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10.5px] font-semibold text-slate-500">
                                    <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700"><i class="fa-solid fa-id-badge text-brandBlue mr-1"></i>Roll Number</span>
                                    <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700"><i class="fa-solid fa-mobile-screen text-emerald-600 mr-1"></i>Parent Mobile (shows siblings too)</span>
                                    <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700"><i class="fa-solid fa-user-graduate text-indigo-600 mr-1"></i>Student Name (pick if duplicate)</span>
                                </div>
                            </form>
                            <div id="fee-lookup-error"></div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-100 text-[11px]">
                            <div class="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100">
                                <span class="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">1</span>
                                <span class="font-bold text-slate-700">Search &amp; Select Student</span>
                            </div>
                            <div class="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100">
                                <span class="w-5 h-5 rounded-full bg-brandBlue text-white text-[10px] font-black flex items-center justify-center shrink-0">2</span>
                                <span class="font-bold text-slate-700">Scan UPI QR / Bank NEFT</span>
                            </div>
                            <div class="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100">
                                <span class="w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] font-black flex items-center justify-center shrink-0">3</span>
                                <span class="font-bold text-slate-700">Enter UTR &amp; Print Slip</span>
                            </div>
                        </div>
                    </div>

                    <!-- Finance Support & Quick Access Side Card -->
                    <div class="lg:col-span-4 bg-white border border-indigo-100 rounded-2xl p-5 sm:p-6 shadow-[0_10px_30px_rgba(12,46,122,0.06)] flex flex-col justify-between gap-4">
                        <div class="space-y-2.5">
                            <span class="inline-block px-2.5 py-0.5 rounded-full bg-indigo-50 text-brandBlue text-[10px] font-black uppercase tracking-wider">Finance Desk Support</span>
                            <h3 class="text-base font-black text-slate-900 leading-snug">Instant UPI &amp; Bank Fee Verification</h3>
                            <p class="text-xs text-slate-600 leading-relaxed">Supports PhonePe, Google Pay, Paytm UPI QR &amp; NEFT with instant School Finance ERP receipt verification.</p>
                            <div class="p-3 rounded-xl bg-[#F8FAFF] border border-blue-100 text-[11px] text-slate-700 space-y-1">
                                <div class="font-bold text-brandBlue"><i class="fa-solid fa-users mr-1.5"></i>Multiple Siblings / Same Name?</div>
                                <p class="text-slate-500">All matching students appear cleanly — simply click your child&apos;s card to continue.</p>
                            </div>
                        </div>
                        <div class="grid grid-cols-1 gap-2">
                            <a href="https://wa.me/919502924437?text=Hello!%20I%20need%20help%20with%20School%20Fee%20Payment." target="_blank" rel="noopener" class="w-full py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-xs font-black hover:bg-emerald-700 transition flex items-center justify-center gap-1.5">
                                <i class="fa-brands fa-whatsapp text-sm"></i><span>Finance WhatsApp Help</span>
                            </a>
                            <div class="grid grid-cols-2 gap-2">
                                <a href="http://66.116.252.191:19999/login" class="py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 text-brandBlue text-xs font-black hover:bg-indigo-50 transition flex items-center justify-center gap-1.5">
                                    <i class="fa-solid fa-right-to-bracket text-[11px]"></i><span>ERP Login</span>
                                </a>
                                <a href="#/home" onclick="navigateTo('/home'); return false;" class="py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-black hover:bg-slate-100 transition flex items-center justify-center gap-1.5">
                                    <i class="fa-solid fa-house text-[11px]"></i><span>Website Home</span>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Multiple Student Selector Container -->
                <div id="fee-multi-results" class="hidden"></div>

                <!-- Active Student Fee Workspace -->
                <div id="fee-workspace" class="hidden space-y-4"></div>
            </div>
        </section>
    `
};

const LEGACY_HASH_MAP = {
    '#student-portals': '/admission/existing-student',
    '#programs': '/student-life/academics',
    '#media-showcase': '/admission/campus',
    '#downloads-hub': '/downloads',
    '#contact-section': '/contact',
    '#toppers-section': '/facilities/awards',
    '#mission': '/student-life/academics',
    '#/exam-registration': '/srinivasa-ramanujan-talent-test',
    '/exam-registration': '/srinivasa-ramanujan-talent-test',
    '#/srinivasaramanujantalenttest': '/srinivasa-ramanujan-talent-test',
    '/srinivasaramanujantalenttest': '/srinivasa-ramanujan-talent-test',
};

const BASE_DOC_TITLE = `${window.SCHOOL_NAME_TITLE} — Official Academic, Admissions & ERP Portal`;
const ROUTE_TITLES = {
    '/srinivasa-ramanujan-talent-test': `Srinivasa Ramanujan Talent Test | ${window.SCHOOL_NAME_TITLE}`,
    '/events': `Active School Events & Online Registrations | ${window.SCHOOL_NAME_TITLE}`,
    '/pay-fees': `Pay School Fees Online | ${window.SCHOOL_NAME_TITLE}`,
    '/staffs': `Faculty & Staff Directory | ${window.SCHOOL_NAME_TITLE}`,
};

window.CURRENT_ROUTE = '/home';
window.ACTIVE_EVENT_SLUG = null;

window.closeNavDropdowns = () => {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
    }
    document.querySelectorAll('.nav-item').forEach((item) => {
        item.classList.add('nav-force-closed');
    });
};

window.syncSiteHeaderHeight = () => {
    const hdr = document.getElementById('site-header');
    if (!hdr) return;
    const rect = hdr.getBoundingClientRect();
    const h = Math.max(0, Math.ceil(rect.height || 0));
    document.documentElement.style.setProperty('--site-header-h', `${h}px`);
};

window.bindNavDropdownHandlers = () => {
    document.querySelectorAll('.nav-item').forEach((item) => {
        if (item.dataset.navBound === '1') return;
        item.dataset.navBound = '1';
        item.addEventListener('mouseleave', () => {
            item.classList.remove('nav-force-closed');
        });
    });
    document.querySelectorAll('.nav-dropdown a').forEach((link) => {
        if (link.dataset.navLinkBound === '1') return;
        link.dataset.navLinkBound = '1';
        link.addEventListener('click', () => {
            window.closeNavDropdowns();
        });
    });
};

window.highlightActiveNav = (route = window.CURRENT_ROUTE || '/home', dynamicEventSlug = window.ACTIVE_EVENT_SLUG) => {
    document.querySelectorAll('.header-nav-link').forEach((el) => {
        const root = el.getAttribute('data-nav-root') || '';
        const isHomeBtn = root === '/home';
        const isActive = isHomeBtn
            ? route === '/home'
            : (root === '/about'
                ? route.startsWith('/about') || route === '/staffs' || route === '/facilities/awards'
                : root === '/academics'
                    ? route.startsWith('/academics') || route === '/student-life/academics' || route === '/student-life/co-curricular'
                    : root === '/admission'
                        ? route.startsWith('/admission') && route !== '/admission/campus' && route !== '/admission/existing-student'
                        : root === '/facilities'
                            ? (route.startsWith('/facilities') && route !== '/facilities/awards') || route === '/student-life/sports'
                            : root === '/student-portal'
                                ? route === '/admission/existing-student' || route === '/pay-fees' || route === '/events' || Boolean(dynamicEventSlug)
                                : root === '/gallery'
                                    ? route === '/gallery' || route === '/admission/campus'
                                    : root === '/news'
                                        ? route.startsWith('/news') || route === '/downloads' || route === '/student-life/holidays'
                                        : (root ? route.startsWith(root) : false));
        el.classList.toggle('active-gold', isHomeBtn && isActive);
        el.classList.toggle('active-sub', !isHomeBtn && isActive);
    });
    document.querySelectorAll('.bnav-item[data-bnav]').forEach((el) => {
        const b = el.getAttribute('data-bnav');
        const isActive = b === '/home'
            ? route === '/home'
            : (b === route || (b !== '/admission/existing-student' && route.startsWith(b) && route !== '/admission/existing-student'));
        el.classList.toggle('active', isActive);
    });
};

window.navigateTo = (rawRoute, subTab) => {
    window.closeNavDropdowns();
    let route = rawRoute || '/home';
    if (LEGACY_HASH_MAP[route]) route = LEGACY_HASH_MAP[route];
    route = route.replace(/^#/, '');
    if (!route || route === '/') route = '/home';
    if (!route.startsWith('/')) route = '/' + route;
    if (LEGACY_HASH_MAP[route]) route = LEGACY_HASH_MAP[route];
    if (LEGACY_HASH_MAP[route.toLowerCase()]) route = LEGACY_HASH_MAP[route.toLowerCase()];

    const dynamicEventSlug = resolveEventSlugFromRoute(route);
    window.ACTIVE_EVENT_SLUG = dynamicEventSlug;

    window.CURRENT_ROUTE = route;
    const expectedHash = '#' + route;
    const isNonRootPath = window.location.pathname !== '/' && window.location.pathname !== '/index.html' && window.location.protocol !== 'file:';
    if (window.location.hash !== expectedHash || isNonRootPath) {
        history.pushState(null, '', (isNonRootPath ? '/' : '') + expectedHash);
    }
    document.title = ROUTE_TITLES[route] || BASE_DOC_TITLE;

    const isFocusedPortal = route === '/pay-fees' || Boolean(dynamicEventSlug);
    document.body.classList.toggle('pay-fees-mode', route === '/pay-fees');
    document.body.classList.toggle('focused-portal-mode', isFocusedPortal);
    document.body.classList.toggle('vision-fit-mode', route === '/about/vision' || route === '/about/principal');
    document.body.classList.toggle('event-reg-mobile-mode', Boolean(dynamicEventSlug));
    document.getElementById('site-footer')?.classList.toggle('hidden', isFocusedPortal);
    document.getElementById('mobile-bottom-nav')?.classList.toggle('hidden', isFocusedPortal);

    const homeView = document.getElementById('home-view');
    const pageView = document.getElementById('page-view');
    if (!homeView || !pageView) return;

    window.highlightActiveNav(route, dynamicEventSlug);
    window.syncSiteHeaderHeight();

    if (route === '/home' || (!PAGE_TEMPLATES[route] && !dynamicEventSlug)) {
        homeView.classList.remove('hidden');
        pageView.classList.add('hidden');
        pageView.innerHTML = '';
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (typeof window.hydrateAllViews === 'function') window.hydrateAllViews(route, subTab);
        return;
    }

    homeView.classList.add('hidden');
    pageView.innerHTML = PAGE_TEMPLATES[route]
        ? PAGE_TEMPLATES[route]()
        : renderEventRegistrationPage(dynamicEventSlug);
    pageView.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (typeof window.hydrateAllViews === 'function') {
        window.hydrateAllViews(route, subTab);
    }
};

window.addEventListener('hashchange', () => {
    const h = window.location.hash || '#/home';
    if (h === '#hero-page-2' || h === '#hero-page-3' || h === '#about-vision' || h === '#principal-section') return;
    const target = LEGACY_HASH_MAP[h] || h.replace(/^#/, '') || '/home';
    if (target !== window.CURRENT_ROUTE) {
        window.navigateTo(target);
    }
});

document.addEventListener('DOMContentLoaded', () => {
    window.bindNavDropdownHandlers();
    window.syncSiteHeaderHeight();
    const hdrEl = document.getElementById('site-header');
    if (hdrEl && typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => window.syncSiteHeaderHeight()).observe(hdrEl);
    }
    window.addEventListener('resize', () => window.syncSiteHeaderHeight());

    const btn = document.getElementById('mobile-menu-btn');
    if (btn) {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            window.toggleMobileDrawer();
        });
    }

    // Gentle auto-advance across all active hero slides while user hasn't clicked manually
    HERO_AUTO_TIMER = setInterval(() => {
        if (window.CURRENT_ROUTE === '/home') {
            const totalSlides = getHeroSlideTotal();
            const nextSlide = CURRENT_HERO_SLIDE >= totalSlides ? 1 : CURRENT_HERO_SLIDE + 1;
            window.switchHeroSlide(nextSlide, true);
        }
    }, 9000);

    const initHash = window.location.hash;
    const initPath = window.location.pathname.replace(/\/+$/, '');
    if (initHash && initHash !== '#/home' && initHash !== '#hero-page-2' && initHash !== '#hero-page-3') {
        window.navigateTo(LEGACY_HASH_MAP[initHash] || initHash.replace(/^#/, ''));
    } else if (initPath && initPath !== '' && initPath !== '/' && initPath !== '/index.html') {
        window.navigateTo(LEGACY_HASH_MAP[initPath] || initPath);
    }
});
