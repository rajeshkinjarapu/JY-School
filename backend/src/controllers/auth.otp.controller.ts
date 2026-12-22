import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../utils/prisma';
import { generateOtp, normalizeIndianPhone, saveOtp, sendSmsOtp, verifyOtp } from '../services/otpService';

/**
 * POST /api/auth/forgot-password/send-otp
 * Body: { phone: string }
 */
export const sendForgotPasswordOtp = async (req: Request, res: Response) => {
  try {
    const rawPhone = String(req.body?.phone || '').trim();
    const digits = rawPhone.replace(/\D/g, '');
    if (digits.length < 10) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit mobile number.' });
    }

    const last10 = digits.slice(-10);
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: { endsWith: last10 } },
          { phone: normalizeIndianPhone(last10) },
          { phone: last10 },
        ],
      },
      select: { id: true, name: true, phone: true },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found with this mobile number.',
      });
    }

    const otp = generateOtp(6);
    const sendResult = await sendSmsOtp(last10, otp);
    if (!sendResult.success) {
      return res.status(502).json({
        success: false,
        message: sendResult.message || 'Failed to send SMS OTP.',
      });
    }

    saveOtp(last10, user.id, otp);

    return res.json({
      success: true,
      message: 'OTP sent to your registered mobile number via SMS.',
    });
  } catch (error: any) {
    console.error('[sendForgotPasswordOtp] Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to process OTP request.' });
  }
};

/**
 * POST /api/auth/forgot-password/reset-otp
 * Body: { phone: string, otp: string, newPassword: string }
 */
export const resetPasswordWithOtp = async (req: Request, res: Response) => {
  try {
    const rawPhone = String(req.body?.phone || '').trim();
    const otp = String(req.body?.otp || '').trim();
    const newPassword = String(req.body?.newPassword || '');

    if (rawPhone.replace(/\D/g, '').length < 10) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit mobile number.' });
    }
    if (otp.length < 4) {
      return res.status(400).json({ success: false, message: 'Please enter the OTP received via SMS.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
    }

    const check = verifyOtp(rawPhone, otp);
    if (!check.valid || !check.userId) {
      return res.status(400).json({ success: false, message: check.message || 'Invalid OTP.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: check.userId },
      data: { password: hashedPassword },
    });

    return res.json({
      success: true,
      message: 'Password reset successfully! You can now log in with your new password.',
    });
  } catch (error: any) {
    console.error('[resetPasswordWithOtp] Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to reset password.' });
  }
};
