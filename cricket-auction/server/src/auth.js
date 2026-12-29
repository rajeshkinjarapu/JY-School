const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const SECRET_FILE = path.join(DATA_DIR, 'secret.key');
const ADMIN_SECRET_CODE = String(process.env.ADMIN_SECRET_CODE || '2026').trim();
const DEFAULT_ADMIN_USERNAME = String(process.env.DEFAULT_ADMIN_USERNAME || 'rajeshkinjarapu').trim().toLowerCase();
const DEFAULT_ADMIN_PIN = String(process.env.DEFAULT_ADMIN_PIN || '2026').trim();
const DEFAULT_ADMIN_NAME = 'Rajesh Kinjarapu';
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

let cachedSecret = null;

function getSecret() {
  if (cachedSecret) return cachedSecret;
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.trim().length >= 16) {
    cachedSecret = process.env.AUTH_SECRET.trim();
    return cachedSecret;
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(SECRET_FILE)) {
    const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
    if (existing.length >= 32) {
      cachedSecret = existing;
      return cachedSecret;
    }
  }
  cachedSecret = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, cachedSecret, 'utf8');
  return cachedSecret;
}

function normalizeMobile(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

function isValidMobile(mobile) {
  return /^\d{10}$/.test(String(mobile || ''));
}

function isValidPin(pin) {
  return /^\d{4,6}$/.test(String(pin || ''));
}

function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(pin), salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPin(pin, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(String(pin), salt, 32);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function b64urlEncode(str) {
  return Buffer.from(str, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function b64urlDecode(str) {
  let s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4 !== 0) s += '=';
  return Buffer.from(s, 'base64').toString('utf8');
}

function signToken(user) {
  const payload = {
    uid: user.id,
    mobile: user.mobile,
    name: user.name,
    role: user.role,
    iat: Date.now(),
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const body = b64urlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(body)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.trim().split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getSecret())
    .update(body)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(b64urlDecode(body));
    if (!payload || !payload.uid || !payload.role) return null;
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch (_) {
    return null;
  }
}

function sanitizeUser(user) {
  return {
    id: user.id,
    username: user.username || null,
    name: user.name,
    mobile: user.mobile,
    role: user.role,
    coins: Math.max(0, Math.floor(Number(user.coins) || 0)),
    isDefaultAdmin: Boolean(user.isDefaultAdmin),
    createdAt: user.createdAt,
  };
}

function seedDefaultAdmin(store) {
  const existing = store.getUserByIdentifier(DEFAULT_ADMIN_USERNAME);
  if (existing) {
    let changed = false;
    if (existing.role !== 'ADMIN') {
      existing.role = 'ADMIN';
      changed = true;
    }
    if (!existing.isDefaultAdmin) {
      existing.isDefaultAdmin = true;
      changed = true;
    }
    if (!existing.username) {
      existing.username = DEFAULT_ADMIN_USERNAME;
      changed = true;
    }
    if (changed) store.flushStoreSync();
    return existing;
  }

  const adminUser = {
    id: 'u-admin-rajeshkinjarapu',
    username: DEFAULT_ADMIN_USERNAME,
    name: DEFAULT_ADMIN_NAME,
    mobile: '',
    role: 'ADMIN',
    isDefaultAdmin: true,
    pinHash: hashPin(DEFAULT_ADMIN_PIN),
    createdAt: Date.now(),
  };
  store.createUser(adminUser);
  console.log(`[Auth] Seeded default Admin account: ${DEFAULT_ADMIN_USERNAME}`);
  return adminUser;
}

function getBearerToken(req) {
  const authHeader = String(req.headers?.authorization || '');
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

function getAuthUserFromReq(req) {
  const token = getBearerToken(req);
  if (!token) return null;
  return verifyToken(token);
}

function requireAuth(req, res, next) {
  const user = getAuthUserFromReq(req);
  if (!user) {
    return res.status(401).json({ ok: false, message: 'Login required. Please sign in again.' });
  }
  req.user = user;
  return next();
}

function requireAdmin(req, res, next) {
  const user = getAuthUserFromReq(req);
  if (!user) {
    return res.status(401).json({ ok: false, message: 'Login required. Please sign in again.' });
  }
  if (user.role !== 'ADMIN') {
    return res.status(403).json({ ok: false, message: 'Admin permission required for this action.' });
  }
  req.user = user;
  return next();
}

module.exports = {
  ADMIN_SECRET_CODE,
  DEFAULT_ADMIN_USERNAME,
  DEFAULT_ADMIN_PIN,
  normalizeMobile,
  isValidMobile,
  isValidPin,
  hashPin,
  verifyPin,
  signToken,
  verifyToken,
  sanitizeUser,
  seedDefaultAdmin,
  getAuthUserFromReq,
  requireAuth,
  requireAdmin,
};
