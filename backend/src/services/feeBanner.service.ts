import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import {
  buildPhotoTile,
  cleanupOldBanners,
  escapeXml,
  formatDisplayDate,
  getUploadsRoot,
  resolveTemplatePath,
} from './bannerHelpers';

const BANNER_WIDTH = 1280;
const BANNER_HEIGHT = 720;

// Calibrated to the 16:9 (1280x720) fee_paid / fee_due banner templates
const PHOTO_LEFT = 30;
const PHOTO_TOP = 269;
const PHOTO_WIDTH = 296;
const PHOTO_HEIGHT = 280;
const PHOTO_RADIUS = 34;

const CENTER_LEFT = 355;
const CENTER_TOP = 326;
const CENTER_WIDTH = 590;
const CENTER_HEIGHT = 236;

function formatInr(amount: number): string {
  const rounded = Math.round(Number(amount) || 0);
  return `Rs. ${rounded.toLocaleString('en-IN')}`;
}

function buildFeePaidDetailsSvg(params: {
  studentName: string;
  className: string;
  amount: number;
  receiptNo?: string;
  paymentDate?: string | Date;
  method?: string;
}): Buffer {
  const cleanName = params.studentName.trim() || 'Student';
  const nameLen = cleanName.length;
  const nameFontSize = nameLen > 24 ? 21 : nameLen > 18 ? 24 : 28;
  const pillWidth = Math.min(560, Math.max(260, nameLen * (nameFontSize * 0.62) + 56));
  const pillX = (CENTER_WIDTH - pillWidth) / 2;

  const safeName = escapeXml(cleanName);
  const safeClass = escapeXml(`Class: ${params.className || 'Student'}`);
  const safeAmount = escapeXml(`${formatInr(params.amount)} PAID`);
  const receiptPart = params.receiptNo ? `Receipt: #${params.receiptNo}` : 'Payment Confirmed';
  const datePart = formatDisplayDate(params.paymentDate);
  const methodPart = params.method ? ` • ${params.method.toUpperCase()}` : '';
  const safeFooter = escapeXml(`${receiptPart}  •  ${datePart}${methodPart}`);

  return Buffer.from(
    `<svg width="${CENTER_WIDTH}" height="${CENTER_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <rect x="${pillX}" y="6" width="${pillWidth}" height="46" rx="23" ry="23"
        fill="#ECFDF5" stroke="#6EE7B7" stroke-width="2"/>
      <text x="${CENTER_WIDTH / 2}" y="31" dominant-baseline="middle" text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif" font-size="${nameFontSize}" font-weight="bold" fill="#0F172A">${safeName}</text>

      <text x="${CENTER_WIDTH / 2}" y="76" dominant-baseline="middle" text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif" font-size="21" font-weight="bold" fill="#1E3A8A">${safeClass}</text>

      <rect x="115" y="102" width="360" height="66" rx="18" ry="18"
        fill="#059669" stroke="#047857" stroke-width="2"/>
      <text x="${CENTER_WIDTH / 2}" y="137" dominant-baseline="middle" text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif" font-size="32" font-weight="bold" fill="#FFFFFF">${safeAmount}</text>

      <text x="${CENTER_WIDTH / 2}" y="198" dominant-baseline="middle" text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="bold" fill="#334155">${safeFooter}</text>
    </svg>`
  );
}

function buildFeeDueDetailsSvg(params: {
  studentName: string;
  className: string;
  pendingAmount: number;
  dueDate?: string | Date;
}): Buffer {
  const cleanName = params.studentName.trim() || 'Student';
  const nameLen = cleanName.length;
  const nameFontSize = nameLen > 24 ? 21 : nameLen > 18 ? 24 : 28;
  const pillWidth = Math.min(560, Math.max(260, nameLen * (nameFontSize * 0.62) + 56));
  const pillX = (CENTER_WIDTH - pillWidth) / 2;

  const safeName = escapeXml(cleanName);
  const safeClass = escapeXml(`Class: ${params.className || 'Student'}`);
  const safeAmount = escapeXml(`Pending Due: ${formatInr(params.pendingAmount)}`);
  const dateText = params.dueDate ? `Due Date: ${formatDisplayDate(params.dueDate)}` : `As of ${formatDisplayDate(new Date())}`;
  const safeFooter = escapeXml(dateText);

  return Buffer.from(
    `<svg width="${CENTER_WIDTH}" height="${CENTER_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <rect x="${pillX}" y="6" width="${pillWidth}" height="46" rx="23" ry="23"
        fill="#FEF3C7" stroke="#FCD34D" stroke-width="2"/>
      <text x="${CENTER_WIDTH / 2}" y="31" dominant-baseline="middle" text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif" font-size="${nameFontSize}" font-weight="bold" fill="#0F172A">${safeName}</text>

      <text x="${CENTER_WIDTH / 2}" y="76" dominant-baseline="middle" text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif" font-size="21" font-weight="bold" fill="#1E3A8A">${safeClass}</text>

      <rect x="95" y="102" width="400" height="66" rx="18" ry="18"
        fill="#D97706" stroke="#B45309" stroke-width="2"/>
      <text x="${CENTER_WIDTH / 2}" y="137" dominant-baseline="middle" text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="bold" fill="#FFFFFF">${safeAmount}</text>

      <text x="${CENTER_WIDTH / 2}" y="198" dominant-baseline="middle" text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="bold" fill="#78350F">${safeFooter}</text>
    </svg>`
  );
}

