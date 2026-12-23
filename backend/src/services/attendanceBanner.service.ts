import fs from 'fs';
import path from 'path';
import axios from 'axios';
import sharp from 'sharp';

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

let lastCleanupDay = '';
let missingTemplateWarned = false;

function getUploadsRoot(): string {
  const cwdUploads = path.resolve(process.cwd(), 'uploads');
  if (fs.existsSync(cwdUploads)) return cwdUploads;
  return path.resolve(__dirname, '../../uploads');
}

function resolveTemplatePath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'uploads/templates/absent_banner_template.jpg'),
    path.resolve(process.cwd(), 'uploads/templates/absent_banner_template.png'),
    path.resolve(__dirname, '../../uploads/templates/absent_banner_template.jpg'),
    path.resolve(__dirname, '../../uploads/templates/absent_banner_template.png'),
    path.resolve(process.cwd(), 'assets/absent_banner_template.jpg'),
    path.resolve(process.cwd(), 'assets/absent_banner_template.png'),
    path.resolve(__dirname, '../../assets/absent_banner_template.jpg'),
    path.resolve(__dirname, '../../assets/absent_banner_template.png'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatDisplayDate(dateStr: string): string {
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const d = String(parsed.getUTCDate()).padStart(2, '0');
  const m = months[parsed.getUTCMonth()];
  const y = parsed.getUTCFullYear();
  return `${d} ${m} ${y}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

async function loadStudentPhotoBuffer(photoUrl: string | null | undefined, uploadsRoot: string): Promise<Buffer | null> {
  if (!photoUrl || typeof photoUrl !== 'string') return null;
  const trimmed = photoUrl.trim();
  if (!trimmed) return null;

  try {
    if (trimmed.startsWith('data:image/')) {
      const commaIdx = trimmed.indexOf(',');
      if (commaIdx === -1) return null;
      return Buffer.from(trimmed.slice(commaIdx + 1), 'base64');
    }

    if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/')) {
      const rel = trimmed.replace(/^\/?uploads\//, '');
      const localPath = path.join(uploadsRoot, rel);
      if (fs.existsSync(localPath)) {
        return fs.readFileSync(localPath);
      }
      const base = process.env.PUBLIC_API_URL || 'http://127.0.0.1:19998';
      const resp = await axios.get<ArrayBuffer>(`${base}/uploads/${rel}`, {
        responseType: 'arraybuffer',
        timeout: 4500,
      });
      return Buffer.from(resp.data);
    }

    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const resp = await axios.get<ArrayBuffer>(trimmed, {
        responseType: 'arraybuffer',
        timeout: 5000,
      });
      return Buffer.from(resp.data);
    }
  } catch {
    return null;
  }

  return null;
}

async function buildPhotoTile(photoUrl: string | null | undefined, studentName: string, uploadsRoot: string): Promise<Buffer> {
  const rawPhoto = await loadStudentPhotoBuffer(photoUrl, uploadsRoot);

  if (rawPhoto && rawPhoto.length > 0) {
    try {
      const roundedMask = Buffer.from(
        `<svg width="${PHOTO_SIZE}" height="${PHOTO_SIZE}" xmlns="http://www.w3.org/2000/svg">
          <rect x="0" y="0" width="${PHOTO_SIZE}" height="${PHOTO_SIZE}" rx="${PHOTO_RADIUS}" ry="${PHOTO_RADIUS}" fill="#ffffff"/>
        </svg>`
      );

      const resized = await sharp(rawPhoto)
        .rotate()
        .resize(PHOTO_SIZE, PHOTO_SIZE, { fit: 'cover', position: 'attention' })
        .ensureAlpha()
        .png()
        .toBuffer();

      return await sharp(resized)
        .composite([{ input: roundedMask, blend: 'dest-in' }])
        .png()
        .toBuffer();
    } catch {
      // Fallback to initials avatar if image decoding fails
    }
  }

  const initials = escapeXml(getInitials(studentName));
  return Buffer.from(
    `<svg width="${PHOTO_SIZE}" height="${PHOTO_SIZE}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="avBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#E0E7FF"/>
          <stop offset="100%" stop-color="#DBEAFE"/>
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="${PHOTO_SIZE}" height="${PHOTO_SIZE}" rx="${PHOTO_RADIUS}" ry="${PHOTO_RADIUS}" fill="url(#avBg)"/>
      <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif" font-size="96" font-weight="bold" fill="#1E3A8A">${initials}</text>
    </svg>`
  );
}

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

function cleanupOldBanners(bannersDir: string): void {
  const todayKey = new Date().toISOString().slice(0, 10);
  if (lastCleanupDay === todayKey) return;
  lastCleanupDay = todayKey;

  try {
    const cutoff = Date.now() - 48 * 60 * 60 * 1000;
    const files = fs.readdirSync(bannersDir);
    for (const file of files) {
      if (!file.endsWith('.jpg')) continue;
      const fullPath = path.join(bannersDir, file);
      const stat = fs.statSync(fullPath);
      if (stat.mtimeMs < cutoff) {
        fs.unlinkSync(fullPath);
      }
    }
  } catch {
    // Non-fatal cleanup error
  }
}

export async function generateAbsentBanner(params: {
  studentId: string;
  studentName: string;
  className: string;
  date: string;
  photoUrl?: string | null;
}): Promise<string | undefined> {
  const templatePath = resolveTemplatePath();
  if (!templatePath) {
    if (!missingTemplateWarned) {
      missingTemplateWarned = true;
      console.warn('[AttendanceBanner] Template not found (expected uploads/templates/absent_banner_template.jpg or assets/absent_banner_template.jpg).');
    }
    return undefined;
  }

  try {
    const uploadsRoot = getUploadsRoot();
    const bannersDir = path.join(uploadsRoot, 'attendance-banners');
    if (!fs.existsSync(bannersDir)) {
      fs.mkdirSync(bannersDir, { recursive: true });
    }
    cleanupOldBanners(bannersDir);

    const [photoBuffer, detailsSvg] = await Promise.all([
      buildPhotoTile(params.photoUrl, params.studentName, uploadsRoot),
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
