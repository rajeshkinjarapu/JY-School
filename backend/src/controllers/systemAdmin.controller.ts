import { Response, NextFunction } from 'express';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { spawn } from 'child_process';
import { pipeline } from 'stream/promises';
import * as XLSX from 'xlsx';
import { AuthRequest } from '../middlewares/auth';
import {
  prisma,
  masterPrisma,
  prismaLocal,
  tenantStorage,
  getMasterDatabaseName,
  buildTenantDatabaseUrl,
  isValidTenantDbName,
  getCurrentDbKey,
} from '../utils/prisma';
import { cache } from '../utils/cache';
import { successResponse } from '../utils/response';
import {
  ensureSystemSettingsTables,
  logSystemOp,
} from '../utils/ensureSystemSettingsTables';
import {
  encryptSecrets,
  decryptSecrets,
  maskSecret,
  isMaskedPlaceholder,
} from '../utils/secretCrypto';

const BACKUP_ROOT = path.resolve(__dirname, '../../backups');
const SAFE_BACKUP_NAME = /^backup_[a-z0-9_]+_\d{8}_\d{6}(?:_pre)?\.(sql|json)\.gz$/;

function getActiveDbName(): string {
  const store = tenantStorage.getStore();
  if (store?.dbName && isValidTenantDbName(store.dbName)) {
    return store.dbName;
  }
  return getMasterDatabaseName();
}

function getActiveDbUrl(): string {
  const store = tenantStorage.getStore();
  if (store?.dbName && isValidTenantDbName(store.dbName)) {
    return buildTenantDatabaseUrl(store.dbName);
  }
  return process.env.DATABASE_URL || '';
}

function getTenantBackupDir(): string {
  const dbName = getActiveDbName().replace(/[^a-z0-9_]/gi, '_').toLowerCase();
  const dir = path.resolve(BACKUP_ROOT, dbName);
  if (!dir.startsWith(BACKUP_ROOT + path.sep) && dir !== BACKUP_ROOT) {
    throw new Error('Invalid backup directory');
  }
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function timestampSlug(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}_${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
}

function csvEscape(val: any): string {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) return val.toISOString();
  const s = typeof val === 'object' ? JSON.stringify(val) : String(val);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCsv(rows: Record<string, any>[]): string {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const lines = [headers.map(csvEscape).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => csvEscape(row[h])).join(','));
  }
  return lines.join('\r\n');
}

/* ════════════════════════════════════════════════════════════════
   1. ACADEMIC SESSION SETUP
════════════════════════════════════════════════════════════════ */

export const listAcademicSessions = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSystemSettingsTables();

    const [settings, classYears] = await Promise.all([
      prisma.schoolSettings.findFirst({ select: { currentYear: true } }),
      prisma.class.groupBy({
        by: ['academicYear'],
        _count: { id: true },
      }),
    ]);

    const currentYear = settings?.currentYear || '2026-2027';

    // Ensure every academic year present in classes or active setting exists in AcademicSession
    const existingRows = (await prisma.$queryRawUnsafe(
      `SELECT "id", "name", "startDate", "endDate", "isActive", "isClosed", "notes", "createdAt", "updatedAt"
       FROM "AcademicSession" ORDER BY "name" DESC`
    )) as any[];

    const existingNames = new Set(existingRows.map((r) => String(r.name)));
    const seedNames = new Set<string>([currentYear, ...classYears.map((c) => c.academicYear).filter(Boolean)]);

    for (const yr of seedNames) {
      if (!existingNames.has(yr)) {
        const match = yr.match(/^(\d{4})-(\d{4})$/);
        const startDate = match ? `${match[1]}-06-01T00:00:00.000Z` : null;
        const endDate = match ? `${match[2]}-04-30T00:00:00.000Z` : null;
        const id = `ses_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await prisma.$executeRawUnsafe(
          `INSERT INTO "AcademicSession" ("id", "name", "startDate", "endDate", "isActive", "isClosed")
           VALUES ($1, $2, $3::timestamp, $4::timestamp, $5, false)
           ON CONFLICT ("name") DO NOTHING`,
          id,
          yr,
          startDate,
          endDate,
          yr === currentYear
        );
      }
    }

    const sessions = (await prisma.$queryRawUnsafe(
      `SELECT "id", "name", "startDate", "endDate", "isActive", "isClosed", "notes", "createdAt", "updatedAt"
       FROM "AcademicSession" ORDER BY "name" DESC`
    )) as any[];

    const classCountMap = new Map<string, number>();
    for (const c of classYears) classCountMap.set(c.academicYear, c._count.id);

    const studentCountsRaw = (await prisma.$queryRawUnsafe(
      `SELECT c."academicYear" AS "year", COUNT(s."id")::int AS "cnt"
       FROM "Student" s
       JOIN "Class" c ON s."classId" = c."id"
       GROUP BY c."academicYear"`
    ).catch(() => [])) as Array<{ year: string; cnt: number }>;

    const studentCountMap = new Map<string, number>();
    for (const row of studentCountsRaw) {
      studentCountMap.set(row.year, Number(row.cnt || 0));
    }

    const enriched = sessions.map((s) => ({
      ...s,
      isActive: s.name === currentYear || Boolean(s.isActive),
      classCount: classCountMap.get(s.name) || 0,
      studentCount: studentCountMap.get(s.name) || 0,
    }));

    successResponse(res, { currentYear, sessions: enriched }, 'Academic sessions fetched');
  } catch (error) {
    next(error);
  }
};

export const createAcademicSession = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSystemSettingsTables();
    const name = String(req.body?.name || '').trim();
    if (!name || name.length < 4 || name.length > 30) {
      res.status(400).json({ success: false, message: 'Valid session name is required (e.g. 2027-2028)' });
      return;
    }
    const startDate = req.body?.startDate ? new Date(req.body.startDate).toISOString() : null;
    const endDate = req.body?.endDate ? new Date(req.body.endDate).toISOString() : null;
    const notes = req.body?.notes ? String(req.body.notes).trim().slice(0, 400) : null;
    const id = `ses_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    await prisma.$executeRawUnsafe(
      `INSERT INTO "AcademicSession" ("id", "name", "startDate", "endDate", "isActive", "isClosed", "notes")
       VALUES ($1, $2, $3::timestamp, $4::timestamp, false, false, $5)`,
      id,
      name,
      startDate,
      endDate,
      notes
    );

    await logSystemOp({
      category: 'DB',
      action: 'SESSION_CREATE',
      status: 'SUCCESS',
      target: name,
      message: `Created academic session ${name}`,
      createdBy: req.user?.email || req.user?.id || null,
    });

    successResponse(res, { id, name, startDate, endDate, notes, isActive: false, isClosed: false }, 'Academic session created');
  } catch (error: any) {
    if (String(error?.message || '').toLowerCase().includes('unique') || error?.code === '23505') {
      res.status(409).json({ success: false, message: 'An academic session with this name already exists' });
      return;
    }
    next(error);
  }
};

