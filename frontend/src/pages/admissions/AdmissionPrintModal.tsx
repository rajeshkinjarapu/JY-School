import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import jsPDF from 'jspdf';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import { getPhotoUrl } from '../../utils/photo';

interface AdmissionPrintModalProps {
  isOpen?: boolean;
  onClose: () => void;
  admission: any;
  schoolSettings?: any;
}

// High-resolution A4 canvas (200 DPI)
const CW = 1654;
const CH = 2339;
const px = (xPct: number) => (xPct / 100) * CW;
const py = (yPct: number) => (yPct / 100) * CH;

const NAVY = '#062163';
const BORDER_NAVY = '#0B2B72';
const ICE_BLUE = '#EDF4FF';
const ICE_HEADER = '#CFE0FB';
const GOLD = '#EAB308';
const GREEN = '#16A34A';
const TEXT_DARK = '#0B1D4A';
const TEXT_MUTED = '#475569';
const FONT_FAMILY = '"Segoe UI", Arial, Helvetica, sans-serif';

const loadImage = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 5000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });

const resolveAssetUrl = (src?: string) => {
  if (!src) return '';
  if (
    src.startsWith('http') ||
    src.startsWith('data:') ||
    src.startsWith('blob:')
  ) {
    return src;
  }
  return getPhotoUrl(src) || src;
};

// Draw text cleanly scaled down if wider than maxWidth so it NEVER overflows a line
const drawFitText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  opts: {
    size?: number;
    weight?: string;
    color?: string;
    align?: CanvasTextAlign;
    baseline?: CanvasTextBaseline;
    minSize?: number;
  } = {}
) => {
  const clean = String(text || '').trim();
  if (!clean) return;
  let size = opts.size ?? 24;
  const minSize = opts.minSize ?? 15;
  const weight = opts.weight ?? '700';
  ctx.save();
  ctx.fillStyle = opts.color ?? TEXT_DARK;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
  while (size > minSize && ctx.measureText(clean).width > maxWidth) {
    size -= 1;
    ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
  }
  ctx.fillText(clean, x, y, maxWidth);
  ctx.restore();
};

// Word-wrap text into up to 2 lines cleanly
const splitTwoLines = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: string
): [string, string] => {
  const clean = String(text || '').trim();
  if (!clean) return ['', ''];
  ctx.save();
  ctx.font = font;
  if (ctx.measureText(clean).width <= maxWidth) {
    ctx.restore();
    return [clean, ''];
  }
  const words = clean.split(/\s+/);
  let line1 = '';
  let idx = 0;
  while (idx < words.length) {
    const candidate = line1 ? `${line1} ${words[idx]}` : words[idx];
    if (ctx.measureText(candidate).width <= maxWidth) {
      line1 = candidate;
      idx++;
    } else {
      break;
    }
  }
  if (!line1) {
    line1 = words[0] || '';
    idx = 1;
  }
  const line2 = words.slice(idx).join(' ');
  ctx.restore();
  return [line1, line2];
};

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
};

// Crisp checkmark drawn directly inside a template checkbox square
const drawCheckmark = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fillColor = NAVY
) => {
  ctx.save();
  const half = size / 2;
  drawRoundedRect(ctx, cx - half, cy - half, size, size, size * 0.22);
  ctx.fillStyle = fillColor;
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(3, size * 0.16);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.26, cy + size * 0.02);
  ctx.lineTo(cx - size * 0.05, cy + size * 0.24);
  ctx.lineTo(cx + size * 0.29, cy - size * 0.2);
  ctx.stroke();
  ctx.restore();
};

