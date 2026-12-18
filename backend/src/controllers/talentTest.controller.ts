import { Request, Response } from 'express';
import { randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';
import { prisma, getCurrentDbKey } from '../utils/prisma';
import { AuthRequest } from '../middlewares/auth';
import { SCHOOL_NAME } from '../config/branding';

const db = prisma as any;

const talentEnsuredDbs = new Set<string>();

const DEFAULT_CLASS_OPTIONS = [
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
];

export interface DynamicCustomFieldDef {
  key: string;
  label: string;
  type: 'TEXT' | 'NUMBER' | 'SELECT' | 'TEXTAREA';
  required?: boolean;
  placeholder?: string;
  options?: string[];
}

export interface DynamicFormConfig {
  showMedium?: boolean;
  showDob?: boolean;
  showVillage?: boolean;
  showSchoolName?: boolean;
  showReferenceTeacher?: boolean;
  showGender?: boolean;
  showMotherName?: boolean;
  showPhotoUpload?: boolean;
  showHallTicketDownload?: boolean;
  enableMarksAndRanks?: boolean;
  defaultSchoolName?: string;
  convenorSignatureUrl?: string;
  convenorSignatureLabel?: string;
  customFields?: DynamicCustomFieldDef[];
}

const DEFAULT_FORM_CONFIG: DynamicFormConfig = {
  showMedium: true,
  showDob: true,
  showVillage: true,
  showSchoolName: true,
  showReferenceTeacher: true,
  showGender: true,
  showMotherName: true,
  showPhotoUpload: false,
  showHallTicketDownload: true,
  enableMarksAndRanks: true,
  defaultSchoolName: '',
  convenorSignatureUrl: '',
  convenorSignatureLabel: 'Exam Convenor',
  customFields: [],
};

function safeJsonParse<T>(raw: any, fallback: T): T {
  if (raw === null || raw === undefined || raw === '') return fallback;
  if (typeof raw !== 'string') return raw as T;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function slugifyTitle(input: string): string {
  const cleaned = String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || `event-${Date.now()}`;
}

function normalizeLegacySlug(rawSlug: string): string {
  const s = String(rawSlug || '')
    .toLowerCase()
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .replace(/^events\//, '')
    .replace(/^register\//, '');
  if (
    s === 'exam-registration' ||
    s === 'srinivasaramanujantalenttest' ||
    s === 'talent-test'
  ) {
    return 'srinivasa-ramanujan-talent-test';
  }
  return s;
}

async function ensureUniqueSlug(desired: string, excludeId?: string): Promise<string> {
  const base = slugifyTitle(desired);
  let candidate = base;
  let counter = 2;

  while (true) {
    const rows: any[] = excludeId
      ? await prisma.$queryRawUnsafe(
          `SELECT "id" FROM "TalentTestEvent" WHERE "slug" = $1 AND "id" <> $2 LIMIT 1;`,
          candidate,
          excludeId
        )
      : await prisma.$queryRawUnsafe(
          `SELECT "id" FROM "TalentTestEvent" WHERE "slug" = $1 LIMIT 1;`,
          candidate
        );
    if (!rows || rows.length === 0) return candidate;
    candidate = `${base}-${counter}`;
    counter++;
  }
}

export async function ensureTalentTestTables(): Promise<void> {
  const dbKey = getCurrentDbKey();
  if (talentEnsuredDbs.has(dbKey)) return;
  try {
    // 1. Legacy single-row config table (kept intact for zero-downtime compatibility)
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
        "contactPhone" TEXT NOT NULL DEFAULT '7661811121',
        "publicWebsiteUrl" TEXT DEFAULT 'https://jyschool.vercel.app',
        "isRegistrationOpen" BOOLEAN NOT NULL DEFAULT true,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "TalentTestConfig" ADD COLUMN IF NOT EXISTS "publicWebsiteUrl" TEXT DEFAULT 'https://jyschool.vercel.app';`
    );

    // 2. Multi-Event Dynamic Studio table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "TalentTestEvent" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "slug" TEXT NOT NULL UNIQUE,
        "eventType" TEXT NOT NULL DEFAULT 'TALENT_TEST',
        "title" TEXT NOT NULL DEFAULT 'Srinivasa Ramanujan Mathematics Talent Test',
        "subtitle" TEXT NOT NULL DEFAULT 'Annual Mathematics Scholarship & Merit Talent Hunt',
        "badgeText" TEXT NOT NULL DEFAULT 'CLASS 3 TO CLASS 10',
        "academicYear" TEXT NOT NULL DEFAULT '2026-2027',
        "examDate" TEXT NOT NULL DEFAULT '22 Dec 2026',
        "examTime" TEXT NOT NULL DEFAULT '10:00 AM - 12:00 PM',
        "reportingTime" TEXT NOT NULL DEFAULT '09:30 AM',
        "lastRegistrationDate" TEXT DEFAULT '',
        "venue" TEXT NOT NULL DEFAULT 'Sri Venkateswara JY School Campus, SVL Paradise, Narasannapeta',
        "eligibleClasses" TEXT NOT NULL DEFAULT 'Class 3 to Class 10',
        "classOptionsJson" TEXT NOT NULL DEFAULT '["Class 3","Class 4","Class 5","Class 6","Class 7","Class 8","Class 9","Class 10"]',
        "isFreeEvent" BOOLEAN NOT NULL DEFAULT false,
        "registrationFee" INTEGER NOT NULL DEFAULT 50,
        "upiId" TEXT NOT NULL DEFAULT '',
        "qrCodeUrl" TEXT,
        "posterUrl" TEXT,
        "heroImageUrl" TEXT DEFAULT 'ramanujan-tribute.svg',
        "heroImageCaption" TEXT DEFAULT '1887 - 1920',
        "themeAccent" TEXT NOT NULL DEFAULT 'royal-indigo',
        "passTitle" TEXT NOT NULL DEFAULT 'HALL TICKET',
        "hallTicketPrefix" TEXT NOT NULL DEFAULT 'SRMT-2026-',
        "instructions" TEXT NOT NULL DEFAULT 'Bring your printed Hall Ticket and valid School ID Card. Carry two black/blue ballpoint pens. Reach the examination centre 30 minutes before exam time.',
        "prizesInfo" TEXT NOT NULL DEFAULT 'Top rankers receive Cash Prizes, Gold/Silver Medals, Merit Certificates & Fee Scholarships.',
        "contactPhone" TEXT NOT NULL DEFAULT '7661811121',
        "publicWebsiteUrl" TEXT DEFAULT 'https://jyschool.vercel.app',
        "formConfigJson" TEXT NOT NULL DEFAULT '{"showMedium":true,"showDob":true,"showVillage":true,"showSchoolName":true,"showReferenceTeacher":true,"showGender":false,"showMotherName":false,"showPhotoUpload":false,"showHallTicketDownload":true,"enableMarksAndRanks":true,"defaultSchoolName":"${SCHOOL_NAME}","customFields":[]}',
        "maxRegistrations" INTEGER NOT NULL DEFAULT 0,
        "isRegistrationOpen" BOOLEAN NOT NULL DEFAULT true,
        "isPublishedToWebsite" BOOLEAN NOT NULL DEFAULT true,
        "status" TEXT NOT NULL DEFAULT 'OPEN',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "TalentTestEvent_slug_idx" ON "TalentTestEvent"("slug");`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "TalentTestEvent_status_idx" ON "TalentTestEvent"("status", "isPublishedToWebsite");`
    );

    // 3. Registrations table + Multi-event columns (Zero Data Loss)
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "TalentTestRegistration" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "eventId" TEXT NOT NULL DEFAULT '1',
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
        "customFieldsJson" TEXT,
        "feeAmount" INTEGER NOT NULL DEFAULT 50,
        "paymentMethod" TEXT NOT NULL DEFAULT 'UPI',
        "utrNumber" TEXT,
        "paymentScreenshotUrl" TEXT,
        "paymentStatus" TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION',
        "status" TEXT NOT NULL DEFAULT 'REGISTERED',
        "seatOrRoom" TEXT,
        "marksObtained" DOUBLE PRECISION,
        "maxMarks" DOUBLE PRECISION DEFAULT 100,
        "mathsMarks" DOUBLE PRECISION,
        "scienceMarks" DOUBLE PRECISION,
        "rank" INTEGER,
        "remarks" TEXT,
        "registeredSource" TEXT NOT NULL DEFAULT 'WEBSITE',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(
      `ALTER TABLE "TalentTestRegistration" ADD COLUMN IF NOT EXISTS "eventId" TEXT NOT NULL DEFAULT '1';`
    );
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "TalentTestRegistration" ADD COLUMN IF NOT EXISTS "customFieldsJson" TEXT;`
    );
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "TalentTestRegistration" ADD COLUMN IF NOT EXISTS "referenceTeacher" TEXT;`
    );
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "TalentTestRegistration" ADD COLUMN IF NOT EXISTS "createdByUserId" TEXT;`
    );
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "TalentTestRegistration" ADD COLUMN IF NOT EXISTS "studentId" TEXT;`
    );
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "TalentTestRegistration" ADD COLUMN IF NOT EXISTS "mathsMarks" DOUBLE PRECISION;`
    );
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "TalentTestRegistration" ADD COLUMN IF NOT EXISTS "scienceMarks" DOUBLE PRECISION;`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "TalentTestRegistration_studentId_idx" ON "TalentTestRegistration"("studentId");`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "TalentTestRegistration_event_student_idx" ON "TalentTestRegistration"("eventId", "studentId");`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "TalentTestRegistration_createdByUserId_idx" ON "TalentTestRegistration"("createdByUserId");`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "TalentTestRegistration_phone_idx" ON "TalentTestRegistration"("phone");`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "TalentTestRegistration_class_idx" ON "TalentTestRegistration"("classStudying");`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "TalentTestRegistration_payStatus_idx" ON "TalentTestRegistration"("paymentStatus");`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "TalentTestRegistration_eventId_idx" ON "TalentTestRegistration"("eventId");`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "TalentTestRegistration_event_class_idx" ON "TalentTestRegistration"("eventId", "classStudying");`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "TalentTestRegistration_event_phone_idx" ON "TalentTestRegistration"("eventId", "phone");`
    );

    await prisma.$executeRawUnsafe(
      `ALTER TABLE "TalentTestConfig" ALTER COLUMN "updatedAt" SET DEFAULT CURRENT_TIMESTAMP;`
    ).catch(() => {});
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "TalentTestRegistration" ALTER COLUMN "updatedAt" SET DEFAULT CURRENT_TIMESTAMP;`
    ).catch(() => {});

    // 4. Seed legacy config row if missing
    await prisma.$executeRawUnsafe(`
      INSERT INTO "TalentTestConfig" ("id", "updatedAt") VALUES ('1', CURRENT_TIMESTAMP) ON CONFLICT ("id") DO NOTHING;
    `);

    // 5. Auto-migrate existing id='1' config into TalentTestEvent on first run
    const existingDefaultEvent: any[] = await prisma.$queryRawUnsafe(
      `SELECT "id" FROM "TalentTestEvent" WHERE "id" = '1' LIMIT 1;`
    );
    if (!existingDefaultEvent || existingDefaultEvent.length === 0) {
      const legacyCfgRows: any[] = await prisma.$queryRawUnsafe(
        `SELECT * FROM "TalentTestConfig" WHERE "id" = '1' LIMIT 1;`
      );
      const legacyCfg = legacyCfgRows?.[0] || {};
      const fee = Number(legacyCfg.registrationFee ?? 50);
      await prisma.$executeRawUnsafe(
        `INSERT INTO "TalentTestEvent" (
          "id", "slug", "eventType", "title", "subtitle", "badgeText",
          "academicYear", "examDate", "examTime", "reportingTime", "venue",
          "eligibleClasses", "isFreeEvent", "registrationFee", "upiId", "qrCodeUrl",
          "posterUrl", "heroImageUrl", "heroImageCaption", "themeAccent",
          "passTitle", "hallTicketPrefix", "instructions", "prizesInfo",
          "contactPhone", "publicWebsiteUrl", "isRegistrationOpen",
          "isPublishedToWebsite", "status", "createdAt", "updatedAt"
        ) VALUES (
          '1', 'srinivasa-ramanujan-talent-test', 'TALENT_TEST', $1, $2, $3,
          $4, $5, $6, $7, $8,
          $9, $10, $11, $12, $13,
          $14, 'ramanujan-tribute.svg', '1887 - 1920', 'royal-indigo',
          'HALL TICKET', $15, $16, $17,
          $18, $19, $20,
          true, $21, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        ) ON CONFLICT ("id") DO NOTHING;`,
        legacyCfg.title || 'Srinivasa Ramanujan Mathematics Talent Test',
        legacyCfg.subtitle || 'Annual Mathematics Scholarship & Merit Talent Hunt',
        (legacyCfg.eligibleClasses || 'CLASS 3 TO CLASS 10').toUpperCase(),
        legacyCfg.academicYear || '2026-2027',
        legacyCfg.examDate || '22 Dec 2026',
        legacyCfg.examTime || '10:00 AM - 12:00 PM',
        legacyCfg.reportingTime || '09:30 AM',
        legacyCfg.venue || 'Sri Venkateswara JY School Campus, SVL Paradise, Narasannapeta',
        legacyCfg.eligibleClasses || 'Class 3 to Class 10',
        fee <= 0,
        fee,
        legacyCfg.upiId || '',
        legacyCfg.qrCodeUrl || null,
        legacyCfg.posterUrl || null,
        legacyCfg.hallTicketPrefix && legacyCfg.hallTicketPrefix !== 'SRMT-2026-' ? legacyCfg.hallTicketPrefix : 'SRMT-',
        legacyCfg.instructions || 'Bring your printed Hall Ticket and valid School ID Card. Carry two black/blue ballpoint pens. Reach the examination centre 30 minutes before exam time.',
        legacyCfg.prizesInfo || 'Top rankers receive Cash Prizes, Gold/Silver Medals, Merit Certificates & Fee Scholarships.',
        legacyCfg.contactPhone || '7661811121',
        legacyCfg.publicWebsiteUrl || 'https://jyschool.vercel.app',
        legacyCfg.isRegistrationOpen !== false,
        legacyCfg.isRegistrationOpen === false ? 'CLOSED' : 'OPEN'
      );
    }

    await prisma.$executeRawUnsafe(
      `UPDATE "TalentTestEvent" SET "hallTicketPrefix" = 'SRMT-' WHERE "id" = '1' AND "hallTicketPrefix" = 'SRMT-2026-';`
    );

    talentEnsuredDbs.add(dbKey);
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

  const isMaster = getCurrentDbKey() === 'MASTER';
  const schoolName = schoolSettings?.schoolName || legacySettings?.schoolName || SCHOOL_NAME;
  const schoolAddress = schoolSettings?.address || (isMaster ? 'Opp. Hero Showroom, SVL Paradise Campus, Narasannapeta' : '');
  const schoolPhone = schoolSettings?.phone || legacySettings?.phone || '';
  const schoolLogo = schoolSettings?.logoUrl || '';
  const principalSignatureUrl = schoolSettings?.principalSignatureUrl || legacySettings?.principalSignatureUrl || '';
  const upiId = legacySettings?.upiId || schoolSettings?.upiId || '';
  const qrCodeUrl = legacySettings?.qrCodeUrl || schoolSettings?.qrCodeUrl || '';

  return { schoolName, schoolAddress, schoolPhone, schoolLogo, principalSignatureUrl, upiId, qrCodeUrl };
}

async function getActiveReferenceTeachers(): Promise<
  Array<{ id: string; employeeId: string; name: string; specialization: string }>
> {
  try {
    const teachers = await prisma.teacher.findMany({
      where: { user: { isActive: true } },
      orderBy: { user: { name: 'asc' } },
      select: {
        id: true,
        employeeId: true,
        specialization: true,
        user: { select: { name: true } },
      },
    });
    return teachers
      .map((t: any) => ({
        id: t.id,
        employeeId: t.employeeId || '',
        name: String(t.user?.name || '').trim(),
        specialization: String(t.specialization || '').trim(),
      }))
      .filter((t) => t.name.length > 0);
  } catch {
    return [];
  }
}

function hydrateEvent(row: any, school?: any) {
  if (!row) return null;
  const classOptions = safeJsonParse<string[]>(row.classOptionsJson, DEFAULT_CLASS_OPTIONS);
  const parsedForm = safeJsonParse<DynamicFormConfig>(row.formConfigJson, {});
  const formConfig: DynamicFormConfig = {
    ...DEFAULT_FORM_CONFIG,
    ...parsedForm,
    customFields: Array.isArray(parsedForm.customFields) ? parsedForm.customFields : [],
  };

  const isMaster = getCurrentDbKey() === 'MASTER';
  const slug = String(row.slug || 'srinivasa-ramanujan-talent-test');
  const fallbackWebsite = isMaster ? 'https://jyschool.vercel.app' : '';
  const baseWebsite = String(row.publicWebsiteUrl || fallbackWebsite).replace(/\/+$/, '');
  const publicRoute =
    slug === 'srinivasa-ramanujan-talent-test'
      ? '/srinivasa-ramanujan-talent-test'
      : `/events/${slug}`;
  const fullPublicUrl = baseWebsite ? `${baseWebsite}/#${publicRoute}` : `/#${publicRoute}`;
  const effectiveUpiId = String(row.upiId || '').trim() || school?.upiId || (isMaster ? 'jyschool@upi' : '');
  const effectiveQrUrl = String(row.qrCodeUrl || '').trim() || school?.qrCodeUrl || '';

  return {
    ...row,
    isFreeEvent: Boolean(row.isFreeEvent) || Number(row.registrationFee ?? 0) <= 0,
    registrationFee: Number(row.registrationFee ?? 0),
    maxRegistrations: Number(row.maxRegistrations ?? 0),
    isRegistrationOpen: row.isRegistrationOpen !== false,
    isPublishedToWebsite: row.isPublishedToWebsite !== false,
    classOptions: Array.isArray(classOptions) && classOptions.length > 0 ? classOptions : DEFAULT_CLASS_OPTIONS,
    formConfig,
    publicRoute,
    fullPublicUrl,
    effectiveUpiId,
    effectiveQrUrl,
  };
}

function hydrateRegistration(row: any) {
  if (!row) return null;
  const customFields = safeJsonParse<Record<string, any>>(row.customFieldsJson, {});
  return {
    ...row,
    eventId: row.eventId || '1',
    customFields,
  };
}

const INLINE_DATA_URL_RE = /^data:[^;,]+;base64,/i;

function isInlineDataUrl(value: unknown): boolean {
  return typeof value === 'string' && INLINE_DATA_URL_RE.test(value.trim());
}

// Extracts the "/uploads/..." path from a stored value, accepting both a plain
// relative path and an absolute URL pointing at our own backend.
function extractLocalUploadPath(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  let candidate = value.trim();
  const urlMatch = candidate.match(/^https?:\/\/[^/]+(\/uploads\/.*)$/i);
  if (urlMatch) candidate = urlMatch[1];
  if (!candidate.startsWith('/uploads/')) return null;
  return candidate.split('?')[0].split('#')[0];
}

// Values that should be served through the on-demand image proxy: inline base64
// blobs (ERP student photos) and local upload files (payment screenshots).
function shouldProxyImage(value: unknown): boolean {
  return isInlineDataUrl(value) || extractLocalUploadPath(value) !== null;
}

// Registration LIST payloads must stay light. ERP-enrolled students carry their
// photo as a base64 data-URI (often 100KB+ each) and payment proofs are phone
// screenshots (up to 5MB each), so shipping the raw value for every row makes the
// JSON response many megabytes and the page very slow to open. We swap such large
// values for a small, cacheable endpoint URL that streams (and downscales) the
// same image on demand. Stored rows are never modified — only the API response.
function slimRegistrationImages(reg: any): any {
  if (!reg) return reg;
  const next = { ...reg };
  const id = String(reg.id || '').trim();
  if (!id) return next;
  if (shouldProxyImage(next.photoUrl)) {
    next.photoUrl = `/api/talent-test/public/registration-image/${encodeURIComponent(id)}?kind=photo`;
  }
  if (shouldProxyImage(next.paymentScreenshotUrl)) {
    next.paymentScreenshotUrl = `/api/talent-test/public/registration-image/${encodeURIComponent(id)}?kind=proof`;
  }
  return next;
}

async function findEventBySlugOrId(slugOrId?: string | null): Promise<any | null> {
  const raw = String(slugOrId || '').trim();
  if (raw) {
    const normalizedSlug = normalizeLegacySlug(raw);
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "TalentTestEvent" WHERE "id" = $1 OR "slug" = $2 OR "slug" = $1 LIMIT 1;`,
      raw,
      normalizedSlug
    );
    if (rows && rows.length > 0) return rows[0];
  }

  // Default fallback: id='1', else latest open published event, else latest event
  const defRows: any[] = await prisma.$queryRawUnsafe(
    `SELECT * FROM "TalentTestEvent" WHERE "id" = '1' LIMIT 1;`
  );
  if (defRows && defRows.length > 0) return defRows[0];

  const anyRows: any[] = await prisma.$queryRawUnsafe(
    `SELECT * FROM "TalentTestEvent" ORDER BY "createdAt" DESC LIMIT 1;`
  );
  return anyRows?.[0] || null;
}

function extractClassSerialSpec(classStudying?: string | null): { tag: string; padWidth: number } {
  const raw = String(classStudying || '').trim();
  if (!raw) return { tag: '0', padWidth: 3 };
  const underMatch = raw.match(/under[\s-]*(\d+)/i);
  if (underMatch) return { tag: `U${underMatch[1]}-`, padWidth: 3 };
  const numMatch = raw.match(/(\d+)/);
  if (numMatch) {
    const n = parseInt(numMatch[1], 10);
    if (n === 1) return { tag: '01', padWidth: 2 };
    if (n >= 10) return { tag: String(n), padWidth: 2 };
    return { tag: String(n), padWidth: 3 };
  }
  const letters = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3);
  return { tag: letters ? `${letters}-` : '0', padWidth: 3 };
}

async function generateUniqueRegistrationNumber(
  eventId: string,
  prefix: string,
  classStudying?: string
): Promise<string> {
  const rawInput = (prefix || 'SRMT-').trim();
  const rawBase = eventId === '1' && rawInput === 'SRMT-2026-' ? 'SRMT-' : rawInput;
  const baseWithDash = rawBase.endsWith('-') ? rawBase : `${rawBase}-`;
  const { tag, padWidth } = extractClassSerialSpec(classStudying);
  const fullPrefix = `${baseWithDash}${tag}`;

  const existingRows: any[] = await prisma.$queryRawUnsafe(
    `SELECT "registrationNo", "hallTicketNo" FROM "TalentTestRegistration"
     WHERE "eventId" = $1 AND ("classStudying" = $2 OR "registrationNo" LIKE $3);`,
    eventId,
    String(classStudying || ''),
    `${fullPrefix}%`
  );

  let maxSeq = 0;
  for (const row of existingRows) {
    const reg = String(row.registrationNo || '');
    if (!reg.startsWith(fullPrefix)) continue;
    const suffix = reg.slice(fullPrefix.length);
    if (/^\d+$/.test(suffix)) {
      const n = parseInt(suffix, 10);
      if (!isNaN(n) && n > maxSeq) maxSeq = n;
    }
  }

  let nextSeq = maxSeq + 1;
  while (true) {
    const candidate = `${fullPrefix}${String(nextSeq).padStart(padWidth, '0')}`;
    const collision: any[] = await prisma.$queryRawUnsafe(
      `SELECT "id" FROM "TalentTestRegistration" WHERE "registrationNo" = $1 OR "hallTicketNo" = $1 LIMIT 1;`,
      candidate
    );
    if (!collision || collision.length === 0) return candidate;
    nextSeq++;
  }
}

async function getEventRegistrationCount(eventId: string): Promise<number> {
  const rows: any[] = await prisma.$queryRawUnsafe(
    `SELECT COUNT(*)::int AS cnt FROM "TalentTestRegistration" WHERE "eventId" = $1;`,
    eventId
  );
  return Number(rows?.[0]?.cnt ?? 0);
}

function normalizeClassLabelForEvent(
  rawClassName?: string | null,
  eventClassOptions: string[] = DEFAULT_CLASS_OPTIONS
): string {
  const raw = String(rawClassName || '').trim();
  if (!raw) return eventClassOptions[0] || 'General';
  const directMatch = eventClassOptions.find((opt) => opt.toLowerCase() === raw.toLowerCase());
  if (directMatch) return directMatch;
  const num = raw.match(/(\d+)/)?.[1];
  if (num) {
    const matched = eventClassOptions.find((opt) => opt.match(/(\d+)/)?.[1] === num);
    if (matched) return matched;
    return `Class ${num}`;
  }
  return raw;
}

function normalizeDigitsPhone(val?: string | null): string {
  return String(val || '').replace(/\D+/g, '').slice(-10);
}

function normalizeLowerTrim(val?: string | null): string {
  return String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

// ═════════════════════════════════════════════════════════════════════════════
// PUBLIC ENDPOINTS (Zero Auth Required — Dynamic Event Engine)
// ═════════════════════════════════════════════════════════════════════════════

// 1A-PRE. PUBLIC: List active teachers from Teacher database for Reference Teacher dropdown
export const getPublicReferenceTeachers = async (_req: Request, res: Response): Promise<void> => {
  try {
    const teachers = await getActiveReferenceTeachers();
    res.json({ success: true, data: { teachers } });
  } catch (err: any) {
    console.error('getPublicReferenceTeachers error:', err);
    res.status(500).json({ success: false, message: 'Failed to load reference teachers' });
  }
};

// 1A. PUBLIC: List all active/published Events & Talent Tests for Website Menu / Hub
export const getPublicEventsList = async (_req: Request, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const school = await getSchoolBrandingAndUpi();
    const rows: any[] = await prisma.$queryRawUnsafe(`
      SELECT e.*,
        (SELECT COUNT(*)::int FROM "TalentTestRegistration" r WHERE r."eventId" = e."id") AS "registrationCount"
      FROM "TalentTestEvent" e
      WHERE e."isPublishedToWebsite" = true AND e."status" IN ('OPEN', 'CLOSED')
      ORDER BY (CASE WHEN e."isRegistrationOpen" = true THEN 0 ELSE 1 END), e."createdAt" DESC;
    `);

    const events = rows.map((row) => hydrateEvent(row, school));
    res.json({
      success: true,
      data: {
        events,
        school,
      },
    });
  } catch (err: any) {
    console.error('getPublicEventsList error:', err);
    res.status(500).json({ success: false, message: 'Failed to load public events' });
  }
};

// 1B. PUBLIC: Get Event Config by Slug/ID (supports /public/info & /public/event/:slug)
export const getPublicTalentTestInfo = async (req: Request, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const slugOrId =
      (req.params.slug as string) ||
      (req.query.slug as string) ||
      (req.query.eventId as string) ||
      '';

    const rawEvent = await findEventBySlugOrId(slugOrId);
    if (!rawEvent) {
      res.status(404).json({ success: false, message: 'Requested registration event not found.' });
      return;
    }

    const [school, registrationCount, referenceTeachers] = await Promise.all([
      getSchoolBrandingAndUpi(),
      getEventRegistrationCount(rawEvent.id),
      getActiveReferenceTeachers(),
    ]);
    const hydrated = hydrateEvent({ ...rawEvent, registrationCount }, school);

    res.json({
      success: true,
      data: {
        config: hydrated,
        event: hydrated,
        school,
        referenceTeachers,
      },
    });
  } catch (err: any) {
    console.error('getPublicTalentTestInfo error:', err);
    res.status(500).json({ success: false, message: 'Failed to load event details' });
  }
};

// 2. PUBLIC: Submit Registration for Specific Event (or default '1')
export const registerPublicTalentTest = async (req: Request, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const slugOrId =
      (req.params.slug as string) ||
      (req.body.slug as string) ||
      (req.body.eventId as string) ||
      (req.query.slug as string) ||
      '1';

    const rawEvent = await findEventBySlugOrId(slugOrId);
    if (!rawEvent) {
      res.status(404).json({ success: false, message: 'Event not found.' });
      return;
    }

    const school = await getSchoolBrandingAndUpi();
    const config = hydrateEvent(rawEvent, school)!;

    if (config.isRegistrationOpen === false || config.status === 'CLOSED' || config.status === 'ARCHIVED') {
      res.status(400).json({
        success: false,
        message: `Registrations for "${config.title}" are currently closed.`,
      });
      return;
    }

    if (config.maxRegistrations > 0) {
      const currentCount = await getEventRegistrationCount(config.id);
      if (currentCount >= config.maxRegistrations) {
        res.status(400).json({
          success: false,
          message: `Maximum seat limit (${config.maxRegistrations}) reached for "${config.title}".`,
        });
        return;
      }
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
      referenceTeacher,
      dob,
      gender,
      photoUrl,
      paymentMethod,
      utrNumber,
      paymentScreenshotUrl,
      customFields,
    } = req.body;

    const cleanName = String(studentName || '').trim();
    const cleanFather = String(fatherName || '').trim();
    const cleanPhone = String(phone || '').replace(/\s+/g, '').trim();
    const cleanVillage = String(village || '').trim();
    const reqUser = (req as any).user;
    const isTeacherUser = String(reqUser?.role || '').toUpperCase() === 'TEACHER';
    const cleanRefTeacher =
      String(referenceTeacher || '').trim() ||
      (isTeacherUser ? String(reqUser?.name || '').trim() : '');
    const sourceLabel = isTeacherUser ? 'TEACHER_APP' : 'ADMIN_DESK';
    const cleanSchool =
      String(schoolName || '').trim() ||
      (config.formConfig?.showSchoolName === false
        ? config.formConfig?.defaultSchoolName || school.schoolName
        : '');
    const cleanClass = String(classStudying || '').trim();

    if (!cleanName || !cleanFather || !cleanPhone || !cleanClass || (!cleanSchool && config.formConfig?.showSchoolName !== false)) {
      res.status(400).json({
        success: false,
        message: 'Student Name, Father Name, Mobile Number, School Name, and Class/Category are required.',
      });
      return;
    }

    if (config.formConfig?.showVillage !== false && !cleanVillage) {
      res.status(400).json({
        success: false,
        message: 'Village / Town is required.',
      });
      return;
    }

    if (cleanPhone.replace(/\D/g, '').length < 10) {
      res.status(400).json({ success: false, message: 'Please enter a valid 10-digit mobile number.' });
      return;
    }

    // Validate required custom fields if configured
    const safeCustomFields: Record<string, any> =
      customFields && typeof customFields === 'object' ? { ...customFields } : {};
    for (const def of config.formConfig?.customFields || []) {
      if (def.required && !String(safeCustomFields[def.key] ?? '').trim()) {
        res.status(400).json({
          success: false,
          message: `"${def.label}" is required for this registration.`,
        });
        return;
      }
    }

    const feeAmount = config.isFreeEvent ? 0 : Number(config.registrationFee ?? 0);
    const chosenMethod = feeAmount <= 0 ? 'FREE' : String(paymentMethod || 'UPI').toUpperCase();

    if (feeAmount > 0 && chosenMethod === 'UPI' && !String(paymentScreenshotUrl || '').trim()) {
      res.status(400).json({
        success: false,
        message: 'Please complete the UPI payment and upload your payment screenshot before submitting.',
      });
      return;
    }

    // Deduplicate strictly inside this eventId:
    // 1. Only ONE registration allowed per Mobile Number
    const existingByPhone: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "TalentTestRegistration"
       WHERE "eventId" = $1 AND "phone" = $2
       LIMIT 1;`,
      config.id,
      cleanPhone
    );

    if (existingByPhone && existingByPhone.length > 0) {
      res.status(409).json({
        success: false,
        message: `This mobile number (${cleanPhone}) is already registered for this event! ${config.passTitle || 'Hall Ticket'} No: ${existingByPhone[0].registrationNo}.`,
        data: { registration: hydrateRegistration(existingByPhone[0]), config, event: config, school },
      });
      return;
    }

    // 2. Prevent Duplicate Student Names inside the same event
    const existingByName: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "TalentTestRegistration"
       WHERE "eventId" = $1 AND LOWER(TRIM("studentName")) = LOWER(TRIM($2))
       LIMIT 1;`,
      config.id,
      cleanName
    );

    if (existingByName && existingByName.length > 0) {
      res.status(409).json({
        success: false,
        message: `A student named "${cleanName.toUpperCase()}" is already registered for this event! ${config.passTitle || 'Hall Ticket'} No: ${existingByName[0].registrationNo}.`,
        data: { registration: hydrateRegistration(existingByName[0]), config, event: config, school },
      });
      return;
    }

    const uniqueNo = await generateUniqueRegistrationNumber(
      config.id,
      config.hallTicketPrefix || 'EVT-2026-',
      cleanClass
    );
    const newId = randomUUID();
    const customFieldsStr = Object.keys(safeCustomFields).length > 0 ? JSON.stringify(safeCustomFields) : null;

    await prisma.$executeRawUnsafe(
      `INSERT INTO "TalentTestRegistration" (
        "id", "eventId", "registrationNo", "hallTicketNo",
        "studentName", "fatherName", "motherName", "phone", "alternatePhone",
        "schoolName", "classStudying", "medium", "village", "referenceTeacher", "dob", "gender",
        "photoUrl", "customFieldsJson", "feeAmount", "paymentMethod",
        "utrNumber", "paymentScreenshotUrl", "paymentStatus", "status",
        "registeredSource", "createdAt", "updatedAt"
      ) VALUES (
        $1, $2, $3, $4,
        $5, $6, $7, $8, $9,
        $10, $11, $12, $13, $14, $15, $16,
        $17, $18, $19, $20,
        $21, $22, $23, 'REGISTERED',
        'WEBSITE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      );`,
      newId,
      config.id,
      uniqueNo,
      uniqueNo,
      cleanName.toUpperCase(),
      cleanFather.toUpperCase(),
      motherName ? String(motherName).trim().toUpperCase() : null,
      cleanPhone,
      alternatePhone ? String(alternatePhone).trim() : null,
      (cleanSchool || school.schoolName).toUpperCase(),
      cleanClass,
      String(medium || 'English').trim(),
      cleanVillage ? cleanVillage.toUpperCase() : null,
      cleanRefTeacher ? cleanRefTeacher.toUpperCase() : null,
      dob ? String(dob).trim() : null,
      gender ? String(gender).trim().toUpperCase() : 'MALE',
      photoUrl ? String(photoUrl).trim() : null,
      customFieldsStr,
      feeAmount,
      chosenMethod,
      utrNumber ? String(utrNumber).trim().toUpperCase() : null,
      paymentScreenshotUrl ? String(paymentScreenshotUrl).trim() : null,
      feeAmount <= 0 ? 'VERIFIED' : 'PENDING_VERIFICATION'
    );

    const createdRows: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "TalentTestRegistration" WHERE "id" = $1 LIMIT 1;`,
      newId
    );
    const created = hydrateRegistration(createdRows[0]);

    res.status(201).json({
      success: true,
      message: `Registration successful! ${config.passTitle || 'Hall Ticket'} No: ${created.hallTicketNo}`,
      data: {
        registration: created,
        config,
        event: config,
        school,
      },
    });
  } catch (err: any) {
    console.error('registerPublicTalentTest error:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to submit registration' });
  }
};

// 3. PUBLIC: Lookup Hall Ticket / Entry Pass by Registration No or Mobile (optionally scoped by slug/eventId)
export const lookupPublicHallTicket = async (req: Request, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const rawQuery = String(req.query.query || '').trim();
    if (!rawQuery) {
      res.status(400).json({ success: false, message: 'Enter Registration Number or Mobile Number.' });
      return;
    }

    const scopeSlugOrId = String(req.query.slug || req.query.eventId || '').trim();
    const scopedEvent = scopeSlugOrId ? await findEventBySlugOrId(scopeSlugOrId) : null;
    const digitsOnly = rawQuery.replace(/\D/g, '');
    const phoneTail = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : rawQuery;

    let matches: any[];
    if (scopedEvent) {
      matches = await prisma.$queryRawUnsafe(
        `SELECT * FROM "TalentTestRegistration"
         WHERE "eventId" = $1 AND (
           LOWER("registrationNo") = LOWER($2)
           OR LOWER("hallTicketNo") = LOWER($2)
           OR "phone" = $2
           OR "phone" LIKE $3
         )
         ORDER BY "createdAt" DESC;`,
        scopedEvent.id,
        rawQuery,
        `%${phoneTail}%`
      );
    } else {
      matches = await prisma.$queryRawUnsafe(
        `SELECT * FROM "TalentTestRegistration"
         WHERE (
           LOWER("registrationNo") = LOWER($1)
           OR LOWER("hallTicketNo") = LOWER($1)
           OR "phone" = $1
           OR "phone" LIKE $2
         )
         ORDER BY "createdAt" DESC;`,
        rawQuery,
        `%${phoneTail}%`
      );
    }

    if (!matches || matches.length === 0) {
      res.status(404).json({ success: false, message: 'No registration found for this number.' });
      return;
    }

    const school = await getSchoolBrandingAndUpi();
    const allEventsRows: any[] = await prisma.$queryRawUnsafe(`SELECT * FROM "TalentTestEvent";`);
    const eventMap = new Map<string, any>();
    for (const ev of allEventsRows) {
      eventMap.set(ev.id, hydrateEvent(ev, school));
    }

    const primaryEvent =
      (scopedEvent ? eventMap.get(scopedEvent.id) : null) ||
      eventMap.get(matches[0]?.eventId || '1') ||
      hydrateEvent(await findEventBySlugOrId('1'), school);

    const hydratedMatches = matches.map((m) => ({
      ...hydrateRegistration(m),
      event: eventMap.get(m.eventId || '1') || primaryEvent,
    }));

    res.json({
      success: true,
      data: {
        registrations: hydratedMatches,
        config: primaryEvent,
        event: primaryEvent,
        school,
      },
    });
  } catch (err: any) {
    console.error('lookupPublicHallTicket error:', err);
    res.status(500).json({ success: false, message: 'Failed to look up Hall Ticket' });
  }
};

// ═════════════════════════════════════════════════════════════════════════════
// ADMIN PROTECTED ENDPOINTS (Event Studio + Per-Event Registrations & Ranks)
// ═════════════════════════════════════════════════════════════════════════════

// 4A. ADMIN: List All Events (with registration & payment counts)
export const getAdminEvents = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const school = await getSchoolBrandingAndUpi();
    const rows: any[] = await prisma.$queryRawUnsafe(`
      SELECT e.*,
        (SELECT COUNT(*)::int FROM "TalentTestRegistration" r WHERE r."eventId" = e."id") AS "registrationCount",
        (SELECT COUNT(*)::int FROM "TalentTestRegistration" r WHERE r."eventId" = e."id" AND r."paymentStatus" = 'VERIFIED') AS "verifiedCount",
        (SELECT COUNT(*)::int FROM "TalentTestRegistration" r WHERE r."eventId" = e."id" AND r."paymentStatus" = 'PENDING_VERIFICATION') AS "pendingCount"
      FROM "TalentTestEvent" e
      ORDER BY (CASE WHEN e."id" = '1' THEN 0 ELSE 1 END), e."createdAt" DESC;
    `);

    const events = rows.map((r) => hydrateEvent(r, school));
    res.json({
      success: true,
      data: {
        events,
        school,
      },
    });
  } catch (err: any) {
    console.error('getAdminEvents error:', err);
    res.status(500).json({ success: false, message: 'Failed to load events' });
  }
};

// 4B. ADMIN: Get Single Event Detail
export const getAdminEventDetail = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const school = await getSchoolBrandingAndUpi();
    const raw = await findEventBySlugOrId(req.params.eventId);
    if (!raw) {
      res.status(404).json({ success: false, message: 'Event not found' });
      return;
    }
    const registrationCount = await getEventRegistrationCount(raw.id);
    res.json({
      success: true,
      data: {
        event: hydrateEvent({ ...raw, registrationCount }, school),
        school,
      },
    });
  } catch (err: any) {
    console.error('getAdminEventDetail error:', err);
    res.status(500).json({ success: false, message: 'Failed to load event detail' });
  }
};

// 4C. ADMIN: Create New Event (supports optional cloneFromEventId)
export const createAdminEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const { cloneFromEventId } = req.body;
    let sourceEvent: any = null;
    if (cloneFromEventId) {
      sourceEvent = await findEventBySlugOrId(String(cloneFromEventId));
    }

    const title = String(req.body.title || (sourceEvent ? `${sourceEvent.title} (Copy)` : '')).trim();
    if (!title) {
      res.status(400).json({ success: false, message: 'Event / Test Title is required.' });
      return;
    }

    const desiredSlug = String(req.body.slug || title).trim();
    const uniqueSlug = await ensureUniqueSlug(desiredSlug);
    const id = randomUUID();

    const eventType = String(req.body.eventType || sourceEvent?.eventType || 'TALENT_TEST').trim().toUpperCase();
    const subtitle = String(req.body.subtitle ?? sourceEvent?.subtitle ?? '').trim();
    const badgeText = String(req.body.badgeText ?? sourceEvent?.badgeText ?? 'OPEN FOR REGISTRATION').trim();
    const academicYear = String(req.body.academicYear || sourceEvent?.academicYear || '2026-2027').trim();
    const examDate = String(req.body.examDate ?? sourceEvent?.examDate ?? '').trim();
    const examTime = String(req.body.examTime ?? sourceEvent?.examTime ?? '').trim();
    const reportingTime = String(req.body.reportingTime ?? sourceEvent?.reportingTime ?? '').trim();
    const lastRegistrationDate = String(req.body.lastRegistrationDate ?? '').trim();
    const schoolMeta = await prisma.schoolSettings.findFirst().catch(() => null);
    const isMaster = getCurrentDbKey() === 'MASTER';
    const venue = String(
      req.body.venue ||
        sourceEvent?.venue ||
        schoolMeta?.address ||
        (isMaster ? 'Sri Venkateswara JY School Campus, SVL Paradise, Narasannapeta' : (schoolMeta?.schoolName || 'Main Campus'))
    ).trim();
    const eligibleClasses = String(
      req.body.eligibleClasses || sourceEvent?.eligibleClasses || 'Class 3 to Class 10'
    ).trim();

    const classOptionsArr = Array.isArray(req.body.classOptions)
      ? req.body.classOptions
      : sourceEvent
        ? safeJsonParse<string[]>(sourceEvent.classOptionsJson, DEFAULT_CLASS_OPTIONS)
        : DEFAULT_CLASS_OPTIONS;
    const classOptionsJson = JSON.stringify(classOptionsArr);

    const isFreeEvent = req.body.isFreeEvent !== undefined
      ? Boolean(req.body.isFreeEvent)
      : Boolean(sourceEvent?.isFreeEvent);
    const registrationFee = isFreeEvent
      ? 0
      : Math.max(0, parseInt(String(req.body.registrationFee ?? sourceEvent?.registrationFee ?? 100), 10) || 0);
    const upiId = String(req.body.upiId ?? sourceEvent?.upiId ?? '').trim();
    const qrCodeUrl = req.body.qrCodeUrl !== undefined ? req.body.qrCodeUrl : (sourceEvent?.qrCodeUrl || null);
    const posterUrl = req.body.posterUrl !== undefined ? req.body.posterUrl : (sourceEvent?.posterUrl || null);
    const heroImageUrl = req.body.heroImageUrl !== undefined ? req.body.heroImageUrl : (sourceEvent?.heroImageUrl || null);
    const heroImageCaption = req.body.heroImageCaption !== undefined
      ? req.body.heroImageCaption
      : (sourceEvent?.heroImageCaption || '');
    const themeAccent = String(req.body.themeAccent || sourceEvent?.themeAccent || 'royal-indigo').trim();
    const passTitle = String(req.body.passTitle || sourceEvent?.passTitle || 'HALL TICKET').trim().toUpperCase();

    const defaultPrefix = `${uniqueSlug.replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase()}-2026-`;
    const hallTicketPrefix = String(req.body.hallTicketPrefix || defaultPrefix).trim().toUpperCase();
    const instructions = String(
      req.body.instructions ??
        sourceEvent?.instructions ??
        'Bring your printed Hall Ticket / Entry Pass and valid School ID Card.'
    ).trim();
    const prizesInfo = String(req.body.prizesInfo ?? sourceEvent?.prizesInfo ?? '').trim();
    const contactPhone = String(req.body.contactPhone ?? sourceEvent?.contactPhone ?? '').trim();
    const publicWebsiteUrl = String(
      req.body.publicWebsiteUrl || sourceEvent?.publicWebsiteUrl || (isMaster ? 'https://jyschool.vercel.app' : '')
    ).trim();

    const mergedFormConfig = {
      ...DEFAULT_FORM_CONFIG,
      ...(sourceEvent ? safeJsonParse<DynamicFormConfig>(sourceEvent.formConfigJson, {}) : {}),
      ...(req.body.formConfig && typeof req.body.formConfig === 'object' ? req.body.formConfig : {}),
    };
    const formConfigJson = JSON.stringify(mergedFormConfig);

    const maxRegistrations = Math.max(0, parseInt(String(req.body.maxRegistrations ?? 0), 10) || 0);
    const isRegistrationOpen = req.body.isRegistrationOpen !== undefined ? Boolean(req.body.isRegistrationOpen) : true;
    const isPublishedToWebsite = req.body.isPublishedToWebsite !== undefined ? Boolean(req.body.isPublishedToWebsite) : true;
    const status = String(
      req.body.status || (isRegistrationOpen ? 'OPEN' : 'CLOSED')
    ).trim().toUpperCase();

    await prisma.$executeRawUnsafe(
      `INSERT INTO "TalentTestEvent" (
        "id", "slug", "eventType", "title", "subtitle", "badgeText",
        "academicYear", "examDate", "examTime", "reportingTime", "lastRegistrationDate",
        "venue", "eligibleClasses", "classOptionsJson",
        "isFreeEvent", "registrationFee", "upiId", "qrCodeUrl", "posterUrl",
        "heroImageUrl", "heroImageCaption", "themeAccent", "passTitle", "hallTicketPrefix",
        "instructions", "prizesInfo", "contactPhone", "publicWebsiteUrl",
        "formConfigJson", "maxRegistrations", "isRegistrationOpen", "isPublishedToWebsite",
        "status", "createdAt", "updatedAt"
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11,
        $12, $13, $14,
        $15, $16, $17, $18, $19,
        $20, $21, $22, $23, $24,
        $25, $26, $27, $28,
        $29, $30, $31, $32,
        $33, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      );`,
      id,
      uniqueSlug,
      eventType,
      title,
      subtitle,
      badgeText,
      academicYear,
      examDate,
      examTime,
      reportingTime,
      lastRegistrationDate,
      venue,
      eligibleClasses,
      classOptionsJson,
      isFreeEvent,
      registrationFee,
      upiId,
      qrCodeUrl,
      posterUrl,
      heroImageUrl,
      heroImageCaption,
      themeAccent,
      passTitle,
      hallTicketPrefix,
      instructions,
      prizesInfo,
      contactPhone,
      publicWebsiteUrl,
      formConfigJson,
      maxRegistrations,
      isRegistrationOpen,
      isPublishedToWebsite,
      status
    );

    const school = await getSchoolBrandingAndUpi();
    const createdRow = await findEventBySlugOrId(id);

    res.status(201).json({
      success: true,
      message: `Event "${title}" created with live slug #/events/${uniqueSlug}`,
      data: hydrateEvent({ ...createdRow, registrationCount: 0 }, school),
    });
  } catch (err: any) {
    console.error('createAdminEvent error:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to create event' });
  }
};

