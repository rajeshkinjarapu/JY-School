import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import {
  getSchoolBranding,
  getEffectiveSchoolName,
  getEffectiveSchoolAddress,
} from '../../config/branding';
import { getPhotoUrl } from '../../utils/photo';

interface AdmissionPrintModalProps {
  isOpen?: boolean;
  onClose: () => void;
  admission: any;
  schoolSettings?: any;
}

// Royal Navy + Gold + Soft Cream/Ice Palette (Matches Reference Form Exactly)
const NAVY = '#062163';
const NAVY_DARK = '#041747';
const GOLD = '#EAB308';
const GOLD_DEEP = '#C99610';
const CREAM = '#FFFBEB';
const CREAM_BORDER = '#D9B969';
const ICE_BLUE = '#EDF4FF';
const ICE_HEADER = '#CFE0FB';
const CARD_BORDER = '#0B2B72';
const RULE = '#CBD5E1';
const TEXT_DARK = '#0F172A';
const TEXT_MUTED = '#475569';
const EMERALD = '#16A34A';
const FONT = 'Georgia, "Times New Roman", "STIX Two Text", serif';
const SANS = '"Segoe UI", Arial, Helvetica, sans-serif';

const TERMS = [
  'The student must obey all rules, discipline codes, and regulations set by the school management.',
  'The student is strictly not allowed to move around the campus without wearing the prescribed school uniform.',
  'During school hours, visitors and parents are not permitted to meet students inside classrooms.',
  'During class hours, parents should not approach teachers directly without prior permission from the management.',
  'The management reserves the right to reject or cancel any admission, or strike off a student who violates school rules.',
  'In case of any damage caused to school property, the parent shall pay compensation equal to the actual value of damage.',
  'The decision of the school management shall be final and binding on all concerned parties.',
  'If a student remains absent continuously for 10 days without prior notice, the name will be struck off the rolls. Prior permission is mandatory for leave.',
  'A re-admitted student must clear all pending dues before re-enrolment.',
  'Fees are collected in 3 terms as scheduled. No fee concession will be granted unless formally sanctioned by the management. Fee once paid will not be refunded.',
];

// Inline SVG dark-navy numbered circle (1–10) — ALWAYS visible & pixel-centered in html2canvas
const SvgTermCircle: React.FC<{ num: number }> = ({ num }) => (
  <svg width="22" height="22" viewBox="0 0 22 22" style={{ display: 'block', margin: '0 auto' }}>
    <circle cx="11" cy="11" r="10" fill={NAVY} />
    <text
      x="11"
      y="14.6"
      textAnchor="middle"
      fontSize="10.2"
      fontWeight="700"
      fontFamily={SANS}
      fill="#ffffff"
    >
      {num}
    </text>
  </svg>
);

// Inline SVG DOB digit box with sub-label below
const SvgDobBox: React.FC<{ ch: string }> = ({ ch }) => (
  <svg
    width="21"
    height="23"
    viewBox="0 0 21 23"
    style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: 2 }}
  >
    <rect
      x="0.7"
      y="0.7"
      width="19.6"
      height="21.6"
      rx="2.5"
      fill="#ffffff"
      stroke={NAVY}
      strokeWidth="1.15"
    />
    <text
      x="10.5"
      y="15.5"
      textAnchor="middle"
      fontSize="11.5"
      fontWeight="700"
      fontFamily={SANS}
      fill={NAVY}
    >
      {ch}
    </text>
  </svg>
);

// Inline SVG checkbox (clean square, navy/green fill when checked)
const SvgCheckbox: React.FC<{
  checked: boolean;
  label?: string;
  size?: number;
  fill?: string;
  mr?: number;
}> = ({ checked, label, size = 14, fill = NAVY, mr = 14 }) => (
  <span style={{ display: 'inline-block', marginRight: label ? mr : 0, whiteSpace: 'nowrap', verticalAlign: 'middle' }}>
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: label ? 5 : 0 }}
    >
      <rect
        x="1"
        y="1"
        width="14"
        height="14"
        rx="3"
        fill={checked ? fill : '#ffffff'}
        stroke={checked ? fill : NAVY}
        strokeWidth="1.4"
      />
      {checked && (
        <path
          d="M3.6 8.3L6.5 11.2L12.5 4.8"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
    {label && (
      <span style={{ fontSize: 11, fontWeight: 700, color: TEXT_DARK, fontFamily: SANS, verticalAlign: 'middle' }}>
        {label}
      </span>
    )}
  </span>
);

// html2canvas-safe lined field (gradient sits strictly below text baseline — never strikes through!)
const LineValue: React.FC<{
  value?: string | null;
  width?: string;
  bold?: boolean;
  center?: boolean;
  uppercase?: boolean;
}> = ({ value, width = '100%', bold = true, center = false, uppercase = true }) => (
  <div
    style={{
      width,
      minHeight: 19,
      paddingBottom: 2,
      paddingLeft: 4,
      paddingRight: 4,
      fontSize: 11,
      fontWeight: bold ? 700 : 600,
      color: TEXT_DARK,
      fontFamily: SANS,
      lineHeight: 1.35,
      textAlign: center ? 'center' : 'left',
      textTransform: uppercase ? 'uppercase' : 'none',
      backgroundImage: `linear-gradient(${NAVY}, ${NAVY})`,
      backgroundPosition: '0 100%',
      backgroundSize: '100% 1px',
      backgroundRepeat: 'no-repeat',
      boxSizing: 'border-box',
    }}
  >
    {value && String(value).trim() ? String(value).trim() : '\u00A0'}
  </div>
);

// Floating Royal Navy Section Pill overlapping top border of rounded card
const FloatingCard: React.FC<{
  title: string;
  iconSvg?: React.ReactNode;
  centered?: boolean;
  bg?: string;
  borderColor?: string;
  children: React.ReactNode;
  paddingTop?: number;
}> = ({
  title,
  iconSvg,
  centered = false,
  bg = '#ffffff',
  borderColor = CARD_BORDER,
  children,
  paddingTop = 20,
}) => (
  <div style={{ position: 'relative', paddingTop: 12 }}>
    {/* Pill Tab */}
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: centered ? '50%' : 12,
        transform: centered ? 'translateX(-50%)' : 'none',
        background: `linear-gradient(180deg, #0D3285 0%, ${NAVY} 100%)`,
        color: '#ffffff',
        borderRadius: 999,
        padding: '4px 16px 5px',
        zIndex: 2,
        whiteSpace: 'nowrap',
        boxShadow: '0 2px 5px rgba(6,33,99,0.22)',
      }}
    >
      <table style={{ borderCollapse: 'collapse' }}>
        <tbody>
          <tr>
            {iconSvg && (
              <td style={{ paddingRight: 6, verticalAlign: 'middle' }}>{iconSvg}</td>
            )}
            <td
              style={{
                fontSize: 10.8,
                fontWeight: 800,
                fontFamily: SANS,
                letterSpacing: '0.05em',
                color: '#ffffff',
                verticalAlign: 'middle',
                textTransform: 'uppercase',
                lineHeight: 1.2,
              }}
            >
              {title}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    {/* Rounded Card Body */}
    <div
      style={{
        border: `1.5px solid ${borderColor}`,
        borderRadius: 12,
        background: bg,
        padding: `${paddingTop}px 14px 12px`,
        boxSizing: 'border-box',
      }}
    >
      {children}
    </div>
  </div>
);

