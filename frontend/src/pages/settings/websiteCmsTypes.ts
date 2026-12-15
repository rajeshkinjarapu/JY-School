import { SCHOOL_NAME, SCHOOL_SHORT_NAME } from '../../config/branding';

export interface HeaderSubItem {
  id: string;
  label: string;
  route: string;
  subTab?: string;
  icon?: string;
  badgeText?: string;
  visible: boolean;
  openInNewTab?: boolean;
}

export interface HeaderMenuItem {
  id: string;
  label: string;
  route: string;
  icon: string;
  visible: boolean;
  dropdownTitle?: string;
  alignRight?: boolean;
  highlightStyle?: 'none' | 'gold-active' | 'glass-pill';
  children: HeaderSubItem[];
}

export interface WebsiteHeaderConfig {
  schoolSuperTitle: string;
  schoolMainTitle: string;
  schoolSubTitle: string;
  showTaglinePill: boolean;
  taglineTitle: string;
  taglineSubtitle: string;
  showSocialIcons: boolean;
  showPayFeesBtn: boolean;
  payFeesLabel: string;
  payFeesRoute: string;
  showApplyNowBtn: boolean;
  applyNowLabel: string;
  applyNowRoute: string;
  showLoginBtn: boolean;
  loginLabel: string;
  loginUrl: string;
  showNavbarRow: boolean;
  navItems: HeaderMenuItem[];
}

export interface FooterLinkItem {
  id: string;
  label: string;
  url: string;
  subTab?: string;
  visible: boolean;
  openInNewTab?: boolean;
  highlight?: 'none' | 'emerald' | 'indigo' | 'amber';
}

export interface FooterColumn {
  id: string;
  title: string;
  accentColor: 'indigo' | 'sky' | 'emerald' | 'amber' | 'rose';
  visible: boolean;
  links: FooterLinkItem[];
}

export interface WebsiteFooterConfig {
  tagline: string;
  addressText: string;
  phoneText: string;
  emailText: string;
  officeHoursText: string;
  showSocialIcons: boolean;
  showWhatsAppHelpdesk: boolean;
  whatsAppLabel: string;
  copyrightText: string;
  locationBadgeText: string;
  showPrivacyPolicy: boolean;
  privacyPolicyLabel: string;
  columns: FooterColumn[];
}

export interface HeroSlideItem {
  id: string;
  titleLine1: string;
  titleHighlight: string;
  titleLine3: string;
  subtitle: string;
  ctaTopLabel: string;
  ctaBottomLabel: string;
  ctaRoute: string;
  imageUrl: string;
  visible: boolean;
}

export interface DockShortcutCard {
  id: string;
  title: string;
  route: string;
  icon: string;
  accent: 'sky' | 'violet' | 'emerald' | 'amber' | 'purple' | 'rose';
  visible: boolean;
  highlighted?: boolean;
}

export interface WebsiteHomeConfig {
  showSlides: boolean;
  showDockCards: boolean;
  slides: HeroSlideItem[];
  dockCards: DockShortcutCard[];
}

export interface PageFaqItem {
  id: string;
  category: 'ADMISSIONS' | 'FEES' | 'ACADEMICS' | 'TRANSPORT';
  question: string;
  answer: string;
  visible: boolean;
}

export interface FeeStructureCard {
  id: string;
  wingBadge: string;
  wingTitle: string;
  description: string;
  highlightNote: string;
  annualFeeText: string;
  ctaLabel: string;
  ctaRoute: string;
  color: 'blue' | 'orange' | 'emerald' | 'purple';
  visible: boolean;
}