// 4D. ADMIN: Update Any Event Configuration + Custom Form Fields
export const updateAdminEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const targetId = String(req.params.eventId || '1').trim();
    const existing = await findEventBySlugOrId(targetId);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Event not found' });
      return;
    }

    let nextSlug = existing.slug;
    if (req.body.slug !== undefined && String(req.body.slug).trim()) {
      nextSlug = await ensureUniqueSlug(String(req.body.slug), existing.id);
    }

    const stringColumns = [
      'eventType',
      'title',
      'subtitle',
      'badgeText',
      'academicYear',
      'examDate',
      'examTime',
      'reportingTime',
      'lastRegistrationDate',
      'venue',
      'eligibleClasses',
      'upiId',
      'qrCodeUrl',
      'posterUrl',
      'heroImageUrl',
      'heroImageCaption',
      'themeAccent',
      'passTitle',
      'hallTicketPrefix',
      'instructions',
      'prizesInfo',
      'contactPhone',
      'publicWebsiteUrl',
      'status',
    ];

    const setClauses: string[] = [`"slug" = $1`, `"updatedAt" = CURRENT_TIMESTAMP`];
    const params: any[] = [nextSlug];

    for (const col of stringColumns) {
      if (req.body[col] !== undefined) {
        params.push(req.body[col] === null ? null : String(req.body[col]).trim());
        setClauses.push(`"${col}" = $${params.length}`);
      }
    }

    if (req.body.classOptions !== undefined) {
      const arr = Array.isArray(req.body.classOptions)
        ? req.body.classOptions
        : String(req.body.classOptions)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
      params.push(JSON.stringify(arr.length > 0 ? arr : DEFAULT_CLASS_OPTIONS));
      setClauses.push(`"classOptionsJson" = $${params.length}`);
    }

    if (req.body.formConfig !== undefined && typeof req.body.formConfig === 'object') {
      const prevForm = safeJsonParse<DynamicFormConfig>(existing.formConfigJson, DEFAULT_FORM_CONFIG);
      params.push(JSON.stringify({ ...prevForm, ...req.body.formConfig }));
      setClauses.push(`"formConfigJson" = $${params.length}`);
    }

    if (req.body.isFreeEvent !== undefined) {
      params.push(Boolean(req.body.isFreeEvent));
      setClauses.push(`"isFreeEvent" = $${params.length}`);
    }

    if (req.body.registrationFee !== undefined) {
      const parsedFee = Math.max(0, parseInt(String(req.body.registrationFee), 10) || 0);
      params.push(parsedFee);
      setClauses.push(`"registrationFee" = $${params.length}`);
      if (req.body.isFreeEvent === undefined) {
        params.push(parsedFee === 0);
        setClauses.push(`"isFreeEvent" = $${params.length}`);
      }
    }

    if (req.body.maxRegistrations !== undefined) {
      params.push(Math.max(0, parseInt(String(req.body.maxRegistrations), 10) || 0));
      setClauses.push(`"maxRegistrations" = $${params.length}`);
    }

    if (req.body.isRegistrationOpen !== undefined) {
      const openVal = Boolean(req.body.isRegistrationOpen);
      params.push(openVal);
      setClauses.push(`"isRegistrationOpen" = $${params.length}`);
      if (req.body.status === undefined) {
        params.push(openVal ? 'OPEN' : 'CLOSED');
        setClauses.push(`"status" = $${params.length}`);
      }
    }

    if (req.body.isPublishedToWebsite !== undefined) {
      params.push(Boolean(req.body.isPublishedToWebsite));
      setClauses.push(`"isPublishedToWebsite" = $${params.length}`);
    }

    params.push(existing.id);
    await prisma.$executeRawUnsafe(
      `UPDATE "TalentTestEvent" SET ${setClauses.join(', ')} WHERE "id" = $${params.length};`,
      ...params
    );

    // Keep legacy TalentTestConfig id='1' mirrored when editing event '1'
    if (existing.id === '1') {
      try {
        const legacyAllowed = [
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
        const legacyData: Record<string, any> = {};
        for (const k of legacyAllowed) {
          if (req.body[k] !== undefined) {
            legacyData[k] = req.body[k] === null ? null : String(req.body[k]).trim();
          }
        }
        if (req.body.registrationFee !== undefined) {
          legacyData.registrationFee = Math.max(0, parseInt(String(req.body.registrationFee), 10) || 0);
        }
        if (req.body.isRegistrationOpen !== undefined) {
          legacyData.isRegistrationOpen = Boolean(req.body.isRegistrationOpen);
        }
        if (Object.keys(legacyData).length > 0) {
          await db.talentTestConfig.upsert({
            where: { id: '1' },
            update: legacyData,
            create: { id: '1', ...legacyData },
          });
        }
      } catch (_) {}
    }

    const school = await getSchoolBrandingAndUpi();
    const updatedRow = await findEventBySlugOrId(existing.id);
    const registrationCount = await getEventRegistrationCount(existing.id);

    res.json({
      success: true,
      message: 'Event configuration updated successfully',
      data: hydrateEvent({ ...updatedRow, registrationCount }, school),
    });
  } catch (err: any) {
    console.error('updateAdminEvent error:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to update event' });
  }
};