// Small crisp white inline SVG icons for section pills
const IcoUser = (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="#ffffff">
    <circle cx="12" cy="8" r="4.5" />
    <path d="M4 20c0-4.2 3.6-7 8-7s8 2.8 8 7v1H4v-1z" />
  </svg>
);
const IcoParents = (
  <svg width="14" height="13" viewBox="0 0 24 24" fill="#ffffff">
    <circle cx="8" cy="7.5" r="3" />
    <circle cx="16.5" cy="8.5" r="2.7" />
    <path d="M3 20c0-3.2 2.2-5.5 5-5.5s5 2.3 5 5.5H3zm10 0c0-2.6 1.6-4.5 3.8-4.5 2.1 0 3.7 1.9 3.7 4.5H13z" />
  </svg>
);
const IcoSiblings = (
  <svg width="14" height="13" viewBox="0 0 24 24" fill="#ffffff">
    <circle cx="6.5" cy="9" r="2.6" />
    <circle cx="12" cy="7" r="3" />
    <circle cx="17.5" cy="9" r="2.6" />
    <path d="M2 19c0-2.4 1.9-4.3 4.5-4.3.7 0 1.3.1 1.9.4-.4.9-.6 1.9-.6 3v.9H2zm6.5 0c0-3 1.7-5 3.5-5s3.5 2 3.5 5h-7zm7.7 0v-.9c0-1.1-.2-2.1-.6-3 .6-.3 1.2-.4 1.9-.4 2.6 0 4.5 1.9 4.5 4.3h-5.8z" />
  </svg>
);
const IcoRupee = (
  <svg width="12" height="13" viewBox="0 0 24 24" fill="none" stroke={GOLD} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 4h12M6 9h12M14 4c0 5-4 6-8 6l8 10" />
  </svg>
);
const IcoDoc = (
  <svg width="12" height="13" viewBox="0 0 24 24" fill={GOLD}>
    <path d="M6 2h9l5 5v15H6V2zm8 1.8V8h4.2L14 3.8zM9 12v1.8h6V12H9zm0 4v1.8h6V16H9z" />
  </svg>
);
const IcoInfo = (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="#ffffff">
    <circle cx="12" cy="12" r="10" fill={GOLD} />
    <rect x="10.8" y="10" width="2.4" height="7" rx="1" fill={NAVY} />
    <circle cx="12" cy="7.2" r="1.4" fill={NAVY} />
  </svg>
);