export const updateAcademicSession = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSystemSettingsTables();
    const { id } = req.params;
    const startDate = req.body?.startDate ? new Date(req.body.startDate).toISOString() : null;
    const endDate = req.body?.endDate ? new Date(req.body.endDate).toISOString() : null;
    const notes = req.body?.notes !== undefined ? String(req.body.notes || '').trim().slice(0, 400) : null;
    const isClosed = Boolean(req.body?.isClosed);

    const existing = (await prisma.$queryRawUnsafe(
      `SELECT "id", "name", "isActive" FROM "AcademicSession" WHERE "id" = $1 LIMIT 1`,
      id
    )) as any[];
    if (!existing.length) {
      res.status(404).json({ success: false, message: 'Academic session not found' });
      return;
    }
    if (existing[0].isActive && isClosed) {
      res.status(400).json({ success: false, message: 'Cannot lock the currently active session. Activate another session first.' });
      return;
    }

    await prisma.$executeRawUnsafe(
      `UPDATE "AcademicSession"
       SET "startDate" = $1::timestamp, "endDate" = $2::timestamp, "notes" = $3, "isClosed" = $4, "updatedAt" = CURRENT_TIMESTAMP
       WHERE "id" = $5`,
      startDate,
      endDate,
      notes,
      isClosed,
      id
    );

    successResponse(res, { id, startDate, endDate, notes, isClosed }, 'Academic session updated');
  } catch (error) {
    next(error);
  }
};

export const activateAcademicSession = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSystemSettingsTables();
    const { id } = req.params;
    const rows = (await prisma.$queryRawUnsafe(
      `SELECT "id", "name", "isClosed" FROM "AcademicSession" WHERE "id" = $1 LIMIT 1`,
      id
    )) as any[];
    if (!rows.length) {
      res.status(404).json({ success: false, message: 'Academic session not found' });
      return;
    }
    const targetName = String(rows[0].name);
    if (rows[0].isClosed) {
      res.status(400).json({ success: false, message: 'Unlock this session before setting it as active' });
      return;
    }

    await prisma.$executeRawUnsafe(`UPDATE "AcademicSession" SET "isActive" = false, "updatedAt" = CURRENT_TIMESTAMP`);
    await prisma.$executeRawUnsafe(`UPDATE "AcademicSession" SET "isActive" = true, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = $1`, id);

    const settings = await prisma.schoolSettings.findFirst();
    if (settings) {
      await prisma.schoolSettings.update({
        where: { id: settings.id },
        data: { currentYear: targetName },
      });
    }

    await cache.delPattern('*settings*');
    successResponse(res, { id, currentYear: targetName }, `Active session switched to ${targetName}`);
  } catch (error) {
    next(error);
  }
};

export const deleteAcademicSession = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSystemSettingsTables();
    const { id } = req.params;
    const rows = (await prisma.$queryRawUnsafe(
      `SELECT "id", "name", "isActive" FROM "AcademicSession" WHERE "id" = $1 LIMIT 1`,
      id
    )) as any[];
    if (!rows.length) {
      res.status(404).json({ success: false, message: 'Academic session not found' });
      return;
    }
    if (rows[0].isActive) {
      res.status(400).json({ success: false, message: 'Cannot delete the active academic session' });
      return;
    }
    const classCount = await prisma.class.count({ where: { academicYear: rows[0].name } });
    if (classCount > 0) {
      res.status(400).json({
        success: false,
        message: `Cannot delete ${rows[0].name} because ${classCount} classes are linked to it.`,
      });
      return;
    }
    await prisma.$executeRawUnsafe(`DELETE FROM "AcademicSession" WHERE "id" = $1`, id);
    successResponse(res, { id }, 'Academic session deleted');
  } catch (error) {
    next(error);
  }
};

/* ════════════════════════════════════════════════════════════════
   2. INTEGRATIONS (SMS / WHATSAPP / PAYMENT GATEWAY)
════════════════════════════════════════════════════════════════ */

const VALID_CATEGORIES = ['SMS', 'WHATSAPP', 'PAYMENT'] as const;
type IntegrationCategory = (typeof VALID_CATEGORIES)[number];

const SECRET_FIELDS: Record<IntegrationCategory, string[]> = {
  SMS: ['password', 'apiKey', 'authToken', 'apitxtAuthKey'],
  WHATSAPP: ['accessToken', 'webhookVerifyToken', 'apiKey'],
  PAYMENT: ['keySecret', 'webhookSecret', 'saltKey', 'clientSecret'],
};

const DEFAULT_PROVIDERS: Record<IntegrationCategory, string> = {
  SMS: 'SAAKSHI',
  WHATSAPP: 'META_CLOUD',
  PAYMENT: 'RAZORPAY',
};

export async function loadIntegrationRaw(category: IntegrationCategory): Promise<{
  provider: string;
  mode: string;
  isEnabled: boolean;
  config: Record<string, any>;
  secrets: Record<string, string>;
  updatedAt: Date | null;
  updatedBy: string | null;
}> {
  await ensureSystemSettingsTables();
  const rows = (await prisma.$queryRawUnsafe(
    `SELECT "provider", "mode", "isEnabled", "configJson", "secretsEnc", "updatedAt", "updatedBy"
     FROM "IntegrationConfig" WHERE "category" = $1 LIMIT 1`,
    category
  )) as any[];

  if (!rows.length) {
    return {
      provider: DEFAULT_PROVIDERS[category],
      mode: 'TEST',
      isEnabled: false,
      config: {},
      secrets: {},
      updatedAt: null,
      updatedBy: null,
    };
  }
  const r = rows[0];
  return {
    provider: r.provider || DEFAULT_PROVIDERS[category],
    mode: r.mode || 'TEST',
    isEnabled: Boolean(r.isEnabled),
    config: r.configJson && typeof r.configJson === 'object' ? r.configJson : {},
    secrets: decryptSecrets(r.secretsEnc),
    updatedAt: r.updatedAt || null,
    updatedBy: r.updatedBy || null,
  };
}

