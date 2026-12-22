import axios from 'axios';

interface OtpRecord {
  otp: string;
  userId: string;
  expiresAt: number;
  attempts: number;
}

const otpStore = new Map<string, OtpRecord>();
const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ATTEMPTS = 5;

export function normalizeIndianPhone(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  return digits;
}

export function generateOtp(length = 6): string {
  const min = Math.pow(10, length - 1);
  const max = Math.pow(10, length) - 1;
  return String(Math.floor(min + Math.random() * (max - min)));
}

export function saveOtp(phone: string, userId: string, otp: string): void {
  const key = normalizeIndianPhone(phone);
  otpStore.set(key, {
    otp,
    userId,
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
  });
}

export function verifyOtp(phone: string, otp: string): { valid: boolean; userId?: string; message?: string } {
  const key = normalizeIndianPhone(phone);
  const record = otpStore.get(key);
  if (!record) {
    return { valid: false, message: 'No OTP requested or OTP expired. Please request a new OTP.' };
  }
  if (Date.now() > record.expiresAt) {
    otpStore.delete(key);
    return { valid: false, message: 'OTP has expired. Please request a new OTP.' };
  }
  if (record.attempts >= MAX_ATTEMPTS) {
    otpStore.delete(key);
    return { valid: false, message: 'Too many invalid attempts. Please request a new OTP.' };
  }
  if (record.otp !== String(otp).trim()) {
    record.attempts += 1;
    otpStore.set(key, record);
    return { valid: false, message: `Invalid OTP. ${MAX_ATTEMPTS - record.attempts} attempts remaining.` };
  }
  otpStore.delete(key);
  return { valid: true, userId: record.userId };
}

export async function sendSmsOtp(phone: string, otp: string): Promise<{ success: boolean; message?: string }> {
  const authKey = process.env.APITXT_AUTH_KEY?.trim();
  const templateId = process.env.APITXT_TEMPLATE_ID?.trim();
  const mobile = normalizeIndianPhone(phone);

  if (!authKey) {
    console.warn('[APITxt SMS] APITXT_AUTH_KEY is not configured in .env');
    return { success: false, message: 'SMS OTP service is not configured yet. Please contact administrator.' };
  }

  const params: Record<string, string> = {
    authkey: authKey,
    mobile,
    otp,
  };
  if (templateId) {
    params.template_id = templateId;
  }

  try {
    const response = await axios.get('https://apitxt.com/api/sendOTP', {
      params,
      timeout: 15000,
    });
    if (response.status >= 200 && response.status < 300) {
      return { success: true };
    }
    return { success: false, message: 'Failed to send SMS OTP.' };
  } catch (err: any) {
    console.error('[APITxt SMS] Error sending OTP:', err?.response?.data || err?.message);
    return {
      success: false,
      message: err?.response?.data?.message || 'Unable to send SMS OTP right now. Please try again.',
    };
  }
}