// 4E. ADMIN: Delete or Archive Event safely
export const deleteAdminEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const eventId = String(req.params.eventId || '').trim();
    if (eventId === '1') {
      res.status(400).json({
        success: false,
        message: 'Primary Ramanujan Talent Test event cannot be deleted (you can close or update it instead).',
      });
      return;
    }

    const existing = await findEventBySlugOrId(eventId);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Event not found' });
      return;
    }

    const regCount = await getEventRegistrationCount(existing.id);
    const force = req.query.force === 'true';

    if (regCount > 0 && !force) {
      res.status(409).json({
        success: false,
        message: `This event already has ${regCount} registration(s). Close/Archive it instead, or confirm permanent deletion.`,
      });
      return;
    }

    if (regCount > 0 && force) {
      await prisma.$executeRawUnsafe(`DELETE FROM "TalentTestRegistration" WHERE "eventId" = $1;`, existing.id);
    }

    await prisma.$executeRawUnsafe(`DELETE FROM "TalentTestEvent" WHERE "id" = $1;`, existing.id);
    res.json({ success: true, message: 'Event deleted successfully' });
  } catch (err: any) {
    console.error('deleteAdminEvent error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete event' });
  }
};

// 4F. ADMIN: Get Registrations + Event Config + School Branding (Scoped by eventId / slug)
export const getAdminRegistrations = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const eventParam =
      (req.params.eventId as string) ||
      (req.query.eventId as string) ||
      (req.query.slug as string) ||
      '1';

    const rawEvent = await findEventBySlugOrId(eventParam);
    const resolvedEventId = rawEvent?.id || '1';

    const reqUser = (req as any).user;
    const isTeacherUser = String(reqUser?.role || '').toUpperCase() === 'TEACHER';
    const teacherUserId = String(reqUser?.id || '').trim();
    const teacherName = String(reqUser?.name || '').trim();
    const rawLimit = Number(req.query.limit || 0);
    const limitClause = rawLimit > 0 && Number.isFinite(rawLimit) ? ` LIMIT ${Math.min(500, Math.floor(rawLimit))}` : '';

    const [regRows, summaryRows, school, referenceTeachers] = await Promise.all([
      (isTeacherUser
        ? prisma.$queryRawUnsafe(
            `SELECT * FROM "TalentTestRegistration"
             WHERE "eventId" = $1
               AND (
                 ("createdByUserId" IS NOT NULL AND "createdByUserId" = $2)
                 OR ($3 <> '' AND LOWER(TRIM("referenceTeacher")) = LOWER(TRIM($3)))
               )
             ORDER BY "createdAt" DESC${limitClause};`,
            resolvedEventId,
            teacherUserId,
            teacherName
          )
        : prisma.$queryRawUnsafe(
            `SELECT * FROM "TalentTestRegistration" WHERE "eventId" = $1 ORDER BY "createdAt" DESC${limitClause};`,
            resolvedEventId
          )) as Promise<any[]>,
      prisma.$queryRawUnsafe(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE "paymentStatus" = 'VERIFIED')::int AS verified,
           COUNT(*) FILTER (WHERE "paymentStatus" = 'PENDING_VERIFICATION')::int AS pending,
           COUNT(*) FILTER (WHERE "paymentStatus" = 'REJECTED')::int AS rejected,
           COALESCE(SUM(CASE WHEN "paymentStatus" = 'VERIFIED' THEN "feeAmount" ELSE 0 END), 0)::int AS "totalFeesCollected"
         FROM "TalentTestRegistration"
         WHERE "eventId" = $1;`,
        resolvedEventId
      ).catch(() => []) as Promise<any[]>,
      getSchoolBrandingAndUpi(),
      getActiveReferenceTeachers(),
    ]);

    const registrations = (regRows || []).map(hydrateRegistration).map(slimRegistrationImages);
    const dbSummary = summaryRows?.[0] || null;
    const effectiveCount = dbSummary && !isTeacherUser ? Number(dbSummary.total || 0) : registrations.length;
    const hydratedEvent = hydrateEvent({ ...rawEvent, registrationCount: effectiveCount }, school);

    res.json({
      success: true,
      data: {
        registrations,
        summary: dbSummary
          ? {
              total: Number(dbSummary.total || 0),
              verified: Number(dbSummary.verified || 0),
              pending: Number(dbSummary.pending || 0),
              rejected: Number(dbSummary.rejected || 0),
              totalFeesCollected: Number(dbSummary.totalFeesCollected || 0),
            }
          : null,
        config: hydratedEvent,
        event: hydratedEvent,
        school,
        referenceTeachers,
        viewerScope: isTeacherUser ? 'TEACHER_OWN' : 'ADMIN_ALL',
      },
    });
  } catch (err: any) {
    console.error('getAdminRegistrations error:', err);
    res.status(500).json({ success: false, message: 'Failed to load registrations' });
  }
};

// Public, cacheable image streamer used by the admin list (see slimRegistrationImages).
// Streams the stored photo / payment proof on demand and, when possible, downscales
// it with sharp so a 44px avatar or 16px proof thumbnail never downloads a full-size
// image. The image bytes on disk / in the DB are never modified.
function mimeFromExtension(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  return 'image/jpeg';
}

export const getRegistrationImage = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) {
      res.status(400).json({ success: false, message: 'Registration id is required' });
      return;
    }

    const kind = String(req.query.kind || 'photo').toLowerCase() === 'proof' ? 'proof' : 'photo';
    const rawWidth = Number(req.query.w || 0);
    const targetWidth = Number.isFinite(rawWidth) && rawWidth > 0 ? Math.min(1024, Math.floor(rawWidth)) : 0;

    const rows: any[] = await prisma
      .$queryRawUnsafe<any[]>(
        `SELECT "photoUrl", "paymentScreenshotUrl" FROM "TalentTestRegistration" WHERE "id" = $1 LIMIT 1;`,
        id
      )
      .catch(() => []);
    const row = rows?.[0];
    const rawValue = kind === 'proof' ? row?.paymentScreenshotUrl : row?.photoUrl;
    const value = typeof rawValue === 'string' ? rawValue.trim() : '';
    if (!value) {
      res.status(404).json({ success: false, message: 'Image not found' });
      return;
    }

    let buffer: Buffer | null = null;
    let mime = 'image/jpeg';

    const inlineMatch = value.match(/^data:([^;,]+);base64,([\s\S]*)$/i);
    if (inlineMatch) {
      mime = inlineMatch[1] || 'image/jpeg';
      try {
        buffer = Buffer.from(inlineMatch[2].replace(/\s+/g, ''), 'base64');
      } catch {
        buffer = null;
      }
      if (!buffer) {
        res.status(400).json({ success: false, message: 'Invalid image data' });
        return;
      }
    } else {
      const localPath = extractLocalUploadPath(value);
      if (localPath) {
        const uploadsRoot = path.join(__dirname, '../../uploads');
        const rootWithSep = uploadsRoot.endsWith(path.sep) ? uploadsRoot : uploadsRoot + path.sep;
        const absPath = path.resolve(uploadsRoot, localPath.replace(/^\/uploads\//, ''));
        if (absPath.startsWith(rootWithSep) && fs.existsSync(absPath)) {
          if (targetWidth > 0) {
            mime = mimeFromExtension(absPath);
            try {
              buffer = fs.readFileSync(absPath);
            } catch {
              buffer = null;
            }
          } else {
            // Full-size request (e.g. the proof lightbox): let the browser cache
            // and fetch the original file directly.
            res.setHeader('Cache-Control', 'public, max-age=604800');
            res.redirect(302, localPath);
            return;
          }
        }
      }

      if (!buffer) {
        // Fall back to the stored URL/path as-is.
        const location = /^https?:\/\//i.test(value) ? value : value.startsWith('/') ? value : `/${value}`;
        res.setHeader('Cache-Control', 'public, max-age=604800');
        res.redirect(302, location);
        return;
      }
    }

    let outBuffer: Buffer = buffer;
    let outMime = mime;
    if (targetWidth > 0) {
      try {
        // Lazy require so a missing/unsupported sharp build never breaks the endpoint.
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const sharpLib = require('sharp');
        outBuffer = await sharpLib(buffer)
          .resize({ width: targetWidth, withoutEnlargement: true })
          .jpeg({ quality: 78 })
          .toBuffer();
        outMime = 'image/jpeg';
      } catch {
        // sharp unavailable / unsupported format → serve the original bytes.
      }
    }

    res.setHeader('Content-Type', outMime);
    res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
    res.setHeader('Content-Length', String(outBuffer.length));
    res.end(outBuffer);
  } catch (err: any) {
    console.error('getRegistrationImage error:', err);
    res.status(500).json({ success: false, message: 'Failed to load image' });
  }
};

// 5. ADMIN: Add Walk-in / Counter Registration (Scoped by eventId)
export const createAdminRegistration = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const targetEventParam =
      (req.params.eventId as string) ||
      (req.body.eventId as string) ||
      (req.query.eventId as string) ||
      '1';

    const rawEvent = await findEventBySlugOrId(targetEventParam);
    if (!rawEvent) {
      res.status(404).json({ success: false, message: 'Target event not found' });
      return;
    }

    const school = await getSchoolBrandingAndUpi();
    const config = hydrateEvent(rawEvent, school)!;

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
      referenceTeacher,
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
      customFields,
    } = req.body;

    const cleanName = String(studentName || '').trim();
    const cleanFather = String(fatherName || '').trim();
    const cleanPhone = String(phone || '').trim();
    const cleanVillage = String(village || '').trim();
    const reqUser = (req as any).user;
    const isTeacherUser = String(reqUser?.role || '').toUpperCase() === 'TEACHER';
    const cleanRefTeacher =
      String(referenceTeacher || '').trim() ||
      (isTeacherUser ? String(reqUser?.name || '').trim() : '');
    const sourceLabel = isTeacherUser ? 'TEACHER_APP' : 'ADMIN_DESK';
    const cleanSchool =
      String(schoolName || '').trim() ||
      config.formConfig?.defaultSchoolName ||
      school.schoolName;
    const cleanClass = String(classStudying || '').trim();

    if (!cleanName || !cleanFather || !cleanPhone || !cleanSchool || !cleanClass) {
      res.status(400).json({
        success: false,
        message: 'Student Name, Father Name, Mobile Number, School Name, and Class are required.',
      });
      return;
    }

    if (config.formConfig?.showVillage !== false && !cleanVillage) {
      res.status(400).json({
        success: false,
        message: 'Village / Town is required.',
      });
      return;
    }

    // Enforce 1 registration per Mobile Number and no Duplicate Names inside event
    const existingByPhone: any[] = await prisma.$queryRawUnsafe(
      `SELECT "registrationNo" FROM "TalentTestRegistration"
       WHERE "eventId" = $1 AND "phone" = $2
       LIMIT 1;`,
      config.id,
      cleanPhone.replace(/\s+/g, '')
    );
    if (existingByPhone && existingByPhone.length > 0) {
      res.status(409).json({
        success: false,
        message: `Mobile number (${cleanPhone}) is already registered! Hall Ticket No: ${existingByPhone[0].registrationNo}.`,
      });
      return;
    }

    const existingByName: any[] = await prisma.$queryRawUnsafe(
      `SELECT "registrationNo" FROM "TalentTestRegistration"
       WHERE "eventId" = $1 AND LOWER(TRIM("studentName")) = LOWER(TRIM($2))
       LIMIT 1;`,
      config.id,
      cleanName
    );
    if (existingByName && existingByName.length > 0) {
      res.status(409).json({
        success: false,
        message: `A student named "${cleanName.toUpperCase()}" is already registered! Hall Ticket No: ${existingByName[0].registrationNo}.`,
      });
      return;
    }

    const uniqueNo = await generateUniqueRegistrationNumber(
      config.id,
      config.hallTicketPrefix || 'EVT-2026-',
      cleanClass
    );
    const resolvedFee = config.isFreeEvent
      ? 0
      : feeAmount !== undefined
        ? Number(feeAmount)
        : Number(config.registrationFee ?? 50);
    const newId = randomUUID();
    const customFieldsStr =
      customFields && typeof customFields === 'object' && Object.keys(customFields).length > 0
        ? JSON.stringify(customFields)
        : null;

    const createdByUserId = reqUser?.id ? String(reqUser.id).trim() : null;

    await prisma.$executeRawUnsafe(
      `INSERT INTO "TalentTestRegistration" (
        "id", "eventId", "registrationNo", "hallTicketNo",
        "studentName", "fatherName", "motherName", "phone", "alternatePhone",
        "schoolName", "classStudying", "medium", "village", "referenceTeacher", "dob", "gender",
        "photoUrl", "customFieldsJson", "feeAmount", "paymentMethod",
        "utrNumber", "paymentScreenshotUrl", "paymentStatus", "status",
        "seatOrRoom", "remarks", "registeredSource", "createdByUserId", "createdAt", "updatedAt"
      ) VALUES (
        $1, $2, $3, $4,
        $5, $6, $7, $8, $9,
        $10, $11, $12, $13, $14, $15, $16,
        $17, $18, $19, $20,
        $21, $22, $23, 'APPROVED',
        $24, $25, $26, $27, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      );`,
      newId,
      config.id,
      uniqueNo,
      uniqueNo,
      cleanName.toUpperCase(),
      cleanFather.toUpperCase(),
      motherName ? String(motherName).trim().toUpperCase() : null,
      cleanPhone,
      alternatePhone ? String(alternatePhone).trim() : null,
      cleanSchool.toUpperCase(),
      cleanClass,
      String(medium || 'English').trim(),
      cleanVillage ? cleanVillage.toUpperCase() : null,
      cleanRefTeacher ? cleanRefTeacher.toUpperCase() : null,
      dob ? String(dob).trim() : null,
      gender ? String(gender).trim().toUpperCase() : 'MALE',
      photoUrl ? String(photoUrl).trim() : null,
      customFieldsStr,
      isNaN(resolvedFee) ? 0 : resolvedFee,
      resolvedFee <= 0 ? 'FREE' : String(paymentMethod || 'CASH').toUpperCase(),
      utrNumber ? String(utrNumber).trim().toUpperCase() : null,
      paymentScreenshotUrl ? String(paymentScreenshotUrl).trim() : null,
      resolvedFee <= 0 ? 'VERIFIED' : String(paymentStatus || 'VERIFIED').toUpperCase(),
      seatOrRoom ? String(seatOrRoom).trim() : null,
      remarks ? String(remarks).trim() : null,
      sourceLabel,
      createdByUserId
    );

    const createdRows: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "TalentTestRegistration" WHERE "id" = $1 LIMIT 1;`,
      newId
    );
    const created = hydrateRegistration(createdRows[0]);

    res.status(201).json({
      success: true,
      message: `Student registered! ${config.passTitle || 'Hall Ticket'} No: ${created.hallTicketNo}`,
      data: created,
    });
  } catch (err: any) {
    console.error('createAdminRegistration error:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to add student registration' });
  }
};

