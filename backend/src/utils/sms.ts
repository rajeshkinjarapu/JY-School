import axios from 'axios';
import { prisma } from './prisma';
import { decryptSecrets } from './secretCrypto';
import { ensureSystemSettingsTables, logSystemOp } from './ensureSystemSettingsTables';

export const sendSMS = async (mobileNumber: string, message: string, dltTemplateId: string) => {
  let provider = 'SAAKSHI';
  let user = process.env.SMS_USER || 'svjyschool';
  let password = process.env.SMS_PASSWORD || '9676028881';
  let senderId = process.env.SMS_SENDER_ID || 'SVJY';
  let peid = process.env.SMS_PEID || '1701175221827066708';
  let apiKey = '';
  let authToken = '';
  let route = 'q';

  // Prefer encrypted DB-backed SMS gateway settings when configured
  try {
    await ensureSystemSettingsTables();
    const rows = (await prisma.$queryRawUnsafe(
      `SELECT "provider", "isEnabled", "configJson", "secretsEnc"
       FROM "IntegrationConfig" WHERE "category" = 'SMS' LIMIT 1`
    )) as any[];
    if (rows.length > 0 && rows[0].isEnabled) {
      const cfg = rows[0].configJson || {};
      const sec = decryptSecrets(rows[0].secretsEnc);
      provider = String(rows[0].provider || 'SAAKSHI').toUpperCase();
      user = cfg.user || user;
      password = sec.password || password;
      senderId = cfg.senderId || senderId;
      peid = cfg.peid || peid;
      apiKey = sec.apiKey || '';
      authToken = sec.authToken || '';
      route = cfg.route || 'q';
      dltTemplateId = dltTemplateId || cfg.defaultTemplateId || '';
    }
  } catch {
    // Fall back silently to env config
  }

  const cleanNumber = mobileNumber ? mobileNumber.replace(/\D/g, '').slice(-10) : '';
  if (!cleanNumber || cleanNumber.length < 10) {
    console.warn(`Invalid mobile number: ${mobileNumber}`);
    return false;
  }

  try {
    if (provider === 'FAST2SMS' && apiKey) {
      const resp = await axios.post(
        'https://www.fast2sms.com/dev/bulkV2',
        { route, message, numbers: cleanNumber, sender_id: senderId || undefined },
        { headers: { authorization: apiKey }, timeout: 12000 }
      );
      const ok = Boolean(resp.data?.return);
      await logSystemOp({ category: 'SMS', action: 'SEND_SMS', status: ok ? 'SUCCESS' : 'FAILED', target: cleanNumber, message: JSON.stringify(resp.data).slice(0, 250) });
      return ok;
    }

    if (provider === 'MSG91' && (authToken || apiKey)) {
      const resp = await axios.post(
        'https://control.msg91.com/api/v5/flow/',
        { template_id: dltTemplateId, sender: senderId, mobiles: `91${cleanNumber}`, VAR1: message },
        { headers: { authkey: authToken || apiKey, 'Content-Type': 'application/json' }, timeout: 12000 }
      );
      const ok = resp.data?.type === 'success';
      await logSystemOp({ category: 'SMS', action: 'SEND_SMS', status: ok ? 'SUCCESS' : 'FAILED', target: cleanNumber, message: JSON.stringify(resp.data).slice(0, 250) });
      return ok;
    }

    if (!password) {
      console.warn(`SMS password not configured for ${mobileNumber}.`);
      return false;
    }

    const response = await axios.get('http://bulksms.saakshisoftware.in/api/mt/SendSMS', {
      params: {
        user,
        password,
        senderid: senderId,
        channel: 'trans',
        DCS: 0,
        flashsms: 0,
        number: `91${cleanNumber}`,
        text: message,
        route: '04',
        DLTTemplateId: dltTemplateId,
        PEID: peid,
      },
      timeout: 12000,
    });

    const respStr = String(response.data).toLowerCase();
    const ok = !/(error|fail|invalid|wrong|missing)/.test(respStr);
    await logSystemOp({
      category: 'SMS',
      action: 'SEND_SMS',
      status: ok ? 'SUCCESS' : 'FAILED',
      target: cleanNumber,
      message: String(response.data).slice(0, 250),
    });
    return ok;
  } catch (error: any) {
    console.error(`Failed to send SMS to ${mobileNumber}:`, error?.message || error);
    await logSystemOp({
      category: 'SMS',
      action: 'SEND_SMS',
      status: 'FAILED',
      target: cleanNumber,
      message: error?.message || 'SMS request failed',
    });
    return false;
  }
};