export const getIntegrationConfig = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawCat = String(req.params.category || '').toUpperCase() as IntegrationCategory;
    if (!VALID_CATEGORIES.includes(rawCat)) {
      res.status(400).json({ success: false, message: 'Invalid integration category' });
      return;
    }

    const row = await loadIntegrationRaw(rawCat);
    const maskedSecrets: Record<string, string> = {};
    const configuredFlags: Record<string, boolean> = {};
    for (const key of SECRET_FIELDS[rawCat]) {
      const val = row.secrets[key] || '';
      maskedSecrets[key] = maskSecret(val);
      configuredFlags[key] = Boolean(val);
    }

    // Surface harmless env detection flags for SMS so admin knows existing env vars are active
    const envStatus =
      rawCat === 'SMS'
        ? {
            saakshiEnvReady: Boolean(process.env.SMS_USER && process.env.SMS_PASSWORD),
            apitxtEnvReady: Boolean(process.env.APITXT_AUTH_KEY),
          }
        : undefined;

    successResponse(
      res,
      {
        category: rawCat,
        provider: row.provider,
        mode: row.mode,
        isEnabled: row.isEnabled,
        config: row.config,
        maskedSecrets,
        configuredFlags,
        envStatus,
        updatedAt: row.updatedAt,
        updatedBy: row.updatedBy,
      },
      `${rawCat} configuration fetched`
    );
  } catch (error) {
    next(error);
  }
};

export const updateIntegrationConfig = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawCat = String(req.params.category || '').toUpperCase() as IntegrationCategory;
    if (!VALID_CATEGORIES.includes(rawCat)) {
      res.status(400).json({ success: false, message: 'Invalid integration category' });
      return;
    }

    const existing = await loadIntegrationRaw(rawCat);
    const provider = String(req.body?.provider || existing.provider || DEFAULT_PROVIDERS[rawCat])
      .trim()
      .toUpperCase()
      .slice(0, 40);
    const mode = String(req.body?.mode || existing.mode || 'TEST').toUpperCase() === 'LIVE' ? 'LIVE' : 'TEST';
    const isEnabled = Boolean(req.body?.isEnabled);
    const incomingConfig = req.body?.config && typeof req.body.config === 'object' ? req.body.config : {};
    const incomingSecrets = req.body?.secrets && typeof req.body.secrets === 'object' ? req.body.secrets : {};

    const mergedSecrets: Record<string, string> = { ...existing.secrets };
    for (const key of SECRET_FIELDS[rawCat]) {
      if (incomingSecrets[key] === '__CLEAR__') {
        delete mergedSecrets[key];
      } else if (typeof incomingSecrets[key] === 'string' && !isMaskedPlaceholder(incomingSecrets[key])) {
        mergedSecrets[key] = incomingSecrets[key].trim();
      }
    }

    const enc = encryptSecrets(mergedSecrets);
    const id = `int_${rawCat.toLowerCase()}`;
    const updatedBy = req.user?.email || req.user?.id || 'ADMIN';

    await prisma.$executeRawUnsafe(
      `INSERT INTO "IntegrationConfig" ("id", "category", "provider", "mode", "isEnabled", "configJson", "secretsEnc", "updatedBy", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, CURRENT_TIMESTAMP)
       ON CONFLICT ("category")
       DO UPDATE SET
         "provider" = EXCLUDED."provider",
         "mode" = EXCLUDED."mode",
         "isEnabled" = EXCLUDED."isEnabled",
         "configJson" = EXCLUDED."configJson",
         "secretsEnc" = EXCLUDED."secretsEnc",
         "updatedBy" = EXCLUDED."updatedBy",
         "updatedAt" = CURRENT_TIMESTAMP`,
      id,
      rawCat,
      provider,
      mode,
      isEnabled,
      JSON.stringify(incomingConfig),
      enc,
      String(updatedBy)
    );

    await logSystemOp({
      category: rawCat,
      action: 'CONFIG_UPDATE',
      status: 'SUCCESS',
      target: `${provider} (${mode})`,
      message: `${rawCat} gateway updated (${isEnabled ? 'Enabled' : 'Disabled'})`,
      createdBy: String(updatedBy),
    });

    const maskedSecrets: Record<string, string> = {};
    const configuredFlags: Record<string, boolean> = {};
    for (const key of SECRET_FIELDS[rawCat]) {
      maskedSecrets[key] = maskSecret(mergedSecrets[key] || '');
      configuredFlags[key] = Boolean(mergedSecrets[key]);
    }

    successResponse(
      res,
      { category: rawCat, provider, mode, isEnabled, config: incomingConfig, maskedSecrets, configuredFlags },
      `${rawCat} settings saved securely`
    );
  } catch (error) {
    next(error);
  }
};

export const getIntegrationLogs = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSystemSettingsTables();
    const rawCat = String(req.params.category || '').toUpperCase();
    const allowed = ['SMS', 'WHATSAPP', 'PAYMENT', 'BACKUP', 'EXPORT', 'IMPORT', 'DB'];
    if (!allowed.includes(rawCat)) {
      res.status(400).json({ success: false, message: 'Invalid log category' });
      return;
    }
    const rows = (await prisma.$queryRawUnsafe(
      `SELECT "id", "category", "action", "status", "target", "fileName", "sizeBytes", "message", "metaJson", "createdBy", "createdAt"
       FROM "SystemOpsLog" WHERE "category" = $1 ORDER BY "createdAt" DESC LIMIT 40`,
      rawCat
    )) as any[];
    successResponse(
      res,
      rows.map((r) => ({ ...r, sizeBytes: r.sizeBytes != null ? Number(r.sizeBytes) : null })),
      'Logs fetched'
    );
  } catch (error) {
    next(error);
  }
};

