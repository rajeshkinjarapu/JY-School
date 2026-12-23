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

// Coordinates calibrated to the 16:9 (1280x720) absent banner template
const PHOTO_LEFT = 34;
const PHOTO_TOP = 241;
const PHOTO_SIZE = 289;
const PHOTO_RADIUS = 34;

const CENTER_LEFT = 365;
const CENTER_TOP = 322;
const CENTER_WIDTH = 560;
const CENTER_HEIGHT = 92;

function buildCenterDetailsSvg(studentName: string, className: string, dateStr: string): Buffer {
  const cleanName = studentName.trim() || 'Student';
  const nameLen = cleanName.length;
  const nameFontSize = nameLen > 24 ? 21 : nameLen > 18 ? 24 : 28;
  const pillWidth = Math.min(540, Math.max(260, nameLen * (nameFontSize * 0.62) + 56));
  const pillX = (CENTER_WIDTH - pillWidth) / 2;

  const safeName = escapeXml(cleanName);
  const safeMeta = escapeXml(`Class: ${className}  •  ${formatDisplayDate(dateStr)}`);

  return Buffer.from(
    `<svg width="${CENTER_WIDTH}" height="${CENTER_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <rect x="${pillX}" y="4" width="${pillWidth}" height="46" rx="23" ry="23"
        fill="#DBEAFE" stroke="#93C5FD" stroke-width="2"/>
      <text x="${CENTER_WIDTH / 2}" y="29" dominant-baseline="middle" text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif" font-size="${nameFontSize}" font-weight="bold" fill="#0F172A">${safeName}</text>
      <text x="${CENTER_WIDTH / 2}" y="74" dominant-baseline="middle" text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="bold" fill="#1E3A8A">${safeMeta}</text>
    </svg>`
  );
}

export async function generateAbsentBanner(params: {
  studentId: string;
  studentName: string;
  className: string;
  date: string;
  photoUrl?: string | null;
}): Promise<string | undefined> {
  const templatePath = resolveTemplatePath('absent_banner_template');
  if (!templatePath) return undefined;

  try {
    const uploadsRoot = getUploadsRoot();
    const bannersDir = path.join(uploadsRoot, 'attendance-banners');
    if (!fs.existsSync(bannersDir)) {
      fs.mkdirSync(bannersDir, { recursive: true });
    }
    cleanupOldBanners(bannersDir, 48);

    const [photoBuffer, detailsSvg] = await Promise.all([
      buildPhotoTile({
        photoUrl: params.photoUrl,
        studentName: params.studentName,
        uploadsRoot,
        width: PHOTO_SIZE,
        height: PHOTO_SIZE,
        radius: PHOTO_RADIUS,
      }),
      Promise.resolve(buildCenterDetailsSvg(params.studentName, params.className, params.date)),
    ]);

    const safeDate = params.date.replace(/[^0-9-]/g, '');
    const safeId = params.studentId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
    const fileName = `absent_${safeDate}_${safeId}_${Date.now()}.jpg`;
    const outPath = path.join(bannersDir, fileName);

    await sharp(templatePath)
      .resize(BANNER_WIDTH, BANNER_HEIGHT, { fit: 'fill' })
      .composite([
        { input: photoBuffer, left: PHOTO_LEFT, top: PHOTO_TOP },
        { input: detailsSvg, left: CENTER_LEFT, top: CENTER_TOP },
      ])
      .jpeg({ quality: 86, mozjpeg: true })
      .toFile(outPath);

    return `/uploads/attendance-banners/${fileName}`;
  } catch (err) {
    console.error('[AttendanceBanner] Failed to generate absent banner:', err);
    return undefined;
  }
}
