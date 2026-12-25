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

// Royal Executive School Palette (Deep Navy + Antique Gold + Emerald)
const NAVY = '#0B1F54';
const NAVY_MID = '#14337A';
const GOLD = '#C89B3C';
const GOLD_LIGHT = '#FDE68A';
const GOLD_SOFT = '#FFFBEB';
const EMERALD = '#047857';
const EMERALD_SOFT = '#ECFDF5';
const EMERALD_BORDER = '#A7F3D0';
const SURFACE = '#F4F7FC';
const BORDER = '#CBD5E1';
const TEXT_DARK = '#0F172A';
const TEXT_MUTED = '#475569';

// Exact TeX Gyre Schola font stack (matches LiveLatexPreview & Question Papers)
const FONT =
  "'TeX Gyre Schola', 'TeXGyreSchola', 'C059', 'Century Schoolbook', 'New Century Schoolbook', 'STIX Two Text', Georgia, 'Times New Roman', serif";

const TERMS = [
  'The student must obey all rules, discipline standards, and regulations established by the school management.',
  'The student is strictly not permitted inside the campus without wearing the prescribed school uniform.',
  'During school hours, visitors and parents are not allowed to meet students directly inside classrooms.',
  'Parents should not approach teachers during class hours without prior permission from the management.',
  'The management reserves the right to reject/cancel any admission or remove a student violating school discipline.',
  'Any damage caused to school property must be compensated by the parent equal to the actual replacement cost.',
  'The decision of the school management shall be final and binding in all academic and administrative matters.',
  'Continuous absence for 10 days without prior intimation may result in the name being struck off the rolls.',
  'Students seeking re-admission must clear all previous pending dues prior to re-enrolment.',
  'Fees are payable in 3 scheduled terms. No concession applies unless officially sanctioned. Fee once paid will not be refunded.',
];

// html2canvas-safe underline span (gradient sits strictly beneath baseline — zero strikethrough)
const UnderlineField: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span
    style={{
      fontWeight: 700,
      color: NAVY,
      paddingLeft: 6,
      paddingRight: 6,
      paddingBottom: 2,
      lineHeight: 1.4,
      backgroundImage: `linear-gradient(${NAVY}, ${NAVY})`,
      backgroundPosition: '0 100%',
      backgroundSize: '100% 1.1px',
      backgroundRepeat: 'no-repeat',
      display: 'inline-block',
      verticalAlign: 'baseline',
      textTransform: 'uppercase',
    }}
  >
    {children}
  </span>
);

// SVG Badge guarantees pixel-perfect vertical & horizontal centering in html2canvas (never disappears!)
const SvgNumberBadge: React.FC<{ num: number; danger?: boolean }> = ({ num, danger }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 20 20"
    style={{ display: 'block', margin: '0 auto' }}
  >
    <rect
      x="0.75"
      y="0.75"
      width="18.5"
      height="18.5"
      rx="4.5"
      fill={danger ? '#FEE2E2' : EMERALD_SOFT}
      stroke={danger ? '#DC2626' : EMERALD}
      strokeWidth="1.1"
    />
    <text
      x="10"
      y="13.5"
      textAnchor="middle"
      fontSize="9.5"
      fontWeight="700"
      fontFamily={FONT}
      fill={danger ? '#991B1B' : EMERALD}
    >
      {num}
    </text>
  </svg>
);

// SVG DOB Box guarantees digits ALWAYS render dead-center inside every box in html2canvas
const SvgDobBox: React.FC<{ ch: string }> = ({ ch }) => (
  <svg
    width="22"
    height="24"
    viewBox="0 0 22 24"
    style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: 2.5 }}
  >
    <rect
      x="0.8"
      y="0.8"
      width="20.4"
      height="22.4"
      rx="3.5"
      fill={SURFACE}
      stroke={NAVY}
      strokeWidth="1.2"
    />
    <text
      x="11"
      y="16"
      textAnchor="middle"
      fontSize="11.5"
      fontWeight="700"
      fontFamily={FONT}
      fill={NAVY}
    >
      {ch}
    </text>
  </svg>
);

