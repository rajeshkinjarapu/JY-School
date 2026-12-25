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

// Executive School Palette (Royal Navy + Refined Emerald + Warm Gold)
const NAVY = '#0B1F54';
const NAVY_LIGHT = '#163585';
const EMERALD = '#059669';
const EMERALD_DARK = '#047857';
const EMERALD_SOFT = '#ECFDF5';
const EMERALD_BORDER = '#A7F3D0';
const GOLD = '#D97706';
const SURFACE = '#F4F7FC';
const BORDER = '#CBD5E1';
const TEXT_DARK = '#0F172A';
const TEXT_MUTED = '#475569';
const FONT = 'Arial, Helvetica, "Segoe UI", sans-serif';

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

// html2canvas-safe underline span (background gradient sits strictly below baseline, never strikes through text)
const UnderlineField: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span
    style={{
      fontWeight: 800,
      color: NAVY,
      paddingLeft: 6,
      paddingRight: 6,
      paddingBottom: 3,
      lineHeight: 1.4,
      backgroundImage: `linear-gradient(${NAVY}, ${NAVY})`,
      backgroundPosition: '0 100%',
      backgroundSize: '100% 1.2px',
      backgroundRepeat: 'no-repeat',
      display: 'inline-block',
      verticalAlign: 'baseline',
    }}
  >
    {children}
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
  const schoolName =
    branding.isPrimary && (!rawName || /^jy\s*school$/i.test(rawName.trim()))
      ? 'SRI VENKATESWARA JY SCHOOL'
      : rawName;
  const schoolSub = schoolSettings?.schoolSubtitle || branding.tagline;
  const schoolAddr =
    getEffectiveSchoolAddress(schoolSettings?.address) ||
    (!branding.isPrimary ? '' : 'Opp. Hero Showroom, SVL Paradise Campus, Narasannapeta');
  const schoolPhone = schoolSettings?.phone || branding.phone || '';
  const schoolLogo = schoolSettings?.logoUrl || branding.logoUrl || '/logo.png';

  const yr = new Date().getFullYear();
  const academicYear = admission?.academicYear || `${yr}-${yr + 1}`;
  const regNo =
    admission?.regNo ||
    `ADM-${new Date(admission?.createdAt || Date.now()).getFullYear()}-${(
      admission?.id?.slice(0, 6) || '001'
    ).toUpperCase()}`;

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
          name: 'NA — Only Child',
          className: '—',
          schoolName: '—',
          _only: true,
        },
      ];

  const feeAmount = admission?.admissionFee
    ? `Rs. ${Number(admission.admissionFee).toLocaleString('en-IN')}`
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

  const address =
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

  // Auto-generate & download 2-page A4 PDF immediately (zero preview modal)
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

  // ─── HTML2CANVAS-SAFE DESIGN HELPERS ─────────────────────────────────────
  const SectionTitle = ({ num, title }: { num: string; title: string }) => (
    <div
      style={{
        display: 'table',
        width: '100%',
        height: 28,
        background: `linear-gradient(90deg, ${NAVY} 0%, ${NAVY_LIGHT} 100%)`,
        borderLeft: `4px solid ${GOLD}`,
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'table-cell',
          verticalAlign: 'middle',
          paddingLeft: 12,
          paddingRight: 12,
          paddingBottom: 1,
        }}
      >
        <span
          style={{
            fontSize: 9.5,
            fontWeight: 900,
            color: '#FDE68A',
            letterSpacing: '0.06em',
            marginRight: 8,
            verticalAlign: 'middle',
          }}
        >
          {num}
        </span>
        <span
          style={{
            fontSize: 10.5,
            fontWeight: 800,
            color: '#ffffff',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            verticalAlign: 'middle',
          }}
        >
          {title}
        </span>
      </div>
    </div>
  );

  // Zero overflow:hidden on text wrappers so html2canvas NEVER slices the bottom of letters!
  const Cell = ({
    label,
    value,
    width,
    mono = false,
    noRightBorder = false,
    bg,
  }: {
    label: string;
    value?: string | null;
    width?: string;
    mono?: boolean;
    noRightBorder?: boolean;
    bg?: string;
  }) => (
    <td
      style={{
        width,
        padding: '7px 11px 9px',
        borderRight: noRightBorder ? 'none' : `1px solid ${BORDER}`,
        verticalAlign: 'top',
        background: bg || '#ffffff',
      }}
    >
      <div
        style={{
          fontSize: 7.5,
          fontWeight: 800,
          color: TEXT_MUTED,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          lineHeight: 1.3,
          marginBottom: 3,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: TEXT_DARK,
          fontFamily: mono ? '"Courier New", monospace' : FONT,
          textTransform: mono ? 'none' : 'uppercase',
          lineHeight: 1.38,
          wordBreak: 'break-word',
          minHeight: 16,
          paddingBottom: 1,
        }}
      >
        {value && String(value).trim() ? String(value).trim() : '—'}
      </div>
    </td>
  );

  const CheckItem = ({ checked, label }: { checked: boolean; label: string }) => (
    <span
      style={{
        display: 'inline-block',
        marginRight: 16,
        whiteSpace: 'nowrap',
        verticalAlign: 'middle',
      }}
    >
      <span
        style={{
          display: 'inline-block',
          width: 13,
          height: 13,
          borderRadius: 3,
          border: `1.6px solid ${checked ? EMERALD : '#94A3B8'}`,
          background: checked ? EMERALD : '#ffffff',
          textAlign: 'center',
          verticalAlign: 'middle',
          marginRight: 6,
          position: 'relative',
          boxSizing: 'border-box',
        }}
      >
        {checked && (
          <svg
            width="9"
            height="9"
            viewBox="0 0 12 12"
            style={{
              display: 'block',
              margin: '0.5px auto 0',
            }}
          >
            <path
              d="M2.2 6.4L4.8 9L9.8 3.2"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
      <span
        style={{
          fontSize: 10,
          fontWeight: 700,
          color: TEXT_DARK,
          lineHeight: 1.3,
          verticalAlign: 'middle',
        }}
      >
        {label}
      </span>
    </span>
  );

  // ─── PAGE 1 (794 x 1123 px = A4 Portrait @ 96dpi) ────────────────────────
  const page1 = (
    <div
      ref={page1Ref}
      style={{
        width: 794,
        height: 1123,
        background: '#ffffff',
        padding: '28px 34px 24px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: FONT,
        color: TEXT_DARK,
        boxSizing: 'border-box',
        position: 'relative',
      }}
    >
      {/* Top Executive Accent Strip */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 8,
          background: `linear-gradient(90deg, ${NAVY} 0%, ${GOLD} 52%, ${EMERALD} 100%)`,
        }}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
        {/* HEADER */}
        <div
          style={{
            display: 'table',
            width: '100%',
            paddingBottom: 12,
            borderBottom: `2.5px solid ${NAVY}`,
          }}
        >
          <div style={{ display: 'table-cell', width: 78, verticalAlign: 'middle' }}>
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: 14,
                border: `2px solid ${GOLD}`,
                background: SURFACE,
                padding: 4,
                boxSizing: 'border-box',
                textAlign: 'center',
              }}
            >
              {logoSrc ? (
                <img
                  src={logoSrc}
                  alt="Logo"
                  crossOrigin="anonymous"
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              ) : (
                <span style={{ fontSize: 18, fontWeight: 900, color: NAVY, lineHeight: '56px' }}>
                  JY
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'table-cell', verticalAlign: 'middle', paddingRight: 12 }}>
            <div
              style={{
                fontSize: 20,
                fontWeight: 900,
                color: NAVY,
                letterSpacing: '0.02em',
                lineHeight: 1.15,
                textTransform: 'uppercase',
              }}
            >
              {schoolName}
            </div>
            {schoolSub && (
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: EMERALD_DARK,
                  marginTop: 3,
                  lineHeight: 1.25,
                }}
              >
                {schoolSub}
              </div>
            )}
            <div style={{ fontSize: 9, color: TEXT_MUTED, marginTop: 2, lineHeight: 1.3 }}>
              {schoolAddr}
              {schoolPhone ? `  •  Ph: ${schoolPhone}` : ''}
            </div>
          </div>

          <div style={{ display: 'table-cell', width: 142, verticalAlign: 'middle' }}>
            <div
              style={{
                background: NAVY,
                color: '#ffffff',
                padding: '10px 12px',
                borderRadius: 10,
                borderTop: `4px solid ${GOLD}`,
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.07em', lineHeight: 1.25 }}>
                ADMISSION FORM
              </div>
              <div style={{ fontSize: 9, color: '#FDE68A', fontWeight: 800, marginTop: 3, lineHeight: 1.25 }}>
                AY {academicYear}
              </div>
              <div style={{ fontSize: 8, color: '#CBD5E1', marginTop: 2, lineHeight: 1.2 }}>
                Page 1 of 2
              </div>
            </div>
          </div>
        </div>

        {/* META STRIP */}
        <div
          style={{
            borderRadius: 9,
            border: `1.5px solid ${EMERALD_BORDER}`,
            background: EMERALD_SOFT,
            overflow: 'hidden',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td style={{ width: '38%', padding: '8px 14px 10px', borderRight: `1px solid ${EMERALD_BORDER}`, verticalAlign: 'middle' }}>
                  <div style={{ fontSize: 7.5, fontWeight: 800, color: EMERALD_DARK, letterSpacing: '0.06em', textTransform: 'uppercase', lineHeight: 1.25 }}>
                    Admission Number
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 900, color: NAVY, fontFamily: '"Courier New", monospace', marginTop: 2, lineHeight: 1.3 }}>
                    {regNo}
                  </div>
                </td>
                <td style={{ width: '31%', padding: '8px 14px 10px', borderRight: `1px solid ${EMERALD_BORDER}`, verticalAlign: 'middle' }}>
                  <div style={{ fontSize: 7.5, fontWeight: 800, color: EMERALD_DARK, letterSpacing: '0.06em', textTransform: 'uppercase', lineHeight: 1.25 }}>
                    Date of Admission
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: NAVY, marginTop: 2, lineHeight: 1.3 }}>
                    {regDate}
                  </div>
                </td>
                <td style={{ width: '31%', padding: '8px 14px 10px', verticalAlign: 'middle' }}>
                  <div style={{ fontSize: 7.5, fontWeight: 800, color: EMERALD_DARK, letterSpacing: '0.06em', textTransform: 'uppercase', lineHeight: 1.25 }}>
                    Class Applied For
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 900, color: NAVY, marginTop: 2, textTransform: 'uppercase', lineHeight: 1.3 }}>
                    {admission.classApplied || '—'}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION 01: STUDENT DETAILS */}
        <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
          <SectionTitle num="01" title="Student Information" />
          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#ffffff' }}>
            <tbody>
              <tr>
                <td style={{ padding: 0, verticalAlign: 'top' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                        <Cell label="Full Name of the Student (Capital Letters)" value={admission.studentName} noRightBorder />
                      </tr>
                    </tbody>
                  </table>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                        <td style={{ width: '44%', padding: '8px 11px 10px', borderRight: `1px solid ${BORDER}`, verticalAlign: 'top' }}>
                          <div style={{ fontSize: 7.5, fontWeight: 800, color: TEXT_MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6, lineHeight: 1.25 }}>
                            Gender
                          </div>
                          <div>
                            <CheckItem checked={isBoy} label="Boy / Male" />
                            <CheckItem checked={isGirl} label="Girl / Female" />
                          </div>
                        </td>
                        <td style={{ width: '56%', padding: '8px 11px 10px', verticalAlign: 'top' }}>
                          <div style={{ fontSize: 7.5, fontWeight: 800, color: TEXT_MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5, lineHeight: 1.25 }}>
                            Date of Birth (DD / MM / YYYY)
                          </div>
                          <div style={{ whiteSpace: 'nowrap' }}>
                            {dobBoxes.map((ch, i) => (
                              <React.Fragment key={i}>
                                <span
                                  style={{
                                    display: 'inline-table',
                                    width: 21,
                                    height: 23,
                                    border: `1.3px solid ${NAVY}`,
                                    borderRadius: 4,
                                    background: SURFACE,
                                    marginRight: 3,
                                    verticalAlign: 'middle',
                                    boxSizing: 'border-box',
                                  }}
                                >
                                  <span
                                    style={{
                                      display: 'table-cell',
                                      textAlign: 'center',
                                      verticalAlign: 'middle',
                                      fontSize: 11,
                                      fontWeight: 900,
                                      color: NAVY,
                                      paddingBottom: 1,
                                    }}
                                  >
                                    {ch}
                                  </span>
                                </span>
                                {(i === 1 || i === 3) && (
                                  <span
                                    style={{
                                      display: 'inline-block',
                                      fontSize: 12,
                                      fontWeight: 900,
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
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      <tr>
                        <Cell label="Mother Tongue" value={admission.motherTongue} width="44%" />
                        <Cell label="Student Aadhaar Number" value={admission.aadharNo} width="56%" mono noRightBorder />
                      </tr>
                    </tbody>
                  </table>
                </td>

                {/* Student Photo Cell */}
                <td
                  style={{
                    width: 136,
                    padding: '10px 12px',
                    background: SURFACE,
                    borderLeft: `1px solid ${BORDER}`,
                    verticalAlign: 'middle',
                    textAlign: 'center',
                  }}
                >
                  <div
                    style={{
                      width: 106,
                      height: 128,
                      borderRadius: 8,
                      border: `1.8px solid ${NAVY}`,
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
                        alt="Student"
                        crossOrigin="anonymous"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          objectPosition: 'center top',
                          borderRadius: 5,
                          display: 'block',
                        }}
                      />
                    ) : (
                      <div style={{ display: 'table', width: '100%', height: '100%' }}>
                        <span
                          style={{
                            display: 'table-cell',
                            verticalAlign: 'middle',
                            textAlign: 'center',
                            fontSize: 8.5,
                            color: '#94A3B8',
                            fontWeight: 700,
                            lineHeight: 1.45,
                          }}
                        >
                          AFFIX
                          <br />
                          PASSPORT
                          <br />
                          PHOTO
                        </span>
                      </div>
                    )}
                  </div>
                  <div style={{ fontSize: 7.5, fontWeight: 800, color: NAVY, marginTop: 6, letterSpacing: '0.06em', lineHeight: 1.2 }}>
                    STUDENT PHOTO
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION 02: PARENTS */}
        <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
          <SectionTitle num="02" title="Parent / Guardian Information" />
          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#ffffff' }}>
            <thead>
              <tr style={{ background: SURFACE, borderBottom: `1px solid ${BORDER}` }}>
                <th style={{ width: '50%', padding: '6px 11px 7px', borderRight: `1px solid ${BORDER}`, textAlign: 'left', fontSize: 8.5, fontWeight: 900, color: EMERALD_DARK, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  Father&apos;s Details
                </th>
                <th style={{ width: '50%', padding: '6px 11px 7px', textAlign: 'left', fontSize: 8.5, fontWeight: 900, color: EMERALD_DARK, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  Mother&apos;s Details
                </th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                <Cell label="Father's Name" value={admission.fatherName} width="50%" />
                <Cell label="Mother's Name" value={admission.motherName} width="50%" noRightBorder />
              </tr>
              <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                <Cell label="Occupation" value={admission.fatherOccupation} width="50%" />
                <Cell label="Occupation" value={admission.motherOccupation} width="50%" noRightBorder />
              </tr>
              <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                <Cell label="Aadhaar Number" value={admission.fatherAadhar} width="50%" mono />
                <Cell label="Aadhaar Number" value={admission.motherAadhar} width="50%" mono noRightBorder />
              </tr>
              <tr>
                <Cell label="Mobile Number" value={admission.fatherPhone || admission.phone} width="50%" mono />
                <Cell label="Mobile Number" value={admission.motherPhone || admission.alternatePhone} width="50%" mono noRightBorder />
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION 03: PERSONAL & ACADEMIC */}
        <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
          <SectionTitle num="03" title="Personal, Address & Previous School Details" />
          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#ffffff' }}>
            <tbody>
              <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                <Cell label="Nationality" value={admission.nationality || 'INDIAN'} width="18%" />
                <Cell label="State" value={admission.state} width="24%" />
                <Cell label="Religion" value={admission.religion} width="18%" />
                <Cell label="Caste" value={admission.caste} width="16%" />
                <Cell label="Sub-Caste" value={admission.subCaste} width="24%" noRightBorder />
              </tr>
            </tbody>
          </table>
          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#ffffff' }}>
            <tbody>
              <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                <td style={{ padding: '8px 11px 10px' }}>
                  <div style={{ fontSize: 7.5, fontWeight: 800, color: TEXT_MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 3, lineHeight: 1.25 }}>
                    Complete Residential Address
                  </div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: TEXT_DARK, textTransform: 'uppercase', lineHeight: 1.45, minHeight: 28 }}>
                    {address || '—'}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#ffffff' }}>
            <tbody>
              <tr>
                <Cell label="Previous School Studied" value={admission.previousSchool} width="60%" />
                <td style={{ width: '40%', padding: '8px 14px 10px', background: EMERALD_SOFT, verticalAlign: 'middle' }}>
                  <div style={{ fontSize: 7.5, fontWeight: 800, color: EMERALD_DARK, textTransform: 'uppercase', letterSpacing: '0.06em', lineHeight: 1.25 }}>
                    Annual Fee Fixed ({academicYear})
                  </div>
                  <div style={{ fontSize: 15.5, fontWeight: 900, color: NAVY, marginTop: 2, lineHeight: 1.25 }}>
                    {feeAmount}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* PAGE 1 SIGNATURES */}
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 24 }}>
          <tbody>
            <tr>
              <td style={{ width: '38%', textAlign: 'center', borderTop: `1.5px solid ${NAVY}`, paddingTop: 7, fontSize: 9.5, fontWeight: 800, color: NAVY, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Signature of Parent / Guardian
              </td>
              <td style={{ width: '24%' }} />
              <td style={{ width: '38%', textAlign: 'center', borderTop: `1.5px solid ${NAVY}`, paddingTop: 7, fontSize: 9.5, fontWeight: 800, color: NAVY, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Signature of Principal
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* TEAR-OFF ACKNOWLEDGEMENT SLIP */}
      <div>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 9 }}>
          <tbody>
            <tr>
              <td style={{ borderTop: `1.5px dashed ${EMERALD}`, width: '31%' }} />
              <td style={{ textAlign: 'center', fontSize: 8.5, fontWeight: 800, letterSpacing: '0.09em', color: EMERALD_DARK, padding: '0 8px', whiteSpace: 'nowrap' }}>
                CUT HERE — PARENT ACKNOWLEDGEMENT SLIP
              </td>
              <td style={{ borderTop: `1.5px dashed ${EMERALD}`, width: '31%' }} />
            </tr>
          </tbody>
        </table>

        <div style={{ border: `1.6px solid ${NAVY}`, borderRadius: 10, overflow: 'hidden' }}>
          <div
            style={{
              display: 'table',
              width: '100%',
              background: `linear-gradient(90deg, ${NAVY} 0%, ${NAVY_LIGHT} 100%)`,
              borderBottom: `3px solid ${GOLD}`,
              padding: '7px 14px',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ display: 'table-cell', verticalAlign: 'middle', fontSize: 11.5, fontWeight: 900, color: '#ffffff', letterSpacing: '0.03em' }}>
              {schoolName}
              <span style={{ fontSize: 8.5, fontWeight: 700, color: '#FDE68A', marginLeft: 8 }}>
                • ACKNOWLEDGEMENT SLIP
              </span>
            </div>
            <div style={{ display: 'table-cell', textAlign: 'right', verticalAlign: 'middle', fontSize: 10, fontWeight: 900, fontFamily: '"Courier New", monospace', color: '#6EE7B7' }}>
              {regNo}
            </div>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#ffffff' }}>
            <tbody>
              <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                <Cell label="Student Name" value={admission.studentName} width="46%" />
                <Cell label="Class Applied" value={admission.classApplied} width="29%" />
                <Cell label="Date" value={regDate} width="25%" noRightBorder />
              </tr>
              <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                <Cell label="Father's Name" value={admission.fatherName} width="46%" />
                <Cell label={`Annual Fee Fixed (${academicYear})`} value={feeAmount} width="54%" noRightBorder bg={EMERALD_SOFT} />
              </tr>
            </tbody>
          </table>
          <table style={{ width: '100%', borderCollapse: 'collapse', background: SURFACE }}>
            <tbody>
              <tr>
                <td style={{ padding: '26px 14px 9px', width: '34%', verticalAlign: 'bottom' }}>
                  <div style={{ borderTop: `1.2px solid ${NAVY}`, paddingTop: 5, textAlign: 'center', fontSize: 8.5, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                    Parent Signature
                  </div>
                </td>
                <td style={{ padding: '26px 8px 10px', width: '32%', textAlign: 'center', verticalAlign: 'bottom', fontSize: 8, fontWeight: 700, color: TEXT_MUTED }}>
                  Retain for future reference
                </td>
                <td style={{ padding: '26px 14px 9px', width: '34%', verticalAlign: 'bottom' }}>
                  <div style={{ borderTop: `1.2px solid ${NAVY}`, paddingTop: 5, textAlign: 'center', fontSize: 8.5, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                    Principal Signature &amp; Seal
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  // ─── PAGE 2 (794 x 1123 px = A4 Portrait @ 96dpi) ────────────────────────
  const page2 = (
    <div
      ref={page2Ref}
      style={{
        width: 794,
        height: 1123,
        background: '#ffffff',
        padding: '28px 34px 24px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: FONT,
        color: TEXT_DARK,
        boxSizing: 'border-box',
        position: 'relative',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 8,
          background: `linear-gradient(90deg, ${NAVY} 0%, ${GOLD} 52%, ${EMERALD} 100%)`,
        }}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* COMPACT PAGE 2 HEADER */}
        <div
          style={{
            display: 'table',
            width: '100%',
            paddingBottom: 10,
            borderBottom: `2px solid ${NAVY}`,
          }}
        >
          <div style={{ display: 'table-cell', verticalAlign: 'middle' }}>
            <div style={{ fontSize: 15.5, fontWeight: 900, color: NAVY, textTransform: 'uppercase', letterSpacing: '0.02em', lineHeight: 1.2 }}>
              {schoolName}
            </div>
            <div style={{ fontSize: 9.5, color: TEXT_MUTED, fontWeight: 600, marginTop: 2, lineHeight: 1.3 }}>
              Terms, Declaration &amp; Official Record  •  Applicant: <strong style={{ color: NAVY }}>{admission.studentName || '—'}</strong>
            </div>
          </div>
          <div style={{ display: 'table-cell', textAlign: 'right', verticalAlign: 'middle' }}>
            <div style={{ fontSize: 11, fontWeight: 900, color: EMERALD_DARK, fontFamily: '"Courier New", monospace', lineHeight: 1.25 }}>
              {regNo}
            </div>
            <div style={{ fontSize: 8.5, color: TEXT_MUTED, fontWeight: 700, marginTop: 2, lineHeight: 1.25 }}>
              AY {academicYear}  •  Page 2 of 2
            </div>
          </div>
        </div>

        {/* SECTION 04: SIBLING DETAILS */}
        <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
          <SectionTitle num="04" title="Sibling Details" />
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
            <thead>
              <tr style={{ background: SURFACE }}>
                <th style={{ padding: '7px 8px 8px', borderBottom: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, width: 52, fontSize: 8, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                  S.No
                </th>
                <th style={{ padding: '7px 11px 8px', borderBottom: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, textAlign: 'left', fontSize: 8, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                  Sibling Name
                </th>
                <th style={{ padding: '7px 11px 8px', borderBottom: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, width: 120, fontSize: 8, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                  Class / Grade
                </th>
                <th style={{ padding: '7px 11px 8px', borderBottom: `1px solid ${BORDER}`, textAlign: 'left', fontSize: 8, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                  School Currently Studying
                </th>
              </tr>
            </thead>
            <tbody>
              {siblingRows.map((sib: any, idx: number) => (
                <tr key={idx}>
                  <td style={{ padding: '8px 8px 9px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, textAlign: 'center', fontWeight: 700, color: TEXT_MUTED, lineHeight: 1.35 }}>
                    {sib._only ? '—' : idx + 1}
                  </td>
                  <td style={{ padding: '8px 11px 9px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, fontWeight: 700, color: sib._only ? TEXT_MUTED : TEXT_DARK, fontStyle: sib._only ? 'italic' : 'normal', lineHeight: 1.35 }}>
                    {sib.name || '—'}
                  </td>
                  <td style={{ padding: '8px 11px 9px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, textAlign: 'center', fontWeight: 700, lineHeight: 1.35 }}>
                    {sib.className || '—'}
                  </td>
                  <td style={{ padding: '8px 11px 9px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, fontWeight: 600, lineHeight: 1.35 }}>
                    {sib.schoolName || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* SECTION 05: TERMS & CONDITIONS */}
        <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
          <SectionTitle num="05" title="Terms & Conditions (Rules & Regulations)" />
          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#ffffff' }}>
            <tbody>
              {TERMS.map((rule, idx) => {
                const isLast = idx === TERMS.length - 1;
                return (
                  <tr key={idx}>
                    <td
                      style={{
                        width: 34,
                        padding: idx === 0 ? '11px 0 4px 12px' : isLast ? '4px 0 11px 12px' : '4px 0 4px 12px',
                        verticalAlign: 'top',
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-table',
                          width: 18,
                          height: 18,
                          borderRadius: 5,
                          background: isLast ? '#FEE2E2' : EMERALD_SOFT,
                          border: `1px solid ${isLast ? '#FCA5A5' : EMERALD_BORDER}`,
                          boxSizing: 'border-box',
                        }}
                      >
                        <span
                          style={{
                            display: 'table-cell',
                            textAlign: 'center',
                            verticalAlign: 'middle',
                            fontSize: 9,
                            fontWeight: 900,
                            color: isLast ? '#B91C1C' : EMERALD_DARK,
                            paddingBottom: 1,
                          }}
                        >
                          {idx + 1}
                        </span>
                      </span>
                    </td>
                    <td
                      style={{
                        padding: idx === 0 ? '11px 14px 4px 6px' : isLast ? '4px 14px 11px 6px' : '4px 14px 4px 6px',
                        verticalAlign: 'middle',
                        fontSize: 10,
                        lineHeight: 1.45,
                        color: isLast ? '#991B1B' : '#1E293B',
                        fontWeight: isLast ? 700 : 500,
                      }}
                    >
                      {rule}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* SECTION 06: DECLARATION */}
        <div style={{ border: `1.5px solid ${EMERALD_BORDER}`, borderRadius: 10, overflow: 'hidden', background: EMERALD_SOFT }}>
          <SectionTitle num="06" title="Declaration by Parent / Guardian" />
          <div style={{ padding: '13px 16px 15px' }}>
            <p style={{ margin: 0, fontSize: 10.2, lineHeight: 1.85, color: '#1E293B', textAlign: 'justify' }}>
              I,{' '}
              <UnderlineField>
                {admission.fatherName || admission.motherName || '______________________'}
              </UnderlineField>
              , Parent / Guardian of{' '}
              <UnderlineField>
                {admission.studentName || '______________________'}
              </UnderlineField>
              , hereby declare that if my ward is admitted, I will send my child regularly to school on time with necessary books and uniform, and pay all fees as scheduled. I agree to abide by all rules and regulations of the institution. I also take full responsibility for my child outside school hours and confirm that all particulars furnished above are true and accurate.
            </p>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 26 }}>
              <tbody>
                <tr>
                  <td style={{ width: '62%', verticalAlign: 'bottom', fontSize: 10, fontWeight: 700, color: NAVY }}>
                    <span style={{ marginRight: 20 }}>
                      Place: <UnderlineField>{admission.village || '____________'}</UnderlineField>
                    </span>
                    <span>
                      Date: <UnderlineField>{regDate}</UnderlineField>
                    </span>
                  </td>
                  <td style={{ width: '38%', verticalAlign: 'bottom' }}>
                    <div style={{ borderTop: `1.5px solid ${NAVY}`, paddingTop: 5, textAlign: 'center', fontSize: 9, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                      Signature of Parent / Guardian
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION 07: FEE SCHEDULE */}
        <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
          <SectionTitle num="07" title="Fee Payment Schedule (3 Terms)" />
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 12, background: '#ffffff' }}>
            <tbody>
              <tr>
                {[
                  { term: '1st Term', due: 'August 1st Week', note: 'Opening & Tuition' },
                  { term: '2nd Term', due: 'November 1st Week', note: 'Mid-Year Installment' },
                  { term: '3rd Term', due: 'Before Sankranti Holidays', note: 'Final Installment' },
                ].map((item, i) => (
                  <td
                    key={i}
                    style={{
                      width: '33.33%',
                      background: SURFACE,
                      border: `1px solid ${BORDER}`,
                      borderTop: `3.5px solid ${i === 1 ? GOLD : EMERALD}`,
                      borderRadius: 8,
                      padding: '10px 8px 11px',
                      textAlign: 'center',
                      verticalAlign: 'middle',
                    }}
                  >
                    <div style={{ fontSize: 10.5, fontWeight: 900, color: NAVY, textTransform: 'uppercase', letterSpacing: '0.05em', lineHeight: 1.3 }}>
                      {item.term}
                    </div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: EMERALD_DARK, marginTop: 3, lineHeight: 1.3 }}>
                      {item.due}
                    </div>
                    <div style={{ fontSize: 8.5, color: TEXT_MUTED, marginTop: 2, lineHeight: 1.3 }}>
                      {item.note}
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION 08: OFFICE USE ONLY */}
        <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
          <SectionTitle num="08" title="For Office Use Only (Checklist & Approval)" />
          <div style={{ padding: '13px 14px 14px', background: '#ffffff' }}>
            <div style={{ marginBottom: 12, lineHeight: 2 }}>
              <CheckItem checked={false} label="Birth Certificate" />
              <CheckItem checked={false} label="Transfer Certificate (TC)" />
              <CheckItem checked={false} label="Student Aadhaar Copy" />
              <CheckItem checked={false} label="Passport Photos (2)" />
              <CheckItem checked={false} label="Caste Certificate" />
            </div>
            <div style={{ padding: '9px 12px', background: SURFACE, borderRadius: 8, border: `1px solid ${BORDER}` }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <tbody>
                  <tr>
                    <td style={{ verticalAlign: 'middle' }}>
                      <CheckItem checked={false} label="Approved" />
                      <CheckItem checked={false} label="Waitlisted" />
                      <CheckItem checked={false} label="Pending Documents" />
                    </td>
                    <td style={{ textAlign: 'right', verticalAlign: 'middle', fontSize: 10, fontWeight: 700, color: NAVY, whiteSpace: 'nowrap' }}>
                      Fee Fixed: <strong style={{ color: EMERALD_DARK }}>{feeAmount}</strong>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 30 }}>
              <tbody>
                <tr>
                  <td style={{ width: '29%', textAlign: 'center', borderTop: `1.2px solid ${NAVY}`, paddingTop: 5, fontSize: 8.5, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                    Office Clerk
                  </td>
                  <td style={{ width: '35%', textAlign: 'center', verticalAlign: 'bottom', fontSize: 9, fontWeight: 700, color: TEXT_MUTED, paddingBottom: 3 }}>
                    Date: {regDate}
                  </td>
                  <td style={{ width: '36%', textAlign: 'center', borderTop: `1.5px solid ${NAVY}`, paddingTop: 5, fontSize: 8.5, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                    Principal Signature &amp; Seal
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <table style={{ width: '100%', borderCollapse: 'collapse', borderTop: `1px solid ${BORDER}` }}>
        <tbody>
          <tr>
            <td style={{ paddingTop: 8, fontSize: 8.5, color: TEXT_MUTED, fontWeight: 600 }}>
              {schoolName} • Official Admission Record
            </td>
            <td style={{ paddingTop: 8, fontSize: 8.5, color: TEXT_MUTED, fontWeight: 700, textAlign: 'center' }}>
              Application ID: {regNo}
            </td>
            <td style={{ paddingTop: 8, fontSize: 8.5, color: TEXT_MUTED, fontWeight: 700, textAlign: 'right' }}>
              Page 2 of 2
            </td>
          </tr>
        </tbody>
      </table>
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
