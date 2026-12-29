import crypto from 'crypto';

const ALGO = 'aes-256-gcm';
const IV_LEN = 12;

function getKey(): Buffer {
  const seed =
    process.env.SETTINGS_ENCRYPTION_KEY ||
    process.env.JWT_SECRET ||
    process.env.DATABASE_URL ||
    'jy-school-erp-default-enc-key';
  return crypto.createHash('sha256').update(seed).digest();
}

export function encryptSecrets(payload: Record<string, string>): string {
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(payload || {})) {
    if (typeof v === 'string' && v.trim() !== '') {
      clean[k] = v.trim();
    }
  }
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv(ALGO, getKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(clean), 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}.${tag.toString('base64')}.${encrypted.toString('base64')}`;
}

export function decryptSecrets(encoded?: string | null): Record<string, string> {
  if (!encoded || typeof encoded !== 'string') return {};
  const parts = encoded.split('.');
  if (parts.length !== 3) return {};
  try {
    const iv = Buffer.from(parts[0], 'base64');
    const tag = Buffer.from(parts[1], 'base64');
    const data = Buffer.from(parts[2], 'base64');
    const decipher = crypto.createDecipheriv(ALGO, getKey(), iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(plain);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function maskSecret(value?: string | null): string {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.length <= 4) return '••••';
  if (trimmed.length <= 8) return `${trimmed.slice(0, 1)}••••${trimmed.slice(-2)}`;
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

export function isMaskedPlaceholder(value?: string | null): boolean {
  if (!value || typeof value !== 'string') return true;
  return value.includes('••••') || value.trim() === '';
}