export const sendTestSms = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const mobile = String(req.body?.mobile || '').replace(/\D/g, '').slice(-10);
    const message = String(req.body?.message || 'This is a test SMS from JY School ERP Settings.').trim();
    const templateId = String(req.body?.templateId || '').trim();
    if (mobile.length !== 10) {
      res.status(400).json({ success: false, message: 'Enter a valid 10-digit mobile number' });
      return;
    }

    const row = await loadIntegrationRaw('SMS');
    const provider = row.provider || 'SAAKSHI';
    const cfg = row.config || {};
    const sec = row.secrets || {};
    const actor = req.user?.email || req.user?.id || 'ADMIN';

    let ok = false;
    let detail = '';

    if (provider === 'SAAKSHI') {
      const user = cfg.user || process.env.SMS_USER || '';
      const password = sec.password || process.env.SMS_PASSWORD || '';
      const senderId = cfg.senderId || process.env.SMS_SENDER_ID || 'SVJY';
      const peid = cfg.peid || process.env.SMS_PEID || '';
      const dltTemplateId = templateId || cfg.defaultTemplateId || '1707175316314375479';
      if (!user || !password) {
        res.status(400).json({ success: false, message: 'Saakshi SMS user & password are not configured' });
        return;
      }
      const resp = await axios.get('http://bulksms.saakshisoftware.in/api/mt/SendSMS', {
        params: { user, password, senderid: senderId, channel: 'trans', DCS: 0, flashsms: 0, number: `91${mobile}`, text: message, route: '04', DLTTemplateId: dltTemplateId, PEID: peid },
        timeout: 12000,
      });
      detail = String(resp.data || '').slice(0, 300);
      ok = !/(error|fail|invalid|wrong|missing)/i.test(detail);
    } else if (provider === 'FAST2SMS') {
      const apiKey = sec.apiKey || '';
      if (!apiKey) {
        res.status(400).json({ success: false, message: 'Fast2SMS API key is missing' });
        return;
      }
      const resp = await axios.post(
        'https://www.fast2sms.com/dev/bulkV2',
        { route: cfg.route || 'q', message, numbers: mobile, sender_id: cfg.senderId || undefined },
        { headers: { authorization: apiKey }, timeout: 12000 }
      );
      ok = Boolean(resp.data?.return);
      detail = JSON.stringify(resp.data).slice(0, 300);
    } else if (provider === 'MSG91') {
      const authKey = sec.authToken || sec.apiKey || '';
      if (!authKey) {
        res.status(400).json({ success: false, message: 'MSG91 Auth Key is missing' });
        return;
      }
      const resp = await axios.post(
        'https://control.msg91.com/api/v5/flow/',
        { template_id: templateId || cfg.defaultTemplateId, sender: cfg.senderId, mobiles: `91${mobile}`, VAR1: message },
        { headers: { authkey: authKey, 'Content-Type': 'application/json' }, timeout: 12000 }
      );
      ok = resp.data?.type === 'success';
      detail = JSON.stringify(resp.data).slice(0, 300);
    } else {
      res.status(400).json({ success: false, message: `Test send not supported for provider: ${provider}` });
      return;
    }

    await logSystemOp({
      category: 'SMS',
      action: 'TEST_SMS',
      status: ok ? 'SUCCESS' : 'FAILED',
      target: mobile,
      message: detail || (ok ? 'Test SMS dispatched' : 'Gateway rejected test SMS'),
      createdBy: String(actor),
    });

    res.status(ok ? 200 : 400).json({
      success: ok,
      message: ok ? `Test SMS sent to ${mobile}` : `SMS Gateway error: ${detail}`,
      data: { provider, response: detail },
    });
  } catch (error: any) {
    const msg = error?.response?.data ? JSON.stringify(error.response.data).slice(0, 300) : error?.message || 'SMS test failed';
    await logSystemOp({
      category: 'SMS',
      action: 'TEST_SMS',
      status: 'FAILED',
      target: String(req.body?.mobile || ''),
      message: msg,
      createdBy: req.user?.email || null,
    });
    res.status(400).json({ success: false, message: msg });
  }
};

export const sendTestWhatsApp = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const mobileRaw = String(req.body?.mobile || '').replace(/\D/g, '');
    const toNumber = mobileRaw.length === 10 ? `91${mobileRaw}` : mobileRaw;
    const message = String(req.body?.message || 'Test message from JY School ERP WhatsApp Gateway.').trim();
    const templateName = String(req.body?.templateName || '').trim();
    if (toNumber.length < 11) {
      res.status(400).json({ success: false, message: 'Enter a valid phone number with country code (e.g. 919876543210)' });
      return;
    }

    const row = await loadIntegrationRaw('WHATSAPP');
    const cfg = row.config || {};
    const sec = row.secrets || {};
    const accessToken = sec.accessToken || '';
    const phoneNumberId = cfg.phoneNumberId || '';
    const actor = req.user?.email || req.user?.id || 'ADMIN';

    if (row.provider !== 'META_CLOUD') {
      res.status(400).json({ success: false, message: 'Live test sender currently supports Meta Cloud API. Configure Meta Cloud credentials to test.' });
      return;
    }
    if (!accessToken || !phoneNumberId) {
      res.status(400).json({ success: false, message: 'Phone Number ID and Access Token are required' });
      return;
    }

    const apiVersion = cfg.apiVersion || 'v21.0';
    const url = `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(phoneNumberId)}/messages`;
    const payload = templateName
      ? {
          messaging_product: 'whatsapp',
          to: toNumber,
          type: 'template',
          template: { name: templateName, language: { code: cfg.languageCode || 'en' } },
        }
      : {
          messaging_product: 'whatsapp',
          to: toNumber,
          type: 'text',
          text: { body: message },
        };

    const resp = await axios.post(url, payload, {
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      timeout: 15000,
    });
    const detail = JSON.stringify(resp.data).slice(0, 300);
    await logSystemOp({
      category: 'WHATSAPP',
      action: 'TEST_WHATSAPP',
      status: 'SUCCESS',
      target: toNumber,
      message: detail,
      createdBy: String(actor),
    });
    successResponse(res, resp.data, `Test WhatsApp sent to ${toNumber}`);
  } catch (error: any) {
    const msg = error?.response?.data ? JSON.stringify(error.response.data).slice(0, 300) : error?.message || 'WhatsApp test failed';
    await logSystemOp({
      category: 'WHATSAPP',
      action: 'TEST_WHATSAPP',
      status: 'FAILED',
      target: String(req.body?.mobile || ''),
      message: msg,
      createdBy: req.user?.email || null,
    });
    res.status(400).json({ success: false, message: msg });
  }
};