export const AdmissionPrintModal: React.FC<AdmissionPrintModalProps> = ({
  isOpen = true,
  onClose,
  admission,
  schoolSettings,
}) => {
  const page1Ref = useRef<HTMLDivElement>(null);
  const page2Ref = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);

  // ─── DATA ────────────────────────────────────────────────────────────────
  const branding = getSchoolBranding();
  const rawName = getEffectiveSchoolName(schoolSettings?.schoolName);
  const fullName = (
    branding.isPrimary && (!rawName || /^jy\s*school$/i.test(rawName.trim()))
      ? 'SRI VENKATESWARA JY SCHOOL'
      : rawName
  ).toUpperCase();
  const shortTitle = branding.isPrimary ? 'JY SCHOOL' : fullName;
  const superTitle = branding.isPrimary ? 'SRI VENKATESWARA' : '';
  const schoolAddr =
    getEffectiveSchoolAddress(schoolSettings?.address) ||
    (!branding.isPrimary ? '' : 'Near Axis Bank, Old Bus Stand, Narasannapeta');
  const schoolLogo = schoolSettings?.logoUrl || branding.logoUrl || '/logo.png';

  const yr = new Date().getFullYear();
  const academicYear = admission?.academicYear || `${yr} – ${yr + 1}`;
  const regNo =
    admission?.regNo ||
    `ADM-${new Date(admission?.createdAt || Date.now()).getFullYear()}-${(
      admission?.id?.slice(0, 6) || '001'
    ).toUpperCase()}`;

  const dObj = admission?.createdAt ? new Date(admission.createdAt) : new Date();
  const regDD = String(dObj.getDate()).padStart(2, '0');
  const regMM = String(dObj.getMonth() + 1).padStart(2, '0');
  const regYYYY = String(dObj.getFullYear());
  const regDateFormatted = `${regDD} / ${regMM} / ${regYYYY}`;

  let dobBoxes: string[] = Array(8).fill('');
  if (admission?.dob) {
    try {
      const d = new Date(admission.dob);
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const yyyy = String(d.getFullYear());
      dobBoxes = [...dd, ...mm, ...yyyy];
    } catch {
      // ignore invalid dob
    }
  }

  const g = String(admission?.gender || '').toUpperCase();
  const isBoy = g === 'MALE' || g === 'BOY';
  const isGirl = g === 'FEMALE' || g === 'GIRL';

  let siblingsList: any[] = [];
  if (admission?.siblingsData && admission.siblingsData !== 'NA') {
    try {
      siblingsList =
        typeof admission.siblingsData === 'string'
          ? JSON.parse(admission.siblingsData)
          : Array.isArray(admission.siblingsData)
            ? admission.siblingsData
            : [];
    } catch {
      siblingsList = [];
    }
  }
  // Always show 3 neat classic rows on Page 1
  const siblingRows3 = [0, 1, 2].map((idx) => siblingsList[idx] || null);

  const feeAmount = admission?.admissionFee
    ? `${Number(admission.admissionFee).toLocaleString('en-IN')}/-`
    : '';
  const payStatus = String(admission?.paymentStatus || '').toUpperCase();
  const isPaid = payStatus === 'PAID' || payStatus === 'COMPLETED' || payStatus === 'APPROVED';
  const isPending = payStatus === 'PENDING' || (!isPaid && Boolean(admission?.admissionFee));
  const isApproved = String(admission?.status || '').toUpperCase() === 'APPROVED';

  const resolveImg = (src?: string) => {
    if (!src) return '';
    if (
      src.startsWith('http') ||
      src.startsWith('data:') ||
      src.startsWith('blob:')
    ) {
      return src;
    }
    return getPhotoUrl(src) || '';
  };

  const studentPhoto = resolveImg(admission?.studentImage);
  const logoSrc = resolveImg(schoolLogo);

  const addressFull =
    [
      admission?.doorNo ? `D.No: ${admission.doorNo}` : null,
      admission?.village || null,
      admission?.mandal ? `Mandal: ${admission.mandal}` : null,
      admission?.district ? `${admission.district} Dist` : null,
    ]
      .filter(Boolean)
      .join(', ') ||
    admission?.address ||
    '';

  // Auto-generate & download exact 2-page A4 PDF immediately
  useEffect(() => {
    if (!isOpen || !admission || startedRef.current) return;
    startedRef.current = true;

    const generateDirectPdf = async () => {
      try {
        const waitForImages = (el: HTMLElement) =>
          Promise.all(
            Array.from(el.querySelectorAll('img')).map((img) =>
              img.complete
                ? Promise.resolve()
                : new Promise<void>((resolve) => {
                    img.addEventListener('load', () => resolve(), { once: true });
                    img.addEventListener('error', () => resolve(), { once: true });
                    setTimeout(resolve, 2500);
                  })
            )
          );

        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
        await new Promise((r) => setTimeout(r, 140));
        if (!page1Ref.current || !page2Ref.current) {
          throw new Error('Admission pages not mounted');
        }
        await Promise.all([
          waitForImages(page1Ref.current),
          waitForImages(page2Ref.current),
        ]);

        const canvasOpts = {
          scale: 2.5,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff',
          logging: false,
          width: 794,
          height: 1123,
          windowWidth: 794,
          windowHeight: 1123,
        };

        const [canvas1, canvas2] = await Promise.all([
          html2canvas(page1Ref.current, canvasOpts),
          html2canvas(page2Ref.current, canvasOpts),
        ]);

        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4',
          compress: true,
        });

        const img1 = canvas1.toDataURL('image/jpeg', 0.96);
        pdf.addImage(img1, 'JPEG', 0, 0, 210, 297);

        pdf.addPage('a4', 'portrait');
        const img2 = canvas2.toDataURL('image/jpeg', 0.96);
        pdf.addImage(img2, 'JPEG', 0, 0, 210, 297);

        const safeName = String(admission.studentName || regNo)
          .replace(/[^a-zA-Z0-9_-]+/g, '_')
          .slice(0, 40);
        pdf.save(`Admission_Form_${safeName}.pdf`);
        toast.success('2-Page Admission Form PDF downloaded!');
      } catch (err) {
        console.error('Direct Admission PDF failed:', err);
        toast.error('Failed to generate Admission PDF');
      } finally {
        startedRef.current = false;
        onClose();
      }
    };

    generateDirectPdf();
  }, [isOpen, admission, regNo, onClose]);

  if (!isOpen || !admission) return null;

  // ─── PAGE 1 (794 × 1123 px = Exact A4 Portrait) ──────────────────────────
  const page1 = (
    <div
      ref={page1Ref}
      style={{
        width: 794,
        height: 1123,
        background: '#ffffff',
        position: 'relative',
        fontFamily: SANS,
        color: TEXT_DARK,
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {/* Wavy Royal Navy + Gold Top Banner SVG */}
      <svg
        width="794"
        height="176"
        viewBox="0 0 794 176"
        style={{ position: 'absolute', top: 0, left: 0, display: 'block' }}
      >
        {/* Gold sweeping wave behind bottom edge */}
        <path
          d="M0,0 L794,0 L794,142 C610,192 270,136 0,170 Z"
          fill={GOLD}
        />
        {/* Deep Navy top wave */}
        <path
          d="M0,0 L794,0 L794,132 C610,180 270,124 0,158 Z"
          fill={NAVY}
        />
      </svg>

      {/* Banner Content Overlay */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          padding: '18px 34px 0',
          boxSizing: 'border-box',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <tbody>
            <tr>
              <td style={{ width: 130, verticalAlign: 'middle' }}>
                <div
                  style={{
                    width: 112,
                    height: 112,
                    borderRadius: '50%',
                    background: '#ffffff',
                    border: `4px solid ${GOLD}`,
                    boxShadow: '0 6px 14px rgba(0,0,0,0.28)',
                    padding: 5,
                    boxSizing: 'border-box',
                    textAlign: 'center',
                    overflow: 'hidden',
                  }}
                >
                  {logoSrc ? (
                    <img
                      src={logoSrc}
                      alt="School Logo"
                      crossOrigin="anonymous"
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  ) : (
                    <table style={{ width: '100%', height: '100%', borderCollapse: 'collapse' }}>
                      <tbody>
                        <tr>
                          <td style={{ textAlign: 'center', verticalAlign: 'middle', fontSize: 22, fontWeight: 900, color: NAVY }}>
                            JY
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  )}
                </div>
              </td>
              <td style={{ verticalAlign: 'middle', textAlign: 'center', paddingRight: 16 }}>
                {superTitle && (
                  <div
                    style={{
                      fontFamily: FONT,
                      fontSize: 27,
                      fontWeight: 700,
                      color: '#ffffff',
                      letterSpacing: '0.07em',
                      lineHeight: 1.12,
                    }}
                  >
                    {superTitle}
                  </div>
                )}
                <div
                  style={{
                    fontFamily: FONT,
                    fontSize: branding.isPrimary ? 40 : 28,
                    fontWeight: 700,
                    color: '#FACC15',
                    letterSpacing: '0.06em',
                    lineHeight: 1.12,
                    marginTop: 2,
                  }}
                >
                  <span style={{ color: GOLD, marginRight: 10, fontSize: 28, verticalAlign: 'middle' }}>—</span>
                  <span style={{ verticalAlign: 'middle' }}>{shortTitle}</span>
                  <span style={{ color: GOLD, marginLeft: 10, fontSize: 28, verticalAlign: 'middle' }}>—</span>
                </div>
                <div
                  style={{
                    marginTop: 6,
                    fontSize: 13.5,
                    fontWeight: 700,
                    color: '#ffffff',
                    letterSpacing: '0.02em',
                    fontFamily: SANS,
                  }}
                >
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="#FACC15"
                    style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: 6 }}
                  >
                    <path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5c-1.4 0-2.5-1.1-2.5-2.5S10.6 6.5 12 6.5s2.5 1.1 2.5 2.5S13.4 11.5 12 11.5z" />
                  </svg>
                  <span style={{ verticalAlign: 'middle' }}>{schoolAddr}</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Main Body Content */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          padding: '48px 30px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: 15,
          boxSizing: 'border-box',
        }}
      >
        {/* Centered ADMISSION FORM Ribbon + Academic Year + Page 1 of 2 Pill */}
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <tbody>
            <tr>
              <td style={{ width: 104 }} />
              <td style={{ textAlign: 'center', verticalAlign: 'top' }}>
                <div
                  style={{
                    display: 'inline-block',
                    background: `linear-gradient(180deg, #0E348A 0%, ${NAVY} 100%)`,
                    color: '#ffffff',
                    fontSize: 20,
                    fontWeight: 900,
                    fontFamily: FONT,
                    letterSpacing: '0.1em',
                    padding: '6px 34px 7px',
                    borderRadius: 10,
                    border: `2px solid ${GOLD}`,
                    boxShadow: '0 4px 10px rgba(6,33,99,0.2)',
                  }}
                >
                  ADMISSION FORM
                </div>
                <div style={{ marginTop: 4 }}>
                  <span
                    style={{
                      display: 'inline-block',
                      background: 'linear-gradient(180deg, #FEF08A 0%, #FACC15 100%)',
                      color: NAVY,
                      fontSize: 11.5,
                      fontWeight: 800,
                      fontFamily: SANS,
                      padding: '4px 24px 5px',
                      borderRadius: 8,
                      border: `1.2px solid ${GOLD_DEEP}`,
                    }}
                  >
                    Academic Year : {academicYear}
                  </span>
                </div>
              </td>
              <td style={{ width: 104, textAlign: 'right', verticalAlign: 'middle' }}>
                <span
                  style={{
                    display: 'inline-block',
                    background: NAVY,
                    color: '#ffffff',
                    fontSize: 11,
                    fontWeight: 800,
                    padding: '5px 13px 6px',
                    borderRadius: 999,
                    whiteSpace: 'nowrap',
                  }}
                >
                  Page 1 of 2
                </span>
              </td>
            </tr>
          </tbody>
        </table>

        {/* Warm Cream Reg No & Date Bar */}
        <div
          style={{
            background: CREAM,
            border: `1.5px solid ${CREAM_BORDER}`,
            borderRadius: 12,
            padding: '8px 18px',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
            <tbody>
              <tr>
                <td style={{ width: '50%', verticalAlign: 'middle', borderRight: `1.5px solid ${GOLD_DEEP}`, paddingRight: 16 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 72, fontSize: 12.5, fontWeight: 800, color: NAVY, whiteSpace: 'nowrap', verticalAlign: 'bottom', paddingBottom: 2 }}>
                          Reg. No. :
                        </td>
                        <td style={{ verticalAlign: 'bottom' }}>
                          <LineValue value={regNo} center />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </td>
                <td style={{ width: '50%', verticalAlign: 'middle', paddingLeft: 18 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 52, fontSize: 12.5, fontWeight: 800, color: NAVY, whiteSpace: 'nowrap', verticalAlign: 'bottom', paddingBottom: 2 }}>
                          Date :
                        </td>
                        <td style={{ verticalAlign: 'bottom' }}>
                          <LineValue value={regDateFormatted} center />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* CARD 1: STUDENT DETAILS */}
        <FloatingCard title="Student Details" iconSvg={IcoUser} paddingTop={18}>
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
            <tbody>
              <tr>
                <td style={{ verticalAlign: 'top', paddingRight: 16 }}>
                  {/* Student Name */}
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 11 }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 108, fontSize: 11.5, fontWeight: 700, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2, whiteSpace: 'nowrap' }}>
                          Student Name
                        </td>
                        <td style={{ width: 12, fontSize: 11.5, fontWeight: 800, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2 }}>:</td>
                        <td style={{ verticalAlign: 'bottom' }}>
                          <LineValue value={admission.studentName} />
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Class / Grade & Aadhaar */}
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 11 }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 108, fontSize: 11.5, fontWeight: 700, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2, whiteSpace: 'nowrap' }}>
                          Class / Grade
                        </td>
                        <td style={{ width: 12, fontSize: 11.5, fontWeight: 800, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2 }}>:</td>
                        <td style={{ width: 150, verticalAlign: 'bottom' }}>
                          <LineValue value={admission.classApplied} />
                        </td>
                        <td style={{ width: 68, paddingLeft: 12, fontSize: 11, fontWeight: 700, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2, whiteSpace: 'nowrap' }}>
                          Aadhaar :
                        </td>
                        <td style={{ verticalAlign: 'bottom' }}>
                          <LineValue value={admission.aadharNo} center />
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Date of Birth & Gender */}
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 11 }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 108, fontSize: 11.5, fontWeight: 700, color: NAVY, verticalAlign: 'middle', paddingBottom: 10, whiteSpace: 'nowrap' }}>
                          Date of Birth
                        </td>
                        <td style={{ width: 12, fontSize: 11.5, fontWeight: 800, color: NAVY, verticalAlign: 'middle', paddingBottom: 10 }}>:</td>
                        <td style={{ verticalAlign: 'top', whiteSpace: 'nowrap' }}>
                          <div>
                            {dobBoxes.map((ch, i) => (
                              <React.Fragment key={i}>
                                <SvgDobBox ch={ch} />
                                {(i === 1 || i === 3) && (
                                  <span style={{ display: 'inline-block', fontSize: 14, fontWeight: 700, color: NAVY, marginRight: 3, verticalAlign: 'middle' }}>
                                    /
                                  </span>
                                )}
                              </React.Fragment>
                            ))}
                          </div>
                          <div style={{ fontSize: 7.8, fontWeight: 800, color: TEXT_MUTED, letterSpacing: '0.24em', paddingLeft: 6, marginTop: 2 }}>
                            DD&nbsp;&nbsp;&nbsp;MM&nbsp;&nbsp;&nbsp;YYYY
                          </div>
                        </td>
                        <td style={{ textAlign: 'right', verticalAlign: 'middle', paddingBottom: 10, whiteSpace: 'nowrap' }}>
                          <span style={{ fontSize: 11.2, fontWeight: 700, color: NAVY, marginRight: 7, verticalAlign: 'middle' }}>
                            Gender :
                          </span>
                          <SvgCheckbox checked={isBoy} label="Boy" size={14} mr={10} />
                          <SvgCheckbox checked={isGirl} label="Girl" size={14} mr={0} />
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Mother Tongue & Category */}
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 11 }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 108, fontSize: 11.5, fontWeight: 700, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2, whiteSpace: 'nowrap' }}>
                          Mother Tongue
                        </td>
                        <td style={{ width: 12, fontSize: 11.5, fontWeight: 800, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2 }}>:</td>
                        <td style={{ width: 140, verticalAlign: 'bottom' }}>
                          <LineValue value={admission.motherTongue} />
                        </td>
                        <td style={{ width: 70, paddingLeft: 12, fontSize: 11, fontWeight: 700, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2, whiteSpace: 'nowrap' }}>
                          Caste :
                        </td>
                        <td style={{ verticalAlign: 'bottom' }}>
                          <LineValue value={[admission.caste, admission.subCaste].filter(Boolean).join(' / ')} center />
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Address */}
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 108, fontSize: 11.5, fontWeight: 700, color: NAVY, verticalAlign: 'top', paddingTop: 3, whiteSpace: 'nowrap' }}>
                          Address
                        </td>
                        <td style={{ width: 12, fontSize: 11.5, fontWeight: 800, color: NAVY, verticalAlign: 'top', paddingTop: 3 }}>:</td>
                        <td style={{ verticalAlign: 'top' }}>
                          <LineValue value={addressFull} />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </td>

                {/* Dashed Student Photo Box */}
                <td style={{ width: 132, verticalAlign: 'middle', textAlign: 'center' }}>
                  <div
                    style={{
                      width: 122,
                      height: 148,
                      border: `1.8px dashed ${NAVY}`,
                      borderRadius: 12,
                      background: '#F3F6FB',
                      padding: 4,
                      boxSizing: 'border-box',
                      marginLeft: 'auto',
                      overflow: 'hidden',
                    }}
                  >
                    {studentPhoto ? (
                      <img
                        src={studentPhoto}
                        alt="Student"
                        crossOrigin="anonymous"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          objectPosition: 'center top',
                          borderRadius: 8,
                          display: 'block',
                        }}
                      />
                    ) : (
                      <table style={{ width: '100%', height: '100%', borderCollapse: 'collapse' }}>
                        <tbody>
                          <tr>
                            <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                              <svg width="46" height="46" viewBox="0 0 24 24" fill="#94A3B8" style={{ display: 'block', margin: '0 auto 6px' }}>
                                <circle cx="12" cy="8" r="4.5" />
                                <path d="M4 20c0-4.2 3.6-7 8-7s8 2.8 8 7v1H4v-1z" />
                              </svg>
                              <div style={{ fontSize: 10, fontWeight: 800, color: NAVY, lineHeight: 1.3 }}>
                                STUDENT
                                <br />
                                PHOTO
                              </div>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    )}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </FloatingCard>

        {/* CARD 2: PARENT / GUARDIAN DETAILS */}
        <FloatingCard title="Parent / Guardian Details" iconSvg={IcoParents} paddingTop={18}>
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
            <tbody>
              <tr>
                <td style={{ width: '50%', paddingRight: 16, verticalAlign: 'top' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 10 }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 108, fontSize: 11.2, fontWeight: 700, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2, whiteSpace: 'nowrap' }}>Father&apos;s Name</td>
                        <td style={{ width: 10, fontWeight: 800, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2 }}>:</td>
                        <td><LineValue value={admission.fatherName} /></td>
                      </tr>
                    </tbody>
                  </table>
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 10 }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 108, fontSize: 11.2, fontWeight: 700, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2, whiteSpace: 'nowrap' }}>Mobile Number</td>
                        <td style={{ width: 10, fontWeight: 800, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2 }}>:</td>
                        <td><LineValue value={admission.fatherPhone || admission.phone} /></td>
                      </tr>
                    </tbody>
                  </table>
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 10 }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 108, fontSize: 11.2, fontWeight: 700, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2, whiteSpace: 'nowrap' }}>Occupation</td>
                        <td style={{ width: 10, fontWeight: 800, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2 }}>:</td>
                        <td><LineValue value={admission.fatherOccupation} /></td>
                      </tr>
                    </tbody>
                  </table>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 108, fontSize: 11.2, fontWeight: 700, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2, whiteSpace: 'nowrap' }}>Aadhaar No.</td>
                        <td style={{ width: 10, fontWeight: 800, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2 }}>:</td>
                        <td><LineValue value={admission.fatherAadhar} /></td>
                      </tr>
                    </tbody>
                  </table>
                </td>

                <td style={{ width: '50%', paddingLeft: 16, borderLeft: `1.2px solid ${GOLD_DEEP}`, verticalAlign: 'top' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 10 }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 108, fontSize: 11.2, fontWeight: 700, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2, whiteSpace: 'nowrap' }}>Mother&apos;s Name</td>
                        <td style={{ width: 10, fontWeight: 800, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2 }}>:</td>
                        <td><LineValue value={admission.motherName} /></td>
                      </tr>
                    </tbody>
                  </table>
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 10 }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 108, fontSize: 11.2, fontWeight: 700, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2, whiteSpace: 'nowrap' }}>Mobile Number</td>
                        <td style={{ width: 10, fontWeight: 800, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2 }}>:</td>
                        <td><LineValue value={admission.motherPhone || admission.alternatePhone} /></td>
                      </tr>
                    </tbody>
                  </table>
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 10 }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 108, fontSize: 11.2, fontWeight: 700, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2, whiteSpace: 'nowrap' }}>Occupation</td>
                        <td style={{ width: 10, fontWeight: 800, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2 }}>:</td>
                        <td><LineValue value={admission.motherOccupation} /></td>
                      </tr>
                    </tbody>
                  </table>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 108, fontSize: 11.2, fontWeight: 700, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2, whiteSpace: 'nowrap' }}>Aadhaar No.</td>
                        <td style={{ width: 10, fontWeight: 800, color: NAVY, verticalAlign: 'bottom', paddingBottom: 2 }}>:</td>
                        <td><LineValue value={admission.motherAadhar} /></td>
                      </tr>
                    </tbody>
                  </table>
                </td>
              </tr>
            </tbody>
          </table>
        </FloatingCard>

        {/* CARD 3: SIBLING DETAILS (IF ANY) */}
        <FloatingCard title="Sibling Details (If Any)" iconSvg={IcoSiblings} paddingTop={18}>
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', border: `1.2px solid ${NAVY}`, borderRadius: 6, overflow: 'hidden' }}>
            <thead>
              <tr style={{ background: NAVY, color: '#ffffff' }}>
                <th style={{ width: '11%', padding: '7px 6px', fontSize: 11, fontWeight: 800, textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.25)' }}>
                  S.No.
                </th>
                <th style={{ width: '38%', padding: '7px 8px', fontSize: 11, fontWeight: 800, textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.25)' }}>
                  Sibling Name
                </th>
                <th style={{ width: '19%', padding: '7px 8px', fontSize: 11, fontWeight: 800, textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.25)' }}>
                  Class / Grade
                </th>
                <th style={{ width: '32%', padding: '7px 8px', fontSize: 11, fontWeight: 800, textAlign: 'center' }}>
                  School Name
                </th>
              </tr>
            </thead>
            <tbody>
              {siblingRows3.map((sib: any, idx: number) => (
                <tr key={idx} style={{ background: idx % 2 === 1 ? '#F8FAFF' : '#ffffff' }}>
                  <td style={{ padding: '9px 6px', borderTop: `1px solid ${NAVY}`, borderRight: `1px solid ${NAVY}`, textAlign: 'center', fontWeight: 800, fontSize: 11, color: NAVY }}>
                    {idx + 1}.
                  </td>
                  <td style={{ padding: '9px 8px', borderTop: `1px solid ${NAVY}`, borderRight: `1px solid ${NAVY}`, textAlign: 'center', fontWeight: 700, fontSize: 10.5, color: TEXT_DARK, textTransform: 'uppercase' }}>
                    {sib?.name || '\u00A0'}
                  </td>
                  <td style={{ padding: '9px 8px', borderTop: `1px solid ${NAVY}`, borderRight: `1px solid ${NAVY}`, textAlign: 'center', fontWeight: 700, fontSize: 10.5, color: TEXT_DARK, textTransform: 'uppercase' }}>
                    {sib?.className || '\u00A0'}
                  </td>
                  <td style={{ padding: '9px 8px', borderTop: `1px solid ${NAVY}`, textAlign: 'center', fontWeight: 700, fontSize: 10.5, color: TEXT_DARK, textTransform: 'uppercase' }}>
                    {sib?.schoolName || '\u00A0'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </FloatingCard>

        {/* CARD 4: FEE DETAILS */}
        <FloatingCard title="Fee Details" iconSvg={IcoRupee} paddingTop={18}>
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
            <tbody>
              <tr>
                <td style={{ width: '56%', paddingRight: 16, borderRight: `1.5px solid ${GOLD_DEEP}`, verticalAlign: 'middle' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 122, fontSize: 12, fontWeight: 800, color: NAVY, whiteSpace: 'nowrap', verticalAlign: 'bottom', paddingBottom: 2 }}>
                          Admission Fee : &nbsp;₹
                        </td>
                        <td style={{ verticalAlign: 'bottom' }}>
                          <LineValue value={feeAmount} center />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </td>
                <td style={{ width: '44%', paddingLeft: 18, verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                  <span style={{ fontSize: 12, fontWeight: 800, color: NAVY, marginRight: 12, verticalAlign: 'middle' }}>
                    Status :
                  </span>
                  <SvgCheckbox checked={isPaid} label="Paid" fill={EMERALD} size={15} mr={16} />
                  <SvgCheckbox checked={isPending} label="Pending" fill="#D97706" size={15} mr={0} />
                </td>
              </tr>
            </tbody>
          </table>
        </FloatingCard>
      </div>

      {/* Subtle Bottom Navy + Gold Curved Wave Footer */}
      <svg
        width="794"
        height="48"
        viewBox="0 0 794 48"
        style={{ position: 'absolute', bottom: 0, left: 0, display: 'block' }}
      >
        <path d="M0,24 C230,-4 560,44 794,10 L794,48 L0,48 Z" fill={GOLD} />
        <path d="M0,32 C230,4 560,50 794,18 L794,48 L0,48 Z" fill={NAVY} />
      </svg>
      <div
        style={{
          position: 'absolute',
          bottom: 10,
          left: 30,
          fontSize: 9.5,
          fontWeight: 700,
          color: '#ffffff',
          zIndex: 3,
          letterSpacing: '0.03em',
        }}
      >
        {fullName} &nbsp;•&nbsp; OFFICIAL ADMISSION APPLICATION
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: 10,
          right: 30,
          fontSize: 11,
          fontWeight: 800,
          color: '#FDE68A',
          zIndex: 3,
        }}
      >
        Page 1 of 2
      </div>
    </div>
  );

  // ─── PAGE 2 (794 × 1123 px = Exact A4 Portrait) ──────────────────────────
  const page2 = (
    <div
      ref={page2Ref}
      style={{
        width: 794,
        height: 1123,
        background: '#ffffff',
        position: 'relative',
        fontFamily: SANS,
        color: TEXT_DARK,
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {/* Thin Top Royal Accent Strip */}
      <div style={{ height: 7, width: '100%', background: `linear-gradient(90deg, ${NAVY} 0%, ${GOLD} 55%, ${NAVY} 100%)` }} />

      <div style={{ padding: '18px 30px 0', display: 'flex', flexDirection: 'column', gap: 14, boxSizing: 'border-box' }}>
        {/* Compact Continuation Header */}
        <table style={{ width: '100%', borderCollapse: 'collapse', borderBottom: `1.5px solid ${GOLD_DEEP}` }}>
          <tbody>
            <tr>
              <td style={{ paddingBottom: 7, verticalAlign: 'middle' }}>
                <span style={{ fontFamily: FONT, fontSize: 14.5, fontWeight: 700, color: NAVY, letterSpacing: '0.04em' }}>
                  {fullName}
                </span>
                <span style={{ fontSize: 10, fontWeight: 700, color: TEXT_MUTED, marginLeft: 10 }}>
                  • Applicant: <strong style={{ color: NAVY }}>{String(admission.studentName || '—').toUpperCase()}</strong>
                </span>
              </td>
              <td style={{ paddingBottom: 7, textAlign: 'right', verticalAlign: 'middle', whiteSpace: 'nowrap', fontSize: 10.5, fontWeight: 800, color: NAVY }}>
                REG NO: <span style={{ color: GOLD_DEEP }}>{regNo}</span>
              </td>
            </tr>
          </tbody>
        </table>

        {/* ADDITIONAL STUDENT RECORD (Keeps Nationality, Religion, State, Previous School!) */}
        <FloatingCard title="Additional Information" iconSvg={IcoInfo} paddingTop={18}>
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', border: `1.2px solid ${NAVY}` }}>
            <thead>
              <tr style={{ background: ICE_HEADER }}>
                <th style={{ width: '20%', padding: '6px 6px', borderRight: `1px solid ${NAVY}`, borderBottom: `1px solid ${NAVY}`, fontSize: 10, fontWeight: 800, color: NAVY, textAlign: 'center' }}>Nationality</th>
                <th style={{ width: '20%', padding: '6px 6px', borderRight: `1px solid ${NAVY}`, borderBottom: `1px solid ${NAVY}`, fontSize: 10, fontWeight: 800, color: NAVY, textAlign: 'center' }}>State</th>
                <th style={{ width: '18%', padding: '6px 6px', borderRight: `1px solid ${NAVY}`, borderBottom: `1px solid ${NAVY}`, fontSize: 10, fontWeight: 800, color: NAVY, textAlign: 'center' }}>Religion</th>
                <th style={{ width: '42%', padding: '6px 6px', borderBottom: `1px solid ${NAVY}`, fontSize: 10, fontWeight: 800, color: NAVY, textAlign: 'center' }}>Previous School Studied</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ padding: '8px 6px', borderRight: `1px solid ${NAVY}`, fontSize: 10.5, fontWeight: 700, textAlign: 'center', textTransform: 'uppercase' }}>{admission.nationality || 'INDIAN'}</td>
                <td style={{ padding: '8px 6px', borderRight: `1px solid ${NAVY}`, fontSize: 10.5, fontWeight: 700, textAlign: 'center', textTransform: 'uppercase' }}>{admission.state || '—'}</td>
                <td style={{ padding: '8px 6px', borderRight: `1px solid ${NAVY}`, fontSize: 10.5, fontWeight: 700, textAlign: 'center', textTransform: 'uppercase' }}>{admission.religion || '—'}</td>
                <td style={{ padding: '8px 6px', fontSize: 10.5, fontWeight: 700, textAlign: 'center', textTransform: 'uppercase' }}>{admission.previousSchool || '—'}</td>
              </tr>
            </tbody>
          </table>
        </FloatingCard>

        {/* ADMISSION FEE DETAILS (Left) + OFFICE USE ONLY (Right) */}
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <tbody>
            <tr>
              <td style={{ width: '58%', paddingRight: 10, verticalAlign: 'top' }}>
                <FloatingCard title="Admission Fee Details" iconSvg={IcoRupee} paddingTop={18}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      <tr>
                        <td style={{ width: 112, fontSize: 11.2, fontWeight: 700, color: NAVY, paddingBottom: 9, whiteSpace: 'nowrap', verticalAlign: 'bottom' }}>Admission Fee</td>
                        <td style={{ width: 14, fontWeight: 800, color: NAVY, paddingBottom: 9, verticalAlign: 'bottom' }}>: ₹</td>
                        <td style={{ paddingBottom: 9, verticalAlign: 'bottom' }}><LineValue value={feeAmount} center /></td>
                      </tr>
                      <tr>
                        <td style={{ fontSize: 11.2, fontWeight: 700, color: NAVY, paddingBottom: 9, whiteSpace: 'nowrap', verticalAlign: 'bottom' }}>Payment Mode</td>
                        <td style={{ fontWeight: 800, color: NAVY, paddingBottom: 9, verticalAlign: 'bottom' }}>:</td>
                        <td style={{ paddingBottom: 9, verticalAlign: 'bottom' }}><LineValue value={admission.paymentMethod} center /></td>
                      </tr>
                      <tr>
                        <td style={{ fontSize: 11.2, fontWeight: 700, color: NAVY, paddingBottom: 9, whiteSpace: 'nowrap', verticalAlign: 'bottom' }}>Transaction No.</td>
                        <td style={{ fontWeight: 800, color: NAVY, paddingBottom: 9, verticalAlign: 'bottom' }}>:</td>
                        <td style={{ paddingBottom: 9, verticalAlign: 'bottom' }}><LineValue value={admission.transactionId || admission.utrNumber} center /></td>
                      </tr>
                      <tr>
                        <td style={{ fontSize: 11.2, fontWeight: 700, color: NAVY, whiteSpace: 'nowrap', verticalAlign: 'bottom' }}>Payment Date</td>
                        <td style={{ fontWeight: 800, color: NAVY, verticalAlign: 'bottom' }}>:</td>
                        <td style={{ verticalAlign: 'bottom' }}><LineValue value={isPaid ? regDateFormatted : ''} center /></td>
                      </tr>
                    </tbody>
                  </table>
                </FloatingCard>
              </td>
              <td style={{ width: '42%', paddingLeft: 10, verticalAlign: 'top' }}>
                <FloatingCard title="Office Use Only" centered bg={ICE_BLUE} paddingTop={20}>
                  <div style={{ textAlign: 'center', padding: '10px 0 6px' }}>
                    <div style={{ marginBottom: 24 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 800, color: NAVY, marginRight: 10, verticalAlign: 'middle' }}>
                        Admission Approved
                      </span>
                      <SvgCheckbox checked={isApproved} fill={EMERALD} size={22} />
                    </div>
                    <div style={{ width: '76%', margin: '34px auto 0', borderTop: `1.5px solid ${NAVY}`, paddingTop: 6, fontSize: 12, fontWeight: 800, color: NAVY }}>
                      Principal Signature &amp; Seal
                    </div>
                  </div>
                </FloatingCard>
              </td>
            </tr>
          </tbody>
        </table>

        {/* TERMS & CONDITIONS (Soft Cream Card with Navy Numbered Circles 1–10) */}
        <FloatingCard title="Terms & Conditions" iconSvg={IcoDoc} bg={CREAM} paddingTop={16}>
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
            <tbody>
              {TERMS.map((rule, idx) => {
                const isLast = idx === TERMS.length - 1;
                return (
                  <tr key={idx}>
                    <td
                      style={{
                        width: 34,
                        padding: '7px 0 7px 2px',
                        borderBottom: isLast ? 'none' : `1px solid ${RULE}`,
                        verticalAlign: 'middle',
                        textAlign: 'center',
                      }}
                    >
                      <SvgTermCircle num={idx + 1} />
                    </td>
                    <td
                      style={{
                        padding: '7px 4px 7px 8px',
                        borderBottom: isLast ? 'none' : `1px solid ${RULE}`,
                        verticalAlign: 'middle',
                        fontSize: 10.6,
                        lineHeight: 1.42,
                        color: '#1E293B',
                        fontWeight: 600,
                      }}
                    >
                      {rule}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </FloatingCard>

        {/* CONSENT CHECKBOX BANNER */}
        <div
          style={{
            background: ICE_BLUE,
            border: `1.4px solid #93B4E8`,
            borderRadius: 10,
            padding: '10px 16px',
            verticalAlign: 'middle',
          }}
        >
          <SvgCheckbox checked size={18} fill={NAVY} mr={10} />
          <span style={{ fontSize: 11.4, fontWeight: 800, color: NAVY, verticalAlign: 'middle' }}>
            I have read and understood the above terms and conditions and I agree to abide by them.
          </span>
        </div>

        {/* BOTTOM SIGNATURES */}
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', marginTop: 42 }}>
          <tbody>
            <tr>
              <td style={{ width: '38%', textAlign: 'center', borderTop: `1.6px solid ${NAVY}`, paddingTop: 7, fontSize: 12, fontWeight: 800, color: NAVY }}>
                Signature of Father / Guardian
              </td>
              <td style={{ width: '24%' }} />
              <td style={{ width: '38%', textAlign: 'center', borderTop: `1.6px solid ${NAVY}`, paddingTop: 7, fontSize: 12, fontWeight: 800, color: NAVY }}>
                Signature of the Student
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Bottom Wavy Royal Navy + Gold Footer SVG */}
      <svg
        width="794"
        height="58"
        viewBox="0 0 794 58"
        style={{ position: 'absolute', bottom: 0, left: 0, display: 'block' }}
      >
        <path d="M0,26 C240,-4 540,48 794,10 L794,58 L0,58 Z" fill={GOLD} />
        <path d="M0,36 C240,6 540,56 794,18 L794,58 L0,58 Z" fill={NAVY} />
      </svg>
      <div
        style={{
          position: 'absolute',
          bottom: 12,
          left: 30,
          fontSize: 9.5,
          fontWeight: 700,
          color: '#E2E8F0',
          zIndex: 3,
        }}
      >
        {fullName} &nbsp;•&nbsp; AY {academicYear}
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: 12,
          right: 30,
          fontSize: 12.5,
          fontWeight: 800,
          color: '#ffffff',
          zIndex: 3,
        }}
      >
        Page 2 of 2
      </div>
    </div>
  );

  return createPortal(
    <>
      <div className="fixed bottom-5 right-5 z-[9999] bg-[#062163] text-white px-4 py-2.5 rounded-xl shadow-xl border border-amber-400/60 flex items-center gap-2.5 text-xs font-bold">
        <Loader2 className="w-4 h-4 text-amber-300 animate-spin" />
        Generating 2-Page Admission PDF...
      </div>

      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: '-10000px',
          width: 794,
          opacity: 1,
          pointerEvents: 'none',
          zIndex: -1,
        }}
      >
        {page1}
        {page2}
      </div>
    </>,
    document.body
  );
};