export async function generateFeePaidBanner(params: {
  studentId: string;
  studentName: string;
  className: string;
  amount: number;
  receiptNo?: string;
  paymentDate?: string | Date;
  method?: string;
  photoUrl?: string | null;
}): Promise<string | undefined> {
  const templatePath = resolveTemplatePath('fee_paid_banner_template');
  if (!templatePath) return undefined;

  try {
    const uploadsRoot = getUploadsRoot();
    const bannersDir = path.join(uploadsRoot, 'fee-banners');
    if (!fs.existsSync(bannersDir)) {
      fs.mkdirSync(bannersDir, { recursive: true });
    }
    cleanupOldBanners(bannersDir, 72);

    const [photoBuffer, detailsSvg] = await Promise.all([
      buildPhotoTile({
        photoUrl: params.photoUrl,
        studentName: params.studentName,
        uploadsRoot,
        width: PHOTO_WIDTH,
        height: PHOTO_HEIGHT,
        radius: PHOTO_RADIUS,
        fallbackBgStart: '#DCFCE7',
        fallbackBgEnd: '#D1FAE5',
        fallbackTextColor: '#065F46',
      }),
      Promise.resolve(buildFeePaidDetailsSvg(params)),
    ]);

    const safeId = params.studentId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
    const fileName = `fee_paid_${safeId}_${Date.now()}.jpg`;
    const outPath = path.join(bannersDir, fileName);

    await sharp(templatePath)
      .resize(BANNER_WIDTH, BANNER_HEIGHT, { fit: 'fill' })
      .composite([
        { input: photoBuffer, left: PHOTO_LEFT, top: PHOTO_TOP },
        { input: detailsSvg, left: CENTER_LEFT, top: CENTER_TOP },
      ])
      .jpeg({ quality: 86, mozjpeg: true })
      .toFile(outPath);

    return `/uploads/fee-banners/${fileName}`;
  } catch (err) {
    console.error('[FeeBanner] Failed to generate fee paid banner:', err);
    return undefined;
  }
}

export async function generateFeeDueBanner(params: {
  studentId: string;
  studentName: string;
  className: string;
  pendingAmount: number;
  dueDate?: string | Date;
  photoUrl?: string | null;
}): Promise<string | undefined> {
  const templatePath = resolveTemplatePath('fee_due_banner_template');
  if (!templatePath) return undefined;

  try {
    const uploadsRoot = getUploadsRoot();
    const bannersDir = path.join(uploadsRoot, 'fee-banners');
    if (!fs.existsSync(bannersDir)) {
      fs.mkdirSync(bannersDir, { recursive: true });
    }
    cleanupOldBanners(bannersDir, 72);

    const [photoBuffer, detailsSvg] = await Promise.all([
      buildPhotoTile({
        photoUrl: params.photoUrl,
        studentName: params.studentName,
        uploadsRoot,
        width: PHOTO_WIDTH,
        height: PHOTO_HEIGHT,
        radius: PHOTO_RADIUS,
        fallbackBgStart: '#FEF3C7',
        fallbackBgEnd: '#FDE68A',
        fallbackTextColor: '#92400E',
      }),
      Promise.resolve(buildFeeDueDetailsSvg(params)),
    ]);

    const safeId = params.studentId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
    const fileName = `fee_due_${safeId}_${Date.now()}.jpg`;
    const outPath = path.join(bannersDir, fileName);

    await sharp(templatePath)
      .resize(BANNER_WIDTH, BANNER_HEIGHT, { fit: 'fill' })
      .composite([
        { input: photoBuffer, left: PHOTO_LEFT, top: PHOTO_TOP },
        { input: detailsSvg, left: CENTER_LEFT, top: CENTER_TOP },
      ])
      .jpeg({ quality: 86, mozjpeg: true })
      .toFile(outPath);

    return `/uploads/fee-banners/${fileName}`;
  } catch (err) {
    console.error('[FeeBanner] Failed to generate fee due banner:', err);
    return undefined;
  }
}