export const verifyPaymentGatewayKeys = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const row = await loadIntegrationRaw('PAYMENT');
    const cfg = row.config || {};
    const sec = row.secrets || {};
    const provider = row.provider || 'RAZORPAY';

    if (provider !== 'RAZORPAY') {
      res.status(400).json({ success: false, message: `Key verification probe is built for Razorpay (selected: ${provider}).` });
      return;
    }
    if (!cfg.keyId || !sec.keySecret) {
      res.status(400).json({ success: false, message: 'Save Razorpay Key ID and Key Secret first.' });
      return;
    }

    const auth = Buffer.from(`${cfg.keyId}:${sec.keySecret}`).toString('base64');
    await axios.get('https://api.razorpay.com/v1/orders?count=1', {
      headers: { Authorization: `Basic ${auth}` },
      timeout: 12000,
    });

    await logSystemOp({
      category: 'PAYMENT',
      action: 'VERIFY_KEYS',
      status: 'SUCCESS',
      target: `${provider} (${row.mode})`,
      message: 'Razorpay credentials verified with live API handshake',
      createdBy: req.user?.email || null,
    });
    successResponse(res, { verified: true, mode: row.mode }, 'Razorpay API keys verified successfully!');
  } catch (error: any) {
    const msg = error?.response?.data?.error?.description || error?.message || 'Verification failed';
    await logSystemOp({
      category: 'PAYMENT',
      action: 'VERIFY_KEYS',
      status: 'FAILED',
      target: 'RAZORPAY',
      message: msg,
      createdBy: req.user?.email || null,
    });
    res.status(400).json({ success: false, message: `Razorpay rejected keys: ${msg}` });
  }
};

/* ════════════════════════════════════════════════════════════════
   3. BACKUP & RESTORE (SUPER_ADMIN ONLY)
════════════════════════════════════════════════════════════════ */

async function performDatabaseBackup(isPreRestore = false, createdBy?: string | null): Promise<{
  fileName: string;
  sizeBytes: number;
  format: 'sql.gz' | 'json.gz';
}> {
  const dbName = getActiveDbName().replace(/[^a-z0-9_]/gi, '_').toLowerCase();
  const dbUrl = getActiveDbUrl();
  const dir = getTenantBackupDir();
  const stamp = timestampSlug();
  const suffix = isPreRestore ? '_pre' : '';

  // Try native pg_dump first via safe spawn (no shell interpolation)
  const sqlFileName = `backup_${dbName}_${stamp}${suffix}.sql.gz`;
  const sqlPath = path.join(dir, sqlFileName);

  try {
    await new Promise<void>((resolve, reject) => {
      const child = spawn('pg_dump', ['--no-owner', '--no-privileges', dbUrl], {
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      let stderr = '';
      child.stderr.on('data', (chunk) => {
        stderr += String(chunk);
      });
      child.on('error', reject);
      const gzip = zlib.createGzip({ level: 6 });
      const out = fs.createWriteStream(sqlPath);
      const pipePromise = pipeline(child.stdout, gzip, out);
      child.on('close', async (code) => {
        try {
          await pipePromise;
          if (code === 0) resolve();
          else reject(new Error(stderr.trim() || `pg_dump exited with code ${code}`));
        } catch (err) {
          reject(err);
        }
      });
    });

    const stat = fs.statSync(sqlPath);
    if (stat.size < 40) throw new Error('pg_dump produced empty backup');
    await logSystemOp({
      category: 'BACKUP',
      action: isPreRestore ? 'PRE_RESTORE_SNAPSHOT' : 'MANUAL_BACKUP',
      status: 'SUCCESS',
      target: dbName,
      fileName: sqlFileName,
      sizeBytes: stat.size,
      message: 'PostgreSQL pg_dump compressed backup created',
      createdBy,
    });
    return { fileName: sqlFileName, sizeBytes: stat.size, format: 'sql.gz' };
  } catch (pgErr: any) {
    if (fs.existsSync(sqlPath)) {
      try { fs.unlinkSync(sqlPath); } catch {}
    }
    // Fallback: tenant JSON snapshot (works even when pg_dump binary is unavailable)
    const jsonFileName = `backup_${dbName}_${stamp}${suffix}.json.gz`;
    const jsonPath = path.join(dir, jsonFileName);
    const snapshot = await buildTenantJsonBundle();
    const compressed = zlib.gzipSync(Buffer.from(JSON.stringify(snapshot), 'utf8'));
    fs.writeFileSync(jsonPath, compressed);
    const stat = fs.statSync(jsonPath);
    await logSystemOp({
      category: 'BACKUP',
      action: isPreRestore ? 'PRE_RESTORE_SNAPSHOT' : 'MANUAL_BACKUP',
      status: 'WARNING',
      target: dbName,
      fileName: jsonFileName,
      sizeBytes: stat.size,
      message: `JSON snapshot saved (pg_dump unavailable: ${pgErr?.message || 'not installed'})`,
      createdBy,
    });
    return { fileName: jsonFileName, sizeBytes: stat.size, format: 'json.gz' };
  }
}

async function applyRetentionPolicy(retentionCount: number): Promise<void> {
  const safeKeep = Math.max(2, Math.min(90, Number(retentionCount) || 14));
  const dir = getTenantBackupDir();
  const files = fs
    .readdirSync(dir)
    .filter((f) => SAFE_BACKUP_NAME.test(f))
    .map((name) => ({ name, mtime: fs.statSync(path.join(dir, name)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);

  const toDelete = files.slice(safeKeep);
  for (const f of toDelete) {
    try { fs.unlinkSync(path.join(dir, f.name)); } catch {}
  }
}

export const listBackups = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSystemSettingsTables();
    const dir = getTenantBackupDir();
    const files = fs
      .readdirSync(dir)
      .filter((f) => SAFE_BACKUP_NAME.test(f))
      .map((name) => {
        const st = fs.statSync(path.join(dir, name));
        return {
          fileName: name,
          sizeBytes: st.size,
          createdAt: st.mtime.toISOString(),
          format: name.endsWith('.sql.gz') ? 'SQL (pg_dump)' : 'JSON Snapshot',
          isPreRestore: name.includes('_pre.'),
        };
      })
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    const schedRows = (await prisma.$queryRawUnsafe(
      `SELECT "enabled", "frequency", "hourUtc", "retentionCount", "lastRunAt", "updatedAt"
       FROM "BackupScheduleConfig" WHERE "id" = 'default' LIMIT 1`
    )) as any[];

    const schedule = schedRows[0] || {
      enabled: false,
      frequency: 'DAILY',
      hourUtc: 2,
      retentionCount: 14,
      lastRunAt: null,
    };

    const logs = (await prisma.$queryRawUnsafe(
      `SELECT "id", "action", "status", "fileName", "sizeBytes", "message", "createdBy", "createdAt"
       FROM "SystemOpsLog" WHERE "category" = 'BACKUP' ORDER BY "createdAt" DESC LIMIT 20`
    )) as any[];

    successResponse(
      res,
      {
        databaseName: getActiveDbName(),
        backups: files,
        schedule,
        logs: logs.map((l) => ({ ...l, sizeBytes: l.sizeBytes != null ? Number(l.sizeBytes) : null })),
      },
      'Backups fetched'
    );
  } catch (error) {
    next(error);
  }
};

export const createBackupNow = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await performDatabaseBackup(false, req.user?.email || req.user?.id || 'SUPER_ADMIN');
    const schedRows = (await prisma.$queryRawUnsafe(
      `SELECT "retentionCount" FROM "BackupScheduleConfig" WHERE "id" = 'default' LIMIT 1`
    ).catch(() => [])) as any[];
    await applyRetentionPolicy(schedRows?.[0]?.retentionCount || 14);
    successResponse(res, result, `Backup created: ${result.fileName}`);
  } catch (error) {
    next(error);
  }
};

export const downloadBackupFile = async (req: AuthRequest, res: Response): Promise<void> => {
  const fileName = String(req.params.fileName || '');
  if (!SAFE_BACKUP_NAME.test(fileName)) {
    res.status(400).json({ success: false, message: 'Invalid backup filename' });
    return;
  }
  const dir = getTenantBackupDir();
  const target = path.resolve(dir, fileName);
  if (!target.startsWith(dir + path.sep) || !fs.existsSync(target)) {
    res.status(404).json({ success: false, message: 'Backup file not found' });
    return;
  }
  res.download(target, fileName);
};

export const deleteBackupFile = async (req: AuthRequest, res: Response): Promise<void> => {
  const fileName = String(req.params.fileName || '');
  if (!SAFE_BACKUP_NAME.test(fileName)) {
    res.status(400).json({ success: false, message: 'Invalid backup filename' });
    return;
  }
  const dir = getTenantBackupDir();
  const target = path.resolve(dir, fileName);
  if (!target.startsWith(dir + path.sep) || !fs.existsSync(target)) {
    res.status(404).json({ success: false, message: 'Backup file not found' });
    return;
  }
  fs.unlinkSync(target);
  await logSystemOp({
    category: 'BACKUP',
    action: 'DELETE_BACKUP',
    status: 'SUCCESS',
    fileName,
    message: 'Backup file deleted manually',
    createdBy: req.user?.email || null,
  });
  successResponse(res, { fileName }, 'Backup deleted');
};

export const restoreBackupFile = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const fileName = String(req.params.fileName || '');
    const confirmText = String(req.body?.confirmText || '').trim().toUpperCase();
    if (confirmText !== 'RESTORE') {
      res.status(400).json({ success: false, message: 'Type RESTORE to confirm database restore' });
      return;
    }
    if (!SAFE_BACKUP_NAME.test(fileName) || !fileName.endsWith('.sql.gz')) {
      res.status(400).json({
        success: false,
        message: 'Only PostgreSQL .sql.gz backups can be restored automatically.',
      });
      return;
    }
    const dir = getTenantBackupDir();
    const target = path.resolve(dir, fileName);
    if (!target.startsWith(dir + path.sep) || !fs.existsSync(target)) {
      res.status(404).json({ success: false, message: 'Backup file not found' });
      return;
    }

    // Step 1: Mandatory safety snapshot before restore
    const safety = await performDatabaseBackup(true, req.user?.email || 'SUPER_ADMIN');
    const dbUrl = getActiveDbUrl();

    // Step 2: Stream gunzip -> psql safely
    await new Promise<void>((resolve, reject) => {
      const psql = spawn('psql', [dbUrl, '-v', 'ON_ERROR_STOP=1'], {
        stdio: ['pipe', 'ignore', 'pipe'],
      });
      let stderr = '';
      psql.stderr.on('data', (chunk) => {
        stderr += String(chunk);
      });
      psql.on('error', reject);
      const gunzip = zlib.createGunzip();
      const input = fs.createReadStream(target);
      const pipePromise = pipeline(input, gunzip, psql.stdin);
      psql.on('close', async (code) => {
        try {
          await pipePromise;
          if (code === 0) resolve();
          else reject(new Error(stderr.trim() || `psql exited with code ${code}`));
        } catch (err) {
          reject(err);
        }
      });
    });

    await cache.delPattern('*');
    await logSystemOp({
      category: 'BACKUP',
      action: 'RESTORE_BACKUP',
      status: 'SUCCESS',
      fileName,
      message: `Restored cleanly. Safety snapshot: ${safety.fileName}`,
      createdBy: req.user?.email || null,
    });
    successResponse(res, { restored: fileName, safetySnapshot: safety.fileName }, 'Database restored successfully!');
  } catch (error: any) {
    await logSystemOp({
      category: 'BACKUP',
      action: 'RESTORE_BACKUP',
      status: 'FAILED',
      fileName: String(req.params.fileName || ''),
      message: error?.message || 'Restore failed',
      createdBy: req.user?.email || null,
    });
    next(error);
  }
};

