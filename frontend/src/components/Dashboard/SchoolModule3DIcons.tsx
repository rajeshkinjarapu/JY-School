import React from 'react';

/**
 * 14 custom multi-layered 3D-shaded SVG illustrations matching the School Modules
 * visual set (Admissions, Students, Attendance, Fee Details, Examinations, Timetable,
 * Question Bank, Staff / HR, Gate Pass, Transport, Hostel, Finance, Reports, Settings).
 */
export const SchoolModule3DIcon: React.FC<{ slug: string; className?: string }> = ({
  slug,
  className = 'w-11 h-11',
}) => {
  switch (slug) {
    case 'admissions':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <defs>
            <linearGradient id="admBoard" x1="12" y1="8" x2="48" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
            <linearGradient id="admGreen" x1="38" y1="38" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4ADE80" />
              <stop offset="100%" stopColor="#16A34A" />
            </linearGradient>
          </defs>
          <rect x="13" y="10" width="36" height="46" rx="6" fill="url(#admBoard)" />
          <rect x="17" y="15" width="28" height="36" rx="3" fill="#F8FAFC" />
          <rect x="23" y="6" width="16" height="7" rx="3.5" fill="#93C5FD" />
          <rect x="26" y="7.5" width="10" height="3" rx="1.5" fill="#1E40AF" />
          <circle cx="25" cy="25" r="4" fill="#A5B4FC" />
          <path d="M19.5 34.5c0-2.5 2.5-4 5.5-4s5.5 1.5 5.5 4" fill="#818CF8" />
          <rect x="33" y="22" width="9" height="2.6" rx="1.3" fill="#94A3B8" />
          <rect x="33" y="27" width="8" height="2.6" rx="1.3" fill="#CBD5E1" />
          <rect x="20" y="38" width="22" height="2.6" rx="1.3" fill="#CBD5E1" />
          <rect x="20" y="43.5" width="16" height="2.6" rx="1.3" fill="#CBD5E1" />
          <circle cx="47" cy="46" r="10.5" fill="url(#admGreen)" stroke="#FFFFFF" strokeWidth="2.5" />
          <path d="M47 41.5v9M42.5 46h9" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'students':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <defs>
            <linearGradient id="stuTie" x1="32" y1="36" x2="32" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
          {/* Left Student */}
          <path d="M6 52c0-7 4.5-11 10-11s10 4 10 11H6z" fill="#2563EB" />
          <circle cx="16" cy="29" r="6.5" fill="#FDBA74" />
          <path d="M9.5 28.5c0-4.2 3-7 6.5-7s6.5 2.8 6.5 7c-2-1.8-4.2-2.4-6.5-2.4s-4.5.6-6.5 2.4z" fill="#1E293B" />
          {/* Right Student */}
          <path d="M38 52c0-7 4.5-11 10-11s10 4 10 11H38z" fill="#EC4899" />
          <circle cx="48" cy="29" r="6.5" fill="#FDBA74" />
          <path d="M41.5 29c0-4.5 2.8-7.5 6.5-7.5s6.5 3 6.5 7.5c-2.2-2-4.2-2.5-6.5-2.5s-4.3.5-6.5 2.5z" fill="#451A03" />
          {/* Center Foreground Student */}
          <path d="M17 55c0-9 6.5-14 15-14s15 5 15 14H17z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          <path d="M22 41.5l3 13.5h-4.5l-1.5-11.5zM42 41.5l-3 13.5h4.5l1.5-11.5z" fill="#3B82F6" />
          <path d="M30 41h4l1.2 10-3.2 3-3.2-3z" fill="url(#stuTie)" />
          <circle cx="32" cy="24" r="9" fill="#FED7AA" />
          <path d="M23 23.5c0-5.8 4-9.5 9-9.5s9 3.7 9 9.5c-2.5-2.4-5.5-3.2-9-3.2s-6.5.8-9 3.2z" fill="#1E293B" />
          <circle cx="29" cy="25" r="1.1" fill="#1E293B" />
          <circle cx="35" cy="25" r="1.1" fill="#1E293B" />
          <path d="M29.5 28.8c1.5 1.3 3.5 1.3 5 0" stroke="#9A3412" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'attendance':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <defs>
            <linearGradient id="attTop" x1="10" y1="12" x2="50" y2="23" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FB7185" />
              <stop offset="100%" stopColor="#E11D48" />
            </linearGradient>
            <linearGradient id="attChk" x1="38" y1="36" x2="56" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4ADE80" />
              <stop offset="100%" stopColor="#16A34A" />
            </linearGradient>
          </defs>
          <rect x="10" y="13" width="40" height="40" rx="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.8" />
          <path d="M10 20a7 7 0 0 1 7-7h26a7 7 0 0 1 7 7v4H10v-4z" fill="url(#attTop)" />
          <rect x="18" y="8" width="4" height="8" rx="2" fill="#94A3B8" />
          <rect x="28" y="8" width="4" height="8" rx="2" fill="#94A3B8" />
          <rect x="38" y="8" width="4" height="8" rx="2" fill="#94A3B8" />
          <rect x="16" y="29" width="6" height="5" rx="1.2" fill="#E2E8F0" />
          <rect x="25" y="29" width="6" height="5" rx="1.2" fill="#E2E8F0" />
          <rect x="34" y="29" width="6" height="5" rx="1.2" fill="#E2E8F0" />
          <rect x="16" y="38" width="6" height="5" rx="1.2" fill="#E2E8F0" />
          <rect x="25" y="38" width="6" height="5" rx="1.2" fill="#BFDBFE" />
          <circle cx="47" cy="45" r="11" fill="url(#attChk)" stroke="#FFFFFF" strokeWidth="2.5" />
          <path d="M42 45l3.3 3.4 6.7-6.8" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'fee-details':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <defs>
            <linearGradient id="coinGrad" x1="12" y1="12" x2="52" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          {/* Back stack */}
          <rect x="26" y="13" width="20" height="33" rx="5" fill="#D97706" />
          <ellipse cx="36" cy="46" rx="10" ry="3.8" fill="#B45309" />
          <ellipse cx="36" cy="39" rx="10" ry="3.8" fill="url(#coinGrad)" />
          <ellipse cx="36" cy="32" rx="10" ry="3.8" fill="url(#coinGrad)" />
          <ellipse cx="36" cy="25" rx="10" ry="3.8" fill="url(#coinGrad)" />
          <ellipse cx="36" cy="18" rx="10" ry="3.8" fill="#FDE047" />
          {/* Left stack */}
          <rect x="11" y="25" width="18" height="24" rx="4" fill="#D97706" />
          <ellipse cx="20" cy="49" rx="9" ry="3.5" fill="#B45309" />
          <ellipse cx="20" cy="42" rx="9" ry="3.5" fill="url(#coinGrad)" />
          <ellipse cx="20" cy="35" rx="9" ry="3.5" fill="url(#coinGrad)" />
          <ellipse cx="20" cy="28" rx="9" ry="3.5" fill="#FDE047" />
          {/* Front Rupee Coin */}
          <circle cx="43" cy="43" r="12" fill="url(#coinGrad)" stroke="#FEF08A" strokeWidth="2" />
          <text x="43" y="48.5" textAnchor="middle" fill="#78350F" fontSize="15" fontWeight="900" fontFamily="sans-serif">
            ₹
          </text>
        </svg>
      );

    case 'examinations':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <defs>
            <linearGradient id="penGrad" x1="38" y1="24" x2="54" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1E40AF" />
            </linearGradient>
          </defs>
          <rect x="11" y="9" width="34" height="45" rx="5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
          <rect x="16" y="16" width="5" height="5" rx="1.2" fill="#FECDD3" stroke="#E11D48" strokeWidth="1.2" />
          <path d="M17.2 18.5l1.2 1.2 2.2-2.4" stroke="#E11D48" strokeWidth="1.3" strokeLinecap="round" />
          <text x="34" y="23" textAnchor="middle" fill="#E11D48" fontSize="13" fontWeight="900" fontFamily="sans-serif">
            A+
          </text>
          <rect x="16" y="28" width="5" height="5" rx="1.2" fill="#FCE7F3" stroke="#E11D48" strokeWidth="1.2" />
          <rect x="24" y="29" width="14" height="2.8" rx="1.4" fill="#94A3B8" />
          <rect x="16" y="37" width="5" height="5" rx="1.2" fill="#FCE7F3" stroke="#E11D48" strokeWidth="1.2" />
          <rect x="24" y="38" width="12" height="2.8" rx="1.4" fill="#CBD5E1" />
          <rect x="16" y="46" width="18" height="2.8" rx="1.4" fill="#CBD5E1" />
          {/* Tilted Blue Pen */}
          <g transform="rotate(34 46 38)">
            <rect x="43" y="20" width="6.5" height="26" rx="2" fill="url(#penGrad)" />
            <polygon points="43,46 49.5,46 46.25,52" fill="#FDE68A" />
            <polygon points="45.2,50 47.3,50 46.25,52.5" fill="#1E293B" />
          </g>
        </svg>
      );

    case 'timetable':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <defs>
            <linearGradient id="ttHead" x1="10" y1="12" x2="54" y2="23" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          <rect x="10" y="13" width="44" height="40" rx="7" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="2" />
          <path d="M10 20a7 7 0 0 1 7-7h30a7 7 0 0 1 7 7v5H10v-5z" fill="url(#ttHead)" />
          <rect x="18" y="8" width="4" height="8" rx="2" fill="#1D4ED8" />
          <rect x="30" y="8" width="4" height="8" rx="2" fill="#1D4ED8" />
          <rect x="42" y="8" width="4" height="8" rx="2" fill="#1D4ED8" />
          <rect x="15" y="29" width="8" height="6" rx="1.5" fill="#60A5FA" />
          <rect x="26" y="29" width="8" height="6" rx="1.5" fill="#FBBF24" />
          <rect x="37" y="29" width="8" height="6" rx="1.5" fill="#34D399" />
          <rect x="15" y="38" width="8" height="6" rx="1.5" fill="#F472B6" />
          <rect x="26" y="38" width="8" height="6" rx="1.5" fill="#93C5FD" />
          <rect x="37" y="38" width="8" height="6" rx="1.5" fill="#A78BFA" />
        </svg>
      );

    case 'question-bank':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <defs>
            <linearGradient id="qbPurple" x1="38" y1="12" x2="56" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#6D28D9" />
            </linearGradient>
          </defs>
          {/* Bottom Orange Book */}
          <path d="M10 42l21-7 21 7-21 8-21-8z" fill="#EA580C" />
          <path d="M10 42v6l21 8v-6l-21-8z" fill="#F97316" />
          <path d="M31 50v6l21-8v-6l-21 8z" fill="#FED7AA" />
          {/* Middle Amber Book */}
          <path d="M10 34l21-7 21 7-21 8-21-8z" fill="#D97706" />
          <path d="M10 34v5.5l21 8V42l-21-8z" fill="#F59E0B" />
          <path d="M31 42v5.5l21-8V34l-21 8z" fill="#FEF3C7" />
          {/* Top Blue Book */}
          <path d="M10 25l21-7 21 7-21 8-21-8z" fill="#3B82F6" />
          <path d="M10 25v6l21 8v-6l-21-8z" fill="#1D4ED8" />
          <path d="M31 33v6l21-8v-6l-21 8z" fill="#DBEAFE" />
          {/* Floating Question Badge */}
          <circle cx="46" cy="20" r="10.5" fill="url(#qbPurple)" stroke="#FFFFFF" strokeWidth="2" />
          <text x="46" y="25" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="900" fontFamily="sans-serif">
            ?
          </text>
        </svg>
      );

    case 'staff-hr':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <defs>
            <linearGradient id="hrSuit" x1="16" y1="36" x2="48" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
          </defs>
          <path d="M14 55c0-10.5 7.5-16.5 18-16.5S50 44.5 50 55H14z" fill="url(#hrSuit)" />
          <polygon points="27,38.5 32,51 37,38.5" fill="#FFFFFF" />
          <polygon points="30.5,41 33.5,41 34,50 32,53 30,50" fill="#E11D48" />
          <circle cx="32" cy="23.5" r="9.5" fill="#FDBA74" />
          <path d="M22.5 22.5c0-6 4.2-9.5 9.5-9.5s9.5 3.5 9.5 9.5c-2.8-2.3-5.8-3-9.5-3s-6.7.7-9.5 3z" fill="#0F172A" />
          <rect x="25.5" y="21.5" width="5.2" height="3.8" rx="1.2" stroke="#1E293B" strokeWidth="1.3" fill="#FFFFFF" fillOpacity="0.3" />
          <rect x="33.3" y="21.5" width="5.2" height="3.8" rx="1.2" stroke="#1E293B" strokeWidth="1.3" fill="#FFFFFF" fillOpacity="0.3" />
          <line x1="30.7" y1="23.2" x2="33.3" y2="23.2" stroke="#1E293B" strokeWidth="1.2" />
        </svg>
      );

    case 'gate-pass':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <defs>
            <linearGradient id="gpCard" x1="14" y1="16" x2="50" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
          </defs>
          <rect x="27" y="7" width="10" height="10" rx="3" fill="#F59E0B" />
          <rect x="14" y="15" width="36" height="40" rx="6" fill="url(#gpCard)" stroke="#FFFFFF" strokeWidth="1.8" />
          <rect x="18" y="23" width="28" height="24" rx="3.5" fill="#FFFFFF" />
          <rect x="20.5" y="26.5" width="11" height="14" rx="2" fill="#E0E7FF" />
          <circle cx="26" cy="31" r="2.7" fill="#3B82F6" />
          <path d="M22 39c0-2 1.8-3.2 4-3.2s4 1.2 4 3.2" fill="#1D4ED8" />
          {/* QR grid */}
          <rect x="34.5" y="27" width="3.5" height="3.5" fill="#1E293B" />
          <rect x="39.5" y="27" width="3.5" height="3.5" fill="#1E293B" />
          <rect x="34.5" y="32" width="3.5" height="3.5" fill="#1E293B" />
          <rect x="39.5" y="32" width="3.5" height="3.5" fill="#64748B" />
          <rect x="34.5" y="37" width="8.5" height="2.5" rx="1" fill="#94A3B8" />
        </svg>
      );

    case 'transport':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <defs>
            <linearGradient id="busBody" x1="12" y1="16" x2="54" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#EAB308" />
            </linearGradient>
          </defs>
          <rect x="11" y="16" width="42" height="28" rx="6" fill="url(#busBody)" stroke="#CA8A04" strokeWidth="1.5" />
          <rect x="15" y="21" width="14" height="11" rx="2.5" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.2" />
          <rect x="31" y="21" width="8" height="11" rx="2" fill="#7DD3FC" />
          <rect x="41" y="21" width="8" height="11" rx="2" fill="#7DD3FC" />
          <rect x="11" y="34.5" width="42" height="3.5" fill="#1E293B" />
          <circle cx="15.5" cy="40.5" r="2.2" fill="#FEF08A" />
          <circle cx="48.5" cy="40.5" r="2.2" fill="#FB7185" />
          <circle cx="21" cy="46.5" r="5.5" fill="#1E293B" />
          <circle cx="21" cy="46.5" r="2.3" fill="#CBD5E1" />
          <circle cx="43" cy="46.5" r="5.5" fill="#1E293B" />
          <circle cx="43" cy="46.5" r="2.3" fill="#CBD5E1" />
        </svg>
      );

    case 'hostel':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <defs>
            <linearGradient id="hosRoof" x1="12" y1="12" x2="52" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F43F5E" />
              <stop offset="100%" stopColor="#BE123C" />
            </linearGradient>
          </defs>
          <rect x="12" y="18" width="40" height="35" rx="3.5" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.4" />
          <rect x="10" y="12" width="44" height="8" rx="3" fill="url(#hosRoof)" />
          <text x="32" y="18" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="900" fontFamily="sans-serif">
            HOSTEL
          </text>
          <rect x="17" y="24" width="6" height="6" rx="1.2" fill="#60A5FA" />
          <rect x="29" y="24" width="6" height="6" rx="1.2" fill="#60A5FA" />
          <rect x="41" y="24" width="6" height="6" rx="1.2" fill="#60A5FA" />
          <rect x="17" y="34" width="6" height="6" rx="1.2" fill="#60A5FA" />
          <rect x="41" y="34" width="6" height="6" rx="1.2" fill="#60A5FA" />
          <rect x="28" y="38" width="8" height="15" rx="2" fill="#92400E" />
          <circle cx="11" cy="49" r="5" fill="#22C55E" />
          <circle cx="53" cy="49" r="5" fill="#16A34A" />
        </svg>
      );

    case 'finance':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <defs>
            <linearGradient id="finCalc" x1="10" y1="16" x2="34" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
          </defs>
          {/* Rising Chart Bars Behind */}
          <rect x="30" y="34" width="6" height="16" rx="1.5" fill="#60A5FA" />
          <rect x="38" y="27" width="6" height="23" rx="1.5" fill="#34D399" />
          <rect x="46" y="21" width="6" height="29" rx="1.5" fill="#10B981" />
          <path d="M27 29l10-9 6 4 10-11" stroke="#16A34A" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M47 13h6v6" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {/* Calculator */}
          <rect x="10" y="18" width="23" height="33" rx="4" fill="url(#finCalc)" stroke="#CBD5E1" strokeWidth="1.2" />
          <rect x="13.5" y="21.5" width="16" height="7" rx="1.5" fill="#A7F3D0" />
          <rect x="14" y="32" width="4" height="3.5" rx="1" fill="#94A3B8" />
          <rect x="19.5" y="32" width="4" height="3.5" rx="1" fill="#94A3B8" />
          <rect x="25" y="32" width="4" height="3.5" rx="1" fill="#F59E0B" />
          <rect x="14" y="38" width="4" height="3.5" rx="1" fill="#94A3B8" />
          <rect x="19.5" y="38" width="4" height="3.5" rx="1" fill="#94A3B8" />
          <rect x="25" y="38" width="4" height="9.5" rx="1" fill="#22C55E" />
          <rect x="14" y="44" width="9.5" height="3.5" rx="1" fill="#94A3B8" />
          {/* Rupee Coin */}
          <circle cx="46" cy="45" r="9.5" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.8" />
          <text x="46" y="49.5" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="900" fontFamily="sans-serif">
            ₹
          </text>
        </svg>
      );

    case 'reports':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <rect x="14" y="9" width="36" height="46" rx="5" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="2" />
          <rect x="20" y="15" width="18" height="3.5" rx="1.75" fill="#1D4ED8" />
          <rect x="20" y="21" width="24" height="2.5" rx="1.25" fill="#CBD5E1" />
          <rect x="20" y="36" width="6" height="12" rx="1.5" fill="#93C5FD" />
          <rect x="29" y="28" width="6" height="20" rx="1.5" fill="#3B82F6" />
          <rect x="38" y="32" width="6" height="16" rx="1.5" fill="#1D4ED8" />
        </svg>
      );

    case 'settings':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <defs>
            <linearGradient id="gearGrad" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#64748B" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
          </defs>
          <path
            d="M27.6 10.2a2.5 2.5 0 0 1 2.4-1.8h4a2.5 2.5 0 0 1 2.4 1.8l1 3.7c1.2.4 2.4.9 3.5 1.5l3.3-2a2.5 2.5 0 0 1 3 .4l2.8 2.8a2.5 2.5 0 0 1 .4 3l-2 3.3c.6 1.1 1.1 2.3 1.5 3.5l3.7 1a2.5 2.5 0 0 1 1.8 2.4v4a2.5 2.5 0 0 1-1.8 2.4l-3.7 1c-.4 1.2-.9 2.4-1.5 3.5l2 3.3a2.5 2.5 0 0 1-.4 3l-2.8 2.8a2.5 2.5 0 0 1-3 .4l-3.3-2c-1.1.6-2.3 1.1-3.5 1.5l-1 3.7a2.5 2.5 0 0 1-2.4 1.8h-4a2.5 2.5 0 0 1-2.4-1.8l-1-3.7c-1.2-.4-2.4-.9-3.5-1.5l-3.3 2a2.5 2.5 0 0 1-3-.4l-2.8-2.8a2.5 2.5 0 0 1-.4-3l2-3.3c-.6-1.1-1.1-2.3-1.5-3.5l-3.7-1a2.5 2.5 0 0 1-1.8-2.4v-4a2.5 2.5 0 0 1 1.8-2.4l3.7-1c.4-1.2.9-2.4 1.5-3.5l-2-3.3a2.5 2.5 0 0 1 .4-3l2.8-2.8a2.5 2.5 0 0 1 3-.4l3.3 2c1.1-.6 2.3-1.1 3.5-1.5l1-3.7z"
            fill="url(#gearGrad)"
          />
          <circle cx="32" cy="32" r="10.5" fill="#CBD5E1" />
          <circle cx="32" cy="32" r="6" fill="#F8FAFC" />
        </svg>
      );
  }
};
