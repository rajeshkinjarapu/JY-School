import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer, Scissors } from 'lucide-react';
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

const NAVY = '#0B1B4D';
const NAVY_MID = '#183075';
const GOLD = '#C89B3C';
const GOLD_SOFT = '#FBF6EA';
const SLATE_BG = '#F6F8FC';
const BORDER = '#DCE3EE';
const TEXT_DARK = '#0F172A';
const TEXT_MUTED = '#475569';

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

export const AdmissionPrintModal: React.FC<AdmissionPrintModalProps> = ({
  isOpen = true,
  onClose,
  admission,
  schoolSettings,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !admission) return null;

  // ─── DATA ────────────────────────────────────────────────────────────────
  const branding = getSchoolBranding();
  const schoolName = getEffectiveSchoolName(schoolSettings?.schoolName);
  const schoolSub = schoolSettings?.schoolSubtitle || branding.tagline;
  const schoolAddr =
    getEffectiveSchoolAddress(schoolSettings?.address) ||
    (!branding.isPrimary ? '' : 'Near Axis Bank, Old Bus Stand, Narasannapeta');
  const schoolLogo = schoolSettings?.logoUrl || branding.logoUrl || '/logo.png';

  const yr = new Date().getFullYear();
  const academicYear = admission.academicYear || `${yr}-${yr + 1}`;
  const regNo =
    admission.regNo ||
    `ADM-${new Date(admission.createdAt || Date.now()).getFullYear()}-${(
      admission.id?.slice(0, 6) || '001'
    ).toUpperCase()}`;

  const fmt = (d: Date) =>
    d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  const regDate = admission.createdAt
    ? fmt(new Date(admission.createdAt))
    : fmt(new Date());

  // DOB segmented boxes: D D / M M / Y Y Y Y
  let dobBoxes: string[] = Array(8).fill('');
  if (admission.dob) {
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

  const g = String(admission.gender || '').toUpperCase();
  const isBoy = g === 'MALE' || g === 'BOY';
  const isGirl = g === 'FEMALE' || g === 'GIRL';

  let siblingsList: any[] = [];
  if (admission.siblingsData && admission.siblingsData !== 'NA') {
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

  const feeAmount = admission.admissionFee
    ? `₹ ${Number(admission.admissionFee).toLocaleString('en-IN')}`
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

  const studentPhoto = resolveImg(admission.studentImage);
  const logoSrc = resolveImg(schoolLogo);

  const address =
    [
      admission.doorNo ? `D.No: ${admission.doorNo}` : null,
      admission.village || null,
      admission.mandal ? `Mandal: ${admission.mandal}` : null,
      admission.district ? `${admission.district} Dist` : null,
    ]
      .filter(Boolean)
      .join(', ') ||
    admission.address ||
    '';

  const handlePrint = () => {
    const printRoot = document.getElementById('adm-print-root');
    if (!printRoot) {
      window.print();
      return;
    }
    const iframe = document.createElement('iframe');
    iframe.style.cssText =
      'position:fixed;top:0;left:0;width:210mm;height:297mm;border:0;opacity:0;pointer-events:none;z-index:-9999;';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument!;
    const win = iframe.contentWindow!;
    doc.open();
    doc.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Admission Form - ${regNo}</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    width: 210mm;
    font-family: "Inter", "Segoe UI", Arial, sans-serif;
  }
  .adm-page {
    width: 210mm;
    height: 297mm;
    margin: 0;
    padding: 0;
    overflow: hidden;
    position: relative;
    background: #fff;
    page-break-after: always;
    break-after: page;
  }
  .adm-page:last-child {
    page-break-after: avoid;
    break-after: avoid;
  }
</style>
</head>
<body>${printRoot.innerHTML}</body>
</html>`);
    doc.close();

    const triggerPrint = () => {
      win.focus();
      win.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
      }, 2500);
    };

    const imgs = Array.from(doc.querySelectorAll('img'));
    if (imgs.length === 0) {
      setTimeout(triggerPrint, 180);
      return;
    }
    let done = 0;
    const finish = () => {
      done += 1;
      if (done >= imgs.length) setTimeout(triggerPrint, 150);
    };
    imgs.forEach((img) => {
      if (img.complete) {
        finish();
      } else {
        img.addEventListener('load', finish, { once: true });
        img.addEventListener('error', finish, { once: true });
      }
    });
    setTimeout(triggerPrint, 2500);
  };

  // ─── SMALL UI HELPERS ────────────────────────────────────────────────────
  const SectionBar = ({
    num,
    title,
    rightText,
  }: {
    num: string;
    title: string;
    rightText?: string;
  }) => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: `linear-gradient(90deg, ${NAVY} 0%, ${NAVY_MID} 100%)`,
        color: '#fff',
        padding: '5px 12px',
        borderRadius: '6px 6px 0 0',
        borderBottom: `2px solid ${GOLD}`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 18,
            height: 18,
            borderRadius: '50%',
            background: GOLD,
            color: NAVY,
            fontSize: 9.5,
            fontWeight: 900,
          }}
        >
          {num}
        </span>
        <span
          style={{
            fontSize: 10.5,
            fontWeight: 800,
            letterSpacing: '0.07em',
            textTransform: 'uppercase',
          }}
        >
          {title}
        </span>
      </div>
      {rightText && (
        <span
          style={{
            fontSize: 8.5,
            fontWeight: 700,
            color: '#FDE68A',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}
        >
          {rightText}
        </span>
      )}
    </div>
  );

  const FieldBox = ({
    label,
    value,
    flex = 1,
    mono = false,
  }: {
    label: string;
    value?: string | null;
    flex?: number;
    mono?: boolean;
  }) => (
    <div
      style={{
        flex,
        minWidth: 0,
        padding: '6px 9px',
        borderRight: `1px solid ${BORDER}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <span
        style={{
          fontSize: 7.5,
          fontWeight: 800,
          color: TEXT_MUTED,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontSize: 10.5,
          fontWeight: 700,
          color: TEXT_DARK,
          fontFamily: mono ? '"Courier New", monospace' : 'inherit',
          textTransform: mono ? 'none' : 'uppercase',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          minHeight: 14,
        }}
      >
        {value && String(value).trim() ? String(value).trim() : '—'}
      </span>
    </div>
  );

  const CheckSquare = ({ checked, label }: { checked: boolean; label: string }) => (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
      <span
        style={{
          width: 12,
          height: 12,
          borderRadius: 3,
          border: `1.5px solid ${checked ? NAVY : '#94A3B8'}`,
          background: checked ? NAVY : '#fff',
          color: '#fff',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 8.5,
          fontWeight: 900,
          lineHeight: 1,
        }}
      >
        {checked ? '✓' : ''}
      </span>
      <span style={{ fontSize: 10, fontWeight: 700, color: TEXT_DARK }}>
        {label}
      </span>
    </div>
  );

  // ─── PAGE 1: ADMISSION FORM + ACKNOWLEDGEMENT SLIP ───────────────────────
  const renderPage1 = () => (
    <div
      className="adm-page"
      style={{
        width: '210mm',
        height: '297mm',
        background: '#fff',
        padding: '10mm 11mm 9mm',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: '"Inter", "Segoe UI", Arial, sans-serif',
        color: TEXT_DARK,
        position: 'relative',
      }}
    >
      {/* Top Luxury Outer Border */}
      <div
        style={{
          position: 'absolute',
          inset: '5mm',
          border: `1.5px solid ${NAVY}`,
          borderRadius: 10,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: '6.2mm',
          border: `0.7px solid ${GOLD}`,
          borderRadius: 8,
          pointerEvents: 'none',
        }}
      />

      {/* Main Content */}
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* EXECUTIVE HEADER */}
        <div
          style={{
            background: `linear-gradient(135deg, ${NAVY} 0%, ${NAVY_MID} 72%, #243F94 100%)`,
            borderRadius: 8,
            padding: '13px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            borderBottom: `3px solid ${GOLD}`,
          }}
        >
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: '50%',
              background: '#fff',
              border: `2.5px solid ${GOLD}`,
              padding: 3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              overflow: 'hidden',
            }}
          >
            {logoSrc ? (
              <img
                src={logoSrc}
                alt="School Logo"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            ) : (
              <span style={{ fontSize: 18, fontWeight: 900, color: NAVY }}>
                JY
              </span>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 21,
                fontWeight: 900,
                color: '#fff',
                letterSpacing: '0.04em',
                lineHeight: 1.1,
                textTransform: 'uppercase',
              }}
            >
              {schoolName}
            </div>
            {schoolSub && (
              <div
                style={{
                  fontSize: 9.5,
                  fontWeight: 700,
                  color: '#FDE68A',
                  marginTop: 3,
                  letterSpacing: '0.05em',
                }}
              >
                {schoolSub}
              </div>
            )}
            {schoolAddr && (
              <div
                style={{
                  fontSize: 8.5,
                  color: 'rgba(255,255,255,0.82)',
                  marginTop: 2,
                }}
              >
                {schoolAddr}
              </div>
            )}
          </div>
          <div
            style={{
              textAlign: 'right',
              flexShrink: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: 4,
            }}
          >
            <div
              style={{
                background: GOLD,
                color: NAVY,
                padding: '4px 11px',
                borderRadius: 5,
                fontSize: 9.5,
                fontWeight: 900,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              Admission Form
            </div>
            <div
              style={{
                fontSize: 9,
                fontWeight: 700,
                color: 'rgba(255,255,255,0.9)',
                letterSpacing: '0.04em',
              }}
            >
              Academic Year: {academicYear}
            </div>
            <div
              style={{
                fontSize: 8,
                color: 'rgba(255,255,255,0.65)',
              }}
            >
              Page 1 of 2
            </div>
          </div>
        </div>

        {/* META STRIP */}
        <div
          style={{
            display: 'flex',
            background: GOLD_SOFT,
            border: `1px solid ${GOLD}`,
            borderRadius: 7,
            overflow: 'hidden',
          }}
        >
          <div style={{ flex: 1.3, padding: '6px 12px', borderRight: `1px solid ${GOLD}` }}>
            <div style={{ fontSize: 7.5, fontWeight: 800, color: '#785A14', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Admission Number
            </div>
            <div style={{ fontSize: 12, fontWeight: 900, color: NAVY, fontFamily: '"Courier New", monospace', marginTop: 1 }}>
              {regNo}
            </div>
          </div>
          <div style={{ flex: 1, padding: '6px 12px', borderRight: `1px solid ${GOLD}` }}>
            <div style={{ fontSize: 7.5, fontWeight: 800, color: '#785A14', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Date of Admission
            </div>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: NAVY, marginTop: 1 }}>
              {regDate}
            </div>
          </div>
          <div style={{ flex: 1, padding: '6px 12px' }}>
            <div style={{ fontSize: 7.5, fontWeight: 800, color: '#785A14', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Class Applied For
            </div>
            <div style={{ fontSize: 11.5, fontWeight: 900, color: NAVY, marginTop: 1, textTransform: 'uppercase' }}>
              {admission.classApplied || '—'}
            </div>
          </div>
        </div>

        {/* SECTION 1: STUDENT INFORMATION */}
        <div style={{ border: `1px solid ${BORDER}`, borderRadius: 7, overflow: 'hidden' }}>
          <SectionBar num="1" title="Student Information" rightText="Fill in Capital Letters" />
          <div style={{ display: 'flex', background: '#fff' }}>
            {/* Left Fields */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}` }}>
                <FieldBox label="Full Name of the Student" value={admission.studentName} flex={1} />
              </div>
              <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}`, alignItems: 'center' }}>
                <div style={{ flex: 1, padding: '6px 9px', borderRight: `1px solid ${BORDER}` }}>
                  <div style={{ fontSize: 7.5, fontWeight: 800, color: TEXT_MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
                    Gender
                  </div>
                  <div style={{ display: 'flex', gap: 14 }}>
                    <CheckSquare checked={isBoy} label="Boy / Male" />
                    <CheckSquare checked={isGirl} label="Girl / Female" />
                  </div>
                </div>
                <div style={{ flex: 1.25, padding: '6px 9px', borderRight: `1px solid ${BORDER}` }}>
                  <div style={{ fontSize: 7.5, fontWeight: 800, color: TEXT_MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
                    Date of Birth (DD / MM / YYYY)
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    {dobBoxes.map((ch, i) => (
                      <React.Fragment key={i}>
                        <span
                          style={{
                            width: 15,
                            height: 17,
                            border: `1.2px solid ${NAVY}`,
                            borderRadius: 3,
                            background: SLATE_BG,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 9.5,
                            fontWeight: 900,
                            color: NAVY,
                          }}
                        >
                          {ch}
                        </span>
                        {(i === 1 || i === 3) && (
                          <span style={{ fontSize: 10, fontWeight: 900, color: GOLD, margin: '0 2px' }}>
                            /
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex' }}>
                <FieldBox label="Mother Tongue" value={admission.motherTongue} flex={1} />
                <FieldBox label="Student Aadhaar Number" value={admission.aadharNo} flex={1.25} mono />
              </div>
            </div>

            {/* Right Photo Frame */}
            <div
              style={{
                width: '34mm',
                padding: '7px 8px',
                background: SLATE_BG,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  width: '27mm',
                  height: '33mm',
                  border: `1.5px solid ${NAVY}`,
                  borderRadius: 5,
                  background: '#fff',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 2,
                }}
              >
                {studentPhoto ? (
                  <img
                    src={studentPhoto}
                    alt="Student"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      borderRadius: 3,
                    }}
                  />
                ) : (
                  <span style={{ fontSize: 7.5, color: '#94A3B8', fontWeight: 700, textAlign: 'center', lineHeight: 1.4 }}>
                    AFFIX
                    <br />
                    PASSPORT
                    <br />
                    PHOTO
                  </span>
                )}
              </div>
              <span style={{ fontSize: 6.5, fontWeight: 800, color: NAVY, marginTop: 4, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                Student Photo
              </span>
            </div>
          </div>
        </div>

        {/* SECTION 2: PARENT / GUARDIAN DETAILS */}
        <div style={{ border: `1px solid ${BORDER}`, borderRadius: 7, overflow: 'hidden' }}>
          <SectionBar num="2" title="Parent / Guardian Information" />
          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}`, background: '#fff' }}>
            <div style={{ flex: 1, padding: '4px 9px', background: SLATE_BG, borderRight: `1px solid ${BORDER}`, fontSize: 8.5, fontWeight: 900, color: NAVY, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Father&apos;s Details
            </div>
            <div style={{ flex: 1, padding: '4px 9px', background: SLATE_BG, fontSize: 8.5, fontWeight: 900, color: NAVY, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Mother&apos;s Details
            </div>
          </div>
          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}`, background: '#fff' }}>
            <FieldBox label="Father's Name" value={admission.fatherName} flex={1} />
            <div style={{ flex: 1, display: 'flex' }}>
              <FieldBox label="Mother's Name" value={admission.motherName} flex={1} />
            </div>
          </div>
          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}`, background: '#fff' }}>
            <FieldBox label="Occupation" value={admission.fatherOccupation} flex={1} />
            <div style={{ flex: 1, display: 'flex' }}>
              <FieldBox label="Occupation" value={admission.motherOccupation} flex={1} />
            </div>
          </div>
          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}`, background: '#fff' }}>
            <FieldBox label="Aadhaar Number" value={admission.fatherAadhar} flex={1} mono />
            <div style={{ flex: 1, display: 'flex' }}>
              <FieldBox label="Aadhaar Number" value={admission.motherAadhar} flex={1} mono />
            </div>
          </div>
          <div style={{ display: 'flex', background: '#fff' }}>
            <FieldBox label="Mobile Number" value={admission.fatherPhone || admission.phone} flex={1} mono />
            <div style={{ flex: 1, display: 'flex' }}>
              <FieldBox label="Mobile Number" value={admission.motherPhone || admission.alternatePhone} flex={1} mono />
            </div>
          </div>
        </div>

        {/* SECTION 3: DEMOGRAPHICS, ADDRESS & PREVIOUS SCHOOL */}
        <div style={{ border: `1px solid ${BORDER}`, borderRadius: 7, overflow: 'hidden' }}>
          <SectionBar num="3" title="Personal, Residential & Previous School Details" />
          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}`, background: '#fff' }}>
            <FieldBox label="Nationality" value={admission.nationality || 'INDIAN'} flex={1} />
            <FieldBox label="State" value={admission.state} flex={1.2} />
            <FieldBox label="Religion" value={admission.religion} flex={1} />
            <FieldBox label="Caste" value={admission.caste} flex={0.9} />
            <FieldBox label="Sub-Caste" value={admission.subCaste} flex={1.2} />
          </div>
          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}`, background: '#fff' }}>
            <div style={{ flex: 1, padding: '6px 9px' }}>
              <div style={{ fontSize: 7.5, fontWeight: 800, color: TEXT_MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2 }}>
                Complete Residential Address
              </div>
              <div style={{ fontSize: 10, fontWeight: 700, color: TEXT_DARK, textTransform: 'uppercase', lineHeight: 1.35, minHeight: 24 }}>
                {address || '—'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', background: '#fff' }}>
            <FieldBox label="Previous School Studied" value={admission.previousSchool} flex={1.5} />
            <div
              style={{
                flex: 1,
                padding: '6px 10px',
                background: GOLD_SOFT,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              <span style={{ fontSize: 7.5, fontWeight: 800, color: '#785A14', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Annual Fee Fixed ({academicYear})
              </span>
              <span style={{ fontSize: 13.5, fontWeight: 900, color: NAVY, marginTop: 1 }}>
                {feeAmount}
              </span>
            </div>
          </div>
        </div>

        {/* SIGNATURES ON MAIN FORM */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            padding: '24px 10px 4px',
          }}
        >
          <div style={{ width: '40%', textAlign: 'center' }}>
            <div style={{ borderTop: `1.2px solid ${NAVY}`, paddingTop: 4, fontSize: 9, fontWeight: 800, color: NAVY, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Signature of Parent / Guardian
            </div>
          </div>
          <div style={{ width: '40%', textAlign: 'center' }}>
            <div style={{ borderTop: `1.2px solid ${NAVY}`, paddingTop: 4, fontSize: 9, fontWeight: 800, color: NAVY, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Signature of Principal
            </div>
          </div>
        </div>
      </div>

      {/* TEAR-OFF ACKNOWLEDGEMENT SLIP */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 8,
            color: TEXT_MUTED,
          }}
        >
          <div style={{ flex: 1, borderTop: `1.5px dashed ${GOLD}` }} />
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 8, fontWeight: 800, letterSpacing: '0.1em', color: '#785A14' }}>
            <Scissors size={11} />
            CUT HERE — PARENT ACKNOWLEDGEMENT SLIP
          </div>
          <div style={{ flex: 1, borderTop: `1.5px dashed ${GOLD}` }} />
        </div>

        <div
          style={{
            border: `1.5px solid ${NAVY}`,
            borderRadius: 8,
            overflow: 'hidden',
            background: '#fff',
          }}
        >
          <div
            style={{
              background: NAVY,
              color: '#fff',
              padding: '6px 12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: `2px solid ${GOLD}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: '0.04em' }}>
                {schoolName}
              </span>
              <span style={{ fontSize: 8.5, color: '#FDE68A', fontWeight: 700 }}>
                • ACKNOWLEDGEMENT SLIP
              </span>
            </div>
            <span style={{ fontSize: 9, fontWeight: 800, fontFamily: '"Courier New", monospace', color: '#FDE68A' }}>
              {regNo}
            </span>
          </div>

          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}` }}>
            <FieldBox label="Student Name" value={admission.studentName} flex={1.5} />
            <FieldBox label="Class Applied" value={admission.classApplied} flex={0.9} />
            <FieldBox label="Date" value={regDate} flex={0.8} />
          </div>
          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}` }}>
            <FieldBox label="Father's Name" value={admission.fatherName} flex={1.5} />
            <FieldBox label={`Annual Fee (${academicYear})`} value={feeAmount} flex={1.7} />
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              padding: '22px 14px 7px',
              background: SLATE_BG,
            }}
          >
            <div style={{ width: '36%', textAlign: 'center', borderTop: `1px solid ${NAVY}`, paddingTop: 3, fontSize: 8.5, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
              Parent / Guardian Signature
            </div>
            <div style={{ fontSize: 7.5, fontWeight: 700, color: TEXT_MUTED }}>
              Retain for future reference
            </div>
            <div style={{ width: '36%', textAlign: 'center', borderTop: `1px solid ${NAVY}`, paddingTop: 3, fontSize: 8.5, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
              Principal Signature &amp; Seal
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // ─── PAGE 2: SIBLINGS, TERMS, DECLARATION, FEE SCHEDULE & OFFICE USE ──────
  const renderPage2 = () => (
    <div
      className="adm-page"
      style={{
        width: '210mm',
        height: '297mm',
        background: '#fff',
        padding: '10mm 11mm 9mm',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: '"Inter", "Segoe UI", Arial, sans-serif',
        color: TEXT_DARK,
        position: 'relative',
      }}
    >
      {/* Top Luxury Outer Border */}
      <div
        style={{
          position: 'absolute',
          inset: '5mm',
          border: `1.5px solid ${NAVY}`,
          borderRadius: 10,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: '6.2mm',
          border: `0.7px solid ${GOLD}`,
          borderRadius: 8,
          pointerEvents: 'none',
        }}
      />

      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: 11 }}>
        {/* COMPACT PAGE 2 HEADER */}
        <div
          style={{
            background: NAVY,
            color: '#fff',
            borderRadius: 7,
            padding: '8px 14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: `2.5px solid ${GOLD}`,
          }}
        >
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 900, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
              {schoolName}
            </div>
            <div style={{ fontSize: 8.5, color: 'rgba(255,255,255,0.78)' }}>
              Terms, Declaration &amp; Official Record • {admission.studentName || 'Applicant'}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 9.5, fontWeight: 900, color: '#FDE68A', fontFamily: '"Courier New", monospace' }}>
              {regNo}
            </div>
            <div style={{ fontSize: 8, color: 'rgba(255,255,255,0.7)' }}>
              Academic Year {academicYear} • Page 2 of 2
            </div>
          </div>
        </div>

        {/* SECTION 4: SIBLING DETAILS */}
        <div style={{ border: `1px solid ${BORDER}`, borderRadius: 7, overflow: 'hidden' }}>
          <SectionBar num="4" title="Sibling Details" />
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 9.5 }}>
            <thead>
              <tr style={{ background: SLATE_BG }}>
                <th style={{ padding: '6px 8px', borderBottom: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, width: 42, textAlign: 'center', fontSize: 8, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                  S.No
                </th>
                <th style={{ padding: '6px 10px', borderBottom: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, textAlign: 'left', fontSize: 8, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                  Sibling Name
                </th>
                <th style={{ padding: '6px 10px', borderBottom: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, width: 110, textAlign: 'center', fontSize: 8, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                  Class / Grade
                </th>
                <th style={{ padding: '6px 10px', borderBottom: `1px solid ${BORDER}`, textAlign: 'left', fontSize: 8, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                  School Currently Studying
                </th>
              </tr>
            </thead>
            <tbody>
              {siblingRows.map((sib: any, idx: number) => (
                <tr key={idx} style={{ background: idx % 2 === 1 ? '#FAFBFD' : '#fff' }}>
                  <td style={{ padding: '6px 8px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, textAlign: 'center', fontWeight: 700, color: TEXT_MUTED }}>
                    {sib._only ? '—' : idx + 1}
                  </td>
                  <td style={{ padding: '6px 10px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, fontWeight: 700, color: sib._only ? TEXT_MUTED : TEXT_DARK, fontStyle: sib._only ? 'italic' : 'normal' }}>
                    {sib.name || '—'}
                  </td>
                  <td style={{ padding: '6px 10px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, textAlign: 'center', fontWeight: 700, color: TEXT_DARK }}>
                    {sib.className || '—'}
                  </td>
                  <td style={{ padding: '6px 10px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, fontWeight: 600, color: TEXT_DARK }}>
                    {sib.schoolName || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* SECTION 5: TERMS & CONDITIONS */}
        <div style={{ border: `1px solid ${BORDER}`, borderRadius: 7, overflow: 'hidden' }}>
          <SectionBar num="5" title="Terms & Conditions" rightText="Strictly To Be Followed" />
          <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 6, background: '#fff' }}>
            {TERMS.map((rule, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <span
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    background: idx === TERMS.length - 1 ? '#FEE2E2' : SLATE_BG,
                    border: `1px solid ${idx === TERMS.length - 1 ? '#FCA5A5' : BORDER}`,
                    color: idx === TERMS.length - 1 ? '#B91C1C' : NAVY,
                    fontSize: 8,
                    fontWeight: 900,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: 1,
                  }}
                >
                  {idx + 1}
                </span>
                <p
                  style={{
                    margin: 0,
                    fontSize: 9.2,
                    lineHeight: 1.42,
                    color: idx === TERMS.length - 1 ? '#991B1B' : '#1E293B',
                    fontWeight: idx === TERMS.length - 1 ? 700 : 500,
                  }}
                >
                  {rule}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 6: DECLARATION */}
        <div style={{ border: `1px solid ${GOLD}`, borderRadius: 7, overflow: 'hidden', background: GOLD_SOFT }}>
          <SectionBar num="6" title="Declaration by Parent / Guardian" />
          <div style={{ padding: '10px 14px' }}>
            <p style={{ margin: 0, fontSize: 9.5, lineHeight: 1.65, color: '#1E293B', textAlign: 'justify' }}>
              I,{' '}
              <strong style={{ color: NAVY, borderBottom: `1px solid ${NAVY}`, padding: '0 6px' }}>
                {admission.fatherName || admission.motherName || '______________________'}
              </strong>
              , Parent / Guardian of{' '}
              <strong style={{ color: NAVY, borderBottom: `1px solid ${NAVY}`, padding: '0 6px' }}>
                {admission.studentName || '______________________'}
              </strong>
              , hereby declare that if my ward is admitted, I will send my child regularly to school on time with necessary books and uniform, and pay all fees as scheduled. I agree to abide by all rules and regulations of the institution. I also accept responsibility for my child outside school hours and confirm that all information furnished above is true and accurate to the best of my knowledge; if found incorrect at any stage, admission may be cancelled.
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 22 }}>
              <div style={{ display: 'flex', gap: 20, fontSize: 9.5, fontWeight: 700, color: NAVY }}>
                <span>Place: <strong style={{ borderBottom: `1px solid ${NAVY}`, padding: '0 8px' }}>{admission.village || '____________'}</strong></span>
                <span>Date: <strong style={{ borderBottom: `1px solid ${NAVY}`, padding: '0 8px' }}>{regDate}</strong></span>
              </div>
              <div style={{ width: '36%', textAlign: 'center', borderTop: `1.2px solid ${NAVY}`, paddingTop: 4, fontSize: 8.5, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                Signature of Parent / Guardian
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 7: FEE PAYMENT SCHEDULE */}
        <div style={{ border: `1px solid ${BORDER}`, borderRadius: 7, overflow: 'hidden' }}>
          <SectionBar num="7" title="Fee Payment Schedule" rightText="3 Installment Terms" />
          <div style={{ display: 'flex', gap: 10, padding: '10px 12px', background: '#fff' }}>
            {[
              { term: '1st Term', due: 'August 1st Week', note: 'Opening & Tuition' },
              { term: '2nd Term', due: 'November 1st Week', note: 'Mid-Year Installment' },
              { term: '3rd Term', due: 'Before Sankranti Holidays', note: 'Final Installment' },
            ].map((item, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  background: SLATE_BG,
                  border: `1px solid ${BORDER}`,
                  borderTop: `3px solid ${GOLD}`,
                  borderRadius: 6,
                  padding: '8px 10px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 9.5, fontWeight: 900, color: NAVY, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {item.term}
                </div>
                <div style={{ fontSize: 9.5, fontWeight: 700, color: '#1E293B', marginTop: 2 }}>
                  {item.due}
                </div>
                <div style={{ fontSize: 7.5, color: TEXT_MUTED, marginTop: 1 }}>
                  {item.note}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 8: FOR OFFICE USE ONLY */}
        <div style={{ border: `1px solid ${BORDER}`, borderRadius: 7, overflow: 'hidden' }}>
          <SectionBar num="8" title="For Office Use Only" rightText="Document Checklist" />
          <div style={{ padding: '10px 12px', background: '#fff' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginBottom: 12 }}>
              <CheckSquare checked={false} label="Birth Certificate" />
              <CheckSquare checked={false} label="Transfer Certificate (TC)" />
              <CheckSquare checked={false} label="Student Aadhaar Copy" />
              <CheckSquare checked={false} label="Passport Photos (2)" />
              <CheckSquare checked={false} label="Caste Certificate" />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 10px', background: SLATE_BG, borderRadius: 6, border: `1px solid ${BORDER}` }}>
              <div style={{ display: 'flex', gap: 16 }}>
                <CheckSquare checked={false} label="Admission Approved" />
                <CheckSquare checked={false} label="Waitlisted" />
                <CheckSquare checked={false} label="Pending Documents" />
              </div>
              <span style={{ fontSize: 9, fontWeight: 700, color: NAVY }}>
                Fee Fixed: <strong>{feeAmount}</strong>
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 28 }}>
              <div style={{ width: '28%', textAlign: 'center', borderTop: `1px solid ${NAVY}`, paddingTop: 4, fontSize: 8.5, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                Verified By (Office Clerk)
              </div>
              <div style={{ fontSize: 8.5, fontWeight: 700, color: TEXT_MUTED }}>
                Date: {regDate}
              </div>
              <div style={{ width: '32%', textAlign: 'center', borderTop: `1.2px solid ${NAVY}`, paddingTop: 4, fontSize: 8.5, fontWeight: 800, color: NAVY, textTransform: 'uppercase' }}>
                Signature of Principal &amp; Seal
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Footer */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 7.5,
          color: TEXT_MUTED,
          padding: '0 4px',
        }}
      >
        <span>{schoolName} • Official Admission Record</span>
        <span>Application ID: {regNo}</span>
        <span>Page 2 of 2</span>
      </div>
    </div>
  );

  // ─── MODAL PREVIEW & PRINT PORTAL ────────────────────────────────────────
  const SCALE = 0.48;
  const PW = 794;
  const PH = 1123;

  return createPortal(
    <>
      {/* Screen Preview Modal */}
      <div
        className="no-print fixed inset-0 z-[9999] bg-slate-950/90 backdrop-blur-sm flex flex-col"
        style={{ fontFamily: '"Inter", "Segoe UI", Arial, sans-serif' }}
      >
        {/* Executive Top Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0B1B4D] border-b border-[#C89B3C]/60 shadow-lg shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#C89B3C] text-[#0B1B4D] flex items-center justify-center font-black shadow-sm">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-white font-extrabold text-base tracking-wide">
                  Official Admission Form
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-[#C89B3C]/20 border border-[#C89B3C]/60 text-[#FDE68A] text-[10px] font-black tracking-wider">
                  2 PAGES · A4
                </span>
              </div>
              <p className="text-slate-300 text-xs">
                {admission.studentName || 'Applicant'} • {regNo}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrint}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C89B3C] to-[#E2BA61] hover:brightness-105 text-[#0B1B4D] font-black text-sm flex items-center gap-2 shadow-md cursor-pointer transition-all"
            >
              <Printer className="w-4 h-4" />
              Print / Save 2-Page PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 cursor-pointer transition-all"
              title="Close (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Page Indicators */}
        <div className="flex items-center justify-center gap-4 pt-4 pb-2 shrink-0">
          <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-slate-200 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Page 1 — Admission Form &amp; Acknowledgement
          </span>
          <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-slate-200 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#C89B3C]" />
            Page 2 — Terms, Declaration &amp; Office Use
          </span>
        </div>

        {/* Scaled Side-by-Side A4 Preview */}
        <div className="flex-1 overflow-auto flex items-start justify-center gap-6 px-6 pb-8 pt-2">
          <div
            style={{
              width: PW * SCALE,
              height: PH * SCALE,
              overflow: 'hidden',
              borderRadius: 6,
              boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
              flexShrink: 0,
            }}
          >
            <div style={{ transform: `scale(${SCALE})`, transformOrigin: 'top left', width: PW, height: PH }}>
              {renderPage1()}
            </div>
          </div>

          <div
            style={{
              width: PW * SCALE,
              height: PH * SCALE,
              overflow: 'hidden',
              borderRadius: 6,
              boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
              flexShrink: 0,
            }}
          >
            <div style={{ transform: `scale(${SCALE})`, transformOrigin: 'top left', width: PW, height: PH }}>
              {renderPage2()}
            </div>
          </div>
        </div>
      </div>

      {/* Hidden Full-Size Source for Isolated 2-Page PDF Print */}
      <div id="adm-print-root" style={{ display: 'none' }}>
        {renderPage1()}
        {renderPage2()}
      </div>
    </>,
    document.body
  );
};
