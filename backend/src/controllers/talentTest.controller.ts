import { Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middlewares/auth';

const db = prisma as any;

let talentTablesEnsured = false;

export async function ensureTalentTestTables(): Promise<void> {
  if (talentTablesEnsured) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "TalentTestConfig" (
        "id" TEXT NOT NULL PRIMARY KEY DEFAULT '1',
        "title" TEXT NOT NULL DEFAULT 'Srinivasa Ramanujan Mathematics Talent Test',
        "subtitle" TEXT NOT NULL DEFAULT 'Annual Mathematics Scholarship & Merit Talent Hunt',
        "academicYear" TEXT NOT NULL DEFAULT '2026-2027',
        "examDate" TEXT NOT NULL DEFAULT '22 Dec 2026',
        "examTime" TEXT NOT NULL DEFAULT '10:00 AM - 12:00 PM',
        "reportingTime" TEXT NOT NULL DEFAULT '09:30 AM',
        "venue" TEXT NOT NULL DEFAULT 'Sri Venkateswara JY School Campus, SVL Paradise, Narasannapeta',
        "eligibleClasses" TEXT NOT NULL DEFAULT 'Class 3 to Class 10',
        "registrationFee" INTEGER NOT NULL DEFAULT 50,
        "upiId" TEXT NOT NULL DEFAULT '',
        "qrCodeUrl" TEXT,
        "posterUrl" TEXT,
        "hallTicketPrefix" TEXT NOT NULL DEFAULT 'SRMT-2026-',
        "instructions" TEXT NOT NULL DEFAULT 'Bring your printed Hall Ticket and valid School ID Card. Carry two black/blue ballpoint pens. Reach the examination centre 30 minutes before exam time.',
        "prizesInfo" TEXT NOT NULL DEFAULT 'Top rankers receive Cash Prizes, Gold/Silver Medals, Merit Certificates & Fee Scholarships.',
        "contactPhone" TEXT NOT NULL DEFAULT '',
        "publicWebsiteUrl" TEXT DEFAULT 'https://jyschool.vercel.app',
        "isRegistrationOpen" BOOLEAN NOT NULL DEFAULT true,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`ALTER TABLE "TalentTestConfig" ADD COLUMN IF NOT EXISTS "publicWebsiteUrl" TEXT DEFAULT 'https://jyschool.vercel.app';`);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "TalentTestRegistration" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "registrationNo" TEXT NOT NULL UNIQUE,
        "hallTicketNo" TEXT NOT NULL UNIQUE,
        "studentName" TEXT NOT NULL,
        "fatherName" TEXT NOT NULL,
        "motherName" TEXT,
        "phone" TEXT NOT NULL,
        "alternatePhone" TEXT,
        "schoolName" TEXT NOT NULL,
        "classStudying" TEXT NOT NULL,
        "medium" TEXT NOT NULL DEFAULT 'English',
        "village" TEXT,
        "dob" TEXT,
        "gender" TEXT DEFAULT 'MALE',
        "photoUrl" TEXT,
        "feeAmount" INTEGER NOT NULL DEFAULT 50,
        "paymentMethod" TEXT NOT NULL DEFAULT 'UPI',
        "utrNumber" TEXT,
        "paymentScreenshotUrl" TEXT,
        "paymentStatus" TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION',
        "status" TEXT NOT NULL DEFAULT 'REGISTERED',
        "seatOrRoom" TEXT,
        "marksObtained" DOUBLE PRECISION,
        "maxMarks" DOUBLE PRECISION DEFAULT 100,
        "rank" INTEGER,
        "remarks" TEXT,
        "registeredSource" TEXT NOT NULL DEFAULT 'WEBSITE',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "TalentTestRegistration_phone_idx" ON "TalentTestRegistration"("phone");`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "TalentTestRegistration_class_idx" ON "TalentTestRegistration"("classStudying");`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "TalentTestRegistration_payStatus_idx" ON "TalentTestRegistration"("paymentStatus");`);

    // Seed default config row if missing
    await prisma.$executeRawUnsafe(`
      INSERT INTO "TalentTestConfig" ("id") VALUES ('1') ON CONFLICT ("id") DO NOTHING;
    `);

    talentTablesEnsured = true;
  } catch (err: any) {
    console.warn('TalentTest schema ensure notice:', err?.message || err);
  }
}

async function getSchoolBrandingAndUpi() {
  let schoolSettings: any = null;
  let legacySettings: any = null;
  try {
    schoolSettings = await prisma.schoolSettings.findFirst();
  } catch (_) {}
  try {
    legacySettings = await db.settings?.findFirst();
  } catch (_) {}

  const schoolName = schoolSettings?.schoolName || legacySettings?.schoolName || 'SRI VENKATESWARA JY SCHOOL';
  const schoolAddress = schoolSettings?.address || 'Opp. Hero Showroom, SVL Paradise Campus, Narasannapeta';
  const schoolPhone = schoolSettings?.phone || legacySettings?.phone || '';
  const schoolLogo = schoolSettings?.logoUrl || '';
  const upiId = legacySettings?.upiId || schoolSettings?.upiId || '';
  const qrCodeUrl = legacySettings?.qrCodeUrl || schoolSettings?.qrCodeUrl || '';

  return { schoolName, schoolAddress, schoolPhone, schoolLogo, upiId, qrCodeUrl };
}

async function generateUniqueRegistrationNumber(prefix: string): Promise<string> {
  const cleanPrefix = (prefix || 'SRMT-2026-').trim();
  const existingRows: any[] = await db.talentTestRegistration.findMany({
    select: { registrationNo: true },
  });

  let maxNum = 0;
  for (const row of existingRows) {
    const reg = String(row.registrationNo || '');
    const match = reg.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (!isNaN(n) && n > maxNum) maxNum = n;
    }
  }

  let nextNum = maxNum + 1;
  while (true) {
    const candidate = `${cleanPrefix}${String(nextNum).padStart(4, '0')}`;
    const collision = await db.talentTestRegistration.findFirst({
      where: {
        OR: [{ registrationNo: candidate }, { hallTicketNo: candidate }],
      },
      select: { id: true },
    });
    if (!collision) return candidate;
    nextNum++;
  }
}

// 1. PUBLIC: Get Exam Config, School Info & Fallback UPI QR
export const getPublicTalentTestInfo = async (_req: Request, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const config = await db.talentTestConfig.findUnique({ where: { id: '1' } });
    const school = await getSchoolBrandingAndUpi();

    const effectiveUpiId = (config?.upiId || '').trim() || school.upiId || 'jyschool@upi';
    const effectiveQrUrl = (config?.qrCodeUrl || '').trim() || school.qrCodeUrl || '';

    res.json({
      success: true,
      data: {
        config: {
          ...config,
          effectiveUpiId,
          effectiveQrUrl,
        },
        school,
      },
    });
  } catch (err: any) {
    console.error('getPublicTalentTestInfo error:', err);
    res.status(500).json({ success: false, message: 'Failed to load Talent Test details' });
  }
};

// 2. PUBLIC: Submit Registration (with UPI Screenshot Upload & Auto Unique Hall Ticket No)
export const registerPublicTalentTest = async (req: Request, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const config = await db.talentTestConfig.findUnique({ where: { id: '1' } });

    if (config && config.isRegistrationOpen === false) {
      res.status(400).json({ success: false, message: 'Registrations for this Talent Test are currently closed.' });
      return;
    }

    const {
      studentName,
      fatherName,
      motherName,
      phone,
      alternatePhone,
      schoolName,
      classStudying,
      medium,
      village,
      dob,
      gender,
      photoUrl,
      paymentMethod,
      utrNumber,
      paymentScreenshotUrl,
    } = req.body;

    const cleanName = String(studentName || '').trim();
    const cleanFather = String(fatherName || '').trim();
    const cleanPhone = String(phone || '').replace(/\s+/g, '').trim();
    const cleanSchool = String(schoolName || '').trim();
    const cleanClass = String(classStudying || '').trim();

    if (!cleanName || !cleanFather || !cleanPhone || !cleanSchool || !cleanClass) {
      res.status(400).json({
        success: false,
        message: 'Student Name, Father Name, Mobile Number, School Name, and Class are required.',
      });
      return;
    }

    if (cleanPhone.replace(/\D/g, '').length < 10) {
      res.status(400).json({ success: false, message: 'Please enter a valid 10-digit mobile number.' });
      return;
    }

    const feeAmount = Number(config?.registrationFee ?? 50);
    const chosenMethod = feeAmount <= 0 ? 'FREE' : String(paymentMethod || 'UPI').toUpperCase();

    if (feeAmount > 0 && chosenMethod === 'UPI' && !String(paymentScreenshotUrl || '').trim()) {
      res.status(400).json({
        success: false,
        message: 'Please complete the UPI payment and upload your payment screenshot before submitting.',
      });
      return;
    }

    // Prevent accidental duplicate submission for same student + phone + class
    const existing = await db.talentTestRegistration.findFirst({
      where: {
        phone: cleanPhone,
        studentName: { equals: cleanName, mode: 'insensitive' },
        classStudying: cleanClass,
      },
    });

    if (existing) {
      const school = await getSchoolBrandingAndUpi();
      res.status(409).json({
        success: false,
        message: `Already registered! Your Registration / Hall Ticket No is ${existing.registrationNo}.`,
        data: { registration: existing, config, school },
      });
      return;
    }

    const uniqueNo = await generateUniqueRegistrationNumber(config?.hallTicketPrefix || 'SRMT-2026-');
    const created = await db.talentTestRegistration.create({
      data: {
        id: randomUUID(),
        registrationNo: uniqueNo,
        hallTicketNo: uniqueNo,
        studentName: cleanName.toUpperCase(),
        fatherName: cleanFather.toUpperCase(),
        motherName: motherName ? String(motherName).trim().toUpperCase() : null,
        phone: cleanPhone,
        alternatePhone: alternatePhone ? String(alternatePhone).trim() : null,
        schoolName: cleanSchool.toUpperCase(),
        classStudying: cleanClass,
        medium: String(medium || 'English').trim(),
        village: village ? String(village).trim().toUpperCase() : null,
        dob: dob ? String(dob).trim() : null,
        gender: gender ? String(gender).trim().toUpperCase() : 'MALE',
        photoUrl: photoUrl ? String(photoUrl).trim() : null,
        feeAmount,
        paymentMethod: chosenMethod,
        utrNumber: utrNumber ? String(utrNumber).trim().toUpperCase() : null,
        paymentScreenshotUrl: paymentScreenshotUrl ? String(paymentScreenshotUrl).trim() : null,
        paymentStatus: feeAmount <= 0 ? 'VERIFIED' : 'PENDING_VERIFICATION',
        status: 'REGISTERED',
        registeredSource: 'WEBSITE',
      },
    });

    const school = await getSchoolBrandingAndUpi();
    res.status(201).json({
      success: true,
      message: `Registration successful! Hall Ticket No: ${created.hallTicketNo}`,
      data: {
        registration: created,
        config,
        school,
      },
    });
  } catch (err: any) {
    console.error('registerPublicTalentTest error:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to submit registration' });
  }
};

// 3. PUBLIC: Lookup Hall Ticket by Registration No or Phone Number
export const lookupPublicHallTicket = async (req: Request, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const rawQuery = String(req.query.query || '').trim();
    if (!rawQuery) {
      res.status(400).json({ success: false, message: 'Enter Registration Number or Mobile Number.' });
      return;
    }

    const digitsOnly = rawQuery.replace(/\D/g, '');
    const matches = await db.talentTestRegistration.findMany({
      where: {
        OR: [
          { registrationNo: { equals: rawQuery, mode: 'insensitive' } },
          { hallTicketNo: { equals: rawQuery, mode: 'insensitive' } },
          { phone: rawQuery },
          ...(digitsOnly.length >= 10 ? [{ phone: { contains: digitsOnly.slice(-10) } }] : []),
        ],
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!matches || matches.length === 0) {
      res.status(404).json({ success: false, message: 'No registration found for this number.' });
      return;
    }

    const config = await db.talentTestConfig.findUnique({ where: { id: '1' } });
    const school = await getSchoolBrandingAndUpi();

    res.json({
      success: true,
      data: {
        registrations: matches,
        config,
        school,
      },
    });
  } catch (err: any) {
    console.error('lookupPublicHallTicket error:', err);
    res.status(500).json({ success: false, message: 'Failed to look up Hall Ticket' });
  }
};

// 4. ADMIN: Get All Registrations + Config + School Branding
export const getAdminRegistrations = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const [registrations, config, school] = await Promise.all([
      db.talentTestRegistration.findMany({
        orderBy: [{ createdAt: 'desc' }],
      }),
      db.talentTestConfig.findUnique({ where: { id: '1' } }),
      getSchoolBrandingAndUpi(),
    ]);

    res.json({
      success: true,
      data: {
        registrations,
        config: {
          ...config,
          effectiveUpiId: (config?.upiId || '').trim() || school.upiId || 'jyschool@upi',
          effectiveQrUrl: (config?.qrCodeUrl || '').trim() || school.qrCodeUrl || '',
        },
        school,
      },
    });
  } catch (err: any) {
    console.error('getAdminRegistrations error:', err);
    res.status(500).json({ success: false, message: 'Failed to load Talent Test registrations' });
  }
};

// 5. ADMIN: Add Walk-in / Counter Registration
export const createAdminRegistration = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const config = await db.talentTestConfig.findUnique({ where: { id: '1' } });

    const {
      studentName,
      fatherName,
      motherName,
      phone,
      alternatePhone,
      schoolName,
      classStudying,
      medium,
      village,
      dob,
      gender,
      photoUrl,
      feeAmount,
      paymentMethod,
      utrNumber,
      paymentScreenshotUrl,
      paymentStatus,
      seatOrRoom,
      remarks,
    } = req.body;

    const cleanName = String(studentName || '').trim();
    const cleanFather = String(fatherName || '').trim();
    const cleanPhone = String(phone || '').trim();
    const cleanSchool = String(schoolName || '').trim();
    const cleanClass = String(classStudying || '').trim();

    if (!cleanName || !cleanFather || !cleanPhone || !cleanSchool || !cleanClass) {
      res.status(400).json({
        success: false,
        message: 'Student Name, Father Name, Mobile Number, School Name, and Class are required.',
      });
      return;
    }

    const uniqueNo = await generateUniqueRegistrationNumber(config?.hallTicketPrefix || 'SRMT-2026-');
    const resolvedFee = feeAmount !== undefined ? Number(feeAmount) : Number(config?.registrationFee ?? 50);

    const created = await db.talentTestRegistration.create({
      data: {
        id: randomUUID(),
        registrationNo: uniqueNo,
        hallTicketNo: uniqueNo,
        studentName: cleanName.toUpperCase(),
        fatherName: cleanFather.toUpperCase(),
        motherName: motherName ? String(motherName).trim().toUpperCase() : null,
        phone: cleanPhone,
        alternatePhone: alternatePhone ? String(alternatePhone).trim() : null,
        schoolName: cleanSchool.toUpperCase(),
        classStudying: cleanClass,
        medium: String(medium || 'English').trim(),
        village: village ? String(village).trim().toUpperCase() : null,
        dob: dob ? String(dob).trim() : null,
        gender: gender ? String(gender).trim().toUpperCase() : 'MALE',
        photoUrl: photoUrl ? String(photoUrl).trim() : null,
        feeAmount: isNaN(resolvedFee) ? 0 : resolvedFee,
        paymentMethod: String(paymentMethod || 'CASH').toUpperCase(),
        utrNumber: utrNumber ? String(utrNumber).trim().toUpperCase() : null,
        paymentScreenshotUrl: paymentScreenshotUrl ? String(paymentScreenshotUrl).trim() : null,
        paymentStatus: String(paymentStatus || 'VERIFIED').toUpperCase(),
        status: 'APPROVED',
        seatOrRoom: seatOrRoom ? String(seatOrRoom).trim() : null,
        remarks: remarks ? String(remarks).trim() : null,
        registeredSource: 'ADMIN_DESK',
      },
    });

    res.status(201).json({
      success: true,
      message: `Student registered! Hall Ticket No: ${created.hallTicketNo}`,
      data: created,
    });
  } catch (err: any) {
    console.error('createAdminRegistration error:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to add student registration' });
  }
};

// 6. ADMIN: Update Registration / Verify Payment / Update Marks & Room
export const updateAdminRegistration = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const { id } = req.params;
    const payload: Record<string, any> = {};

    const stringFields = [
      'studentName',
      'fatherName',
      'motherName',
      'phone',
      'alternatePhone',
      'schoolName',
      'classStudying',
      'medium',
      'village',
      'dob',
      'gender',
      'photoUrl',
      'paymentMethod',
      'utrNumber',
      'paymentScreenshotUrl',
      'paymentStatus',
      'status',
      'seatOrRoom',
      'remarks',
    ];

    for (const key of stringFields) {
      if (req.body[key] !== undefined) {
        payload[key] = req.body[key] === null ? null : String(req.body[key]).trim();
      }
    }

    if (req.body.marksObtained !== undefined) {
      payload.marksObtained = req.body.marksObtained === null || req.body.marksObtained === ''
        ? null
        : Number(req.body.marksObtained);
    }
    if (req.body.maxMarks !== undefined) {
      payload.maxMarks = Number(req.body.maxMarks) || 100;
    }
    if (req.body.rank !== undefined) {
      payload.rank = req.body.rank === null || req.body.rank === '' ? null : parseInt(String(req.body.rank), 10);
    }

    const updated = await db.talentTestRegistration.update({
      where: { id },
      data: payload,
    });

    res.json({ success: true, data: updated, message: 'Registration updated' });
  } catch (err: any) {
    console.error('updateAdminRegistration error:', err);
    res.status(500).json({ success: false, message: 'Failed to update registration' });
  }
};

// 7. ADMIN: Bulk Save Marks & Auto-Compute Class-Wise Ranks
export const saveBulkMarksAndRanks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const { entries, maxMarks } = req.body as {
      entries: Array<{ id: string; marksObtained: number | null }>;
      maxMarks?: number;
    };

    if (!Array.isArray(entries)) {
      res.status(400).json({ success: false, message: 'Invalid marks entries payload' });
      return;
    }

    const resolvedMax = Number(maxMarks) || 100;

    for (const item of entries) {
      await db.talentTestRegistration.update({
        where: { id: item.id },
        data: {
          marksObtained: item.marksObtained === null || item.marksObtained === undefined
            ? null
            : Number(item.marksObtained),
          maxMarks: resolvedMax,
          status: item.marksObtained !== null && item.marksObtained !== undefined ? 'ATTENDED' : undefined,
        },
      });
    }

    // Recompute class-wise ranks for all rows with marks
    const allWithMarks: any[] = await db.talentTestRegistration.findMany({
      where: { marksObtained: { not: null } },
      orderBy: [{ classStudying: 'asc' }, { marksObtained: 'desc' }, { createdAt: 'asc' }],
    });

    const byClass = new Map<string, any[]>();
    for (const r of allWithMarks) {
      const cls = String(r.classStudying || 'General');
      if (!byClass.has(cls)) byClass.set(cls, []);
      byClass.get(cls)!.push(r);
    }

    for (const [, group] of byClass) {
      let currentRank = 0;
      let prevMarks: number | null = null;
      for (let i = 0; i < group.length; i++) {
        const score = Number(group[i].marksObtained);
        if (prevMarks === null || score < prevMarks) {
          currentRank = i + 1;
          prevMarks = score;
        }
        await db.talentTestRegistration.update({
          where: { id: group[i].id },
          data: { rank: currentRank },
        });
      }
    }

    const refreshed = await db.talentTestRegistration.findMany({
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      message: 'Marks saved and class-wise ranks calculated!',
      data: refreshed,
    });
  } catch (err: any) {
    console.error('saveBulkMarksAndRanks error:', err);
    res.status(500).json({ success: false, message: 'Failed to save marks' });
  }
};

// 8. ADMIN: Delete Registration
export const deleteAdminRegistration = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const { id } = req.params;
    await db.talentTestRegistration.delete({ where: { id } });
    res.json({ success: true, message: 'Registration deleted' });
  } catch (err: any) {
    console.error('deleteAdminRegistration error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete registration' });
  }
};

// 9. ADMIN: Update Exam Settings & Payment QR/Fee Config
export const updateTalentTestConfig = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const allowed = [
      'title',
      'subtitle',
      'academicYear',
      'examDate',
      'examTime',
      'reportingTime',
      'venue',
      'eligibleClasses',
      'upiId',
      'qrCodeUrl',
      'posterUrl',
      'hallTicketPrefix',
      'instructions',
      'prizesInfo',
      'contactPhone',
      'publicWebsiteUrl',
    ];

    const data: Record<string, any> = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) {
        data[k] = req.body[k] === null ? null : String(req.body[k]).trim();
      }
    }
    if (req.body.registrationFee !== undefined) {
      data.registrationFee = Math.max(0, parseInt(String(req.body.registrationFee), 10) || 0);
    }
    if (req.body.isRegistrationOpen !== undefined) {
      data.isRegistrationOpen = Boolean(req.body.isRegistrationOpen);
    }

    const updated = await db.talentTestConfig.upsert({
      where: { id: '1' },
      update: data,
      create: { id: '1', ...data },
    });

    res.json({ success: true, data: updated, message: 'Talent Test settings updated' });
  } catch (err: any) {
    console.error('updateTalentTestConfig error:', err);
    res.status(500).json({ success: false, message: 'Failed to update settings' });
  }
};

// 10. ADMIN: Publish Public Registration Link directly to School Website CMS Navigation & Ticker
export const publishLinkToWebsite = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const publicUrl = String(req.body.publicUrl || '/talent-test').trim();
    const config = await db.talentTestConfig.findUnique({ where: { id: '1' } });
    const title = config?.title || 'Srinivasa Ramanujan Talent Test';

    // Ensure WebsiteNavLink & WebsiteDownload exist safely
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "WebsiteNavLink" (
        "id" TEXT PRIMARY KEY,
        "label" TEXT NOT NULL,
        "url" TEXT NOT NULL,
        "group" TEXT NOT NULL DEFAULT 'HEADER',
        "badgeText" TEXT,
        "openInNewTab" BOOLEAN NOT NULL DEFAULT false,
        "order" INTEGER NOT NULL DEFAULT 0,
        "isActive" BOOLEAN NOT NULL DEFAULT true
      );
    `);

    const existingNav: any[] = await prisma.$queryRawUnsafe(
      `SELECT "id" FROM "WebsiteNavLink" WHERE "url" LIKE '%talent-test%' LIMIT 1;`
    );

    if (existingNav.length > 0) {
      await prisma.$executeRawUnsafe(
        `UPDATE "WebsiteNavLink" SET "label" = $1, "url" = $2, "badgeText" = 'LIVE', "isActive" = true WHERE "id" = $3;`,
        'Ramanujan Talent Test',
        publicUrl,
        existingNav[0].id
      );
    } else {
      await prisma.$executeRawUnsafe(
        `INSERT INTO "WebsiteNavLink" ("id", "label", "url", "group", "badgeText", "openInNewTab", "order", "isActive")
         VALUES ($1, $2, $3, 'HEADER', 'OPEN', true, 1, true);`,
        randomUUID(),
        'Ramanujan Talent Test',
        publicUrl
      );
    }

    // Also add/update Ticker bulletin in WebsiteDownload if table exists
    try {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "WebsiteDownload" (
          "id" TEXT PRIMARY KEY,
          "title" TEXT NOT NULL,
          "category" TEXT NOT NULL DEFAULT 'CIRCULAR',
          "fileUrl" TEXT NOT NULL,
          "isTicker" BOOLEAN NOT NULL DEFAULT true,
          "publishDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
      `);
      const existingTicker: any[] = await prisma.$queryRawUnsafe(
        `SELECT "id" FROM "WebsiteDownload" WHERE "fileUrl" LIKE '%talent-test%' LIMIT 1;`
      );
      const tickerTitle = `${title} (${config?.examDate || 'Register Now'}) — Apply Online`;
      if (existingTicker.length > 0) {
        await prisma.$executeRawUnsafe(
          `UPDATE "WebsiteDownload" SET "title" = $1, "fileUrl" = $2, "isTicker" = true WHERE "id" = $3;`,
          tickerTitle,
          publicUrl,
          existingTicker[0].id
        );
      } else {
        await prisma.$executeRawUnsafe(
          `INSERT INTO "WebsiteDownload" ("id", "title", "category", "fileUrl", "isTicker", "publishDate")
           VALUES ($1, $2, 'CIRCULAR', $3, true, CURRENT_TIMESTAMP);`,
          randomUUID(),
          tickerTitle,
          publicUrl
        );
      }
    } catch (_) {}

    res.json({
      success: true,
      message: 'Public link published to School Website Header Menu & Announcement Ticker!',
    });
  } catch (err: any) {
    console.error('publishLinkToWebsite error:', err);
    res.status(500).json({ success: false, message: 'Failed to publish link to Website CMS' });
  }
};
