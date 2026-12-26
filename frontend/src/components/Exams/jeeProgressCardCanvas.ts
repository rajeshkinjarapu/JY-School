import jsPDF from 'jspdf';
import { getPhotoUrl } from '../../utils/photo';
import {
  DEFAULT_PROGRESS_CARD_CONFIG,
  getStreamProgressCardDefaults,
  type ProgressCardConfig,
} from './ProgressCardSettingsModal';
import { getEffectiveSchoolCity } from '../../config/branding';

// TRUE 300 DPI A4 Portrait Canvas (Zero Quality Loss!)
export const JEE_CW = 2480;
export const JEE_CH = 3508;

const px = (xPct: number) => (xPct / 100) * JEE_CW;
const py = (yPct: number) => (yPct / 100) * JEE_CH;

const NAVY = '#0F172A';
const PURPLE_DARK = '#3B0764';
const PURPLE_MID = '#4C0F59';
const INDIGO = '#4338CA';
const RED = '#DC2626';
const GREEN = '#15803D';
const FONT_FAMILY = '"Barlow", "Segoe UI", Arial, Helvetica, sans-serif';

const TEMPLATE_SRC = '/jee-result-template.webp?v=1';

// Module-level template cache so Bulk ZIP (40-60 students) decodes template only once
let cachedTemplatePromise: Promise<HTMLImageElement | null> | null = null;

