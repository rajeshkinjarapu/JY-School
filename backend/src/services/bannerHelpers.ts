import fs from 'fs';
import path from 'path';
import axios from 'axios';
import sharp from 'sharp';

const cleanedDirsToday = new Map<string, string>();
const warnedMissingTemplates = new Set<string>();

export function getUploadsRoot(): string {
  const cwdUploads = path.resolve(process.cwd(), 'uploads');
  if (fs.existsSync(cwdUploads)) return cwdUploads;
  return path.resolve(__dirname, '../../uploads');
}

export function resolveTemplatePath(baseFileName: string): string | null {
  const candidates = [
    path.resolve(process.cwd(), `uploads/templates/${baseFileName}.jpg`),
    path.resolve(process.cwd(), `uploads/templates/${baseFileName}.png`),
    path.resolve(__dirname, `../../uploads/templates/${baseFileName}.jpg`),
    path.resolve(__dirname, `../../uploads/templates/${baseFileName}.png`),
    path.resolve(process.cwd(), `assets/${baseFileName}.jpg`),
    path.resolve(process.cwd(), `assets/${baseFileName}.png`),
    path.resolve(__dirname, `../../assets/${baseFileName}.jpg`),
    path.resolve(__dirname, `../../assets/${baseFileName}.png`),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  if (!warnedMissingTemplates.has(baseFileName)) {
    warnedMissingTemplates.add(baseFileName);
    console.warn(`[BannerService] Template not found: assets/${baseFileName}.jpg`);
  }
  return null;
}

export function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function formatDisplayDate(dateInput?: string | Date | null): string {
  const parsed = dateInput ? new Date(dateInput) : new Date();
  if (isNaN(parsed.getTime())) return String(dateInput || '');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const d = String(parsed.getUTCDate()).padStart(2, '0');
  const m = months[parsed.getUTCMonth()];
  const y = parsed.getUTCFullYear();
  return `${d} ${m} ${y}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export async function loadStudentPhotoBuffer(
  photoUrl: string | null | undefined,
  uploadsRoot: string
): Promise<Buffer | null> {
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

export async function buildPhotoTile(params: {
  photoUrl?: string | null;
  studentName: string;
  uploadsRoot: string;
  width: number;
  height: number;
  radius: number;
  fallbackBgStart?: string;
  fallbackBgEnd?: string;
  fallbackTextColor?: string;
}): Promise<Buffer> {
  const {
    photoUrl,
    studentName,
    uploadsRoot,
    width,
    height,
    radius,
    fallbackBgStart = '#E0E7FF',
    fallbackBgEnd = '#DBEAFE',
    fallbackTextColor = '#1E3A8A',
  } = params;

  const rawPhoto = await loadStudentPhotoBuffer(photoUrl, uploadsRoot);

  if (rawPhoto && rawPhoto.length > 0) {
    try {
      const roundedMask = Buffer.from(
        `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
          <rect x="0" y="0" width="${width}" height="${height}" rx="${radius}" ry="${radius}" fill="#ffffff"/>
        </svg>`
      );

      const resized = await sharp(rawPhoto)
        .rotate()
        .resize(width, height, { fit: 'cover', position: 'attention' })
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
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="avBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${fallbackBgStart}"/>
          <stop offset="100%" stop-color="${fallbackBgEnd}"/>
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="${width}" height="${height}" rx="${radius}" ry="${radius}" fill="url(#avBg)"/>
      <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif" font-size="92" font-weight="bold" fill="${fallbackTextColor}">${initials}</text>
    </svg>`
  );
}

export function cleanupOldBanners(dirPath: string, maxAgeHours = 48): void {
  const todayKey = new Date().toISOString().slice(0, 10);
  if (cleanedDirsToday.get(dirPath) === todayKey) return;
  cleanedDirsToday.set(dirPath, todayKey);

  try {
    const cutoff = Date.now() - maxAgeHours * 60 * 60 * 1000;
    const files = fs.readdirSync(dirPath);
    for (const file of files) {
      if (!file.endsWith('.jpg')) continue;
      const fullPath = path.join(dirPath, file);
      const stat = fs.statSync(fullPath);
      if (stat.mtimeMs < cutoff) {
        fs.unlinkSync(fullPath);
      }
    }
  } catch {
    // Non-fatal cleanup error
  }
}