// SVG Checkbox guarantees crisp centering and checkmark rendering in html2canvas
const CheckItem: React.FC<{ checked: boolean; label: string; mr?: number }> = ({
  checked,
  label,
  mr = 14,
}) => (
  <span
    style={{
      display: 'inline-block',
      marginRight: mr,
      whiteSpace: 'nowrap',
      verticalAlign: 'middle',
    }}
  >
    <svg
      width="13"
      height="13"
      viewBox="0 0 14 14"
      style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: 5 }}
    >
      <rect
        x="0.9"
        y="0.9"
        width="12.2"
        height="12.2"
        rx="2.6"
        fill={checked ? EMERALD : '#ffffff'}
        stroke={checked ? EMERALD : NAVY}
        strokeWidth="1.3"
      />
      {checked && (
        <path
          d="M3.1 7.2L5.8 9.9L10.9 4.2"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.0"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
    <span
      style={{
        fontSize: 9.2,
        fontWeight: 700,
        color: TEXT_DARK,
        verticalAlign: 'middle',
        letterSpacing: '0.02em',
        textTransform: 'uppercase',
      }}
    >
      {label}
    </span>
  </span>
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
  const schoolName = (
    branding.isPrimary && (!rawName || /^jy\s*school$/i.test(rawName.trim()))
      ? 'SRI VENKATESWARA JY SCHOOL'
      : rawName
  ).toUpperCase();
  const schoolSub = String(schoolSettings?.schoolSubtitle || branding.tagline || '').toUpperCase();
  const schoolAddr = String(
    getEffectiveSchoolAddress(schoolSettings?.address) ||
      (!branding.isPrimary ? '' : 'OPP. HERO SHOWROOM, SVL PARADISE CAMPUS, NARASANNAPETA')
  ).toUpperCase();
  const schoolPhone = String(schoolSettings?.phone || branding.phone || '').toUpperCase();
  const schoolLogo = schoolSettings?.logoUrl || branding.logoUrl || '/logo.png';

  const yr = new Date().getFullYear();
  const academicYear = String(admission?.academicYear || `${yr}-${yr + 1}`).toUpperCase();
  const regNo = String(
    admission?.regNo ||
      `ADM-${new Date(admission?.createdAt || Date.now()).getFullYear()}-${(
        admission?.id?.slice(0, 6) || '001'
      ).toUpperCase()}`
  ).toUpperCase();

  const fmt = (d: Date) =>
    d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  const regDate = admission?.createdAt
    ? fmt(new Date(admission.createdAt))
    : fmt(new Date());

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
  const hasSiblings = siblingsList.length > 0;
  const siblingRows = hasSiblings
    ? siblingsList
    : [
        {
          name: 'NA — ONLY CHILD',
          className: '—',
          schoolName: '—',
          _only: true,
        },
      ];

  const feeAmount = admission?.admissionFee
    ? `RS. ${Number(admission.admissionFee).toLocaleString('en-IN')}`
    : '—';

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

  const address = (
    [
      admission?.doorNo ? `D.NO: ${admission.doorNo}` : null,
      admission?.village || null,
      admission?.mandal ? `MANDAL: ${admission.mandal}` : null,
      admission?.district ? `${admission.district} DIST` : null,
    ]
      .filter(Boolean)
      .join(', ') ||
    admission?.address ||
    ''
  ).toUpperCase();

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
        await new Promise((r) => setTimeout(r, 150));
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
          .slice(0, 40)
          .toUpperCase();
        pdf.save(`ADMISSION_FORM_${safeName}.pdf`);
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

  // ─── SHARED ROYAL DESIGN HELPERS ─────────────────────────────────────────
  const SectionTitle = ({ num, title }: { num: string; title: string }) => (
    <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
      <tbody>
        <tr>
          <td
            style={{
              height: 25,
              background: `linear-gradient(90deg, ${NAVY} 0%, ${NAVY_MID} 100%)`,
              borderLeft: `4px solid ${GOLD}`,
              verticalAlign: 'middle',
              textAlign: 'center',
              padding: '0 10px 1px',
            }}
          >
            <span
              style={{
                fontSize: 9,
                fontWeight: 700,
                color: GOLD_LIGHT,
                letterSpacing: '0.09em',
                marginRight: 7,
              }}
            >
              {num}
            </span>
            <span
              style={{
                fontSize: 9.8,
                fontWeight: 700,
                color: '#ffffff',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              {title}
            </span>
          </td>
        </tr>
      </tbody>
    </table>
  );

  // Every table cell strictly centered horizontally & vertically with generous breathing room
  const Cell = ({
    label,
    value,
    width,
    noRightBorder = false,
    bg,
    nowrap = false,
    valueSize = 10.5,
  }: {
    label: string;
    value?: string | null;
    width?: string;
    noRightBorder?: boolean;
    bg?: string;
    nowrap?: boolean;
    valueSize?: number;
  }) => (
    <td
      style={{
        width,
        padding: '6px 8px 8px',
        borderRight: noRightBorder ? 'none' : `1px solid ${BORDER}`,
        verticalAlign: 'middle',
        textAlign: 'center',
        background: bg || '#ffffff',
      }}
    >
      <div
        style={{
          fontSize: 7.2,
          fontWeight: 700,
          color: TEXT_MUTED,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          lineHeight: 1.3,
          marginBottom: 2,
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: valueSize,
          fontWeight: 700,
          color: TEXT_DARK,
          textTransform: 'uppercase',
          lineHeight: 1.35,
          whiteSpace: nowrap ? 'nowrap' : 'normal',
          wordBreak: nowrap ? 'normal' : 'break-word',
          minHeight: 15,
        }}
      >
        {value && String(value).trim() ? String(value).trim().toUpperCase() : '—'}
      </div>
    </td>
  );

  const pageShellStyle: React.CSSProperties = {
    width: 794,
    height: 1123,
    background: '#ffffff',
    padding: 16,
    boxSizing: 'border-box',
    fontFamily: FONT,
    color: TEXT_DARK,
    textTransform: 'uppercase',
    position: 'relative',
  };

  const outerFrameStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    border: `2px solid ${NAVY}`,
    padding: 4,
    boxSizing: 'border-box',
  };

  const innerFrameStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    border: `1.2px solid ${GOLD}`,
    padding: '16px 20px 14px',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
  };

  // ─── PAGE 1 (Exact A4 794 × 1123 px) ────────────────────────────────────
  const page1 = (
    <div ref={page1Ref} style={pageShellStyle}>
      <div style={outerFrameStyle}>
        <div style={innerFrameStyle}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {/* HEADER */}
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                tableLayout: 'fixed',
                borderBottom: `2px solid ${NAVY}`,
              }}
            >
              <tbody>
                <tr>
                  <td style={{ width: 78, paddingBottom: 10, verticalAlign: 'middle' }}>
                    <div
                      style={{
                        width: 66,
                        height: 66,
                        borderRadius: 12,
                        border: `2px solid ${GOLD}`,
                        background: GOLD_SOFT,
                        padding: 3,
                        boxSizing: 'border-box',
                        textAlign: 'center',
                      }}
                    >
                      {logoSrc ? (
                        <img
                          src={logoSrc}
                          alt="LOGO"
                          crossOrigin="anonymous"
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <span style={{ fontSize: 18, fontWeight: 700, color: NAVY, lineHeight: '56px' }}>
                          JY
                        </span>
                      )}
                    </div>
                  </td>

                  <td style={{ paddingBottom: 10, paddingLeft: 6, paddingRight: 8, verticalAlign: 'middle', textAlign: 'center' }}>
                    <div
                      style={{
                        fontSize: 18.5,
                        fontWeight: 700,
                        color: NAVY,
                        letterSpacing: '0.03em',
                        lineHeight: 1.18,
                      }}
                    >
                      {schoolName}
                    </div>
                    {schoolSub && (
                      <div
                        style={{
                          fontSize: 9.2,
                          fontWeight: 700,
                          color: EMERALD,
                          marginTop: 3,
                          letterSpacing: '0.04em',
                          lineHeight: 1.25,
                        }}
                      >
                        {schoolSub}
                      </div>
                    )}
                    <div style={{ fontSize: 8.2, color: TEXT_MUTED, marginTop: 2, lineHeight: 1.3 }}>
                      {schoolAddr}
                      {schoolPhone ? `  •  PH: ${schoolPhone}` : ''}
                    </div>
                  </td>

                  <td style={{ width: 132, paddingBottom: 10, verticalAlign: 'middle' }}>
                    <div
                      style={{
                        background: NAVY,
                        color: '#ffffff',
                        padding: '9px 8px',
                        borderRadius: 8,
                        borderTop: `3.5px solid ${GOLD}`,
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: 9.8, fontWeight: 700, letterSpacing: '0.06em', lineHeight: 1.25 }}>
                        ADMISSION FORM
                      </div>
                      <div style={{ fontSize: 8.5, color: GOLD_LIGHT, fontWeight: 700, marginTop: 3, lineHeight: 1.25 }}>
                        AY {academicYear}
                      </div>
                      <div style={{ fontSize: 7.5, color: '#CBD5E1', marginTop: 2, lineHeight: 1.2 }}>
                        PAGE 1 OF 2
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>

            {/* META STRIP */}
            <div
              style={{
                borderRadius: 8,
                border: `1.4px solid ${EMERALD_BORDER}`,
                background: EMERALD_SOFT,
                overflow: 'hidden',
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                <tbody>
                  <tr>
                    <Cell
                      label="ADMISSION NUMBER"
                      value={regNo}
                      width="38%"
                      bg={EMERALD_SOFT}
                      nowrap
                      valueSize={11.5}
                    />
                    <Cell
                      label="DATE OF ADMISSION"
                      value={regDate}
                      width="31%"
                      bg={EMERALD_SOFT}
                      nowrap
                      valueSize={11.5}
                    />
                    <Cell
                      label="CLASS APPLIED FOR"
                      value={admission.classApplied || '—'}
                      width="31%"
                      bg={EMERALD_SOFT}
                      noRightBorder
                      nowrap
                      valueSize={11.5}
                    />
                  </tr>
                </tbody>
              </table>
            </div>

            {/* SECTION 01: STUDENT INFORMATION */}
            <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 8, overflow: 'hidden' }}>
              <SectionTitle num="01" title="STUDENT INFORMATION" />
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', background: '#ffffff' }}>
                <tbody>
                  <tr>
                    <td style={{ padding: 0, verticalAlign: 'top' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                        <tbody>
                          <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                            <Cell
                              label="FULL NAME OF THE STUDENT (CAPITAL LETTERS)"
                              value={admission.studentName}
                              noRightBorder
                              valueSize={12}
                            />
                          </tr>
                        </tbody>
                      </table>
                      <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                        <tbody>
                          <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                            <td style={{ width: '43%', padding: '7px 6px 8px', borderRight: `1px solid ${BORDER}`, textAlign: 'center', verticalAlign: 'middle' }}>
                              <div style={{ fontSize: 7.2, fontWeight: 700, color: TEXT_MUTED, letterSpacing: '0.06em', marginBottom: 5 }}>
                                GENDER
                              </div>
                              <div>
                                <CheckItem checked={isBoy} label="BOY / MALE" mr={10} />
                                <CheckItem checked={isGirl} label="GIRL / FEMALE" mr={0} />
                              </div>
                            </td>
                            <td style={{ width: '57%', padding: '7px 6px 8px', textAlign: 'center', verticalAlign: 'middle' }}>
                              <div style={{ fontSize: 7.2, fontWeight: 700, color: TEXT_MUTED, letterSpacing: '0.06em', marginBottom: 5 }}>
                                DATE OF BIRTH (DD / MM / YYYY)
                              </div>
                              <div style={{ whiteSpace: 'nowrap' }}>
                                {dobBoxes.map((ch, i) => (
                                  <React.Fragment key={i}>
                                    <SvgDobBox ch={ch} />
                                    {(i === 1 || i === 3) && (
                                      <span
                                        style={{
                                          display: 'inline-block',
                                          fontSize: 12,
                                          fontWeight: 700,
                                          color: EMERALD,
                                          marginRight: 3,
                                          verticalAlign: 'middle',
                                        }}
                                      >
                                        /
                                      </span>
                                    )}
                                  </React.Fragment>
                                ))}
                              </div>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                      <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                        <tbody>
                          <tr>
                            <Cell label="MOTHER TONGUE" value={admission.motherTongue} width="43%" />
                            <Cell label="STUDENT AADHAAR NUMBER" value={admission.aadharNo} width="57%" noRightBorder nowrap />
                          </tr>
                        </tbody>
                      </table>
                    </td>

                    {/* Student Photo Cell */}
                    <td
                      style={{
                        width: 132,
                        padding: '8px 10px',
                        background: SURFACE,
                        borderLeft: `1px solid ${BORDER}`,
                        verticalAlign: 'middle',
                        textAlign: 'center',
                      }}
                    >
                      <div
                        style={{
                          width: 102,
                          height: 122,
                          borderRadius: 7,
                          border: `1.6px solid ${NAVY}`,
                          background: '#ffffff',
                          padding: 3,
                          margin: '0 auto',
                          boxSizing: 'border-box',
                          overflow: 'hidden',
                        }}
                      >
                        {studentPhoto ? (
                          <img
                            src={studentPhoto}
                            alt="STUDENT"
                            crossOrigin="anonymous"
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              objectPosition: 'center top',
                              borderRadius: 4,
                              display: 'block',
                            }}
                          />
                        ) : (
                          <table style={{ width: '100%', height: '100%', borderCollapse: 'collapse' }}>
                            <tbody>
                              <tr>
                                <td style={{ textAlign: 'center', verticalAlign: 'middle', fontSize: 8, color: '#94A3B8', fontWeight: 700, lineHeight: 1.45 }}>
                                  AFFIX
                                  <br />
                                  PASSPORT
                                  <br />
                                  PHOTO
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        )}
                      </div>
                      <div style={{ fontSize: 7.2, fontWeight: 700, color: NAVY, marginTop: 5, letterSpacing: '0.06em' }}>
                        STUDENT PHOTO
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* SECTION 02: PARENT / GUARDIAN INFORMATION */}
            <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 8, overflow: 'hidden' }}>
              <SectionTitle num="02" title="PARENT / GUARDIAN INFORMATION" />
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', background: '#ffffff' }}>
                <thead>
                  <tr style={{ background: GOLD_SOFT, borderBottom: `1px solid ${BORDER}` }}>
                    <th style={{ width: '50%', padding: '5px 8px 6px', borderRight: `1px solid ${BORDER}`, textAlign: 'center', fontSize: 8.2, fontWeight: 700, color: NAVY, letterSpacing: '0.07em' }}>
                      FATHER&apos;S DETAILS
                    </th>
                    <th style={{ width: '50%', padding: '5px 8px 6px', textAlign: 'center', fontSize: 8.2, fontWeight: 700, color: NAVY, letterSpacing: '0.07em' }}>
                      MOTHER&apos;S DETAILS
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <Cell label="FATHER'S NAME" value={admission.fatherName} width="50%" />
                    <Cell label="MOTHER'S NAME" value={admission.motherName} width="50%" noRightBorder />
                  </tr>
                  <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <Cell label="OCCUPATION" value={admission.fatherOccupation} width="50%" />
                    <Cell label="OCCUPATION" value={admission.motherOccupation} width="50%" noRightBorder />
                  </tr>
                  <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <Cell label="AADHAAR NUMBER" value={admission.fatherAadhar} width="50%" nowrap />
                    <Cell label="AADHAAR NUMBER" value={admission.motherAadhar} width="50%" noRightBorder nowrap />
                  </tr>
                  <tr>
                    <Cell label="MOBILE NUMBER" value={admission.fatherPhone || admission.phone} width="50%" nowrap />
                    <Cell label="MOBILE NUMBER" value={admission.motherPhone || admission.alternatePhone} width="50%" noRightBorder nowrap />
                  </tr>
                </tbody>
              </table>
            </div>

            {/* SECTION 03: PERSONAL, ADDRESS & PREVIOUS SCHOOL */}
            <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 8, overflow: 'hidden' }}>
              <SectionTitle num="03" title="PERSONAL, ADDRESS & PREVIOUS SCHOOL DETAILS" />
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', background: '#ffffff' }}>
                <tbody>
                  <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <Cell label="NATIONALITY" value={admission.nationality || 'INDIAN'} width="18%" valueSize={9.6} />
                    <Cell label="STATE" value={admission.state} width="24%" valueSize={9.6} />
                    <Cell label="RELIGION" value={admission.religion} width="18%" valueSize={9.6} />
                    <Cell label="CASTE" value={admission.caste} width="15%" valueSize={9.6} />
                    <Cell label="SUB-CASTE" value={admission.subCaste} width="25%" noRightBorder valueSize={9.6} />
                  </tr>
                </tbody>
              </table>
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', background: '#ffffff' }}>
                <tbody>
                  <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <Cell
                      label="COMPLETE RESIDENTIAL ADDRESS"
                      value={address}
                      noRightBorder
                      valueSize={10.2}
                    />
                  </tr>
                </tbody>
              </table>
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', background: '#ffffff' }}>
                <tbody>
                  <tr>
                    <Cell label="PREVIOUS SCHOOL STUDIED" value={admission.previousSchool} width="60%" />
                    <Cell
                      label={`ANNUAL FEE FIXED (${academicYear})`}
                      value={feeAmount}
                      width="40%"
                      noRightBorder
                      bg={EMERALD_SOFT}
                      nowrap
                      valueSize={14}
                    />
                  </tr>
                </tbody>
              </table>
            </div>

            {/* PAGE 1 SIGNATURES (Extra space so ZERO overlap with CUT HERE) */}
            <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', marginTop: 34, marginBottom: 4 }}>
              <tbody>
                <tr>
                  <td style={{ width: '38%', textAlign: 'center', borderTop: `1.4px solid ${NAVY}`, paddingTop: 6, fontSize: 8.8, fontWeight: 700, color: NAVY, letterSpacing: '0.05em' }}>
                    SIGNATURE OF PARENT / GUARDIAN
                  </td>
                  <td style={{ width: '24%' }} />
                  <td style={{ width: '38%', textAlign: 'center', borderTop: `1.4px solid ${NAVY}`, paddingTop: 6, fontSize: 8.8, fontWeight: 700, color: NAVY, letterSpacing: '0.05em' }}>
                    SIGNATURE OF PRINCIPAL
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* TEAR-OFF ACKNOWLEDGEMENT SLIP (Ample breathing space above dashed cut line) */}
          <div style={{ marginTop: 14 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 10 }}>
              <tbody>
                <tr>
                  <td style={{ borderTop: `1.4px dashed ${EMERALD}`, width: '29%' }} />
                  <td style={{ textAlign: 'center', fontSize: 8, fontWeight: 700, letterSpacing: '0.1em', color: EMERALD, padding: '0 8px', whiteSpace: 'nowrap' }}>
                    ✂ CUT HERE — PARENT ACKNOWLEDGEMENT SLIP
                  </td>
                  <td style={{ borderTop: `1.4px dashed ${EMERALD}`, width: '29%' }} />
                </tr>
              </tbody>
            </table>

            <div style={{ border: `1.6px solid ${NAVY}`, borderRadius: 8, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                <tbody>
                  <tr>
                    <td
                      style={{
                        width: '72%',
                        background: `linear-gradient(90deg, ${NAVY} 0%, ${NAVY_MID} 100%)`,
                        borderBottom: `3px solid ${GOLD}`,
                        padding: '6px 12px 7px',
                        verticalAlign: 'middle',
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: '#ffffff',
                        letterSpacing: '0.03em',
                      }}
                    >
                      {schoolName}
                      <span style={{ fontSize: 8, fontWeight: 700, color: GOLD_LIGHT, marginLeft: 8 }}>
                        • ACKNOWLEDGEMENT SLIP
                      </span>
                    </td>
                    <td
                      style={{
                        width: '28%',
                        background: NAVY_MID,
                        borderBottom: `3px solid ${GOLD}`,
                        padding: '6px 12px 7px',
                        textAlign: 'right',
                        verticalAlign: 'middle',
                        fontSize: 9.2,
                        fontWeight: 700,
                        color: GOLD_LIGHT,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {regNo}
                    </td>
                  </tr>
                </tbody>
              </table>
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', background: '#ffffff' }}>
                <tbody>
                  <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <Cell label="STUDENT NAME" value={admission.studentName} width="46%" valueSize={10.2} />
                    <Cell label="CLASS APPLIED" value={admission.classApplied} width="26%" nowrap valueSize={10.2} />
                    <Cell label="DATE" value={regDate} width="28%" noRightBorder nowrap valueSize={10.2} />
                  </tr>
                  <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <Cell label="FATHER'S NAME" value={admission.fatherName} width="46%" valueSize={10.2} />
                    <Cell label={`ANNUAL FEE FIXED (${academicYear})`} value={feeAmount} width="54%" noRightBorder bg={EMERALD_SOFT} nowrap valueSize={12} />
                  </tr>
                </tbody>
              </table>
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', background: SURFACE }}>
                <tbody>
                  <tr>
                    <td style={{ padding: '24px 12px 8px', width: '34%', verticalAlign: 'bottom' }}>
                      <div style={{ borderTop: `1.2px solid ${NAVY}`, paddingTop: 4, textAlign: 'center', fontSize: 8, fontWeight: 700, color: NAVY }}>
                        PARENT SIGNATURE
                      </div>
                    </td>
                    <td style={{ padding: '24px 8px 9px', width: '32%', textAlign: 'center', verticalAlign: 'bottom', fontSize: 7.5, fontWeight: 700, color: TEXT_MUTED }}>
                      RETAIN FOR FUTURE REFERENCE
                    </td>
                    <td style={{ padding: '24px 12px 8px', width: '34%', verticalAlign: 'bottom' }}>
                      <div style={{ borderTop: `1.2px solid ${NAVY}`, paddingTop: 4, textAlign: 'center', fontSize: 8, fontWeight: 700, color: NAVY }}>
                        PRINCIPAL SIGNATURE &amp; SEAL
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // ─── PAGE 2 (Exact A4 794 × 1123 px) ────────────────────────────────────
  const page2 = (
    <div ref={page2Ref} style={pageShellStyle}>
      <div style={outerFrameStyle}>
        <div style={innerFrameStyle}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* COMPACT PAGE 2 HEADER */}
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                tableLayout: 'fixed',
                borderBottom: `2px solid ${NAVY}`,
              }}
            >
              <tbody>
                <tr>
                  <td style={{ width: '70%', paddingBottom: 8, verticalAlign: 'middle' }}>
                    <div style={{ fontSize: 14.5, fontWeight: 700, color: NAVY, letterSpacing: '0.03em', lineHeight: 1.2 }}>
                      {schoolName}
                    </div>
                    <div style={{ fontSize: 8.5, color: TEXT_MUTED, fontWeight: 700, marginTop: 2 }}>
                      TERMS, DECLARATION &amp; OFFICIAL RECORD  •  APPLICANT: <strong style={{ color: NAVY }}>{String(admission.studentName || '—').toUpperCase()}</strong>
                    </div>
                  </td>
                  <td style={{ width: '30%', paddingBottom: 8, textAlign: 'right', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: EMERALD, lineHeight: 1.25 }}>
                      {regNo}
                    </div>
                    <div style={{ fontSize: 8, color: TEXT_MUTED, fontWeight: 700, marginTop: 2 }}>
                      AY {academicYear}  •  PAGE 2 OF 2
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>

            {/* SECTION 04: SIBLING DETAILS */}
            <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 8, overflow: 'hidden' }}>
              <SectionTitle num="04" title="SIBLING DETAILS" />
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', fontSize: 9.5 }}>
                <thead>
                  <tr style={{ background: GOLD_SOFT }}>
                    <th style={{ padding: '7px 6px', borderBottom: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, width: '10%', fontSize: 7.8, fontWeight: 700, color: NAVY, textAlign: 'center', verticalAlign: 'middle' }}>
                      S.NO
                    </th>
                    <th style={{ padding: '7px 8px', borderBottom: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, width: '35%', fontSize: 7.8, fontWeight: 700, color: NAVY, textAlign: 'center', verticalAlign: 'middle' }}>
                      SIBLING NAME
                    </th>
                    <th style={{ padding: '7px 8px', borderBottom: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, width: '20%', fontSize: 7.8, fontWeight: 700, color: NAVY, textAlign: 'center', verticalAlign: 'middle' }}>
                      CLASS / GRADE
                    </th>
                    <th style={{ padding: '7px 8px', borderBottom: `1px solid ${BORDER}`, width: '35%', fontSize: 7.8, fontWeight: 700, color: NAVY, textAlign: 'center', verticalAlign: 'middle' }}>
                      SCHOOL CURRENTLY STUDYING
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {siblingRows.map((sib: any, idx: number) => (
                    <tr key={idx}>
                      <td style={{ padding: '8px 6px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, textAlign: 'center', verticalAlign: 'middle', fontWeight: 700, color: TEXT_MUTED }}>
                        {sib._only ? '—' : idx + 1}
                      </td>
                      <td style={{ padding: '8px 8px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, textAlign: 'center', verticalAlign: 'middle', fontWeight: 700, color: sib._only ? TEXT_MUTED : TEXT_DARK }}>
                        {String(sib.name || '—').toUpperCase()}
                      </td>
                      <td style={{ padding: '8px 8px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, textAlign: 'center', verticalAlign: 'middle', fontWeight: 700 }}>
                        {String(sib.className || '—').toUpperCase()}
                      </td>
                      <td style={{ padding: '8px 8px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, textAlign: 'center', verticalAlign: 'middle', fontWeight: 700 }}>
                        {String(sib.schoolName || '—').toUpperCase()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* SECTION 05: TERMS & CONDITIONS (SVG Numbers 1-10 ALWAYS Visible & Centered!) */}
            <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 8, overflow: 'hidden' }}>
              <SectionTitle num="05" title="TERMS & CONDITIONS (RULES & REGULATIONS)" />
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', background: '#ffffff' }}>
                <tbody>
                  {TERMS.map((rule, idx) => {
                    const isLast = idx === TERMS.length - 1;
                    return (
                      <tr key={idx}>
                        <td
                          style={{
                            width: 34,
                            padding: idx === 0 ? '9px 0 4px 10px' : isLast ? '4px 0 10px 10px' : '4px 0 4px 10px',
                            verticalAlign: 'middle',
                            textAlign: 'center',
                          }}
                        >
                          <SvgNumberBadge num={idx + 1} danger={isLast} />
                        </td>
                        <td
                          style={{
                            padding: idx === 0 ? '9px 12px 4px 4px' : isLast ? '4px 12px 10px 4px' : '4px 12px 4px 4px',
                            verticalAlign: 'middle',
                            fontSize: 8.8,
                            lineHeight: 1.4,
                            color: isLast ? '#991B1B' : '#1E293B',
                            fontWeight: isLast ? 700 : 400,
                            letterSpacing: '0.015em',
                          }}
                        >
                          {rule.toUpperCase()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* SECTION 06: DECLARATION */}
            <div style={{ border: `1.4px solid ${EMERALD_BORDER}`, borderRadius: 8, overflow: 'hidden', background: EMERALD_SOFT }}>
              <SectionTitle num="06" title="DECLARATION BY PARENT / GUARDIAN" />
              <div style={{ padding: '12px 16px 14px' }}>
                <p style={{ margin: 0, fontSize: 9.2, lineHeight: 1.85, color: '#1E293B', textAlign: 'justify', letterSpacing: '0.015em' }}>
                  I,{' '}
                  <UnderlineField>
                    {admission.fatherName || admission.motherName || '______________________'}
                  </UnderlineField>
                  , PARENT / GUARDIAN OF{' '}
                  <UnderlineField>
                    {admission.studentName || '______________________'}
                  </UnderlineField>
                  , HEREBY DECLARE THAT IF MY WARD IS ADMITTED, I WILL SEND MY CHILD REGULARLY TO SCHOOL ON TIME WITH NECESSARY BOOKS AND UNIFORM, AND PAY ALL FEES AS SCHEDULED. I AGREE TO ABIDE BY ALL RULES AND REGULATIONS OF THE INSTITUTION. I ALSO TAKE FULL RESPONSIBILITY FOR MY CHILD OUTSIDE SCHOOL HOURS AND CONFIRM THAT ALL PARTICULARS FURNISHED ABOVE ARE TRUE AND ACCURATE.
                </p>
                <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', marginTop: 26 }}>
                  <tbody>
                    <tr>
                      <td style={{ width: '62%', verticalAlign: 'bottom', fontSize: 9, fontWeight: 700, color: NAVY }}>
                        <span style={{ marginRight: 18 }}>
                          PLACE: <UnderlineField>{admission.village || '____________'}</UnderlineField>
                        </span>
                        <span>
                          DATE: <UnderlineField>{regDate}</UnderlineField>
                        </span>
                      </td>
                      <td style={{ width: '38%', verticalAlign: 'bottom' }}>
                        <div style={{ borderTop: `1.4px solid ${NAVY}`, paddingTop: 5, textAlign: 'center', fontSize: 8.2, fontWeight: 700, color: NAVY }}>
                          SIGNATURE OF PARENT / GUARDIAN
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* SECTION 07: FEE SCHEDULE */}
            <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 8, overflow: 'hidden' }}>
              <SectionTitle num="07" title="FEE PAYMENT SCHEDULE (3 TERMS)" />
              <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 10, tableLayout: 'fixed', background: '#ffffff' }}>
                <tbody>
                  <tr>
                    {[
                      { term: '1ST TERM', due: 'AUGUST 1ST WEEK', note: 'OPENING & TUITION' },
                      { term: '2ND TERM', due: 'NOVEMBER 1ST WEEK', note: 'MID-YEAR INSTALLMENT' },
                      { term: '3RD TERM', due: 'BEFORE SANKRANTI HOLIDAYS', note: 'FINAL INSTALLMENT' },
                    ].map((item, i) => (
                      <td
                        key={i}
                        style={{
                          width: '33.33%',
                          background: SURFACE,
                          border: `1px solid ${BORDER}`,
                          borderTop: `3.5px solid ${i === 1 ? GOLD : EMERALD}`,
                          borderRadius: 7,
                          padding: '10px 6px 11px',
                          textAlign: 'center',
                          verticalAlign: 'middle',
                        }}
                      >
                        <div style={{ fontSize: 10, fontWeight: 700, color: NAVY, letterSpacing: '0.05em', lineHeight: 1.3 }}>
                          {item.term}
                        </div>
                        <div style={{ fontSize: 9, fontWeight: 700, color: EMERALD, marginTop: 3, lineHeight: 1.3 }}>
                          {item.due}
                        </div>
                        <div style={{ fontSize: 7.5, color: TEXT_MUTED, marginTop: 2, lineHeight: 1.3 }}>
                          {item.note}
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* SECTION 08: OFFICE USE ONLY */}
            <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 8, overflow: 'hidden' }}>
              <SectionTitle num="08" title="FOR OFFICE USE ONLY (CHECKLIST & APPROVAL)" />
              <div style={{ padding: '12px 14px 12px', background: '#ffffff' }}>
                <div style={{ marginBottom: 11, textAlign: 'center', lineHeight: 2 }}>
                  <CheckItem checked={false} label="BIRTH CERTIFICATE" mr={12} />
                  <CheckItem checked={false} label="TRANSFER CERT. (TC)" mr={12} />
                  <CheckItem checked={false} label="AADHAAR COPY" mr={12} />
                  <CheckItem checked={false} label="PHOTOS (2)" mr={12} />
                  <CheckItem checked={false} label="CASTE CERTIFICATE" mr={0} />
                </div>
                <div style={{ padding: '8px 12px', background: SURFACE, borderRadius: 7, border: `1px solid ${BORDER}` }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                    <tbody>
                      <tr>
                        <td style={{ width: '68%', verticalAlign: 'middle', textAlign: 'center' }}>
                          <CheckItem checked={false} label="APPROVED" mr={14} />
                          <CheckItem checked={false} label="WAITLISTED" mr={14} />
                          <CheckItem checked={false} label="PENDING DOCS" mr={0} />
                        </td>
                        <td style={{ width: '32%', textAlign: 'center', verticalAlign: 'middle', fontSize: 9.5, fontWeight: 700, color: NAVY, whiteSpace: 'nowrap', borderLeft: `1px solid ${BORDER}`, paddingLeft: 8 }}>
                          FEE FIXED: <strong style={{ color: EMERALD }}>{feeAmount}</strong>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', marginTop: 32 }}>
                  <tbody>
                    <tr>
                      <td style={{ width: '30%', textAlign: 'center', borderTop: `1.2px solid ${NAVY}`, paddingTop: 5, fontSize: 8.2, fontWeight: 700, color: NAVY }}>
                        OFFICE CLERK
                      </td>
                      <td style={{ width: '34%', textAlign: 'center', verticalAlign: 'bottom', fontSize: 8.5, fontWeight: 700, color: TEXT_MUTED, paddingBottom: 3 }}>
                        DATE: {regDate}
                      </td>
                      <td style={{ width: '36%', textAlign: 'center', borderTop: `1.4px solid ${NAVY}`, paddingTop: 5, fontSize: 8.2, fontWeight: 700, color: NAVY }}>
                        PRINCIPAL SIGNATURE &amp; SEAL
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* FOOTER */}
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', borderTop: `1px solid ${BORDER}` }}>
            <tbody>
              <tr>
                <td style={{ paddingTop: 7, fontSize: 7.8, color: TEXT_MUTED, fontWeight: 700, width: '46%', textAlign: 'left' }}>
                  {schoolName} • OFFICIAL RECORD
                </td>
                <td style={{ paddingTop: 7, fontSize: 7.8, color: TEXT_MUTED, fontWeight: 700, width: '34%', textAlign: 'center' }}>
                  APP ID: {regNo}
                </td>
                <td style={{ paddingTop: 7, fontSize: 7.8, color: TEXT_MUTED, fontWeight: 700, width: '20%', textAlign: 'right' }}>
                  PAGE 2 OF 2
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return createPortal(
    <>
      <div className="fixed bottom-5 right-5 z-[9999] bg-[#0B1F54] text-white px-4 py-2.5 rounded-xl shadow-xl border border-amber-400/50 flex items-center gap-2.5 text-xs font-bold">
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
