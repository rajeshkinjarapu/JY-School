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

// Fresh Modern International-School Palette (Slate + Emerald)
const PRIMARY = '#0F172A';
const ACCENT = '#059669';
const ACCENT_SOFT = '#ECFDF5';
const ACCENT_BORDER = '#A7F3D0';
const SURFACE = '#F8FAFC';
const BORDER = '#CBD5E1';
const TEXT_DARK = '#0F172A';
const TEXT_MUTED = '#475569';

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
  const schoolName = getEffectiveSchoolName(schoolSettings?.schoolName);
  const schoolSub = schoolSettings?.schoolSubtitle || branding.tagline;
  const schoolAddr =
    getEffectiveSchoolAddress(schoolSettings?.address) ||
    (!branding.isPrimary ? '' : 'Near Axis Bank, Old Bus Stand, Narasannapeta');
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
        // Wait for images & layout to settle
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

        await new Promise((r) => setTimeout(r, 120));
        if (!page1Ref.current || !page2Ref.current) {
          throw new Error('Admission pages not mounted');
        }
        await Promise.all([
          waitForImages(page1Ref.current),
          waitForImages(page2Ref.current),
        ]);

        const canvasOpts = {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff',
          logging: false,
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

        const img1 = canvas1.toDataURL('image/jpeg', 0.94);
        pdf.addImage(img1, 'JPEG', 0, 0, 210, 297);

        pdf.addPage('a4', 'portrait');
        const img2 = canvas2.toDataURL('image/jpeg', 0.94);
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

  // ─── DESIGN HELPERS ──────────────────────────────────────────────────────
  const SectionTitle = ({ num, title }: { num: string; title: string }) => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 12px',
        background: PRIMARY,
        color: '#ffffff',
        borderLeft: `4px solid ${ACCENT}`,
      }}
    >
      <span
        style={{
          fontSize: 9,
          fontWeight: 900,
          color: '#6EE7B7',
          letterSpacing: '0.06em',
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
  );

  const Cell = ({
    label,
    value,
    flex = 1,
    mono = false,
    noRightBorder = false,
  }: {
    label: string;
    value?: string | null;
    flex?: number;
    mono?: boolean;
    noRightBorder?: boolean;
  }) => (
    <div
      style={{
        flex,
        minWidth: 0,
        padding: '7px 10px',
        borderRight: noRightBorder ? 'none' : `1px solid ${BORDER}`,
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

  const CheckItem = ({ checked, label }: { checked: boolean; label: string }) => (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span
        style={{
          width: 13,
          height: 13,
          borderRadius: 3,
          border: `1.5px solid ${checked ? ACCENT : '#94A3B8'}`,
          background: checked ? ACCENT : '#ffffff',
          color: '#ffffff',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 9,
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

  // ─── PAGE 1 (794 x 1123 px = A4 Portrait @ 96dpi) ────────────────────────
  const page1 = (
    <div
      ref={page1Ref}
      style={{
        width: 794,
        height: 1123,
        background: '#ffffff',
        padding: '34px 36px 30px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: '"Segoe UI", "Inter", Arial, sans-serif',
        color: TEXT_DARK,
        boxSizing: 'border-box',
        position: 'relative',
      }}
    >
      {/* Clean Top & Side Accent Bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 8,
          background: `linear-gradient(90deg, ${PRIMARY} 0%, ${ACCENT} 100%)`,
        }}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* HEADER */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            paddingBottom: 14,
            borderBottom: `2px solid ${PRIMARY}`,
          }}
        >
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: 14,
              border: `2px solid ${ACCENT}`,
              background: SURFACE,
              padding: 4,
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
                alt="Logo"
                crossOrigin="anonymous"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            ) : (
              <span style={{ fontSize: 20, fontWeight: 900, color: PRIMARY }}>
                JY
              </span>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 26,
                fontWeight: 900,
                color: PRIMARY,
                letterSpacing: '0.03em',
                lineHeight: 1.08,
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
                  color: ACCENT,
                  marginTop: 4,
                  letterSpacing: '0.04em',
                }}
              >
                {schoolSub}
              </div>
            )}
            {schoolAddr && (
              <div style={{ fontSize: 9.5, color: TEXT_MUTED, marginTop: 2 }}>
                {schoolAddr}
              </div>
            )}
          </div>
          <div
            style={{
              background: PRIMARY,
              color: '#ffffff',
              padding: '10px 14px',
              borderRadius: 10,
              borderTop: `4px solid ${ACCENT}`,
              textAlign: 'right',
              flexShrink: 0,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.08em' }}>
              ADMISSION FORM
            </div>
            <div style={{ fontSize: 9, color: '#6EE7B7', fontWeight: 700, marginTop: 3 }}>
              AY {academicYear}
            </div>
            <div style={{ fontSize: 8, color: '#CBD5E1', marginTop: 2 }}>
              Page 1 of 2
            </div>
          </div>
        </div>

        {/* META STRIP */}
        <div
          style={{
            display: 'flex',
            borderRadius: 10,
            border: `1.5px solid ${ACCENT_BORDER}`,
            background: ACCENT_SOFT,
            overflow: 'hidden',
          }}
        >
          <div style={{ flex: 1.35, padding: '8px 14px', borderRight: `1px solid ${ACCENT_BORDER}` }}>
            <div style={{ fontSize: 7.5, fontWeight: 800, color: '#047857', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
              Admission Number
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 900, color: PRIMARY, fontFamily: '"Courier New", monospace', marginTop: 2 }}>
              {regNo}
            </div>
          </div>
          <div style={{ flex: 1, padding: '8px 14px', borderRight: `1px solid ${ACCENT_BORDER}` }}>
            <div style={{ fontSize: 7.5, fontWeight: 800, color: '#047857', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
              Date of Admission
            </div>
            <div style={{ fontSize: 13, fontWeight: 800, color: PRIMARY, marginTop: 2 }}>
              {regDate}
            </div>
          </div>
          <div style={{ flex: 1, padding: '8px 14px' }}>
            <div style={{ fontSize: 7.5, fontWeight: 800, color: '#047857', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
              Class Applied For
            </div>
            <div style={{ fontSize: 13, fontWeight: 900, color: PRIMARY, marginTop: 2, textTransform: 'uppercase' }}>
              {admission.classApplied || '—'}
            </div>
          </div>
        </div>

        {/* SECTION 1: STUDENT DETAILS */}
        <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
          <SectionTitle num="01" title="Student Information" />
          <div style={{ display: 'flex', background: '#ffffff' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}` }}>
                <Cell label="Full Name of the Student (Capital Letters)" value={admission.studentName} noRightBorder />
              </div>
              <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}` }}>
                <div style={{ flex: 1, padding: '8px 10px', borderRight: `1px solid ${BORDER}` }}>
                  <div style={{ fontSize: 7.5, fontWeight: 800, color: TEXT_MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 5 }}>
                    Gender
                  </div>
                  <div style={{ display: 'flex', gap: 16 }}>
                    <CheckItem checked={isBoy} label="Boy / Male" />
                    <CheckItem checked={isGirl} label="Girl / Female" />
                  </div>
                </div>
                <div style={{ flex: 1.3, padding: '8px 10px' }}>
                  <div style={{ fontSize: 7.5, fontWeight: 800, color: TEXT_MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 5 }}>
                    Date of Birth (DD / MM / YYYY)
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                    {dobBoxes.map((ch, i) => (
                      <React.Fragment key={i}>
                        <span
                          style={{
                            width: 19,
                            height: 21,
                            border: `1.2px solid ${PRIMARY}`,
                            borderRadius: 4,
                            background: SURFACE,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 10.5,
                            fontWeight: 900,
                            color: PRIMARY,
                          }}
                        >
                          {ch}
                        </span>
                        {(i === 1 || i === 3) && (
                          <span style={{ fontSize: 11, fontWeight: 900, color: ACCENT }}>
                            /
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex' }}>
                <Cell label="Mother Tongue" value={admission.motherTongue} flex={1} />
                <Cell label="Student Aadhaar Number" value={admission.aadharNo} flex={1.3} mono noRightBorder />
              </div>
            </div>

            {/* Student Photo */}
            <div
              style={{
                width: 132,
                padding: '10px 10px',
                background: SURFACE,
                borderLeft: `1px solid ${BORDER}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  width: 104,
                  height: 126,
                  borderRadius: 8,
                  border: `1.5px solid ${PRIMARY}`,
                  background: '#ffffff',
                  padding: 3,
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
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
                      borderRadius: 5,
                    }}
                  />
                ) : (
                  <span style={{ fontSize: 8.5, color: '#94A3B8', fontWeight: 700, textAlign: 'center', lineHeight: 1.4 }}>
                    AFFIX
                    <br />
                    PASSPORT
                    <br />
                    PHOTO
                  </span>
                )}
              </div>
              <span style={{ fontSize: 7.5, fontWeight: 800, color: PRIMARY, marginTop: 5, letterSpacing: '0.06em' }}>
                STUDENT PHOTO
              </span>
            </div>
          </div>
        </div>

        {/* SECTION 2: PARENTS */}
        <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
          <SectionTitle num="02" title="Parent / Guardian Information" />
          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}`, background: SURFACE }}>
            <div style={{ flex: 1, padding: '5px 10px', borderRight: `1px solid ${BORDER}`, fontSize: 8.5, fontWeight: 900, color: ACCENT, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Father&apos;s Details
            </div>
            <div style={{ flex: 1, padding: '5px 10px', fontSize: 8.5, fontWeight: 900, color: ACCENT, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Mother&apos;s Details
            </div>
          </div>
          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}` }}>
            <Cell label="Father's Name" value={admission.fatherName} />
            <Cell label="Mother's Name" value={admission.motherName} noRightBorder />
          </div>
          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}` }}>
            <Cell label="Occupation" value={admission.fatherOccupation} />
            <Cell label="Occupation" value={admission.motherOccupation} noRightBorder />
          </div>
          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}` }}>
            <Cell label="Aadhaar Number" value={admission.fatherAadhar} mono />
            <Cell label="Aadhaar Number" value={admission.motherAadhar} mono noRightBorder />
          </div>
          <div style={{ display: 'flex' }}>
            <Cell label="Mobile Number" value={admission.fatherPhone || admission.phone} mono />
            <Cell label="Mobile Number" value={admission.motherPhone || admission.alternatePhone} mono noRightBorder />
          </div>
        </div>

        {/* SECTION 3: PERSONAL & ACADEMIC */}
        <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
          <SectionTitle num="03" title="Personal, Address & Previous School Details" />
          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}` }}>
            <Cell label="Nationality" value={admission.nationality || 'INDIAN'} flex={0.95} />
            <Cell label="State" value={admission.state} flex={1.2} />
            <Cell label="Religion" value={admission.religion} flex={0.95} />
            <Cell label="Caste" value={admission.caste} flex={0.85} />
            <Cell label="Sub-Caste" value={admission.subCaste} flex={1.2} noRightBorder />
          </div>
          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}` }}>
            <div style={{ flex: 1, padding: '8px 10px' }}>
              <div style={{ fontSize: 7.5, fontWeight: 800, color: TEXT_MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3 }}>
                Complete Residential Address
              </div>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: TEXT_DARK, textTransform: 'uppercase', lineHeight: 1.4, minHeight: 28 }}>
                {address || '—'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex' }}>
            <Cell label="Previous School Studied" value={admission.previousSchool} flex={1.5} />
            <div style={{ flex: 1, padding: '7px 12px', background: ACCENT_SOFT, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <span style={{ fontSize: 7.5, fontWeight: 800, color: '#047857', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Annual Fee Fixed ({academicYear})
              </span>
              <span style={{ fontSize: 15, fontWeight: 900, color: PRIMARY, marginTop: 1 }}>
                {feeAmount}
              </span>
            </div>
          </div>
        </div>

        {/* PAGE 1 SIGNATURES */}
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '32px 12px 0' }}>
          <div style={{ width: '38%', textAlign: 'center', borderTop: `1.5px solid ${PRIMARY}`, paddingTop: 6, fontSize: 9.5, fontWeight: 800, color: PRIMARY, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Signature of Parent / Guardian
          </div>
          <div style={{ width: '38%', textAlign: 'center', borderTop: `1.5px solid ${PRIMARY}`, paddingTop: 6, fontSize: 9.5, fontWeight: 800, color: PRIMARY, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Signature of Principal
          </div>
        </div>
      </div>

      {/* TEAR-OFF ACKNOWLEDGEMENT SLIP */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div style={{ flex: 1, borderTop: `1.5px dashed ${ACCENT}` }} />
          <span style={{ fontSize: 8.5, fontWeight: 800, letterSpacing: '0.1em', color: '#047857' }}>
            CUT HERE — PARENT ACKNOWLEDGEMENT SLIP
          </span>
          <div style={{ flex: 1, borderTop: `1.5px dashed ${ACCENT}` }} />
        </div>

        <div style={{ border: `1.5px solid ${PRIMARY}`, borderRadius: 10, overflow: 'hidden' }}>
          <div
            style={{
              background: PRIMARY,
              color: '#ffffff',
              padding: '7px 14px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: `3px solid ${ACCENT}`,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: '0.04em' }}>
              {schoolName}
              <span style={{ fontSize: 9, fontWeight: 700, color: '#6EE7B7', marginLeft: 8 }}>
                • ACKNOWLEDGEMENT SLIP
              </span>
            </div>
            <div style={{ fontSize: 10, fontWeight: 900, fontFamily: '"Courier New", monospace', color: '#6EE7B7' }}>
              {regNo}
            </div>
          </div>
          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}` }}>
            <Cell label="Student Name" value={admission.studentName} flex={1.5} />
            <Cell label="Class Applied" value={admission.classApplied} flex={0.9} />
            <Cell label="Date" value={regDate} flex={0.8} noRightBorder />
          </div>
          <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER}` }}>
            <Cell label="Father's Name" value={admission.fatherName} flex={1.5} />
            <Cell label={`Annual Fee (${academicYear})`} value={feeAmount} flex={1.7} noRightBorder />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', padding: '26px 14px 8px', background: SURFACE }}>
            <div style={{ width: '34%', textAlign: 'center', borderTop: `1px solid ${PRIMARY}`, paddingTop: 4, fontSize: 8.5, fontWeight: 800, color: PRIMARY, textTransform: 'uppercase' }}>
              Parent Signature
            </div>
            <span style={{ fontSize: 8, fontWeight: 700, color: TEXT_MUTED }}>
              Retain for future reference
            </span>
            <div style={{ width: '34%', textAlign: 'center', borderTop: `1px solid ${PRIMARY}`, paddingTop: 4, fontSize: 8.5, fontWeight: 800, color: PRIMARY, textTransform: 'uppercase' }}>
              Principal Signature &amp; Seal
            </div>
          </div>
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
        padding: '34px 36px 28px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: '"Segoe UI", "Inter", Arial, sans-serif',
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
          background: `linear-gradient(90deg, ${PRIMARY} 0%, ${ACCENT} 100%)`,
        }}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* COMPACT PAGE 2 HEADER */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: 10,
            borderBottom: `2px solid ${PRIMARY}`,
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 900, color: PRIMARY, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
              {schoolName}
            </div>
            <div style={{ fontSize: 9.5, color: TEXT_MUTED, fontWeight: 600 }}>
              Terms, Declaration &amp; Official Record • Applicant: <strong style={{ color: PRIMARY }}>{admission.studentName || '—'}</strong>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, fontWeight: 900, color: ACCENT, fontFamily: '"Courier New", monospace' }}>
              {regNo}
            </div>
            <div style={{ fontSize: 8.5, color: TEXT_MUTED, fontWeight: 700 }}>
              AY {academicYear} • Page 2 of 2
            </div>
          </div>
        </div>

        {/* SECTION 4: SIBLING DETAILS */}
        <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
          <SectionTitle num="04" title="Sibling Details" />
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
            <thead>
              <tr style={{ background: SURFACE }}>
                <th style={{ padding: '7px 8px', borderBottom: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, width: 48, fontSize: 8, fontWeight: 800, color: PRIMARY, textTransform: 'uppercase' }}>
                  S.No
                </th>
                <th style={{ padding: '7px 10px', borderBottom: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, textAlign: 'left', fontSize: 8, fontWeight: 800, color: PRIMARY, textTransform: 'uppercase' }}>
                  Sibling Name
                </th>
                <th style={{ padding: '7px 10px', borderBottom: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, width: 120, fontSize: 8, fontWeight: 800, color: PRIMARY, textTransform: 'uppercase' }}>
                  Class / Grade
                </th>
                <th style={{ padding: '7px 10px', borderBottom: `1px solid ${BORDER}`, textAlign: 'left', fontSize: 8, fontWeight: 800, color: PRIMARY, textTransform: 'uppercase' }}>
                  School Currently Studying
                </th>
              </tr>
            </thead>
            <tbody>
              {siblingRows.map((sib: any, idx: number) => (
                <tr key={idx}>
                  <td style={{ padding: '7px 8px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, textAlign: 'center', fontWeight: 700, color: TEXT_MUTED }}>
                    {sib._only ? '—' : idx + 1}
                  </td>
                  <td style={{ padding: '7px 10px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, fontWeight: 700, color: sib._only ? TEXT_MUTED : TEXT_DARK, fontStyle: sib._only ? 'italic' : 'normal' }}>
                    {sib.name || '—'}
                  </td>
                  <td style={{ padding: '7px 10px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`, textAlign: 'center', fontWeight: 700 }}>
                    {sib.className || '—'}
                  </td>
                  <td style={{ padding: '7px 10px', borderBottom: idx === siblingRows.length - 1 ? 'none' : `1px solid ${BORDER}`, fontWeight: 600 }}>
                    {sib.schoolName || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* SECTION 5: TERMS & CONDITIONS */}
        <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
          <SectionTitle num="05" title="Terms & Conditions (Rules & Regulations)" />
          <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 7, background: '#ffffff' }}>
            {TERMS.map((rule, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                <span
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 5,
                    background: idx === TERMS.length - 1 ? '#FEE2E2' : ACCENT_SOFT,
                    border: `1px solid ${idx === TERMS.length - 1 ? '#FCA5A5' : ACCENT_BORDER}`,
                    color: idx === TERMS.length - 1 ? '#B91C1C' : '#047857',
                    fontSize: 9,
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
                    fontSize: 10,
                    lineHeight: 1.45,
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
        <div style={{ border: `1.5px solid ${ACCENT_BORDER}`, borderRadius: 10, overflow: 'hidden', background: ACCENT_SOFT }}>
          <SectionTitle num="06" title="Declaration by Parent / Guardian" />
          <div style={{ padding: '12px 16px' }}>
            <p style={{ margin: 0, fontSize: 10, lineHeight: 1.65, color: '#1E293B', textAlign: 'justify' }}>
              I,{' '}
              <strong style={{ color: PRIMARY, borderBottom: `1.2px solid ${PRIMARY}`, padding: '0 6px' }}>
                {admission.fatherName || admission.motherName || '______________________'}
              </strong>
              , Parent / Guardian of{' '}
              <strong style={{ color: PRIMARY, borderBottom: `1.2px solid ${PRIMARY}`, padding: '0 6px' }}>
                {admission.studentName || '______________________'}
              </strong>
              , hereby declare that if my ward is admitted, I will send my child regularly to school on time with necessary books and uniform, and pay all fees as scheduled. I agree to abide by all rules and regulations of the institution. I also take full responsibility for my child outside school hours and confirm that all particulars furnished above are true and accurate.
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 28 }}>
              <div style={{ display: 'flex', gap: 24, fontSize: 10, fontWeight: 700, color: PRIMARY }}>
                <span>Place: <strong style={{ borderBottom: `1px solid ${PRIMARY}`, padding: '0 8px' }}>{admission.village || '____________'}</strong></span>
                <span>Date: <strong style={{ borderBottom: `1px solid ${PRIMARY}`, padding: '0 8px' }}>{regDate}</strong></span>
              </div>
              <div style={{ width: '36%', textAlign: 'center', borderTop: `1.5px solid ${PRIMARY}`, paddingTop: 4, fontSize: 9, fontWeight: 800, color: PRIMARY, textTransform: 'uppercase' }}>
                Signature of Parent / Guardian
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 7: FEE SCHEDULE */}
        <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
          <SectionTitle num="07" title="Fee Payment Schedule (3 Terms)" />
          <div style={{ display: 'flex', gap: 12, padding: '12px 14px', background: '#ffffff' }}>
            {[
              { term: '1st Term', due: 'August 1st Week', note: 'Opening & Tuition' },
              { term: '2nd Term', due: 'November 1st Week', note: 'Mid-Year Installment' },
              { term: '3rd Term', due: 'Before Sankranti Holidays', note: 'Final Installment' },
            ].map((item, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  background: SURFACE,
                  border: `1px solid ${BORDER}`,
                  borderTop: `3.5px solid ${ACCENT}`,
                  borderRadius: 8,
                  padding: '10px 10px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 10.5, fontWeight: 900, color: PRIMARY, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {item.term}
                </div>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#047857', marginTop: 3 }}>
                  {item.due}
                </div>
                <div style={{ fontSize: 8, color: TEXT_MUTED, marginTop: 2 }}>
                  {item.note}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 8: OFFICE USE ONLY */}
        <div style={{ border: `1.2px solid ${BORDER}`, borderRadius: 10, overflow: 'hidden' }}>
          <SectionTitle num="08" title="For Office Use Only (Checklist & Approval)" />
          <div style={{ padding: '12px 14px', background: '#ffffff' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 12 }}>
              <CheckItem checked={false} label="Birth Certificate" />
              <CheckItem checked={false} label="Transfer Certificate (TC)" />
              <CheckItem checked={false} label="Student Aadhaar Copy" />
              <CheckItem checked={false} label="Passport Photos (2)" />
              <CheckItem checked={false} label="Caste Certificate" />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: SURFACE, borderRadius: 8, border: `1px solid ${BORDER}` }}>
              <div style={{ display: 'flex', gap: 18 }}>
                <CheckItem checked={false} label="Approved" />
                <CheckItem checked={false} label="Waitlisted" />
                <CheckItem checked={false} label="Pending Documents" />
              </div>
              <span style={{ fontSize: 9.5, fontWeight: 700, color: PRIMARY }}>
                Fee Fixed: <strong>{feeAmount}</strong>
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 34 }}>
              <div style={{ width: '28%', textAlign: 'center', borderTop: `1px solid ${PRIMARY}`, paddingTop: 4, fontSize: 8.5, fontWeight: 800, color: PRIMARY, textTransform: 'uppercase' }}>
                Office Clerk
              </div>
              <span style={{ fontSize: 9, fontWeight: 700, color: TEXT_MUTED }}>
                Date: {regDate}
              </span>
              <div style={{ width: '34%', textAlign: 'center', borderTop: `1.5px solid ${PRIMARY}`, paddingTop: 4, fontSize: 8.5, fontWeight: 800, color: PRIMARY, textTransform: 'uppercase' }}>
                Principal Signature &amp; Seal
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 8,
          color: TEXT_MUTED,
          borderTop: `1px solid ${BORDER}`,
          paddingTop: 8,
        }}
      >
        <span>{schoolName} • Official Admission Record</span>
        <span>Application ID: {regNo}</span>
        <span>Page 2 of 2</span>
      </div>
    </div>
  );

  return createPortal(
    <>
      {/* Tiny non-blocking toast pill while generating PDF */}
      <div className="fixed bottom-5 right-5 z-[9999] bg-[#0F172A] text-white px-4 py-2.5 rounded-xl shadow-xl border border-emerald-500/40 flex items-center gap-2.5 text-xs font-bold">
        <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
        Generating 2-Page Admission PDF...
      </div>

      {/* Off-screen A4 render container for instant direct PDF download */}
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
