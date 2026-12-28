import jsPDF from 'jspdf';
import { getPhotoUrl } from '../../utils/photo';
import { getEffectiveSchoolCity } from '../../config/branding';
import {
  DEFAULT_PROGRESS_CARD_CONFIG,
  getStreamProgressCardDefaults,
  type ProgressCardConfig,
} from './ProgressCardSettingsModal';

// TRUE 300 DPI A4 Portrait Canvas (Zero Quality Loss!)
export const BOARD_OBJ_CW = 2480;
export const BOARD_OBJ_CH = 3508;

const px = (xPct: number) => (xPct / 100) * BOARD_OBJ_CW;
const py = (yPct: number) => (yPct / 100) * BOARD_OBJ_CH;

const NAVY = '#0F172A';
const PURPLE_DARK = '#2E1065';
const PURPLE_MID = '#3B0764';
const INDIGO = '#4338CA';
const RED = '#DC2626';
const GREEN = '#15803D';
const FONT_FAMILY = '"Barlow", "Segoe UI", Arial, Helvetica, sans-serif';

// Blank high-res template placed at frontend/public/board-objective-result-template.jpg
const TEMPLATE_SRC = '/board-objective-result-template.jpg?v=1';

// Module-level cache so Bulk ZIP (40-60 students) decodes template only once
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

// Map real DB subject names onto the 5 printed Board Objective template rows (pixel-calibrated from real render)
const NATIVE_ROWS = [
  { key: 'TELUGU', label: 'TELUGU', yPct: 65.55 },
  { key: 'HINDI', label: 'HINDI', yPct: 68.60 },
  { key: 'ENGLISH', label: 'ENGLISH', yPct: 71.65 },
  { key: 'BIOLOGY', label: 'BIOLOGY', yPct: 74.70 },
  { key: 'SOCIAL', label: 'SOCIAL', yPct: 77.75 },
] as const;

const matchNativeRowKey = (subjectName?: string): string | null => {
  const s = String(subjectName || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!s) return null;
  if (s.includes('TELUGU') || s === 'TEL' || s.includes('FIRSTLANG')) return 'TELUGU';
  if (s.includes('HINDI') || s === 'HIN' || s.includes('SECONDLANG')) return 'HINDI';
  if (s.includes('ENGLISH') || s === 'ENG' || s.includes('THIRDLANG')) return 'ENGLISH';
  if (
    s === 'BS' ||
    s === 'NS' ||
    s.includes('BIOLOG') ||
    s.includes('NATURALSCI') ||
    s.includes('BIOSCI') ||
    s === 'BIO'
  ) {
    return 'BIOLOGY';
  }
  if (s === 'SOC' || s.includes('SOCIAL')) return 'SOCIAL';
  return null;
};

const buildMarksList = (data: any, exam: any) => {
  if (Array.isArray(data?.marks) && data.marks.length > 0) return data.marks;
  if (data?.studentId || data?.rollNo) return [];

  try {
    const parsed = typeof exam?.subjects === 'string' ? JSON.parse(exam.subjects) : exam?.subjects;
    const list = Array.isArray(parsed)
      ? parsed
      : parsed?.classConfigs?.[0]?.subjects || parsed?.globalSubjects || [];
    if (Array.isArray(list) && list.length > 0) {
      return list.slice(0, 8).map((s: any, idx: number) => {
        const maxM = Number(s.maxMarks ?? s.max) || Number(exam?.maxMarks) || 50;
        const ratio = Math.max(0.76, 0.96 - idx * 0.03);
        return {
          subject: s.name || s.subject || `Subject ${idx + 1}`,
          maxMarks: maxM,
          obtained: Math.round(maxM * ratio),
        };
      });
    }
  } catch {
    // Fallback to standard 5 Board Objective subjects (250M)
  }

  return [
    { subject: 'TELUGU', maxMarks: 50, obtained: 46 },
    { subject: 'HINDI', maxMarks: 50, obtained: 44 },
    { subject: 'ENGLISH', maxMarks: 50, obtained: 45 },
    { subject: 'BIOLOGY', maxMarks: 50, obtained: 48 },
    { subject: 'SOCIAL', maxMarks: 50, obtained: 47 },
  ];
};

export interface BoardObjectiveCardRenderParams {
  data?: any;
  exam?: any;
  settings?: any;
}