export const updateBackupSchedule = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSystemSettingsTables();
    const enabled = Boolean(req.body?.enabled);
    const frequency = req.body?.frequency === 'WEEKLY' ? 'WEEKLY' : 'DAILY';
    const hourUtc = Math.max(0, Math.min(23, Number(req.body?.hourUtc ?? 2)));
    const retentionCount = Math.max(2, Math.min(90, Number(req.body?.retentionCount ?? 14)));
    const updatedBy = req.user?.email || req.user?.id || 'SUPER_ADMIN';

    await prisma.$executeRawUnsafe(
      `INSERT INTO "BackupScheduleConfig" ("id", "enabled", "frequency", "hourUtc", "retentionCount", "updatedBy", "updatedAt")
       VALUES ('default', $1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
       ON CONFLICT ("id")
       DO UPDATE SET "enabled" = EXCLUDED."enabled", "frequency" = EXCLUDED."frequency", "hourUtc" = EXCLUDED."hourUtc", "retentionCount" = EXCLUDED."retentionCount", "updatedBy" = EXCLUDED."updatedBy", "updatedAt" = CURRENT_TIMESTAMP`,
      enabled,
      frequency,
      hourUtc,
      retentionCount,
      String(updatedBy)
    );

    successResponse(res, { enabled, frequency, hourUtc, retentionCount }, 'Backup schedule updated');
  } catch (error) {
    next(error);
  }
};

/* ════════════════════════════════════════════════════════════════
   4. DATABASE MANAGEMENT (SUPER_ADMIN ONLY)
════════════════════════════════════════════════════════════════ */

