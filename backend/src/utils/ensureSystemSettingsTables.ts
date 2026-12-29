import { prisma, getCurrentDbKey } from './prisma';

const checkedDbs = new Set<string>();

export async function ensureSystemSettingsTables(): Promise<void> {
  const dbKey = getCurrentDbKey();
  if (checkedDbs.has(dbKey)) return;

  const statements = [
    `CREATE TABLE IF NOT EXISTS "AcademicSession" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT NOT NULL UNIQUE,
      "startDate" TIMESTAMP(3),
      "endDate" TIMESTAMP(3),
      "isActive" BOOLEAN NOT NULL DEFAULT false,
      "isClosed" BOOLEAN NOT NULL DEFAULT false,
      "notes" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS "IntegrationConfig" (
      "id" TEXT PRIMARY KEY,
      "category" TEXT NOT NULL UNIQUE,
      "provider" TEXT NOT NULL,
      "mode" TEXT NOT NULL DEFAULT 'TEST',
      "isEnabled" BOOLEAN NOT NULL DEFAULT false,
      "configJson" JSONB NOT NULL DEFAULT '{}'::jsonb,
      "secretsEnc" TEXT,
      "updatedBy" TEXT,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS "SystemOpsLog" (
      "id" TEXT PRIMARY KEY,
      "category" TEXT NOT NULL,
      "action" TEXT NOT NULL,
      "status" TEXT NOT NULL,
      "target" TEXT,
      "fileName" TEXT,
      "sizeBytes" BIGINT,
      "message" TEXT,
      "metaJson" JSONB NOT NULL DEFAULT '{}'::jsonb,
      "createdBy" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS "SystemOpsLog_category_createdAt_idx" ON "SystemOpsLog"("category", "createdAt" DESC)`,
    `CREATE TABLE IF NOT EXISTS "BackupScheduleConfig" (
      "id" TEXT PRIMARY KEY DEFAULT 'default',
      "enabled" BOOLEAN NOT NULL DEFAULT false,
      "frequency" TEXT NOT NULL DEFAULT 'DAILY',
      "hourUtc" INTEGER NOT NULL DEFAULT 2,
      "retentionCount" INTEGER NOT NULL DEFAULT 14,
      "lastRunAt" TIMESTAMP(3),
      "updatedBy" TEXT,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
  ];

  for (const sql of statements) {
    await prisma.$executeRawUnsafe(sql);
  }
  checkedDbs.add(dbKey);
}

export async function logSystemOp(entry: {
  category: 'BACKUP' | 'SMS' | 'WHATSAPP' | 'PAYMENT' | 'EXPORT' | 'IMPORT' | 'DB';
  action: string;
  status: 'SUCCESS' | 'FAILED' | 'WARNING';
  target?: string | null;
  fileName?: string | null;
  sizeBytes?: number | null;
  message?: string | null;
  meta?: Record<string, any>;
  createdBy?: string | null;
}): Promise<void> {
  try {
    await ensureSystemSettingsTables();
    const id = `op_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    await prisma.$executeRawUnsafe(
      `INSERT INTO "SystemOpsLog" ("id", "category", "action", "status", "target", "fileName", "sizeBytes", "message", "metaJson", "createdBy")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10)`,
      id,
      entry.category,
      entry.action,
      entry.status,
      entry.target || null,
      entry.fileName || null,
      entry.sizeBytes != null ? Math.round(entry.sizeBytes) : null,
      entry.message ? String(entry.message).slice(0, 1000) : null,
      JSON.stringify(entry.meta || {}),
      entry.createdBy || null
    );
  } catch (err: any) {
    console.warn('[SystemOpsLog] write skipped:', err?.message);
  }
}