const formatAadhaar = (val?: string | null) => {
  if (!val) return '';
  const digits = String(val).replace(/\D/g, '');
  if (digits.length === 12) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)}`;
  }
  return String(val).trim();
};

export const AdmissionPrintModal: React.FC<AdmissionPrintModalProps> = ({
  isOpen = true,
  onClose,
  admission,
}) => {
  const startedRef = useRef(false);

  useEffect(() => {
    if (!isOpen || !admission || startedRef.current) return;
    startedRef.current = true;

    const generateOverlayPdf = async () => {
      try {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }

        // Load both exact user template backgrounds + student portrait in parallel
        const photoSrc = resolveAssetUrl(admission?.studentImage);
        const [bg1, bg2, studentImg] = await Promise.all([
          loadImage('/admission-page1.jpg?v=2'),
          loadImage('/admission-page2.jpg?v=2'),
          photoSrc ? loadImage(photoSrc) : Promise.resolve(null),
        ]);

        if (!bg1 || !bg2) {
          toast.error(
            'Template images missing! Please copy admission-page1.jpg & admission-page2.jpg into frontend/public/.'
          );
          return;
        }

        // Common derived values from Application Form record
        const yr = new Date().getFullYear();
        const academicYear = String(admission?.academicYear || `${yr}-${yr + 1}`).toUpperCase();
        const regNo = String(
          admission?.regNo ||
            `ADM-${new Date(admission?.createdAt || Date.now()).getFullYear()}-${(
              admission?.id?.slice(0, 6) || '001'
            ).toUpperCase()}`
        ).toUpperCase();

        const createdObj = admission?.createdAt ? new Date(admission.createdAt) : new Date();
        const regDD = String(createdObj.getDate()).padStart(2, '0');
        const regMM = String(createdObj.getMonth() + 1).padStart(2, '0');
        const regYYYY = String(createdObj.getFullYear());
        const regDateFull = `${regDD}/${regMM}/${regYYYY}`;

        let dobDigits: string[] = [];
        if (admission?.dob) {
          try {
            const d = new Date(admission.dob);
            if (!isNaN(d.getTime())) {
              const dd = String(d.getDate()).padStart(2, '0');
              const mm = String(d.getMonth() + 1).padStart(2, '0');
              const yyyy = String(d.getFullYear());
              dobDigits = [...dd, ...mm, ...yyyy];
            }
          } catch {
            dobDigits = [];
          }
        }

        const genderStr = String(admission?.gender || '').toUpperCase();
        const isBoy = genderStr === 'MALE' || genderStr === 'BOY';
        const isGirl = genderStr === 'FEMALE' || genderStr === 'GIRL';

        const addressFull = (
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

        const fatherMobile = String(admission?.fatherPhone || admission?.phone || '').trim();
        const motherMobile = String(admission?.motherPhone || admission?.alternatePhone || '').trim();
        const mobileCombined =
          fatherMobile && motherMobile && fatherMobile !== motherMobile
            ? `${fatherMobile} (F)   /   ${motherMobile} (M)`
            : fatherMobile || motherMobile;

        const fatherOcc = String(admission?.fatherOccupation || '').trim().toUpperCase();
        const motherOcc = String(admission?.motherOccupation || '').trim().toUpperCase();
        const occCombined =
          fatherOcc && motherOcc
            ? `${fatherOcc} (F)   /   ${motherOcc} (M)`
            : fatherOcc || motherOcc;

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

        const feeNumber = admission?.admissionFee ? Number(admission.admissionFee) : 0;
        const feeText = feeNumber > 0 ? `${feeNumber.toLocaleString('en-IN')}/-` : '';
        const payStatus = String(admission?.paymentStatus || '').toUpperCase();
        const isPaid = payStatus === 'PAID' || payStatus === 'COMPLETED' || payStatus === 'APPROVED';
        const isPending = !isPaid && (payStatus === 'PENDING' || feeNumber > 0);

        // ═══════════════════════════════════════════════════════════════════
        // PAGE 1 CANVAS (Exact user image + pixel-accurate student overlay)
        // ═══════════════════════════════════════════════════════════════════
        const c1 = document.createElement('canvas');
        c1.width = CW;
        c1.height = CH;
        const ctx1 = c1.getContext('2d')!;
        ctx1.fillStyle = '#FFFFFF';
        ctx1.fillRect(0, 0, CW, CH);
        ctx1.drawImage(bg1, 0, 0, CW, CH);

        // Academic Year (gold pill below ADMISSION FORM)
        drawFitText(ctx1, academicYear, px(59.8), py(24.35), px(12.2), {
          size: 21,
          weight: '800',
          color: NAVY,
          align: 'center',
        });

        // Reg. No. & Date (cream strip)
        drawFitText(ctx1, regNo, px(31.8), py(28.85), px(29.5), {
          size: 24,
          weight: '800',
          color: NAVY,
          align: 'center',
        });
        drawFitText(ctx1, regDD, px(69.5), py(28.85), px(5.2), {
          size: 23,
          weight: '800',
          color: NAVY,
          align: 'center',
        });
        drawFitText(ctx1, regMM, px(76.1), py(28.85), px(5.2), {
          size: 23,
          weight: '800',
          color: NAVY,
          align: 'center',
        });
        drawFitText(ctx1, regYYYY, px(83.8), py(28.85), px(7.6), {
          size: 23,
          weight: '800',
          color: NAVY,
          align: 'center',
        });

        // STUDENT DETAILS
        drawFitText(
          ctx1,
          String(admission?.studentName || '').toUpperCase(),
          px(25.2),
          py(36.35),
          px(47.0),
          { size: 25, weight: '800', color: NAVY }
        );
        drawFitText(
          ctx1,
          String(admission?.classApplied || '').toUpperCase(),
          px(25.2),
          py(39.95),
          px(47.0),
          { size: 24, weight: '800', color: NAVY }
        );

        // Date of Birth — 8 exact box centers
        const dobCentersX = [25.15, 27.65, 31.65, 34.15, 38.05, 40.55, 43.05, 45.55];
        dobDigits.forEach((digit, idx) => {
          if (dobCentersX[idx] !== undefined) {
            drawFitText(ctx1, digit, px(dobCentersX[idx]), py(44.2), px(2.3), {
              size: 22,
              weight: '800',
              color: NAVY,
              align: 'center',
              baseline: 'middle',
            });
          }
        });

        // Gender Checkmarks (Boy / Girl)
        if (isBoy) drawCheckmark(ctx1, px(60.15), py(43.9), px(2.15), NAVY);
        if (isGirl) drawCheckmark(ctx1, px(68.95), py(43.9), px(2.15), NAVY);

        // Address (wrapped neatly across the 2 template underlines)
        const [addr1, addr2] = splitTwoLines(
          ctx1,
          addressFull,
          px(47.2),
          `700 22px ${FONT_FAMILY}`
        );
        drawFitText(ctx1, addr1, px(25.2), py(48.55), px(47.0), {
          size: 22,
          weight: '700',
          color: TEXT_DARK,
        });
        if (addr2) {
          drawFitText(ctx1, addr2, px(25.2), py(51.45), px(47.0), {
            size: 22,
            weight: '700',
            color: TEXT_DARK,
          });
        }

        // STUDENT PHOTO (clipped cleanly inside the rounded dashed photo box)
        if (studentImg) {
          const bx = px(76.2);
          const by = py(35.0);
          const bw = px(17.9);
          const bh = py(15.4);
          ctx1.save();
          drawRoundedRect(ctx1, bx, by, bw, bh, 22);
          ctx1.clip();
          ctx1.fillStyle = '#FFFFFF';
          ctx1.fillRect(bx, by, bw, bh);

          // Cover-fit aligned to top center so forehead never clips
          const iw = studentImg.naturalWidth || studentImg.width;
          const ih = studentImg.naturalHeight || studentImg.height;
          const scale = Math.max(bw / iw, bh / ih);
          const dw = iw * scale;
          const dh = ih * scale;
          const dx = bx + (bw - dw) / 2;
          const dy = by + Math.max(0, (bh - dh) * 0.12);
          ctx1.drawImage(studentImg, dx, dy, dw, dh);
          ctx1.restore();

          // Subtle crisp inner navy frame around photo
          ctx1.save();
          drawRoundedRect(ctx1, bx, by, bw, bh, 22);
          ctx1.strokeStyle = NAVY;
          ctx1.lineWidth = 3;
          ctx1.stroke();
          ctx1.restore();
        }

        // PARENT / GUARDIAN DETAILS
        drawFitText(
          ctx1,
          String(admission?.fatherName || '').toUpperCase(),
          px(26.0),
          py(58.85),
          px(66.5),
          { size: 24, weight: '800', color: NAVY }
        );
        drawFitText(
          ctx1,
          String(admission?.motherName || '').toUpperCase(),
          px(26.0),
          py(61.8),
          px(66.5),
          { size: 24, weight: '800', color: NAVY }
        );
        drawFitText(ctx1, mobileCombined, px(26.0), py(64.75), px(66.5), {
          size: 23,
          weight: '800',
          color: NAVY,
        });
        drawFitText(ctx1, occCombined, px(26.0), py(67.7), px(66.5), {
          size: 23,
          weight: '700',
          color: TEXT_DARK,
        });

        // SIBLING DETAILS (3 template rows)
        const sibY = [78.6, 82.1, 85.6];
        if (siblingsList.length === 0) {
          drawFitText(ctx1, 'NA — ONLY CHILD', px(31.8), py(sibY[0]), px(33.5), {
            size: 21,
            weight: '700',
            color: TEXT_MUTED,
            align: 'center',
            baseline: 'middle',
          });
        } else {
          siblingsList.slice(0, 3).forEach((sib: any, idx: number) => {
            const ry = py(sibY[idx]);
            drawFitText(ctx1, String(sib?.name || '—').toUpperCase(), px(31.8), ry, px(33.5), {
              size: 21,
              weight: '700',
              color: TEXT_DARK,
              align: 'center',
              baseline: 'middle',
            });
            drawFitText(ctx1, String(sib?.className || '—').toUpperCase(), px(59.8), ry, px(17.5), {
              size: 21,
              weight: '700',
              color: TEXT_DARK,
              align: 'center',
              baseline: 'middle',
            });
            drawFitText(ctx1, String(sib?.schoolName || '—').toUpperCase(), px(82.0), ry, px(23.5), {
              size: 20,
              weight: '700',
              color: TEXT_DARK,
              align: 'center',
              baseline: 'middle',
            });
          });
        }

        // FEE DETAILS
        drawFitText(ctx1, feeText, px(38.5), py(94.95), px(18.0), {
          size: 25,
          weight: '800',
          color: NAVY,
          align: 'center',
        });
        if (isPaid) drawCheckmark(ctx1, px(71.05), py(94.85), px(2.25), GREEN);
        if (isPending) drawCheckmark(ctx1, px(83.25), py(94.85), px(2.25), '#D97706');

        // ═══════════════════════════════════════════════════════════════════
        // PAGE 2 CANVAS (Exact user image + Additional Details + Fee Details)
        // ═══════════════════════════════════════════════════════════════════
        const c2 = document.createElement('canvas');
        c2.width = CW;
        c2.height = CH;
        const ctx2 = c2.getContext('2d')!;
        ctx2.fillStyle = '#FFFFFF';
        ctx2.fillRect(0, 0, CW, CH);
        ctx2.drawImage(bg2, 0, 0, CW, CH);

        // Seamlessly cover the duplicate top "SIBLING(S) DETAILS" box (already shown on Page 1!)
        // and replace it in the EXACT matching Royal Navy + Ice-Blue template style with ALL
        // extra Application Form fields (Aadhaar, Caste, Religion, State, Previous School, etc.)
        const boxX = px(2.2);
        const boxY = py(2.0);
        const boxW = px(95.6);
        const boxH = py(15.2);
        ctx2.fillStyle = '#FFFFFF';
        ctx2.fillRect(boxX - 4, boxY - 4, boxW + 8, boxH + 10);

        // Rounded outer card matching Page 2 template border
        const cardY = py(4.1);
        const cardH = py(12.6);
        drawRoundedRect(ctx2, px(3.0), cardY, px(94.0), cardH, 20);
        ctx2.fillStyle = '#FFFFFF';
        ctx2.fill();
        ctx2.strokeStyle = BORDER_NAVY;
        ctx2.lineWidth = 3;
        ctx2.stroke();

        // Floating Royal Navy Pill Header ("ADDITIONAL STUDENT DETAILS")
        const pillX = px(3.0);
        const pillY = py(2.55);
        const pillW = px(39.0);
        const pillH = py(3.2);
        drawRoundedRect(ctx2, pillX, pillY, pillW, pillH, pillH / 2);
        ctx2.fillStyle = NAVY;
        ctx2.fill();
        drawFitText(
          ctx2,
          'ADDITIONAL STUDENT DETAILS',
          pillX + pillW / 2,
          pillY + pillH / 2 + 2,
          pillW - 36,
          {
            size: 24,
            weight: '800',
            color: '#FFFFFF',
            align: 'center',
            baseline: 'middle',
          }
        );

        // Clean 2-Row Matching Ice-Blue Grid inside Additional Student Details Card
        const gx = px(4.6);
        const gw = px(90.8);
        const r1y = py(6.4);
        const r2y = py(11.4);
        const rhHeader = py(2.0);
        const rhVal = py(2.6);

        const drawMiniTable = (
          yTop: number,
          cols: { label: string; value: string; pct: number }[]
        ) => {
          // Header fill
          ctx2.fillStyle = ICE_HEADER;
          ctx2.fillRect(gx, yTop, gw, rhHeader);
          // Value fill
          ctx2.fillStyle = '#FFFFFF';
          ctx2.fillRect(gx, yTop + rhHeader, gw, rhVal);
          // Outer rect
          ctx2.strokeStyle = BORDER_NAVY;
          ctx2.lineWidth = 2;
          ctx2.strokeRect(gx, yTop, gw, rhHeader + rhVal);
          // Mid horizontal divider
          ctx2.beginPath();
          ctx2.moveTo(gx, yTop + rhHeader);
          ctx2.lineTo(gx + gw, yTop + rhHeader);
          ctx2.stroke();

          let curX = gx;
          cols.forEach((col, i) => {
            const cw = (col.pct / 100) * gw;
            if (i > 0) {
              ctx2.beginPath();
              ctx2.moveTo(curX, yTop);
              ctx2.lineTo(curX, yTop + rhHeader + rhVal);
              ctx2.stroke();
            }
            drawFitText(ctx2, col.label, curX + cw / 2, yTop + rhHeader / 2 + 1, cw - 12, {
              size: 17,
              weight: '800',
              color: NAVY,
              align: 'center',
              baseline: 'middle',
            });
            drawFitText(
              ctx2,
              col.value || '—',
              curX + cw / 2,
              yTop + rhHeader + rhVal / 2 + 1,
              cw - 14,
              {
                size: 19,
                weight: '700',
                color: TEXT_DARK,
                align: 'center',
                baseline: 'middle',
              }
            );
            curX += cw;
          });
        };

        const casteCombined = [admission?.caste, admission?.subCaste]
          .filter(Boolean)
          .join(' / ')
          .toUpperCase();

        drawMiniTable(r1y, [
          { label: 'NATIONALITY', value: String(admission?.nationality || 'INDIAN').toUpperCase(), pct: 18 },
          { label: 'STATE', value: String(admission?.state || '—').toUpperCase(), pct: 22 },
          { label: 'RELIGION', value: String(admission?.religion || '—').toUpperCase(), pct: 16 },
          { label: 'CASTE / SUB-CASTE', value: casteCombined || '—', pct: 26 },
          { label: 'MOTHER TONGUE', value: String(admission?.motherTongue || '—').toUpperCase(), pct: 18 },
        ]);

        drawMiniTable(r2y, [
          { label: 'STUDENT AADHAAR', value: formatAadhaar(admission?.aadharNo) || '—', pct: 24 },
          { label: 'FATHER AADHAAR', value: formatAadhaar(admission?.fatherAadhar) || '—', pct: 23 },
          { label: 'MOTHER AADHAAR', value: formatAadhaar(admission?.motherAadhar) || '—', pct: 23 },
          { label: 'PREVIOUS SCHOOL', value: String(admission?.previousSchool || '—').toUpperCase(), pct: 30 },
        ]);

        // Small matching Student Reg tag at top right of Page 2
        drawFitText(ctx2, `REG NO: ${regNo}`, px(96.0), py(3.25), px(35.0), {
          size: 18,
          weight: '800',
          color: NAVY,
          align: 'right',
        });

        // Subtle gold dot accent line on left card spacing? Clean — leave rest 100% pure template!
        // Page 2 ADMISSION FEE DETAILS (left box)
        drawFitText(ctx2, feeText, px(43.2), py(24.05), px(18.5), {
          size: 22,
          weight: '800',
          color: NAVY,
          align: 'center',
        });
        drawFitText(
          ctx2,
          String(admission?.paymentMethod || '').toUpperCase(),
          px(43.2),
          py(26.55),
          px(18.5),
          {
            size: 21,
            weight: '800',
            color: NAVY,
            align: 'center',
          }
        );
        drawFitText(
          ctx2,
          String(admission?.transactionId || admission?.utrNumber || '').toUpperCase(),
          px(43.2),
          py(28.95),
          px(18.5),
          {
            size: 19,
            weight: '700',
            color: NAVY,
            align: 'center',
          }
        );
        drawFitText(ctx2, isPaid ? regDateFull : '', px(43.2), py(31.4), px(18.5), {
          size: 21,
          weight: '800',
          color: NAVY,
          align: 'center',
        });

        // Add subtle gold hairline under Reg No pill? No — keep crisp!
        ctx2.save();
        ctx2.fillStyle = ICE_BLUE;
        ctx2.fillRect(px(95.0), py(2.0), px(0), px(0));
        ctx2.restore();
        void GOLD;

        // Build final exact 2-Page A4 PDF
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4',
          compress: true,
        });

        pdf.addImage(c1.toDataURL('image/jpeg', 0.96), 'JPEG', 0, 0, 210, 297);
        pdf.addPage('a4', 'portrait');
        pdf.addImage(c2.toDataURL('image/jpeg', 0.96), 'JPEG', 0, 0, 210, 297);

        const safeName = String(admission.studentName || regNo)
          .replace(/[^a-zA-Z0-9_-]+/g, '_')
          .slice(0, 40);
        pdf.save(`Admission_Form_${safeName}.pdf`);
        toast.success('2-Page Admission Form PDF downloaded!');
      } catch (err) {
        console.error('Admission template overlay PDF error:', err);
        toast.error('Failed to generate Admission PDF');
      } finally {
        startedRef.current = false;
        onClose();
      }
    };

    generateOverlayPdf();
  }, [isOpen, admission, onClose]);

  if (!isOpen || !admission) return null;

  return createPortal(
    <div className="fixed bottom-5 right-5 z-[9999] bg-[#062163] text-white px-4 py-2.5 rounded-xl shadow-xl border border-amber-400/60 flex items-center gap-2.5 text-xs font-bold">
      <Loader2 className="w-4 h-4 text-amber-300 animate-spin" />
      Generating Official 2-Page Admission PDF...
    </div>,
    document.body
  );
};
