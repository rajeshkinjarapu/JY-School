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

// TRUE 300 DPI A4 Portrait Canvas (Zero Quality Loss!)
const CW = 2480;
const CH = 3508;
const px = (xPct: number) => (xPct / 100) * CW;
const py = (yPct: number) => (yPct / 100) * CH;

const NAVY = '#061B52';
const GREEN = '#16A34A';
const MUTED = '#475569';
const FONT_FAMILY = '"Barlow", "Segoe UI", Arial, Helvetica, sans-serif';

const loadImage = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 6000);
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

// Crisp bold UPPERCASE text auto-fitted inside exact maxWidth (never overflows or clips)
const drawBoldUpper = (
  ctx: CanvasRenderingContext2D,
  text: string | null | undefined,
  x: number,
  y: number,
  maxWidth: number,
  opts: {
    size?: number;
    minSize?: number;
    weight?: string;
    color?: string;
    align?: CanvasTextAlign;
    baseline?: CanvasTextBaseline;
  } = {}
) => {
  const clean = String(text ?? '').trim().toUpperCase();
  if (!clean) return;
  let size = opts.size ?? 44;
  const minSize = opts.minSize ?? 24;
  const weight = opts.weight ?? '700';
  ctx.save();
  ctx.fillStyle = opts.color ?? NAVY;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'middle';
  ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
  while (size > minSize && ctx.measureText(clean).width > maxWidth) {
    size -= 1;
    ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
  }
  ctx.fillText(clean, x, y, maxWidth);
  ctx.restore();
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

// Sharp vector checkmark centered inside template checkbox square
const drawCheckmark = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fillColor = NAVY
) => {
  ctx.save();
  const half = size / 2;
  drawRoundedRect(ctx, cx - half, cy - half, size, size, size * 0.18);
  ctx.fillStyle = fillColor;
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(5, size * 0.16);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.27, cy + size * 0.03);
  ctx.lineTo(cx - size * 0.05, cy + size * 0.25);
  ctx.lineTo(cx + size * 0.30, cy - size * 0.22);
  ctx.stroke();
  ctx.restore();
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

    const generateHdPdf = async () => {
      try {
        if (document.fonts) {
          await Promise.all([
            document.fonts.load('700 46px "Barlow"').catch(() => []),
            document.fonts.load('800 46px "Barlow"').catch(() => []),
            document.fonts.ready,
          ]);
        }

        const photoSrc = resolveAssetUrl(admission?.studentImage);
        const [bg1, bg2, studentImg] = await Promise.all([
          loadImage('/admission-page1.webp?v=1'),
          loadImage('/admission-page2.webp?v=1'),
          photoSrc ? loadImage(photoSrc) : Promise.resolve(null),
        ]);

        if (!bg1 || !bg2) {
          toast.error(
            'Template images missing! Copy admission-page1.webp & admission-page2.webp into frontend/public/.'
          );
          return;
        }

        // ─── Extract All Application Form Fields ───────────────────────────
        const yr = new Date().getFullYear();
        const academicYear = String(admission?.academicYear || `${yr}-${yr + 1}`).trim();
        const regNo = String(
          admission?.regNo ||
            `ADM-${new Date(admission?.createdAt || Date.now()).getFullYear()}-${(
              admission?.id?.slice(0, 6) || '001'
            ).toUpperCase()}`
        ).trim();

        const fmtDate = (raw?: any) => {
          const d = raw ? new Date(raw) : new Date();
          if (isNaN(d.getTime())) return '';
          const dd = String(d.getDate()).padStart(2, '0');
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          const yyyy = String(d.getFullYear());
          return `${dd}/${mm}/${yyyy}`;
        };
        const admissionDate = fmtDate(admission?.createdAt);

        let dobDigits: string[] = [];
        if (admission?.dob) {
          const d = new Date(admission.dob);
          if (!isNaN(d.getTime())) {
            const dd = String(d.getDate()).padStart(2, '0');
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const yyyy = String(d.getFullYear());
            dobDigits = [...dd, ...mm, ...yyyy];
          }
        }

        const genderStr = String(admission?.gender || '').toUpperCase();
        const isBoy = genderStr === 'MALE' || genderStr === 'BOY';
        const isGirl = genderStr === 'FEMALE' || genderStr === 'GIRL';
        const isOtherGender = Boolean(genderStr) && !isBoy && !isGirl;

        const studentAadhaarDigits = String(admission?.aadharNo || '')
          .replace(/\D/g, '')
          .slice(0, 12)
          .split('');

        const formatAadhaarGrouped = (raw?: string | null) => {
          const d = String(raw || '').replace(/\D/g, '');
          if (d.length === 12) {
            return `${d.slice(0, 4)} ${d.slice(4, 8)} ${d.slice(8, 12)}`;
          }
          return String(raw || '').trim();
        };

        const casteText = String(admission?.caste || '').trim();
        const categoryText = String(admission?.category || admission?.subCaste || '').trim();

        const pincodeMatch = String(admission?.address || '').match(/\b\d{6}\b/);
        const pincodeText = String(admission?.pincode || pincodeMatch?.[0] || '').trim();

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
        const feeDisplay = feeNumber > 0 ? `RS. ${feeNumber.toLocaleString('en-IN')}/-` : '';
        const payStatus = String(admission?.paymentStatus || '').toUpperCase();
        const isPaid = payStatus === 'PAID' || payStatus === 'COMPLETED' || payStatus === 'APPROVED';
        const isApproved = String(admission?.status || '').toUpperCase() === 'APPROVED';

        // ═══════════════════════════════════════════════════════════════════
        // PAGE 1 (300 DPI — Exact admission-page1.webp Artwork)
        // ═══════════════════════════════════════════════════════════════════
        const c1 = document.createElement('canvas');
        c1.width = CW;
        c1.height = CH;
        const ctx1 = c1.getContext('2d')!;
        ctx1.imageSmoothingEnabled = true;
        ctx1.imageSmoothingQuality = 'high';
        ctx1.fillStyle = '#FFFFFF';
        ctx1.fillRect(0, 0, CW, CH);
        ctx1.drawImage(bg1, 0, 0, CW, CH);

        // Top 4 Rounded Meta Boxes (Visually dead-center vertically + exact heading-matched bold Barlow size)
        drawBoldUpper(ctx1, regNo, px(34.4), py(22.72), px(23.0), { size: 58, weight: '800', align: 'center' });
        drawBoldUpper(ctx1, admissionDate, px(34.4), py(26.57), px(23.0), { size: 58, weight: '800', align: 'center' });
        drawBoldUpper(ctx1, academicYear, px(85.4), py(22.72), px(22.5), { size: 58, weight: '800', align: 'center' });
        drawBoldUpper(ctx1, admission?.classApplied, px(85.4), py(26.57), px(22.5), { size: 60, weight: '800', align: 'center' });

        // STUDENT DETAILS — Student Name
        drawBoldUpper(ctx1, admission?.studentName, px(28.5), py(35.22), px(41.5), { size: 58, weight: '800' });

        // Date of Birth — Redraw exact 8 clean DD / MM / YYYY rounded boxes (fixes AI template 2/3/3 grouping)
        ctx1.save();
        ctx1.fillStyle = '#FFFFFF';
        ctx1.fillRect(px(26.8), py(36.9), px(39.0), py(3.25));
        const dobBoxesX = [27.3, 31.1, 36.7, 40.5, 46.1, 49.9, 53.7, 57.5];
        const dobBoxW = px(3.25);
        const dobBoxH = py(2.52);
        const dobBoxY = py(37.26);
        const dobCenterY = dobBoxY + dobBoxH / 2;

        ctx1.strokeStyle = '#9CA3AF';
        ctx1.lineWidth = 3.5;
        dobBoxesX.forEach((bxPct) => {
          drawRoundedRect(ctx1, px(bxPct), dobBoxY, dobBoxW, dobBoxH, 10);
          ctx1.fillStyle = '#FFFFFF';
          ctx1.fill();
          ctx1.stroke();
        });

        // Crisp "/" separators matching the template style
        drawBoldUpper(ctx1, '/', px(35.53), dobCenterY + 2, px(1.8), {
          size: 56,
          weight: '700',
          color: NAVY,
          align: 'center',
        });
        drawBoldUpper(ctx1, '/', px(44.93), dobCenterY + 2, px(1.8), {
          size: 56,
          weight: '700',
          color: NAVY,
          align: 'center',
        });
        ctx1.restore();

        // Draw DOB digits dead-center inside each box (matched to heading label size)
        dobDigits.forEach((digit, idx) => {
          if (dobBoxesX[idx] !== undefined) {
            const cx = px(dobBoxesX[idx]) + dobBoxW / 2;
            drawBoldUpper(ctx1, digit, cx, dobCenterY + 3, dobBoxW - 10, {
              size: 58,
              weight: '800',
              align: 'center',
            });
          }
        });

        // Gender Checkmarks (Boy / Girl / Other — exact alignment inside template boxes)
        if (isBoy) drawCheckmark(ctx1, px(29.45), py(41.52), px(2.38), NAVY);
        if (isGirl) drawCheckmark(ctx1, px(40.10), py(41.52), px(2.38), NAVY);
        if (isOtherGender) drawCheckmark(ctx1, px(50.45), py(41.52), px(2.38), NAVY);

        // Aadhaar No. — Redraw exact 12 equal joined boxes (fixes uneven AI template box widths)
        const aadhaarBoxX = px(27.3);
        const aadhaarBoxY = py(42.95);
        const aadhaarBoxW = px(43.6);
        const aadhaarBoxH = py(2.38);
        const aadhaarCellW = aadhaarBoxW / 12;
        const aadhaarCenterY = aadhaarBoxY + aadhaarBoxH / 2;

        ctx1.save();
        ctx1.fillStyle = '#FFFFFF';
        ctx1.fillRect(px(26.8), py(42.72), px(44.8), py(2.82));

        // Outer rounded box border
        drawRoundedRect(ctx1, aadhaarBoxX, aadhaarBoxY, aadhaarBoxW, aadhaarBoxH, 8);
        ctx1.fillStyle = '#FFFFFF';
        ctx1.fill();
        ctx1.strokeStyle = '#9CA3AF';
        ctx1.lineWidth = 3.5;
        ctx1.stroke();

        // 11 perfectly equal internal dividers
        ctx1.beginPath();
        for (let i = 1; i < 12; i++) {
          const lx = aadhaarBoxX + i * aadhaarCellW;
          ctx1.moveTo(lx, aadhaarBoxY);
          ctx1.lineTo(lx, aadhaarBoxY + aadhaarBoxH);
        }
        ctx1.strokeStyle = '#9CA3AF';
        ctx1.lineWidth = 3;
        ctx1.stroke();
        ctx1.restore();

        // Draw 12 Aadhaar digits dead-center inside each box (matched to heading label size)
        studentAadhaarDigits.forEach((digit, idx) => {
          const cx = aadhaarBoxX + (idx + 0.5) * aadhaarCellW;
          drawBoldUpper(ctx1, digit, cx, aadhaarCenterY + 3, aadhaarCellW - 10, {
            size: 56,
            weight: '800',
            align: 'center',
          });
        });

        // Lined Personal Fields (Blood Group -> Nationality — exact heading label size, cleanly ABOVE each line)
        drawBoldUpper(ctx1, admission?.bloodGroup, px(28.3), py(46.72), px(41.8), { size: 58, weight: '800' });
        drawBoldUpper(ctx1, admission?.religion, px(28.3), py(49.12), px(41.8), { size: 58, weight: '800' });
        drawBoldUpper(ctx1, casteText, px(28.3), py(51.56), px(41.8), { size: 58, weight: '800' });
        drawBoldUpper(ctx1, categoryText, px(28.3), py(53.99), px(41.8), { size: 58, weight: '800' });
        drawBoldUpper(ctx1, admission?.motherTongue, px(28.3), py(56.42), px(41.8), { size: 58, weight: '800' });
        drawBoldUpper(ctx1, admission?.nationality || 'INDIAN', px(28.3), py(58.86), px(41.8), { size: 58, weight: '800' });

        // STUDENT PHOTO (Crisp cover-fit clipped strictly inside the rounded frame)
        if (studentImg) {
          const pad = 12;
          const bx = px(74.9) + pad;
          const by = py(34.4) + pad;
          const bw = px(22.5) - pad * 2;
          const bh = py(20.2) - pad * 2;
          ctx1.save();
          drawRoundedRect(ctx1, bx, by, bw, bh, 34);
          ctx1.clip();
          ctx1.fillStyle = '#FFFFFF';
          ctx1.fillRect(bx, by, bw, bh);

          const iw = studentImg.naturalWidth || studentImg.width;
          const ih = studentImg.naturalHeight || studentImg.height;
          const scale = Math.max(bw / iw, bh / ih);
          const dw = iw * scale;
          const dh = ih * scale;
          const dx = bx + (bw - dw) / 2;
          const dy = by + Math.max(0, (bh - dh) * 0.12);
          ctx1.drawImage(studentImg, dx, dy, dw, dh);
          ctx1.restore();
        }

        // PARENT / GUARDIAN DETAILS (LEFT-ALIGNED inside Father's & Mother's columns, exact heading size)
        const fatherLeftX = px(24.8);
        const fatherMaxW = px(34.5);
        const motherLeftX = px(62.6);
        const motherMaxW = px(33.0);

        drawBoldUpper(ctx1, admission?.fatherName, fatherLeftX, py(70.75), fatherMaxW, {
          size: 58,
          weight: '800',
          align: 'left',
        });
        drawBoldUpper(ctx1, admission?.motherName, motherLeftX, py(70.75), motherMaxW, {
          size: 58,
          weight: '800',
          align: 'left',
        });

        drawBoldUpper(ctx1, admission?.fatherPhone || admission?.phone, fatherLeftX, py(73.45), fatherMaxW, {
          size: 58,
          weight: '800',
          align: 'left',
        });
        drawBoldUpper(ctx1, admission?.motherPhone || admission?.alternatePhone, motherLeftX, py(73.45), motherMaxW, {
          size: 58,
          weight: '800',
          align: 'left',
        });

        drawBoldUpper(ctx1, admission?.fatherOccupation, fatherLeftX, py(76.12), fatherMaxW, {
          size: 58,
          weight: '800',
          align: 'left',
        });
        drawBoldUpper(ctx1, admission?.motherOccupation, motherLeftX, py(76.12), motherMaxW, {
          size: 58,
          weight: '800',
          align: 'left',
        });

        drawBoldUpper(ctx1, formatAadhaarGrouped(admission?.fatherAadhar), fatherLeftX, py(78.78), fatherMaxW, {
          size: 58,
          weight: '800',
          align: 'left',
        });
        drawBoldUpper(ctx1, formatAadhaarGrouped(admission?.motherAadhar), motherLeftX, py(78.78), motherMaxW, {
          size: 58,
          weight: '800',
          align: 'left',
        });

        // RESIDENTIAL ADDRESS (Exact heading label size, cleanly ABOVE each line)
        drawBoldUpper(ctx1, admission?.doorNo, px(24.0), py(86.42), px(26.5), { size: 58, weight: '800' });
        drawBoldUpper(ctx1, admission?.village || admission?.address, px(24.0), py(88.92), px(41.0), { size: 58, weight: '800' });
        drawBoldUpper(ctx1, admission?.mandal, px(24.0), py(91.42), px(22.5), { size: 58, weight: '800' });
        drawBoldUpper(ctx1, admission?.district, px(67.2), py(91.42), px(14.0), { size: 56, weight: '800' });
        drawBoldUpper(ctx1, pincodeText, px(24.0), py(93.92), px(26.5), { size: 58, weight: '800' });

        // ═══════════════════════════════════════════════════════════════════
        // PAGE 2 (300 DPI — Exact admission-page2.webp Artwork)
        // ═══════════════════════════════════════════════════════════════════
        const c2 = document.createElement('canvas');
        c2.width = CW;
        c2.height = CH;
        const ctx2 = c2.getContext('2d')!;
        ctx2.imageSmoothingEnabled = true;
        ctx2.imageSmoothingQuality = 'high';
        ctx2.fillStyle = '#FFFFFF';
        ctx2.fillRect(0, 0, CW, CH);
        ctx2.drawImage(bg2, 0, 0, CW, CH);

        // SIBLING(S) DETAILS (2 template rows — dead-center & exact heading label size)
        const sibRowsY = [13.15, 16.65];
        if (siblingsList.length === 0) {
          drawBoldUpper(ctx2, 'NA — ONLY CHILD', px(31.2), py(sibRowsY[0]), px(33.5), {
            size: 52,
            weight: '700',
            color: MUTED,
            align: 'center',
          });
        } else {
          siblingsList.slice(0, 2).forEach((sib: any, idx: number) => {
            const ry = py(sibRowsY[idx]);
            drawBoldUpper(ctx2, sib?.name || '—', px(31.2), ry, px(33.5), {
              size: 56,
              weight: '800',
              align: 'center',
            });
            drawBoldUpper(ctx2, sib?.className || '—', px(56.5), ry, px(13.0), {
              size: 56,
              weight: '800',
              align: 'center',
            });
            drawBoldUpper(ctx2, sib?.schoolName || '—', px(80.7), ry, px(31.0), {
              size: 54,
              weight: '800',
              align: 'center',
            });
          });
        }

        // ADMISSION FEE DETAILS (left card — dead-center on every underline & level with labels)
        const feeCenterX = px(41.50);
        drawBoldUpper(ctx2, feeDisplay, feeCenterX, py(26.95), px(20.5), {
          size: 56,
          weight: '800',
          align: 'center',
        });
        drawBoldUpper(ctx2, admission?.paymentMethod, feeCenterX, py(29.75), px(20.5), {
          size: 56,
          weight: '800',
          align: 'center',
        });
        drawBoldUpper(
          ctx2,
          admission?.transactionId || admission?.utrNumber,
          feeCenterX,
          py(32.55),
          px(20.5),
          { size: 52, weight: '800', align: 'center' }
        );
        drawBoldUpper(ctx2, isPaid ? admissionDate : '', feeCenterX, py(35.38), px(20.5), {
          size: 56,
          weight: '800',
          align: 'center',
        });

        // OFFICE USE ONLY — Admission Approved checkmark (only if APPROVED)
        if (isApproved) {
          drawCheckmark(ctx2, px(88.95), py(27.0), px(3.45), GREEN);
        }

        // Consent Checkbox ("I have read and understood...")
        drawCheckmark(ctx2, px(10.0), py(82.95), px(2.30), NAVY);

        // Build final Lossless-Sharp 300 DPI 2-Page A4 PDF
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4',
          compress: true,
        });

        pdf.addImage(c1.toDataURL('image/jpeg', 0.98), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
        pdf.addPage('a4', 'portrait');
        pdf.addImage(c2.toDataURL('image/jpeg', 0.98), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

        const safeName = String(admission.studentName || regNo)
          .replace(/[^a-zA-Z0-9_-]+/g, '_')
          .slice(0, 40)
          .toUpperCase();
        pdf.save(`ADMISSION_FORM_${safeName}.pdf`);
        toast.success('2-Page Admission Form PDF downloaded!');
      } catch (err) {
        console.error('Admission HD overlay PDF error:', err);
        toast.error('Failed to generate Admission PDF');
      } finally {
        startedRef.current = false;
        onClose();
      }
    };

    generateHdPdf();
  }, [isOpen, admission, onClose]);

  if (!isOpen || !admission) return null;

  return createPortal(
    <div className="fixed bottom-5 right-5 z-[9999] bg-[#061B52] text-white px-4 py-2.5 rounded-xl shadow-xl border border-amber-400/60 flex items-center gap-2.5 text-xs font-bold">
      <Loader2 className="w-4 h-4 text-amber-300 animate-spin" />
      Generating HD 300 DPI Admission PDF...
    </div>,
    document.body
  );
};