// 5B. ADMIN / TEACHER: List Internal School Students with Event Enrollment Status
export const getEligibleSchoolStudents = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const targetEventParam =
      (req.params.eventId as string) ||
      (req.query.eventId as string) ||
      (req.query.slug as string) ||
      '1';

    const rawEvent = await findEventBySlugOrId(targetEventParam);
    const resolvedEventId = rawEvent?.id || '1';
    const school = await getSchoolBrandingAndUpi();
    const config = hydrateEvent(rawEvent, school);
    const eventClassOpts = config?.classOptions || DEFAULT_CLASS_OPTIONS;

    // ── Server-driven pagination / search / filter params ────────────────────
    const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10) || 1);
    const limit = Math.min(200, Math.max(10, parseInt(String(req.query.limit ?? '60'), 10) || 60));
    const q = String(req.query.q ?? '').trim();
    const classFilter = String(req.query.class ?? 'ALL').trim();
    const eligibleOnly = String(req.query.eligibleOnly ?? 'true') !== 'false';

    // Eligible class numbers derived from event class options (e.g. Class 3..10)
    const eligibleNums = new Set<string>();
    (eventClassOpts || []).forEach((opt) => {
      const m = String(opt).match(/(\d+)/);
      if (m) eligibleNums.add(m[1]);
    });

    // Lightweight class index (tiny table) → id-based filtering without touching students
    const allClasses = await prisma.class.findMany({
      select: { id: true, name: true, section: true },
    });
    const classDisplayById = new Map<string, string>();
    const classIdsByDisplay = new Map<string, string[]>();
    const eligibleClassIds: string[] = [];
    for (const c of allClasses) {
      const display = c.name ? `${c.name}${c.section ? ` - ${c.section}` : ''}` : 'Unassigned';
      classDisplayById.set(c.id, display);
      const arr = classIdsByDisplay.get(display) || [];
      arr.push(c.id);
      classIdsByDisplay.set(display, arr);
      const num = String(c.name || '').match(/(\d+)/)?.[1];
      if (num && eligibleNums.has(num)) eligibleClassIds.push(c.id);
    }

    // Compose prisma where clause from the active filters
    const where: any = { user: { isActive: true } };
    let classIdFilter: string[] | null | undefined;
    if (eligibleOnly && eligibleClassIds.length > 0) classIdFilter = [...eligibleClassIds];
    if (classFilter !== 'ALL') {
      if (classFilter === 'Unassigned') {
        classIdFilter = null;
      } else {
        const ids = classIdsByDisplay.get(classFilter) || [];
        classIdFilter = classIdFilter ? classIdFilter.filter((id) => ids.includes(id)) : [...ids];
      }
    }
    if (classIdFilter === null) where.classId = null;
    else if (classIdFilter !== undefined) where.classId = { in: classIdFilter };
    if (q) {
      const like = { contains: q, mode: 'insensitive' as const };
      where.OR = [
        { user: { name: like } },
        { rollNo: like },
        { fatherName: like },
        { fatherPhone: like },
        { motherPhone: like },
        { guardianPhone: like },
        { user: { phone: like } },
      ];
    }

    const [students, existingRegs, referenceTeachers, groupedByClass] = await Promise.all([
      prisma.student.findMany({
        where,
        select: {
          id: true,
          rollNo: true,
          fatherName: true,
          motherName: true,
          fatherPhone: true,
          motherPhone: true,
          guardianPhone: true,
          dob: true,
          gender: true,
          address: true,
          user: { select: { name: true, phone: true, photoUrl: true } },
          class: { select: { name: true, section: true } },
        },
        orderBy: [{ rollNo: 'asc' }],
      }),
      prisma.$queryRawUnsafe(
        `SELECT "studentId", "studentName", "phone", "classStudying", "hallTicketNo", "paymentStatus"
         FROM "TalentTestRegistration"
         WHERE "eventId" = $1;`,
        resolvedEventId
      ) as Promise<any[]>,
      getActiveReferenceTeachers(),
      db.student.groupBy({
        by: ['classId'],
        where: (() => {
          const gw: any = { user: { isActive: true } };
          if (eligibleOnly && eligibleClassIds.length > 0) gw.classId = { in: eligibleClassIds };
          return gw;
        })(),
        _count: { _all: true },
      }) as Promise<any[]>,
    ]);

    const regByStudentId = new Map<string, any>();
    const regByNamePhone = new Map<string, any>();
    const regByNameClass = new Map<string, any>();
    for (const r of existingRegs || []) {
      if (r.studentId) regByStudentId.set(String(r.studentId), r);
      const nKey = normalizeLowerTrim(r.studentName);
      const pKey = normalizeDigitsPhone(r.phone);
      const cKey = normalizeLowerTrim(r.classStudying);
      if (nKey && pKey) regByNamePhone.set(`${nKey}__${pKey}`, r);
      if (nKey && cKey) regByNameClass.set(`${nKey}__${cKey}`, r);
    }

    const mappedStudents = (students || [])
      .map((s: any) => {
        const studentName = String(s.user?.name || '').trim();
        const phone = String(
          s.fatherPhone || s.motherPhone || s.guardianPhone || s.user?.phone || ''
        ).trim();
        const rawClassName = String(s.class?.name || '').trim();
        const section = String(s.class?.section || '').trim();
        const classDisplay = rawClassName
          ? `${rawClassName}${section ? ` - ${section}` : ''}`
          : 'Unassigned';
        const eventClassLabel = normalizeClassLabelForEvent(rawClassName, eventClassOpts);

        const nKey = normalizeLowerTrim(studentName);
        const pKey = normalizeDigitsPhone(phone);
        const cKey = normalizeLowerTrim(eventClassLabel);
        const existingMatch =
          regByStudentId.get(s.id) ||
          (nKey && pKey ? regByNamePhone.get(`${nKey}__${pKey}`) : undefined) ||
          (nKey && cKey ? regByNameClass.get(`${nKey}__${cKey}`) : undefined);

        return {
          id: s.id,
          rollNo: s.rollNo || '',
          name: studentName,
          fatherName: String(s.fatherName || '').trim(),
          motherName: String(s.motherName || '').trim(),
          phone,
          rawClassName,
          section,
          classDisplay,
          eventClassLabel,
          dob: s.dob ? new Date(s.dob).toISOString().slice(0, 10) : '',
          gender: s.gender || 'MALE',
          address: String(s.address || '').trim(),
          photoUrl: s.user?.photoUrl || null,
          classTeacherName: String(s.class?.classTeacher?.user?.name || '').trim(),
          alreadyRegistered: Boolean(existingMatch),
          existingHallTicketNo: existingMatch?.hallTicketNo || null,
          existingPaymentStatus: existingMatch?.paymentStatus || null,
        };
      });

    // Numeric class → section → name ordering (Class 3 before Class 10)
    mappedStudents.sort((a, b) => {
      const numA = parseInt(a.rawClassName.match(/(\d+)/)?.[1] || '999', 10);
      const numB = parseInt(b.rawClassName.match(/(\d+)/)?.[1] || '999', 10);
      if (numA !== numB) return numA - numB;
      if (a.classDisplay !== b.classDisplay) return a.classDisplay.localeCompare(b.classDisplay);
      return a.name.localeCompare(b.name);
    });

    const total = mappedStudents.length;
    const enrolledTotal = mappedStudents.filter((s) => s.alreadyRegistered).length;
    const availableTotal = total - enrolledTotal;

    const skip = (page - 1) * limit;
    const pageStudents = mappedStudents.slice(skip, skip + limit);
    const hasMore = skip + limit < total;

    const classSummary = (groupedByClass || [])
      .map((g: any) => ({
        label: g.classId ? classDisplayById.get(String(g.classId)) || 'Unassigned' : 'Unassigned',
        total: Number(g._count?._all ?? 0),
      }))
      .filter((c) => c.total > 0)
      .sort((a, b) => {
        const numA = parseInt(a.label.match(/(\d+)/)?.[1] || '999', 10);
        const numB = parseInt(b.label.match(/(\d+)/)?.[1] || '999', 10);
        if (numA !== numB) return numA - numB;
        return a.label.localeCompare(b.label);
      });

    res.json({
      success: true,
      data: {
        eventId: resolvedEventId,
        students: pageStudents,
        total,
        enrolledTotal,
        availableTotal,
        page,
        limit,
        hasMore,
        classSummary,
        referenceTeachers,
      },
    });
  } catch (err: any) {
    console.error('getEligibleSchoolStudents error:', err);
    res.status(500).json({ success: false, message: 'Failed to load school students' });
  }
};