async function pingClient(label: string, fn: () => Promise<any>) {
  const start = Date.now();
  try {
    await fn();
    return { name: label, status: 'ONLINE', latencyMs: Date.now() - start };
  } catch (err: any) {
    return { name: label, status: 'ERROR', latencyMs: Date.now() - start, error: err?.message || 'Connection failed' };
  }
}

export const getDatabaseStatus = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const activeDb = getActiveDbName();
    const masterDb = getMasterDatabaseName();

    const isSamePrimary = activeDb === masterDb;
    const [activePing, masterPing, localPing, redisPing] = await Promise.all([
      pingClient(isSamePrimary ? `${activeDb} (Primary)` : `${activeDb} (Tenant)`, () => prisma.$queryRawUnsafe(`SELECT 1`)),
      isSamePrimary ? Promise.resolve(null) : pingClient(`${masterDb} (Master)`, () => masterPrisma.$queryRawUnsafe(`SELECT 1`)),
      pingClient('jy_school_local', () => prismaLocal.$queryRawUnsafe(`SELECT 1`)),
      (async () => {
        const hasRedis = Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
        if (!hasRedis) return { name: 'Redis Cache', status: 'NOT_CONFIGURED', latencyMs: 0 };
        return pingClient('Redis Cache', () => cache.set('__health_ping', 'ok', 30));
      })(),
    ]);

    const sizeRows = (await prisma.$queryRawUnsafe(
      `SELECT pg_database_size(current_database())::bigint AS "sizeBytes",
              version() AS "pgVersion"`
    ).catch(() => [])) as any[];

    const connRows = (await prisma.$queryRawUnsafe(
      `SELECT COUNT(*)::int AS "activeConnections"
       FROM pg_stat_activity WHERE datname = current_database()`
    ).catch(() => [])) as any[];

    const tableRows = (await prisma.$queryRawUnsafe(
      `SELECT relname AS "tableName",
              COALESCE(n_live_tup, 0)::bigint AS "rowCount",
              pg_total_relation_size(relid)::bigint AS "sizeBytes"
       FROM pg_stat_user_tables
       ORDER BY pg_total_relation_size(relid) DESC
       LIMIT 25`
    ).catch(() => [])) as any[];

    const tenantPoolSize = (global as any).__tenantPrismaPool?.size || 1;

    successResponse(
      res,
      {
        activeDb,
        currentDbKey: getCurrentDbKey(),
        pgVersion: String(sizeRows?.[0]?.pgVersion || 'PostgreSQL').split(' on ')[0],
        databaseSizeBytes: Number(sizeRows?.[0]?.sizeBytes || 0),
        activeConnections: Number(connRows?.[0]?.activeConnections || 0),
        tenantPoolSize: Number(tenantPoolSize),
        healthChecks: [activePing, ...(masterPing ? [masterPing] : []), localPing, redisPing],
        tables: tableRows.map((t) => ({
          tableName: t.tableName,
          rowCount: Number(t.rowCount || 0),
          sizeBytes: Number(t.sizeBytes || 0),
        })),
      },
      'Database status fetched'
    );
  } catch (error) {
    next(error);
  }
};

export const clearTenantCache = async (req: AuthRequest, res: Response): Promise<void> => {
  await cache.delPattern('*');
  await logSystemOp({
    category: 'DB',
    action: 'CLEAR_CACHE',
    status: 'SUCCESS',
    target: getActiveDbName(),
    message: 'Tenant-scoped Redis cache cleared',
    createdBy: req.user?.email || null,
  });
  successResponse(res, { cleared: true }, 'Tenant cache cleared successfully');
};

export const analyzeDatabase = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await prisma.$executeRawUnsafe(`ANALYZE`);
    await logSystemOp({
      category: 'DB',
      action: 'ANALYZE',
      status: 'SUCCESS',
      target: getActiveDbName(),
      message: 'PostgreSQL planner statistics refreshed (ANALYZE)',
      createdBy: req.user?.email || null,
    });
    successResponse(res, { analyzed: true }, 'Database statistics refreshed cleanly');
  } catch (error) {
    next(error);
  }
};

/* ════════════════════════════════════════════════════════════════
   5. DATA EXPORT / IMPORT CENTER
════════════════════════════════════════════════════════════════ */

async function buildTenantJsonBundle() {
  const [schoolSettings, classes, subjects, students, teachers, exams, announcements, feeStructures] =
    await Promise.all([
      prisma.schoolSettings.findFirst().catch(() => null),
      prisma.class.findMany().catch(() => []),
      prisma.subject.findMany().catch(() => []),
      prisma.student.findMany({ include: { user: { select: { name: true, email: true, phone: true, isActive: true } } } }).catch(() => []),
      prisma.teacher.findMany({ include: { user: { select: { name: true, email: true, phone: true, isActive: true } } } }).catch(() => []),
      prisma.exam.findMany().catch(() => []),
      prisma.announcement.findMany({ take: 500, orderBy: { createdAt: 'desc' } }).catch(() => []),
      prisma.feeStructure.findMany().catch(() => []),
    ]);

  return {
    exportedAt: new Date().toISOString(),
    database: getActiveDbName(),
    schoolSettings,
    classes,
    subjects,
    students,
    teachers,
    exams,
    feeStructures,
    announcements,
  };
}

export const getDataSummary = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureSystemSettingsTables();
    const [students, teachers, classes, subjects, exams, feePayments, attendance, announcements, admRows] =
      await Promise.all([
        prisma.student.count().catch(() => 0),
        prisma.teacher.count().catch(() => 0),
        prisma.class.count().catch(() => 0),
        prisma.subject.count().catch(() => 0),
        prisma.exam.count().catch(() => 0),
        prisma.feePayment.count().catch(() => 0),
        prisma.attendance.count().catch(() => 0),
        prisma.announcement.count().catch(() => 0),
        prisma.$queryRawUnsafe(`SELECT COUNT(*)::int AS "cnt" FROM "AdmissionInquiry"`).catch(() => [{ cnt: 0 }]) as Promise<any[]>,
      ]);
    const admissions = Number(admRows?.[0]?.cnt || 0);

    const logs = (await prisma.$queryRawUnsafe(
      `SELECT "id", "category", "action", "status", "target", "fileName", "sizeBytes", "message", "createdBy", "createdAt"
       FROM "SystemOpsLog" WHERE "category" IN ('EXPORT', 'IMPORT') ORDER BY "createdAt" DESC LIMIT 20`
    ).catch(() => [])) as any[];

    successResponse(
      res,
      {
        counts: { students, teachers, classes, subjects, exams, feePayments, attendance, admissions, announcements },
        logs: logs.map((l) => ({ ...l, sizeBytes: l.sizeBytes != null ? Number(l.sizeBytes) : null })),
      },
      'Data summary fetched'
    );
  } catch (error) {
    next(error);
  }
};