const loadImage = (src: string, withCors = true): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    if (withCors && !src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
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

const getTemplateImage = (): Promise<HTMLImageElement | null> => {
  if (!cachedTemplatePromise) {
    cachedTemplatePromise = loadImage(TEMPLATE_SRC, true).then((img) => {
      if (!img) cachedTemplatePromise = null;
      return img;
    });
  }
  return cachedTemplatePromise;
};

const resolveAssetUrl = (url?: string): string => {
  if (!url || url === 'null' || url === 'undefined') return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  if (url === '/logo.png' || url === 'logo.png') return '/logo.png';
  return getPhotoUrl(url) || '';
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

const drawTextFit = (
  ctx: CanvasRenderingContext2D,
  text: string | number | null | undefined,
  x: number,
  y: number,
  maxWidth: number,
  opts: {
    size?: number;
    minSize?: number;
    weight?: string;
    color?: string;
    align?: CanvasTextAlign;
    uppercase?: boolean;
  } = {}
) => {
  const raw = String(text ?? '').trim();
  const clean = opts.uppercase === false ? raw : raw.toUpperCase();
  if (!clean) return;

  let size = opts.size ?? 48;
  const minSize = opts.minSize ?? 22;
  const weight = opts.weight ?? '800';
  ctx.save();
  ctx.fillStyle = opts.color ?? NAVY;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
  while (size > minSize && ctx.measureText(clean).width > maxWidth) {
    size -= 1;
    ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
  }
  ctx.fillText(clean, x, y, maxWidth);
  ctx.restore();
};

export interface JeeCardRenderParams {
  data?: any;
  exam?: any;
  settings?: any;
}

const buildMarksList = (data: any, exam: any) => {
  if (Array.isArray(data?.marks) && data.marks.length > 0) return data.marks;
  if (data?.studentId || data?.rollNo) return [];

  try {
    const parsed = typeof exam?.subjects === 'string' ? JSON.parse(exam.subjects) : exam?.subjects;
    const list = Array.isArray(parsed)
      ? parsed
      : parsed?.classConfigs?.[0]?.subjects || parsed?.globalSubjects || [];
    if (Array.isArray(list) && list.length > 0) {
      return list.slice(0, 6).map((s: any, idx: number) => {
        const maxM = Number(s.maxMarks ?? s.max) || Number(exam?.maxMarks) || 100;
        const ratio = Math.max(0.76, 0.96 - idx * 0.03);
        return {
          subject: s.name || s.subject || `Subject ${idx + 1}`,
          maxMarks: maxM,
          obtained: Math.round(maxM * ratio),
        };
      });
    }
  } catch {
    // Fallback to standard JEE Mains subjects below
  }

  return [
    { subject: 'MATHEMATICS', maxMarks: 100, obtained: 98 },
    { subject: 'PHYSICS', maxMarks: 100, obtained: 95 },
    { subject: 'CHEMISTRY', maxMarks: 100, obtained: 92 },
  ];
};

const drawSignatureMultiply = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  centerX: number,
  bottomY: number,
  maxW: number,
  maxH: number
) => {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.min(maxW / iw, maxH / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = centerX - dw / 2;
  const dy = bottomY - dh;

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
};

export const renderJeeResultCardCanvas = async ({
  data = {},
  exam = {},
  settings = {},
}: JeeCardRenderParams): Promise<HTMLCanvasElement | null> => {
  if (typeof document !== 'undefined' && document.fonts) {
    await Promise.all([
      document.fonts.load('700 50px "Barlow"').catch(() => []),
      document.fonts.load('800 56px "Barlow"').catch(() => []),
      document.fonts.ready,
    ]);
  }

  const cfg: ProgressCardConfig = {
    ...DEFAULT_PROGRESS_CARD_CONFIG,
    ...getStreamProgressCardDefaults('JEE'),
    ...(settings?.progressCardConfig || {}),
  };

  const photoSrc = cfg.showPhoto ? resolveAssetUrl(data?.photo) : '';
  const teacherSigSrc = cfg.showTeacherSignature ? resolveAssetUrl(settings?.teacherSignatureUrl) : '';
  const principalSigSrc = cfg.showPrincipalSignature
    ? resolveAssetUrl(settings?.signatureUrl || settings?.principalSignatureUrl)
    : '';

  const [bg, photoImg, teacherSigImg, principalSigImg] = await Promise.all([
    getTemplateImage(),
    photoSrc ? loadImage(photoSrc, true) : Promise.resolve(null),
    teacherSigSrc ? loadImage(teacherSigSrc, true) : Promise.resolve(null),
    principalSigSrc ? loadImage(principalSigSrc, true) : Promise.resolve(null),
  ]);

  if (!bg) return null;

  const canvas = document.createElement('canvas');
  canvas.width = JEE_CW;
  canvas.height = JEE_CH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, JEE_CW, JEE_CH);
  ctx.drawImage(bg, 0, 0, JEE_CW, JEE_CH);

  const examTitle = String(settings?.examNameOverride || exam?.name || 'JEE MAINS EXAMINATION').trim();
  const marksList = buildMarksList(data, exam);
  const totalMaxMarks = marksList.reduce(
    (sum: number, m: any) => sum + (Number(m?.maxMarks ?? m?.max) || 100),
    0
  );
  const totalObtained =
    data?.total !== undefined && data?.total !== null
      ? Number(data.total) || 0
      : marksList.reduce((sum: number, m: any) => {
          const isAB = m?.remarks === 'AB' || m?.obtained === 'AB';
          return sum + (isAB ? 0 : Number(m?.obtained) || 0);
        }, 0);
  const totalPctNum = totalMaxMarks > 0 ? (totalObtained / totalMaxMarks) * 100 : 0;
  const totalPctStr = totalPctNum.toFixed(1);
  const passThreshold = Number(cfg.passThreshold) || 35;

  const studentName = String(data?.studentName || 'STUDENT NAME').trim();
  const rollNo = String(data?.rollNo || '-').trim();
  const classSec = `${data?.className || ''}${data?.section ? ` - ${data.section}` : ''}`.trim() || '-';
  const academicYear = String(data?.academicYear || '2026-2027').trim();
  const mobile = String(data?.mobile || '-').trim();
  const location = getEffectiveSchoolCity(data?.location);
  const rankText = data?.rank ? `#${data.rank}` : '';

  // 1. Dynamic Exam Title inside Purple Ribbon (preserves gold border & laurel leaves)
  ctx.save();
  const ribbonX = px(20.6);
  const ribbonY = py(15.42);
  const ribbonW = px(58.8);
  const ribbonH = py(3.04);
  const ribbonGrad = ctx.createLinearGradient(0, ribbonY, 0, ribbonY + ribbonH);
  ribbonGrad.addColorStop(0, '#5A1162');
  ribbonGrad.addColorStop(0.5, PURPLE_MID);
  ribbonGrad.addColorStop(1, '#2D0741');
  drawRoundedRect(ctx, ribbonX, ribbonY, ribbonW, ribbonH, 28);
  ctx.fillStyle = ribbonGrad;
  ctx.fill();
  ctx.restore();

  drawTextFit(ctx, examTitle, px(50.0), py(16.98), px(56.0), {
    size: 82,
    minSize: 40,
    weight: '800',
    color: '#FFFFFF',
    align: 'center',
  });

  // 2. Batch Rank Pill Box (Top right of Candidate Details — matched to heading size)
  if (cfg.showRank && rankText) {
    drawTextFit(ctx, rankText, px(89.05), py(25.68), px(10.8), {
      size: 64,
      minSize: 36,
      weight: '800',
      color: PURPLE_DARK,
      align: 'center',
    });
  }

  // 3. Candidate Details (6 dotted-underline rows, dead-level with printed headings)
  const valX = px(32.5);
  const valMaxW = px(39.3);

  drawTextFit(ctx, studentName, valX, py(29.75) + 4, valMaxW, { size: 70, minSize: 36, weight: '800', color: NAVY });
  if (cfg.showRollNo) {
    drawTextFit(ctx, rollNo, valX, py(33.40) + 4, valMaxW, { size: 68, minSize: 36, weight: '800', color: NAVY });
  }
  drawTextFit(ctx, classSec, valX, py(37.05) + 4, valMaxW, { size: 68, minSize: 36, weight: '800', color: NAVY });
  if (cfg.showAcademicYear) {
    drawTextFit(ctx, academicYear, valX, py(40.70) + 4, valMaxW, { size: 68, minSize: 36, weight: '800', color: NAVY });
  }
  if (cfg.showMobile) {
    drawTextFit(ctx, mobile, valX, py(44.35) + 4, valMaxW, { size: 68, minSize: 36, weight: '800', color: NAVY });
  }
  if (cfg.showLocation) {
    drawTextFit(ctx, location, valX, py(48.00) + 4, valMaxW, { size: 68, minSize: 36, weight: '800', color: NAVY });
  }

  // 4. Student Photo (exact flush fit inside the rounded gold frame with crisp border)
  if (cfg.showPhoto && photoImg) {
    const bx = px(74.40);
    const by = py(30.25);
    const bw = px(20.45);
    const bh = py(17.85);
    const frameR = 38;
    ctx.save();
    drawRoundedRect(ctx, bx, by, bw, bh, frameR);
    ctx.clip();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(bx, by, bw, bh);

    const iw = photoImg.naturalWidth || photoImg.width;
    const ih = photoImg.naturalHeight || photoImg.height;
    const scale = Math.max(bw / iw, bh / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = bx + (bw - dw) / 2;
    const dy = by + Math.max(0, (bh - dh) * 0.08);
    ctx.drawImage(photoImg, dx, dy, dw, dh);
    ctx.restore();

    // Subtle crisp inner gold frame stroke for razor-sharp edges
    ctx.save();
    drawRoundedRect(ctx, bx, by, bw, bh, frameR);
    ctx.strokeStyle = '#D4A017';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
  }

  // 5. Dynamic Max Aggregate Number (patches printed "300" cleanly)
  ctx.save();
  drawRoundedRect(ctx, px(88.85), py(54.12), px(7.25), py(2.40), 10);
  ctx.fillStyle = '#FDF2D0';
  ctx.fill();
  ctx.restore();

  drawTextFit(ctx, String(totalMaxMarks), px(92.45), py(55.40), px(7.0), {
    size: 74,
    minSize: 40,
    weight: '800',
    color: '#4A0D57',
    align: 'center',
  });

  // 6. Performance Summary Table (5 columns)
  const colSubjectLeft = px(5.3);
  const colSubjectDot = px(3.95);
  const colMarksCenter = px(43.3);
  const colMaxCenter = px(61.35);
  const colPctCenter = px(76.65);
  const colStatusCenter = px(90.9);

  const tableTopY = py(61.82);
  const tableBottomY = py(75.00);
  const rowCount = Math.max(1, marksList.length);
  const useNativeThreeRows = marksList.length <= 3;

  // If more than 3 subjects, repaint body rows evenly inside the exact table bounds
  if (!useNativeThreeRows) {
    const tableLeft = px(2.4);
    const tableRight = px(97.6);
    const rowH = (tableBottomY - tableTopY) / rowCount;
    ctx.save();
    for (let i = 0; i < rowCount; i++) {
      const ry = tableTopY + i * rowH;
      ctx.fillStyle = i % 2 === 1 ? '#F1F5F9' : '#FFFFFF';
      ctx.fillRect(tableLeft, ry, tableRight - tableLeft, rowH);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(tableLeft, ry + rowH);
      ctx.lineTo(tableRight, ry + rowH);
      ctx.stroke();
    }
    // Redraw vertical column dividers cleanly
    const dividers = [33.1, 53.5, 69.2, 84.1];
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.5;
    dividers.forEach((dxPct) => {
      ctx.beginPath();
      ctx.moveTo(px(dxPct), tableTopY);
      ctx.lineTo(px(dxPct), tableBottomY);
      ctx.stroke();
    });
    ctx.restore();
  }

  const nativeRowsY = [64.02, 68.42, 72.82];
  marksList.forEach((sub: any, idx: number) => {
    const cy = useNativeThreeRows
      ? py(nativeRowsY[idx] ?? 64.02 + idx * 4.4)
      : tableTopY + (idx + 0.5) * ((tableBottomY - tableTopY) / rowCount);

    const max = Number(sub?.maxMarks ?? sub?.max) || 100;
    const isAB = sub?.remarks === 'AB' || sub?.obtained === 'AB';
    const obtNum = Number(sub?.obtained) || 0;
    const obtLabel = isAB ? 'AB' : String(obtNum);
    const subPctNum = isAB ? 0 : max > 0 ? (obtNum / max) * 100 : 0;
    const subPctStr = isAB ? 'AB' : `${subPctNum.toFixed(1)}%`;
    const isPass = !isAB && subPctNum >= passThreshold;
    const fontScale = rowCount > 4 ? 0.86 : 1;

    // Bullet dot
    ctx.save();
    ctx.fillStyle = PURPLE_DARK;
    ctx.beginPath();
    ctx.arc(colSubjectDot, cy, 11 * fontScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawTextFit(ctx, sub?.subject || `SUBJECT ${idx + 1}`, colSubjectLeft + 8, cy + 2, px(26.5), {
      size: Math.round(64 * fontScale),
      minSize: 34,
      weight: '800',
      color: '#1E1B4B',
    });

    drawTextFit(ctx, obtLabel, colMarksCenter, cy + 2, px(17.5), {
      size: Math.round(76 * fontScale),
      minSize: 40,
      weight: '800',
      color: isAB ? RED : NAVY,
      align: 'center',
    });

    drawTextFit(ctx, String(max), colMaxCenter, cy + 2, px(13.5), {
      size: Math.round(66 * fontScale),
      minSize: 36,
      weight: '800',
      color: '#334155',
      align: 'center',
    });

    drawTextFit(ctx, subPctStr, colPctCenter, cy + 2, px(13.0), {
      size: Math.round(66 * fontScale),
      minSize: 36,
      weight: '800',
      color: isAB ? RED : INDIGO,
      align: 'center',
    });

    if (cfg.showStatusCol) {
      const badgeLabel = isAB ? 'ABSENT' : isPass ? 'PASS' : 'NEEDS FOCUS';
      const badgeBg = isAB ? '#FEE2E2' : isPass ? '#DCFCE7' : '#FFE4E6';
      const badgeBorder = isAB ? '#FCA5A5' : isPass ? '#86EFAC' : '#FDA4AF';
      const badgeText = isAB ? RED : isPass ? GREEN : '#BE123C';
      const bw = px(badgeLabel.length > 6 ? 12.2 : 9.6);
      const bh = py(2.85) * fontScale;

      ctx.save();
      drawRoundedRect(ctx, colStatusCenter - bw / 2, cy - bh / 2, bw, bh, 22);
      ctx.fillStyle = badgeBg;
      ctx.fill();
      ctx.strokeStyle = badgeBorder;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      drawTextFit(ctx, badgeLabel, colStatusCenter, cy + 2, bw - 16, {
        size: Math.round((badgeLabel.length > 6 ? 36 : 48) * fontScale),
        minSize: 24,
        weight: '800',
        color: badgeText,
        align: 'center',
      });
    }
  });

  // 7. GRAND TOTAL Row (cream-gold bottom row — matched to large GRAND TOTAL heading)
  const totalY = py(77.45);
  drawTextFit(ctx, String(totalObtained), colMarksCenter, totalY + 2, px(17.5), {
    size: 84,
    minSize: 44,
    weight: '800',
    color: RED,
    align: 'center',
  });
  drawTextFit(ctx, String(totalMaxMarks), colMaxCenter, totalY + 2, px(13.5), {
    size: 72,
    minSize: 38,
    weight: '800',
    color: '#1E1B4B',
    align: 'center',
  });
  drawTextFit(ctx, `${totalPctStr}%`, colPctCenter, totalY + 2, px(13.0), {
    size: 72,
    minSize: 38,
    weight: '800',
    color: '#1E1B4B',
    align: 'center',
  });

  if (cfg.showStatusCol) {
    const overallStatus = cfg.showDivision
      ? totalPctNum >= 75
        ? 'DISTINCTION'
        : totalPctNum >= 60
          ? 'FIRST CLASS'
          : totalPctNum >= passThreshold
            ? 'PASSED'
            : 'FAILED'
      : totalPctNum >= passThreshold
        ? 'PASSED'
        : 'FAILED';
    const overallColor = totalPctNum >= passThreshold ? GREEN : RED;

    drawTextFit(ctx, overallStatus, colStatusCenter, totalY + 2, px(12.6), {
      size: 52,
      minSize: 28,
      weight: '800',
      color: overallColor,
      align: 'center',
    });
  }

  // 8. Overall Performance Gauge (compact purple-gold strip right below GRAND TOTAL)
  if (cfg.showGauge) {
    const gx = px(2.6);
    const gy = py(80.35);
    const gw = px(94.8);
    const gh = py(2.30);

    ctx.save();
    drawRoundedRect(ctx, gx, gy, gw, gh, 18);
    ctx.fillStyle = '#FAF8FF';
    ctx.fill();
    ctx.strokeStyle = '#DDD6FE';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    drawTextFit(ctx, 'OVERALL PERFORMANCE GAUGE', gx + 36, gy + py(0.68), px(45), {
      size: 36,
      weight: '800',
      color: '#475569',
    });
    drawTextFit(ctx, `${totalPctStr}% OVERALL SCORE`, gx + gw - 36, gy + py(0.68), px(38), {
      size: 38,
      weight: '800',
      color: PURPLE_DARK,
      align: 'right',
    });

    const barX = gx + 36;
    const barY = gy + py(1.30);
    const barW = gw - 72;
    const barH = py(0.68);

    ctx.save();
    drawRoundedRect(ctx, barX, barY, barW, barH, barH / 2);
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();

    const fillW = Math.max(barH, (Math.min(Math.max(totalPctNum, 0), 100) / 100) * barW);
    if (totalPctNum > 0) {
      drawRoundedRect(ctx, barX, barY, fillW, barH, barH / 2);
      const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      barGrad.addColorStop(0, '#581C87');
      barGrad.addColorStop(0.5, INDIGO);
      barGrad.addColorStop(1, '#10B981');
      ctx.fillStyle = barGrad;
      ctx.fill();
    }

    // Pass threshold tick marker
    const passX = barX + (Math.min(Math.max(passThreshold, 0), 100) / 100) * barW;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(passX, barY - 5);
    ctx.lineTo(passX, barY + barH + 5);
    ctx.stroke();
    ctx.restore();
  }

  // 9. Teacher Remarks / Note Strip
  if (cfg.showRemarksBox) {
    const rx = px(2.6);
    const ry = cfg.showGauge ? py(83.00) : py(80.60);
    const rw = px(94.8);
    const rh = py(1.68);
    const remarks =
      cfg.remarksText?.trim() || 'Keep up the good effort and maintain consistent daily practice.';

    ctx.save();
    drawRoundedRect(ctx, rx, ry, rw, rh, 14);
    ctx.fillStyle = '#FFFBEB';
    ctx.fill();
    ctx.strokeStyle = '#FCD34D';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    drawTextFit(ctx, 'REMARKS :', rx + 34, ry + rh / 2 + 1, px(14.5), {
      size: 36,
      weight: '800',
      color: '#92400E',
    });
    drawTextFit(ctx, remarks, rx + px(12.6), ry + rh / 2 + 1, rw - px(14.6), {
      size: 34,
      minSize: 24,
      weight: '700',
      color: '#334155',
      uppercase: false,
    });
  }

  // 10. Clean Bottom Signatures Area (remove old small template signature graphics, enlarge & move lower)
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(px(1.8), py(87.6), px(96.4), py(5.45));
  ctx.restore();

  const sigLineY = py(90.85);
  const sigLabelY = py(92.15);
  const sigBottomY = py(90.62);
  const sigLineHalfW = px(10.0);

  const drawSigSlot = (centerXPct: number, label: string, show: boolean) => {
    if (!show) return;
    const cx = px(centerXPct);
    ctx.save();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(cx - sigLineHalfW, sigLineY);
    ctx.lineTo(cx + sigLineHalfW, sigLineY);
    ctx.stroke();
    ctx.restore();

    drawTextFit(ctx, label, cx, sigLabelY, px(24.0), {
      size: 40,
      minSize: 26,
      weight: '800',
      color: '#1E1B4B',
      align: 'center',
    });
  };

  drawSigSlot(17.5, 'PARENT SIGNATURE', cfg.showParentSignature);
  drawSigSlot(49.0, 'CLASS TEACHER', cfg.showTeacherSignature);
  drawSigSlot(80.8, 'PRINCIPAL / HEAD MASTER', cfg.showPrincipalSignature);

  // Larger, clear signature images cleanly above dashed lines (no white box background)
  if (teacherSigImg) {
    drawSignatureMultiply(ctx, teacherSigImg, px(49.0), sigBottomY, px(25.0), py(5.2));
  }
  if (principalSigImg) {
    drawSignatureMultiply(ctx, principalSigImg, px(80.8), sigBottomY, px(26.5), py(5.5));
  }

  return canvas;
};

export const generateJeeResultCardPdf = async (
  params: JeeCardRenderParams
): Promise<jsPDF | null> => {
  const canvas = await renderJeeResultCardCanvas(params);
  if (!canvas) return null;

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pdf.addImage(canvas.toDataURL('image/jpeg', 0.98), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  return pdf;
};