export interface InstitutionalPillar {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface WebsitePagesConfig {
  visionText: string;
  missionText: string;
  pillars: InstitutionalPillar[];
  historyHeading: string;
  historyText: string;
  faqs: PageFaqItem[];
  feeCards: FeeStructureCard[];
  privacyPolicyText: string;
}

export interface WebsiteThemeConfig {
  logoUrl: string;
  publicSiteUrl: string;
  showFloatingWhatsApp: boolean;
  whatsAppGreeting: string;
}

export const DEFAULT_HEADER_CONFIG: WebsiteHeaderConfig = {
  schoolSuperTitle: 'SRI VENKATESWARA',
  schoolMainTitle: SCHOOL_SHORT_NAME,
  schoolSubTitle: 'NARASANNAPETA',
  showTaglinePill: true,
  taglineTitle: 'IIT-JEE / NEET • Foundation – Olympiads',
  taglineSubtitle: 'Nursery to Class X • Concept-First English Medium',
  showSocialIcons: true,
  showPayFeesBtn: true,
  payFeesLabel: 'Pay Fees',
  payFeesRoute: '/pay-fees',
  showApplyNowBtn: true,
  applyNowLabel: 'Apply Now',
  applyNowRoute: '/admission/register',
  showLoginBtn: true,
  loginLabel: 'Login',
  loginUrl: typeof window !== 'undefined' ? `${window.location.origin}/login` : '/login',
  showNavbarRow: true,
  navItems: [
    {
      id: 'home',
      label: 'Home',
      route: '/home',
      icon: 'fa-house',
      visible: true,
      highlightStyle: 'gold-active',
      children: [],
    },
    {
      id: 'about',
      label: 'About Us',
      route: '/about/vision',
      icon: 'fa-users',
      visible: true,
      dropdownTitle: 'About Our School',
      children: [
        { id: 'ab-1', label: 'Our Vision & Mission', route: '/about/vision', icon: 'fa-bullseye', visible: true },
        { id: 'ab-2', label: "Principal's Message", route: '/about/principal', icon: 'fa-user-tie', visible: true },
        { id: 'ab-3', label: 'History of the School', route: '/about/history', icon: 'fa-landmark', visible: true },
        { id: 'ab-4', label: 'Management Committee', route: '/about/management', icon: 'fa-people-group', visible: true },
        { id: 'ab-5', label: 'Achievements & Awards', route: '/facilities/awards', icon: 'fa-trophy', visible: true },
        { id: 'ab-6', label: 'Faculty / Teachers List', route: '/staffs', icon: 'fa-chalkboard-user', visible: true },
      ],
    },
    {
      id: 'academics',
      label: 'Academics',
      route: '/student-life/academics',
      icon: 'fa-book-open',
      visible: true,
      dropdownTitle: 'Academic Excellence',
      children: [
        { id: 'ac-1', label: 'Curriculum (CBSE / State Board)', route: '/student-life/academics', icon: 'fa-book-open-reader', visible: true },
        { id: 'ac-2', label: 'Class-wise Syllabus', route: '/academics/syllabus', icon: 'fa-list-ul', visible: true },
        { id: 'ac-3', label: 'Academic Calendar', route: '/student-life/holidays', icon: 'fa-calendar-days', visible: true },
        { id: 'ac-4', label: 'Exam Schedule & Results', route: '/academics/exams', icon: 'fa-file-pen', visible: true },
        { id: 'ac-5', label: 'Co-Curricular Activities', route: '/student-life/co-curricular', icon: 'fa-robot', visible: true },
        { id: 'ac-6', label: 'Library & Lab Details', route: '/academics/library-labs', icon: 'fa-microscope', visible: true },
      ],
    },
    {
      id: 'admissions',
      label: 'Admissions',
      route: '/admission/procedure',
      icon: 'fa-file-signature',
      visible: true,
      dropdownTitle: 'Admissions Guide',
      children: [
        { id: 'ad-1', label: 'Admission Process', route: '/admission/procedure', icon: 'fa-list-check', visible: true },
        { id: 'ad-2', label: 'Eligibility Criteria', route: '/admission/eligibility', icon: 'fa-child-reaching', visible: true },
        { id: 'ad-3', label: 'Fee Structure', route: '/admission/fee-structure', icon: 'fa-table-list', visible: true },
        { id: 'ad-4', label: 'Online Application Form', route: '/admission/register', icon: 'fa-user-plus', visible: true },
        { id: 'ad-5', label: 'Required Documents', route: '/admission/documents', icon: 'fa-folder-open', visible: true },
        { id: 'ad-6', label: 'FAQs', route: '/admission/faqs', icon: 'fa-circle-question', visible: true },
      ],
    },
    {
      id: 'facilities',
      label: 'Facilities',
      route: '/facilities/smart-classrooms',
      icon: 'fa-landmark',
      visible: true,
      dropdownTitle: 'Campus Facilities',
      children: [
        { id: 'fa-1', label: 'Smart Classrooms', route: '/facilities/smart-classrooms', icon: 'fa-tv', visible: true },
        { id: 'fa-2', label: 'Science & Computer Labs', route: '/facilities/laboratory', icon: 'fa-flask', visible: true },
        { id: 'fa-3', label: 'Sports Ground', route: '/student-life/sports', icon: 'fa-futbol', visible: true },
        { id: 'fa-4', label: 'Transport / Bus Facility', route: '/facilities/transport', icon: 'fa-bus', visible: true },
        { id: 'fa-5', label: 'Hostel & Study Care', route: '/facilities/hostel', icon: 'fa-bed', visible: true },
        { id: 'fa-6', label: 'Safety & Security', route: '/facilities/safety', icon: 'fa-shield-halved', visible: true },
      ],
    },
    {
      id: 'student-portal',
      label: 'Student Portal',
      route: '/admission/existing-student',
      icon: 'fa-user-graduate',
      visible: true,
      highlightStyle: 'glass-pill',
      dropdownTitle: 'Student & Parent Self-Service',
      children: [
        { id: 'sp-1', label: 'Download Hall Ticket', route: '/admission/existing-student', subTab: 'hallticket', icon: 'fa-ticket', visible: true },
        { id: 'sp-2', label: 'View Results / Mark Sheets', route: '/admission/existing-student', subTab: 'results', icon: 'fa-square-poll-vertical', visible: true },
        { id: 'sp-3', label: 'Pay School Fees', route: '/pay-fees', icon: 'fa-credit-card', visible: true },
        { id: 'sp-4', label: 'Exam Registration', route: '/srinivasa-ramanujan-talent-test', icon: 'fa-file-pen', badgeText: 'Open', visible: true },
        { id: 'sp-5', label: 'All Events & Tests', route: '/events', icon: 'fa-calendar-check', visible: true },
        { id: 'sp-6', label: 'Attendance Report', route: '/admission/existing-student', subTab: 'attendance', icon: 'fa-calendar-check', visible: true },
      ],
    },
    {
      id: 'gallery',
      label: 'Gallery',
      route: '/gallery',
      icon: 'fa-image',
      visible: true,
      children: [],
    },
    {
      id: 'news',
      label: 'News & Events',
      route: '/news/events',
      icon: 'fa-newspaper',
      visible: true,
      dropdownTitle: 'Campus Updates',
      children: [
        { id: 'nw-1', label: 'Upcoming Events', route: '/news/events', icon: 'fa-calendar-day', visible: true },
        { id: 'nw-2', label: 'Recent Announcements', route: '/news/announcements', icon: 'fa-bullhorn', visible: true },
        { id: 'nw-3', label: 'Circulars / Notices', route: '/downloads', icon: 'fa-file-lines', visible: true },
        { id: 'nw-4', label: 'Holiday List', route: '/student-life/holidays', icon: 'fa-calendar-days', visible: true },
      ],
    },
    {
      id: 'contact',
      label: 'Contact Us',
      route: '/contact',
      icon: 'fa-phone-volume',
      visible: true,
      alignRight: true,
      dropdownTitle: 'Get In Touch',
      children: [
        { id: 'ct-1', label: 'Address with Google Map', route: '/contact', icon: 'fa-map-location-dot', visible: true },
        { id: 'ct-2', label: 'Enquiry Form', route: '/contact/enquiry', icon: 'fa-envelope-open-text', visible: true },
      ],
    },
  ],
};

export const DEFAULT_FOOTER_CONFIG: WebsiteFooterConfig = {
  tagline: 'Est. 2010 • Nursery to Class X • Integrated IIT-JEE, NEET, Navodaya & Olympiad Foundation • Recognized by Govt. of Andhra Pradesh.',
  addressText: 'Opposite Hero Showroom, SVL Paradise Campus, Narasannapeta, AP',
  phoneText: '+91 95029 24437',
  emailText: 'info@svjyschool.edu.in',
  officeHoursText: 'Mon – Sat: 8:30 AM – 4:30 PM',
  showSocialIcons: true,
  showWhatsAppHelpdesk: true,
  whatsAppLabel: 'WhatsApp Helpdesk',
  copyrightText: `© 2026 ${SCHOOL_NAME}. All Rights Reserved.`,
  locationBadgeText: 'Narasannapeta, Srikakulam Dist., Andhra Pradesh',
  showPrivacyPolicy: true,
  privacyPolicyLabel: 'Privacy Policy',
  columns: [
    {
      id: 'col-admissions',
      title: 'Admissions',
      accentColor: 'indigo',
      visible: true,
      links: [
        { id: 'fl-1', label: 'Existing Student Portal', url: '/admission/existing-student', visible: true, highlight: 'none' },
        { id: 'fl-2', label: 'Admission Procedure', url: '/admission/procedure', visible: true, highlight: 'none' },
        { id: 'fl-3', label: 'School Campus Tour', url: '/admission/campus', visible: true, highlight: 'none' },
        { id: 'fl-4', label: 'Online Application Form', url: '/admission/register', visible: true, highlight: 'none' },
        { id: 'fl-5', label: 'Fee Structure & FAQs', url: '/admission/fee-structure', visible: true, highlight: 'none' },
      ],
    },
    {
      id: 'col-facilities',
      title: 'Student Life & Facilities',
      accentColor: 'sky',
      visible: true,
      links: [
        { id: 'fl-6', label: 'Academics & Calendar', url: '/student-life/academics', visible: true, highlight: 'none' },
        { id: 'fl-7', label: 'Sports & Houses', url: '/student-life/sports', visible: true, highlight: 'none' },
        { id: 'fl-8', label: 'Smart Classrooms', url: '/facilities/smart-classrooms', visible: true, highlight: 'none' },
        { id: 'fl-9', label: 'Science & Computer Labs', url: '/facilities/laboratory', visible: true, highlight: 'none' },
        { id: 'fl-10', label: 'Transport & Safety', url: '/facilities/transport', visible: true, highlight: 'none' },
      ],
    },
    {
      id: 'col-portals',
      title: 'Portals & Helpdesk',
      accentColor: 'emerald',
      visible: true,
      links: [
        { id: 'fl-11', label: 'Pay Fees Online', url: '/pay-fees', visible: true, highlight: 'emerald' },
        { id: 'fl-12', label: 'Exam Registration', url: '/srinivasa-ramanujan-talent-test', visible: true, highlight: 'none' },
        { id: 'fl-13', label: 'Student Attendance Report', url: '/admission/existing-student', subTab: 'attendance', visible: true, highlight: 'none' },
        { id: 'fl-14', label: 'Faculty & Staffs', url: '/staffs', visible: true, highlight: 'none' },
        { id: 'fl-15', label: 'Circulars & Downloads', url: '/downloads', visible: true, highlight: 'none' },
        { id: 'fl-16', label: 'Contact Campus', url: '/contact', visible: true, highlight: 'none' },
        { id: 'fl-17', label: 'School ERP Login', url: '/login', visible: true, openInNewTab: false, highlight: 'indigo' },
      ],
    },
  ],
};

export const DEFAULT_HOME_CONFIG: WebsiteHomeConfig = {
  showSlides: true,
  showDockCards: true,
  slides: [
    {
      id: 'slide-1',
      titleLine1: 'Shape a',
      titleHighlight: 'Brighter Future',
      titleLine3: 'for Your Child',
      subtitle: 'Academic Excellence with Values & Discipline',
      ctaTopLabel: 'Admissions Open',
      ctaBottomLabel: '2026 - 2027',
      ctaRoute: '/admission/register',
      imageUrl: '',
      visible: true,
    },
    {
      id: 'slide-2',
      titleLine1: 'Integrated',
      titleHighlight: 'IIT-JEE & NEET',
      titleLine3: 'Foundation Wing',
      subtitle: 'Concept-First Coaching for JEE, NEET, Navodaya & National Olympiads (Classes VI–X)',
      ctaTopLabel: 'Explore Syllabus &',
      ctaBottomLabel: 'Foundation Tracks',
      ctaRoute: '/student-life/academics',
      imageUrl: '',
      visible: true,
    },
    {
      id: 'slide-3',
      titleLine1: 'Connected',
      titleHighlight: 'Smart Digital',
      titleLine3: 'Parent Portal',
      subtitle: 'Instant UPI Fee Checkout, Exam Results, Admit Cards & Live Campus Alerts',
      ctaTopLabel: 'Instant Online',
      ctaBottomLabel: 'Pay Fees Portal',
      ctaRoute: '/pay-fees',
      imageUrl: '',
      visible: true,
    },
  ],
  dockCards: [
    { id: 'dc-1', title: 'Our Vision', route: '/about/vision', icon: 'fa-bullseye', accent: 'sky', visible: true },
    { id: 'dc-2', title: 'Academics', route: '/student-life/academics', icon: 'fa-book-open', accent: 'violet', visible: true },
    { id: 'dc-3', title: 'Infrastructure', route: '/admission/campus', icon: 'fa-school', accent: 'emerald', visible: true },
    { id: 'dc-4', title: 'Achievements', route: '/facilities/awards', icon: 'fa-trophy', accent: 'amber', visible: true },
    { id: 'dc-5', title: 'Student Life', route: '/student-life/sports', icon: 'fa-users', accent: 'purple', visible: true },
    { id: 'dc-6', title: 'Apply Now', route: '/admission/register', icon: 'fa-pen-to-square', accent: 'rose', visible: true, highlighted: true },
  ],
};

export const DEFAULT_PAGES_CONFIG: WebsitePagesConfig = {
  visionText: 'Being a benchmark school in Andhra Pradesh for academic excellence, competitive readiness, and smart digital mentorship.',
  missionText: 'Nurturing curious learners into confident, disciplined achievers through conceptual clarity, foundation coaching, and moral values.',
  pillars: [
    { id: 'pil-1', title: 'Concept-First Learning', description: 'Analytical mastery in Maths, Science & Languages beyond rote memorization.', icon: 'fa-lightbulb' },
    { id: 'pil-2', title: 'Foundation Integration', description: 'IIT-JEE, NEET, Navodaya & Olympiad coaching built cleanly into school hours.', icon: 'fa-atom' },
    { id: 'pil-3', title: 'Values & Discipline', description: 'Respect, punctuality, ethical conduct & confidence in daily campus life.', icon: 'fa-heart-circle-check' },
    { id: 'pil-4', title: 'Connected Parent ERP', description: 'Transparent attendance, homework, marks, hall tickets & online fee portals.', icon: 'fa-laptop-code' },
  ],
  historyHeading: 'Rooted in Values, Growing With Innovation',
  historyText: `${SCHOOL_NAME} was founded in 2010 at Narasannapeta with a clear mission: bringing structured English-medium education, strong Mathematics and Science foundations, and personal moral guidance within reach of rural and town families across Srikakulam District.`,
  faqs: [
    {
      id: 'faq-1',
      category: 'ADMISSIONS',
      question: `What classes and academic streams are offered at ${SCHOOL_NAME}?`,
      answer: 'We offer English Medium Co-Education from Nursery, LKG, UKG, and Classes I to X, paired with integrated IIT-JEE, NEET, Navodaya (JNVST), and Olympiad foundation batches.',
      visible: true,
    },
    {
      id: 'faq-2',
      category: 'ADMISSIONS',
      question: 'How can parents apply for admission online?',
      answer: 'Go to Admissions > Online Application Form, fill in student and parent details, and submit. You receive an instant Application ID.',
      visible: true,
    },
    {
      id: 'faq-3',
      category: 'FEES',
      question: 'How do parents pay school fees online from this website?',
      answer: 'Click "Pay Fees" in the header or bottom navigation bar, look up your child using Roll No / Mobile / Name, pay via School UPI QR or Bank Transfer, and submit UTR + screenshot.',
      visible: true,
    },
    {
      id: 'faq-4',
      category: 'ACADEMICS',
      question: 'What is the daily school schedule and evaluation system?',
      answer: 'School operates Monday–Saturday (8:45 AM – 3:45 PM). Evaluation follows AP CCE alongside weekly OMR & CBT competitive tests.',
      visible: true,
    },
    {
      id: 'faq-5',
      category: 'TRANSPORT',
      question: 'Is GPS-tracked school bus transport available for nearby villages?',
      answer: 'Yes! Our verified bus fleet covers Narasannapeta Town, Polaki, Jalumuru, Kotabommali, Sarubujjili, Urlam, and nearby villages.',
      visible: true,
    },
  ],
  feeCards: [
    {
      id: 'fc-1',
      wingBadge: 'PRE-PRIMARY',
      wingTitle: 'Nursery, LKG & UKG',
      description: 'Play-way activity learning, phonics & joyful numeracy',
      highlightNote: 'Installment Plan Eligible',
      annualFeeText: 'Office / Online Quote',
      ctaLabel: 'Apply Pre-Primary',
      ctaRoute: '/admission/register',
      color: 'blue',
      visible: true,
    },
    {
      id: 'fc-2',
      wingBadge: 'PRIMARY WING',
      wingTitle: 'Classes I to V',
      description: 'Conceptual Basics, Mental Maths & English Fluency',
      highlightNote: '3 Term Schedule',
      annualFeeText: 'Transparent ERP Billing',
      ctaLabel: 'Apply Primary',
      ctaRoute: '/admission/register',
      color: 'orange',
      visible: true,
    },
    {
      id: 'fc-3',
      wingBadge: 'MIDDLE FOUNDATION',
      wingTitle: 'Classes VI to VIII',
      description: 'IIT-JEE / NEET / Navodaya Foundation + CBT Exams',
      highlightNote: 'Merit Waivers Up to 50%',
      annualFeeText: 'Live ERP Ledger',
      ctaLabel: 'Check Student Fee',
      ctaRoute: '/pay-fees',
      color: 'emerald',
      visible: true,
    },
    {
      id: 'fc-4',
      wingBadge: 'HIGH SCHOOL',
      wingTitle: 'Classes IX & X (SSC)',
      description: 'Board mentorship, Grand Tests & Study Material',
      highlightNote: 'Topper Concessions',
      annualFeeText: 'Instant UPI Pay',
      ctaLabel: 'Pay High School Fee',
      ctaRoute: '/pay-fees',
      color: 'purple',
      visible: true,
    },
  ],
  privacyPolicyText: `${SCHOOL_NAME} collects student, parent, and fee records strictly for educational administration, hall ticket generation, examination evaluation, and parent communication through the official School ERP. Personal details are never sold or shared with external marketing entities.`,
};

export const DEFAULT_THEME_CONFIG: WebsiteThemeConfig = {
  logoUrl: '',
  publicSiteUrl: typeof window !== 'undefined' ? window.location.origin : '',
  showFloatingWhatsApp: true,
  whatsAppGreeting: `Hello! I would like to enquire about admissions / fees at ${SCHOOL_NAME}.`,
};