export const exportFullJson = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const bundle = await buildTenantJsonBundle();
    const json = JSON.stringify(bundle, null, 2);
    const fileName = `${getActiveDbName()}_export_${timestampSlug()}.json`;
    await logSystemOp({
      category: 'EXPORT',
      action: 'EXPORT_JSON_BUNDLE',
      status: 'SUCCESS',
      target: 'FULL_TENANT',
      fileName,
      sizeBytes: Buffer.byteLength(json, 'utf8'),
      message: 'Full school JSON data bundle downloaded',
      createdBy: req.user?.email || null,
    });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(json);
  } catch (error) {
    next(error);
  }
};

export const exportEntityCsv = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const entity = String(req.params.entity || '').toLowerCase();
    let rows: Record<string, any>[] = [];

    if (entity === 'students') {
      const list = await prisma.student.findMany({
        include: { user: { select: { name: true, email: true, phone: true, isActive: true } }, class: { select: { name: true, section: true, academicYear: true } } },
        take: 10000,
      });
      rows = list.map((s: any) => ({
        rollNo: s.rollNo,
        name: s.user?.name || '',
        email: s.user?.email || '',
        phone: s.user?.phone || s.fatherPhone || '',
        class: s.class?.name || '',
        section: s.class?.section || '',
        academicYear: s.class?.academicYear || '',
        fatherName: s.fatherName || '',
        gender: s.gender || '',
        active: s.user?.isActive !== false ? 'Yes' : 'No',
      }));
    } else if (entity === 'teachers') {
      const list = await prisma.teacher.findMany({
        include: { user: { select: { name: true, email: true, phone: true, isActive: true } } },
        take: 5000,
      });
      rows = list.map((t: any) => ({
        employeeId: t.employeeId,
        name: t.user?.name || '',
        email: t.user?.email || '',
        phone: t.user?.phone || '',
        designation: t.designation || '',
        qualification: t.qualification || '',
        active: t.user?.isActive !== false ? 'Yes' : 'No',
      }));
    } else if (entity === 'classes') {
      const list = await prisma.class.findMany({ orderBy: { name: 'asc' } });
      rows = list.map((c: any) => ({ name: c.name, section: c.section, academicYear: c.academicYear, capacity: c.capacity || '' }));
    } else if (entity === 'subjects') {
      const list = await prisma.subject.findMany({ include: { class: { select: { name: true, section: true } } } });
      rows = list.map((s: any) => ({ name: s.name, code: s.code || '', class: s.class ? `${s.class.name}-${s.class.section}` : '' }));
    } else if (entity === 'fee-payments') {
      const list = await prisma.feePayment.findMany({
        include: { student: { include: { user: { select: { name: true } } } } },
        orderBy: { createdAt: 'desc' },
        take: 10000,
      });
      rows = list.map((p: any) => ({
        receiptNo: p.receiptNo || p.id,
        studentName: p.student?.user?.name || '',
        rollNo: p.student?.rollNo || '',
        amountPaid: p.amountPaid,
        method: p.method,
        status: p.status,
        utrNumber: p.utrNumber || '',
        paymentDate: p.paymentDate || p.createdAt,
      }));
    } else if (entity === 'exams') {
      const list = await prisma.exam.findMany({ orderBy: { createdAt: 'desc' }, take: 2000 });
      rows = list.map((e: any) => ({
        name: e.name,
        term: e.term || '',
        category: e.category || '',
        examDate: e.examDate || '',
        maxMarks: e.maxMarks,
        passingMarks: e.passingMarks,
      }));
    } else if (entity === 'admissions') {
      const list = (await prisma.$queryRawUnsafe(
        `SELECT "studentName", "fatherName", "phone", "classApplied", "academicYear", "paymentStatus", "createdAt"
         FROM "AdmissionInquiry" ORDER BY "createdAt" DESC LIMIT 5000`
      ).catch(() => [])) as any[];
      rows = list.map((a: any) => ({
        studentName: a.studentName || '',
        fatherName: a.fatherName || '',
        phone: a.phone || '',
        classApplied: a.classApplied || '',
        academicYear: a.academicYear || '',
        paymentStatus: a.paymentStatus || '',
        createdAt: a.createdAt,
      }));
    } else {
      res.status(400).json({ success: false, message: `Unsupported export entity: ${entity}` });
      return;
    }

    const csv = '\uFEFF' + toCsv(rows);
    const fileName = `${entity}_${timestampSlug()}.csv`;
    await logSystemOp({
      category: 'EXPORT',
      action: 'EXPORT_CSV',
      status: 'SUCCESS',
      target: entity.toUpperCase(),
      fileName,
      sizeBytes: Buffer.byteLength(csv, 'utf8'),
      message: `Exported ${rows.length} rows to CSV`,
      createdBy: req.user?.email || null,
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(csv);
  } catch (error) {
    next(error);
  }
};

export const downloadImportTemplate = async (req: AuthRequest, res: Response): Promise<void> => {
  const entity = String(req.params.entity || '').toLowerCase();
  const templates: Record<string, Array<Record<string, any>>> = {
    teachers: [{ employeeId: 'TCH001', name: 'Sample Teacher', email: 'teacher@school.edu.in', phone: '9876543210', designation: 'Senior Teacher', qualification: 'M.Sc, B.Ed', salary: 35000 }],
    classes: [{ name: '10th', section: 'A', academicYear: '2026-2027', capacity: 40 }],
    subjects: [{ name: 'Mathematics', code: 'MATH10', className: '10th', section: 'A' }],
    'fee-structures': [{ name: 'Tuition Fee Term 1', className: '10th', amount: 15000, dueDate: '2026-07-15' }],
    'fee-payments': [{ rollNumber: 'JY26-9001', amount: 5000, method: 'CASH', receiptNo: 'RCP-001', paidAt: '2026-07-10' }],
  };

  const sample = templates[entity];
  if (!sample) {
    res.status(400).json({ success: false, message: `No template defined for: ${entity}` });
    return;
  }

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sample);
  XLSX.utils.book_append_sheet(wb, ws, 'Template');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  const fileName = `${entity}_import_template.xlsx`;
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.send(buf);
};