export const renderBoardObjectiveResultCardCanvas = async ({
  data = {},
  exam = {},
  settings = {},
}: BoardObjectiveCardRenderParams): Promise<HTMLCanvasElement | null> => {
  if (typeof document !== 'undefined' && document.fonts) {
    await Promise.all([
      document.fonts.load('700 50px "Barlow"').catch(() => []),
      document.fonts.load('800 56px "Barlow"').catch(() => []),
      document.fonts.ready,
    ]);
  }

  const cfg: ProgressCardConfig = {
    ...DEFAULT_PROGRESS_CARD_CONFIG,
    ...getStreamProgressCardDefaults('BOARD_OBJECTIVE'),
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
  canvas.width = BOARD_OBJ_CW;
  canvas.height = BOARD_OBJ_CH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, BOARD_OBJ_CW, BOARD_OBJ_CH);
  ctx.drawImage(bg, 0, 0, BOARD_OBJ_CW, BOARD_OBJ_CH);

  const examTitle = String(
    settings?.examNameOverride || exam?.name || 'BOARD OBJECTIVE EXAMINATION'
  ).trim();
  const marksList = buildMarksList(data, exam);
  const totalMaxMarks = marksList.reduce(
    (sum: number, m: any) => sum + (Number(m?.maxMarks ?? m?.max) || 50),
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
  const location = String(getEffectiveSchoolCity(data?.location) || '-').trim();
  const rankText = data?.rank ? `#${data.rank}` : '';

  // 1. Dynamic Exam Title inside Purple Ribbon (preserves gold border & laurel leaves)
  ctx.save();
  const ribbonX = px(20.5);
  const ribbonY = py(15.95);
  const ribbonW = px(59.0);
  const ribbonH = py(3.30);
  const ribbonGrad = ctx.createLinearGradient(0, ribbonY, 0, ribbonY + ribbonH);
  ribbonGrad.addColorStop(0, '#4C1D95');
  ribbonGrad.addColorStop(0.5, PURPLE_MID);
  ribbonGrad.addColorStop(1, '#1E0840');
  drawRoundedRect(ctx, ribbonX, ribbonY, ribbonW, ribbonH, 28);
  ctx.fillStyle = ribbonGrad;
  ctx.fill();
  ctx.restore();

  drawTextFit(ctx, examTitle, px(50.0), py(17.65), px(56.0), {
    size: 76,
    minSize: 36,
    weight: '800',
    color: '#FFFFFF',
    align: 'center',
  });

  // 2. Class Rank Pill Box (dead-center inside white pill)
  if (cfg.showRank && rankText) {
    drawTextFit(ctx, rankText, px(89.50), py(29.62), px(11.6), {
      size: 62,
      minSize: 34,
      weight: '800',
      color: PURPLE_DARK,
      align: 'center',
    });
  }

  // 3. Candidate Details (6 dotted-underline rows, exact 3.73% pitch matching printed labels from STUDENT NAME -> LOCATION)
  const valX = px(32.2);
  const valMaxW = px(39.6);

  drawTextFit(ctx, studentName, valX, py(33.45), valMaxW, { size: 64, minSize: 32, weight: '800', color: NAVY });
  if (cfg.showRollNo) {
    drawTextFit(ctx, rollNo, valX, py(37.18), valMaxW, { size: 62, minSize: 32, weight: '800', color: NAVY });
  }
  drawTextFit(ctx, classSec, valX, py(40.91), valMaxW, { size: 62, minSize: 32, weight: '800', color: NAVY });
  if (cfg.showAcademicYear) {
    drawTextFit(ctx, academicYear, valX, py(44.64), valMaxW, { size: 62, minSize: 32, weight: '800', color: NAVY });
  }
  if (cfg.showMobile) {
    drawTextFit(ctx, mobile, valX, py(48.37), valMaxW, { size: 62, minSize: 32, weight: '800', color: NAVY });
  }
  if (cfg.showLocation) {
    drawTextFit(ctx, location, valX, py(52.10), valMaxW, { size: 60, minSize: 32, weight: '800', color: NAVY });
  }

  // 4. Student Photo (flush inside rounded gold frame)
  if (cfg.showPhoto && photoImg) {
    const bx = px(74.05);
    const by = py(33.40);
    const bw = px(21.35);
    const bh = py(18.75);
    const frameR = 40;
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

    ctx.save();
    drawRoundedRect(ctx, bx, by, bw, bh, frameR);
    ctx.strokeStyle = '#D4A017';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
  }

  // 5. Dynamic Max Aggregate Number (clean patch only if different from printed "250")
  if (totalMaxMarks !== 250) {
    ctx.save();
    ctx.fillStyle = '#FDF6E3';
    ctx.fillRect(px(87.6), py(56.45), px(8.8), py(3.25));
    ctx.restore();
    drawTextFit(ctx, String(totalMaxMarks), px(91.6), py(58.15), px(8.2), {
      size: 68,
      minSize: 38,
      weight: '800',
      color: '#4A0D57',
      align: 'center',
    });
  }

  // 6. Performance Summary Table (pixel-calibrated horizontal centers matching printed dividers)
  const colMarksCenter = px(43.2);
  const colMaxCenter = px(61.8);
  const colPctCenter = px(77.2);
  const colStatusCenter = px(90.8);

  const matchedBuckets = new Map<string, any>();
  let allMatchNative = marksList.length > 0 && marksList.length <= NATIVE_ROWS.length;
  for (const sub of marksList) {
    const key = matchNativeRowKey(sub?.subject);
    if (!key || matchedBuckets.has(key)) {
      allMatchNative = false;
      break;
    }
    matchedBuckets.set(key, sub);
  }

  const drawRowValues = (sub: any, cy: number, fontScale = 1) => {
    const max = Number(sub?.maxMarks ?? sub?.max) || 50;
    const isAB = sub?.remarks === 'AB' || sub?.obtained === 'AB';
    const obtNum = Number(sub?.obtained) || 0;
    const obtLabel = isAB ? 'AB' : String(obtNum);
    const subPctNum = isAB ? 0 : max > 0 ? (obtNum / max) * 100 : 0;
    const subPctStr = isAB ? 'AB' : `${subPctNum.toFixed(1)}%`;
    const isPass = !isAB && subPctNum >= passThreshold;

    drawTextFit(ctx, obtLabel, colMarksCenter, cy + 2, px(17.5), {
      size: Math.round(64 * fontScale),
      minSize: 34,
      weight: '800',
      color: isAB ? RED : NAVY,
      align: 'center',
    });

    drawTextFit(ctx, String(max), colMaxCenter, cy + 2, px(14.0), {
      size: Math.round(58 * fontScale),
      minSize: 32,
      weight: '800',
      color: '#334155',
      align: 'center',
    });

    drawTextFit(ctx, subPctStr, colPctCenter, cy + 2, px(12.2), {
      size: Math.round(58 * fontScale),
      minSize: 32,
      weight: '800',
      color: isAB ? RED : INDIGO,
      align: 'center',
    });

    if (cfg.showStatusCol) {
      const badgeLabel = isAB ? 'ABSENT' : isPass ? 'PASS' : 'NEEDS FOCUS';
      const badgeBg = isAB ? '#FEE2E2' : isPass ? '#DCFCE7' : '#FFE4E6';
      const badgeBorder = isAB ? '#FCA5A5' : isPass ? '#86EFAC' : '#FDA4AF';
      const badgeText = isAB ? RED : isPass ? GREEN : '#BE123C';
      const bw = px(badgeLabel.length > 6 ? 11.8 : 9.2);
      const bh = py(2.05) * fontScale;

      ctx.save();
      drawRoundedRect(ctx, colStatusCenter - bw / 2, cy - bh / 2, bw, bh, 18);
      ctx.fillStyle = badgeBg;
      ctx.fill();
      ctx.strokeStyle = badgeBorder;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      drawTextFit(ctx, badgeLabel, colStatusCenter, cy + 1, bw - 16, {
        size: Math.round((badgeLabel.length > 6 ? 31 : 40) * fontScale),
        minSize: 22,
        weight: '800',
        color: badgeText,
        align: 'center',
      });
    }
  };

  if (allMatchNative) {
    NATIVE_ROWS.forEach((row) => {
      const sub = matchedBuckets.get(row.key);
      if (!sub) {
        drawTextFit(ctx, '-', colMarksCenter, py(row.yPct) + 2, px(10), {
          size: 52,
          color: '#94A3B8',
          align: 'center',
        });
        return;
      }
      drawRowValues(sub, py(row.yPct), 1);
    });
  } else {
    // Dynamic repaint for custom subject names or >5 subjects
    const tableLeft = px(2.0);
    const tableRight = px(98.0);
    const tableTopY = py(64.05);
    const tableBottomY = py(79.30);
    const rowCount = Math.max(1, marksList.length);
    const rowH = (tableBottomY - tableTopY) / rowCount;
    const fontScale = rowCount > 5 ? Math.max(0.76, 5 / rowCount) : 1;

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
    const dividers = [33.5, 52.9, 70.4, 83.8];
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.5;
    dividers.forEach((dxPct) => {
      ctx.beginPath();
      ctx.moveTo(px(dxPct), tableTopY);
      ctx.lineTo(px(dxPct), tableBottomY);
      ctx.stroke();
    });
    ctx.restore();

    marksList.forEach((sub: any, idx: number) => {
      const cy = tableTopY + (idx + 0.5) * rowH;
      ctx.save();
      ctx.fillStyle = '#0E2666';
      ctx.beginPath();
      ctx.arc(px(5.2), cy, 22 * fontScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawTextFit(ctx, String(idx + 1), px(5.2), cy + 2, px(4), {
        size: Math.round(32 * fontScale),
        weight: '800',
        color: '#FFFFFF',
        align: 'center',
      });
      drawTextFit(ctx, sub?.subject || `SUBJECT ${idx + 1}`, px(9.5), cy + 2, px(23.0), {
        size: Math.round(56 * fontScale),
        minSize: 30,
        weight: '800',
        color: '#1E1B4B',
      });
      drawRowValues(sub, cy, fontScale);
    });
  }

  // 7. GRAND TOTAL Gold Row (dead-center inside gold bar: 79.30% -> 83.40%)
  const totalY = py(81.35);
  drawTextFit(ctx, String(totalObtained), colMarksCenter, totalY + 2, px(17.5), {
    size: 76,
    minSize: 40,
    weight: '800',
    color: RED,
    align: 'center',
  });
  drawTextFit(ctx, String(totalMaxMarks), colMaxCenter, totalY + 2, px(14.0), {
    size: 66,
    minSize: 36,
    weight: '800',
    color: '#1E1B4B',
    align: 'center',
  });
  drawTextFit(ctx, `${totalPctStr}%`, colPctCenter, totalY + 2, px(12.4), {
    size: 66,
    minSize: 36,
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

    drawTextFit(ctx, overallStatus, colStatusCenter, totalY + 2, px(12.4), {
      size: 46,
      minSize: 26,
      weight: '800',
      color: overallColor,
      align: 'center',
    });
  }

  // 8. Optional Teacher Remarks / Note Strip (NO Performance Gauge!)
  if (cfg.showRemarksBox) {
    const rx = px(2.0);
    const ry = py(85.10);
    const rw = px(96.0);
    const rh = py(2.35);
    const remarks =
      cfg.remarksText?.trim() || 'Keep up the good effort and maintain consistent daily practice.';

    ctx.save();
    drawRoundedRect(ctx, rx, ry, rw, rh, 16);
    ctx.fillStyle = '#FFFBEB';
    ctx.fill();
    ctx.strokeStyle = '#FCD34D';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    drawTextFit(ctx, 'REMARKS :', rx + 36, ry + rh / 2 + 1, px(14.5), {
      size: 38,
      weight: '800',
      color: '#92400E',
    });
    drawTextFit(ctx, remarks, rx + px(13.0), ry + rh / 2 + 1, rw - px(15.0), {
      size: 36,
      minSize: 24,
      weight: '700',
      color: '#334155',
      uppercase: false,
    });
  }

  // 9. Clean Signatures Area (positioned cleanly above signature icons — zero overlap!)
  const sigBottomY = py(93.20);
  const sigMaxH = cfg.showRemarksBox ? py(5.30) : py(6.80);
  if (!cfg.showParentSignature) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px(2.0), py(91.8), px(28.0), py(7.0));
  }
  if (!cfg.showTeacherSignature) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px(35.0), py(90.5), px(30.0), py(8.3));
  }
  if (!cfg.showPrincipalSignature) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px(69.0), py(90.5), px(29.0), py(8.3));
  }

  if (cfg.showTeacherSignature && teacherSigImg) {
    drawSignatureMultiply(ctx, teacherSigImg, px(50.0), sigBottomY, px(28.0), sigMaxH);
  }
  if (cfg.showPrincipalSignature && principalSigImg) {
    drawSignatureMultiply(ctx, principalSigImg, px(85.0), sigBottomY, px(29.0), sigMaxH);
  }

  return canvas;
};

export const generateBoardObjectiveResultCardPdf = async (
  params: BoardObjectiveCardRenderParams
): Promise<jsPDF | null> => {
  const canvas = await renderBoardObjectiveResultCardCanvas(params);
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