// 5C. ADMIN / TEACHER: Bulk 1-Click Enroll Internal School Students (Sibling Phone Safe!)
export const enrollSchoolStudents = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const targetEventParam =
      (req.params.eventId as string) ||
      (req.body.eventId as string) ||
      (req.query.eventId as string) ||
      '1';

    const rawEvent = await findEventBySlugOrId(targetEventParam);
    if (!rawEvent) {
      res.status(404).json({ success: false, message: 'Target event not found' });
      return;
    }

    const school = await getSchoolBrandingAndUpi();
    const config = hydrateEvent(rawEvent, school)!;
    const {
      studentIds,
      paymentMode = 'CASH',
      referenceTeacher,
      medium = 'English',
      remarks,
    } = req.body as {
      studentIds: string[];
      paymentMode?: 'CASH' | 'UPI' | 'FREE' | 'PENDING';
      referenceTeacher?: string;
      medium?: string;
      remarks?: string;
    };

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      res.status(400).json({ success: false, message: 'Please select at least one student to enroll.' });
      return;
    }

    const uniqueRequestedIds = Array.from(new Set(studentIds.map((id) => String(id).trim()).filter(Boolean)));
    const students = await prisma.student.findMany({
      where: { id: { in: uniqueRequestedIds } },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
            photoUrl: true,
          },
        },
        class: {
          include: {
            classTeacher: {
              include: {
                user: { select: { name: true } },
              },
            },
          },
        },
      },
      orderBy: [{ rollNo: 'asc' }],
    });

    if (students.length === 0) {
      res.status(404).json({ success: false, message: 'No matching active students found.' });
      return;
    }

    const existingRegs: any[] = await prisma.$queryRawUnsafe(
      `SELECT "studentId", "studentName", "phone", "classStudying" FROM "TalentTestRegistration" WHERE "eventId" = $1;`,
      config.id
    );
    const existingStudentIds = new Set<string>(
      existingRegs.map((r) => String(r.studentId || '')).filter(Boolean)
    );
    const existingNamePhoneSet = new Set<string>(
      existingRegs
        .map((r) => {
          const n = normalizeLowerTrim(r.studentName);
          const p = normalizeDigitsPhone(r.phone);
          return n && p ? `${n}__${p}` : '';
        })
        .filter(Boolean)
    );
    const existingNameClassSet = new Set<string>(
      existingRegs
        .map((r) => {
          const n = normalizeLowerTrim(r.studentName);
          const c = normalizeLowerTrim(r.classStudying);
          return n && c ? `${n}__${c}` : '';
        })
        .filter(Boolean)
    );

    const reqUser = (req as any).user;
    const isTeacherUser = String(reqUser?.role || '').toUpperCase() === 'TEACHER';
    const createdByUserId = reqUser?.id ? String(reqUser.id).trim() : null;
    const schoolDisplayName = (
      config.formConfig?.defaultSchoolName ||
      school.schoolName ||
      SCHOOL_NAME
    ).toUpperCase();

    const normalizedPayMode = String(paymentMode || 'CASH').toUpperCase();
    const isFreeSelected = config.isFreeEvent || normalizedPayMode === 'FREE';
    const isPendingSelected = !isFreeSelected && normalizedPayMode === 'PENDING';
    const resolvedFee = isFreeSelected ? 0 : Number(config.registrationFee ?? 50);
    const resolvedMethod = isFreeSelected ? 'FREE' : normalizedPayMode === 'UPI' ? 'UPI' : 'CASH';
    const resolvedPaymentStatus = isFreeSelected
      ? 'VERIFIED'
      : isPendingSelected
        ? 'PENDING_VERIFICATION'
        : 'VERIFIED';
    const resolvedStatus = resolvedPaymentStatus === 'VERIFIED' ? 'APPROVED' : 'REGISTERED';

    const createdRegistrations: any[] = [];
    let skippedCount = 0;

    for (const s of students as any[]) {
      const cleanName = String(s.user?.name || '').trim();
      if (!cleanName) {
        skippedCount++;
        continue;
      }

      const classLabel = normalizeClassLabelForEvent(
        s.class?.name || '',
        config.classOptions || DEFAULT_CLASS_OPTIONS
      );
      const rawPhone = String(
        s.fatherPhone || s.motherPhone || s.guardianPhone || s.user?.phone || ''
      ).trim();
      const namePhoneKey = `${normalizeLowerTrim(cleanName)}__${normalizeDigitsPhone(rawPhone)}`;
      const nameClassKey = `${normalizeLowerTrim(cleanName)}__${normalizeLowerTrim(classLabel)}`;

      // Sibling-safe duplicate check: skips only if same studentId, or same name+phone, or same name+class exists
      if (
        existingStudentIds.has(s.id) ||
        (normalizeDigitsPhone(rawPhone) && existingNamePhoneSet.has(namePhoneKey)) ||
        existingNameClassSet.has(nameClassKey)
      ) {
        skippedCount++;
        continue;
      }

      const uniqueNo = await generateUniqueRegistrationNumber(
        config.id,
        config.hallTicketPrefix || 'SRMT-',
        classLabel
      );

      const cleanFather = String(s.fatherName || 'PARENT / GUARDIAN').trim().toUpperCase();
      const cleanMother = s.motherName ? String(s.motherName).trim().toUpperCase() : null;
      const cleanPhone = rawPhone || '0000000000';
      const cleanVillage = String(s.address || 'SCHOOL CAMPUS').trim().toUpperCase();
      const resolvedRefTeacher = String(
        referenceTeacher ||
          s.class?.classTeacher?.user?.name ||
          (isTeacherUser ? reqUser?.name : '') ||
          ''
      )
        .trim()
        .toUpperCase();
      const dobStr = s.dob ? new Date(s.dob).toISOString().slice(0, 10) : null;
      const genderStr = s.gender ? String(s.gender).trim().toUpperCase() : 'MALE';
      const photoUrlStr = s.user?.photoUrl ? String(s.user.photoUrl).trim() : null;
      const newId = randomUUID();

      await prisma.$executeRawUnsafe(
        `INSERT INTO "TalentTestRegistration" (
          "id", "eventId", "studentId", "registrationNo", "hallTicketNo",
          "studentName", "fatherName", "motherName", "phone", "alternatePhone",
          "schoolName", "classStudying", "medium", "village", "referenceTeacher", "dob", "gender",
          "photoUrl", "feeAmount", "paymentMethod",
          "paymentStatus", "status",
          "remarks", "registeredSource", "createdByUserId", "createdAt", "updatedAt"
        ) VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8, $9, $10,
          $11, $12, $13, $14, $15, $16, $17,
          $18, $19, $20,
          $21, $22,
          $23, 'INTERNAL_SCHOOL', $24, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        );`,
        newId,
        config.id,
        s.id,
        uniqueNo,
        uniqueNo,
        cleanName.toUpperCase(),
        cleanFather,
        cleanMother,
        cleanPhone,
        s.motherPhone ? String(s.motherPhone).trim() : null,
        schoolDisplayName,
        classLabel,
        String(medium || 'English').trim(),
        cleanVillage,
        resolvedRefTeacher || null,
        dobStr,
        genderStr,
        photoUrlStr,
        isNaN(resolvedFee) ? 0 : resolvedFee,
        resolvedMethod,
        resolvedPaymentStatus,
        resolvedStatus,
        remarks ? String(remarks).trim() : `Enrolled from School Roster (Roll: ${s.rollNo || '-'})`,
        createdByUserId
      );

      existingStudentIds.add(s.id);
      if (normalizeDigitsPhone(rawPhone)) existingNamePhoneSet.add(namePhoneKey);
      existingNameClassSet.add(nameClassKey);

      const insertedRows: any[] = await prisma.$queryRawUnsafe(
        `SELECT * FROM "TalentTestRegistration" WHERE "id" = $1 LIMIT 1;`,
        newId
      );
      if (insertedRows[0]) createdRegistrations.push(hydrateRegistration(insertedRows[0]));
    }

    res.status(201).json({
      success: true,
      message: `${createdRegistrations.length} school student(s) enrolled!${
        skippedCount > 0 ? ` (${skippedCount} already registered skipped)` : ''
      }`,
      data: {
        enrolledCount: createdRegistrations.length,
        skippedCount,
        registrations: createdRegistrations,
      },
    });
  } catch (err: any) {
    console.error('enrollSchoolStudents error:', err);
    res.status(500).json({
      success: false,
      message: err?.message || 'Failed to enroll selected school students',
    });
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

    const uppercaseFields = new Set([
      'studentName',
      'fatherName',
      'motherName',
      'schoolName',
      'village',
      'utrNumber',
    ]);

    for (const key of stringFields) {
      if (req.body[key] !== undefined) {
        if (req.body[key] === null) {
          payload[key] = null;
        } else {
          const trimmed = String(req.body[key]).trim();
          payload[key] = uppercaseFields.has(key) ? trimmed.toUpperCase() : trimmed;
        }
      }
    }

    if (req.body.marksObtained !== undefined) {
      payload.marksObtained =
        req.body.marksObtained === null || req.body.marksObtained === ''
          ? null
          : Number(req.body.marksObtained);
    }
    if (req.body.maxMarks !== undefined) {
      payload.maxMarks = Number(req.body.maxMarks) || 100;
    }
    if (req.body.rank !== undefined) {
      payload.rank =
        req.body.rank === null || req.body.rank === '' ? null : parseInt(String(req.body.rank), 10);
    }

    if (Object.keys(payload).length > 0) {
      await db.talentTestRegistration.update({
        where: { id },
        data: payload,
      });
    }

    if (req.body.referenceTeacher !== undefined) {
      const refTeacherStr = req.body.referenceTeacher
        ? String(req.body.referenceTeacher).trim().toUpperCase()
        : null;
      await prisma.$executeRawUnsafe(
        `UPDATE "TalentTestRegistration" SET "referenceTeacher" = $1, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = $2;`,
        refTeacherStr,
        id
      );
    }

    if (req.body.customFields !== undefined) {
      const cfStr =
        req.body.customFields && typeof req.body.customFields === 'object'
          ? JSON.stringify(req.body.customFields)
          : null;
      await prisma.$executeRawUnsafe(
        `UPDATE "TalentTestRegistration" SET "customFieldsJson" = $1, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = $2;`,
        cfStr,
        id
      );
    }

    const updatedRows: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "TalentTestRegistration" WHERE "id" = $1 LIMIT 1;`,
      id
    );

    res.json({
      success: true,
      data: hydrateRegistration(updatedRows[0]),
      message: 'Registration updated',
    });
  } catch (err: any) {
    console.error('updateAdminRegistration error:', err);
    res.status(500).json({ success: false, message: 'Failed to update registration' });
  }
};

// 6b. ADMIN: Verify or Reject Registration Payment (Backwards-compatible PATCH /verify alias)
export const verifyAdminRegistration = async (req: AuthRequest, res: Response): Promise<void> => {
  const rawStatus = String(req.body.paymentStatus || req.body.status || 'VERIFIED')
    .trim()
    .toUpperCase();
  const normalizedPayStatus = rawStatus === 'REJECTED' ? 'REJECTED' : 'VERIFIED';
  req.body = {
    ...req.body,
    paymentStatus: normalizedPayStatus,
    status: normalizedPayStatus === 'VERIFIED' ? 'APPROVED' : 'REGISTERED',
  };
  return updateAdminRegistration(req, res);
};

// 7. ADMIN: Bulk Save Marks & Auto-Compute Class-Wise Ranks (Strictly Scoped Per Event!)
export const saveBulkMarksAndRanks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const { entries, maxMarks } = req.body as {
      entries: Array<{
        id: string;
        mathsMarks?: number | string | null;
        scienceMarks?: number | string | null;
        marksObtained?: number | string | null;
      }>;
      maxMarks?: number;
      eventId?: string;
    };

    if (!Array.isArray(entries)) {
      res.status(400).json({ success: false, message: 'Invalid marks entries payload' });
      return;
    }

    const resolvedMax = Number(maxMarks) || 100;
    let targetEventId =
      String((req.params.eventId as string) || req.body.eventId || req.query.eventId || '').trim();

    if (!targetEventId && entries.length > 0) {
      const firstRow: any[] = await prisma.$queryRawUnsafe(
        `SELECT "eventId" FROM "TalentTestRegistration" WHERE "id" = $1 LIMIT 1;`,
        entries[0].id
      );
      targetEventId = firstRow?.[0]?.eventId || '1';
    }
    if (!targetEventId) targetEventId = '1';

    for (const item of entries) {
      const toNumOrNull = (value: unknown): number | null => {
        if (value === null || value === undefined || value === '') return null;
        const parsed = Number(value);
        return Number.isNaN(parsed) ? null : parsed;
      };

      const maths = toNumOrNull(item.mathsMarks);
      const science = toNumOrNull(item.scienceMarks);
      // Total is always Maths + Science whenever either subject is supplied;
      // a plain total-only payload stays supported for backward compatibility.
      const total =
        maths === null && science === null
          ? toNumOrNull(item.marksObtained)
          : Number(maths || 0) + Number(science || 0);

      await db.talentTestRegistration.update({
        where: { id: item.id },
        data: {
          mathsMarks: maths,
          scienceMarks: science,
          marksObtained: total,
          maxMarks: resolvedMax,
          status: total !== null ? 'ATTENDED' : undefined,
        },
      });
    }

    // Recompute class-wise ranks ONLY within this targetEventId
    const allWithMarks: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "TalentTestRegistration"
       WHERE "eventId" = $1 AND "marksObtained" IS NOT NULL
       ORDER BY "classStudying" ASC, "marksObtained" DESC, "createdAt" ASC;`,
      targetEventId
    );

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

    const refreshedRows: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "TalentTestRegistration" WHERE "eventId" = $1 ORDER BY "createdAt" DESC;`,
      targetEventId
    );

    res.json({
      success: true,
      message: 'Marks saved and class-wise ranks calculated!',
      data: refreshedRows.map(hydrateRegistration),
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

// 9. ADMIN (Legacy Compatible): Update Event Settings (updates eventId or defaults to '1')
export const updateTalentTestConfig = async (req: AuthRequest, res: Response): Promise<void> => {
  const eventId = String(req.body.eventId || req.query.eventId || '1').trim();
  (req.params as any).eventId = eventId;
  return updateAdminEvent(req, res);
};

// 10. ADMIN: Publish Public Registration Link directly to School Website CMS Navigation & Ticker
export const publishLinkToWebsite = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureTalentTestTables();
    const targetEventId = String(req.params.eventId || req.body.eventId || '1').trim();
    const rawEvent = await findEventBySlugOrId(targetEventId);
    const school = await getSchoolBrandingAndUpi();
    const event = hydrateEvent(rawEvent, school);

    const fallbackRoute = event ? `/#${event.publicRoute}` : '/#/srinivasa-ramanujan-talent-test';
    const publicUrl = String(req.body.publicUrl || fallbackRoute).trim();
    const title = event?.title || 'Srinivasa Ramanujan Talent Test';
    const navLabel = String(req.body.label || (event?.id === '1' ? 'Ramanujan Talent Test' : title)).trim();
    const slugMatch = event?.slug || 'talent-test';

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
      `SELECT "id" FROM "WebsiteNavLink" WHERE "url" LIKE $1 LIMIT 1;`,
      `%${slugMatch}%`
    );

    if (existingNav.length > 0) {
      await prisma.$executeRawUnsafe(
        `UPDATE "WebsiteNavLink" SET "label" = $1, "url" = $2, "badgeText" = 'LIVE', "isActive" = true WHERE "id" = $3;`,
        navLabel,
        publicUrl,
        existingNav[0].id
      );
    } else {
      await prisma.$executeRawUnsafe(
        `INSERT INTO "WebsiteNavLink" ("id", "label", "url", "group", "badgeText", "openInNewTab", "order", "isActive")
         VALUES ($1, $2, $3, 'HEADER', 'OPEN', true, 1, true);`,
        randomUUID(),
        navLabel,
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
        `SELECT "id" FROM "WebsiteDownload" WHERE "fileUrl" LIKE $1 LIMIT 1;`,
        `%${slugMatch}%`
      );
      const tickerTitle = `${title} (${event?.examDate || 'Register Now'}) — Apply Online`;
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
      message: `Public link for "${title}" published to School Website Header Menu & Announcement Ticker!`,
    });
  } catch (err: any) {
    console.error('publishLinkToWebsite error:', err);
    res.status(500).json({ success: false, message: 'Failed to publish link to Website CMS' });
  }
};
