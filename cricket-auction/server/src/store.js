const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'auction_db.json');

let roomsMap = new Map();
let usersMap = new Map(); // id -> user
let coinTransactions = [];
let coinRequests = [];
let adminCommissionTotal = 0;
let coinSettings = defaultCoinSettings();
let saveTimer = null;

function defaultCoinSettings() {
  return {
    entryFee: 10,
    adminCommissionPct: 5,
    upiId: '',
    payeeName: 'Cricket Auction Live',
    packs: [
      { id: 'p50', coins: 50, priceInr: 49, label: 'Starter Pack' },
      { id: 'p120', coins: 120, priceInr: 99, label: 'Popular Pack' },
      { id: 'p300', coins: 300, priceInr: 199, label: 'Pro Value Pack' },
    ],
  };
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadStore() {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    roomsMap = new Map();
    usersMap = new Map();
    coinTransactions = [];
    coinRequests = [];
    coinSettings = defaultCoinSettings();
    return roomsMap;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed?.rooms) ? parsed.rooms : [];
    const users = Array.isArray(parsed?.users) ? parsed.users : [];
    coinTransactions = Array.isArray(parsed?.coinTransactions) ? parsed.coinTransactions : [];
    coinRequests = Array.isArray(parsed?.coinRequests) ? parsed.coinRequests : [];
    adminCommissionTotal = Math.max(0, Math.floor(Number(parsed?.adminCommissionTotal) || 0));
    const loadedSettings = parsed?.coinSettings && typeof parsed.coinSettings === 'object' ? parsed.coinSettings : {};
    const def = defaultCoinSettings();
    coinSettings = {
      entryFee: Math.max(0, Number(loadedSettings.entryFee ?? def.entryFee) || 0),
      adminCommissionPct: Math.max(0, Math.min(30, Number(loadedSettings.adminCommissionPct ?? def.adminCommissionPct) || 0)),
      upiId: String(loadedSettings.upiId ?? def.upiId).trim(),
      payeeName: String(loadedSettings.payeeName ?? def.payeeName).trim() || def.payeeName,
      packs: Array.isArray(loadedSettings.packs) && loadedSettings.packs.length > 0 ? loadedSettings.packs : def.packs,
    };

    roomsMap = new Map();
    usersMap = new Map();
    for (const r of list) {
      if (r && r.code) {
        // Keep active rooms safely paused on restart so no timer misfires mid-boot
        if (r.status === 'LIVE') {
          r.status = 'PAUSED';
          r.endsAt = null;
        }
        // Online rooms are strictly real-members only (disable any legacy bots)
        if (r.rules) {
          r.rules.enableBots = false;
        }
        if (Array.isArray(r.teams)) {
          for (const t of r.teams) {
            t.isBot = false;
          }
        }
        if (!Array.isArray(r.chargedUsers)) {
          r.chargedUsers = [];
        }
        roomsMap.set(r.code, r);
      }
    }
    for (const u of users) {
      if (u && u.id) {
        if (typeof u.coins !== 'number' || !Number.isFinite(u.coins)) {
          u.coins = 0;
        }
        usersMap.set(String(u.id), u);
      }
    }
    console.log(`[Store] Loaded ${roomsMap.size} room(s), ${usersMap.size} user(s), ${coinRequests.length} coin request(s) from ${DB_FILE}`);
  } catch (err) {
    console.error('[Store] Failed loading store, starting fresh:', err.message);
    roomsMap = new Map();
    usersMap = new Map();
    coinTransactions = [];
    coinRequests = [];
    coinSettings = defaultCoinSettings();
  }
  return roomsMap;
}

function flushStoreSync() {
  ensureDataDir();
  try {
    const payload = {
      updatedAt: Date.now(),
      rooms: Array.from(roomsMap.values()),
      users: Array.from(usersMap.values()),
      coinSettings,
      adminCommissionTotal,
      coinRequests: coinRequests.slice(-1000),
      coinTransactions: coinTransactions.slice(-5000),
    };
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(payload), 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('[Store] Failed writing store:', err.message);
  }
}

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    flushStoreSync();
  }, 400);
}

function getRoom(code) {
  return roomsMap.get(String(code || '').toUpperCase()) || null;
}

function setRoom(room) {
  roomsMap.set(room.code, room);
  scheduleSave();
}

function deleteRoom(code) {
  roomsMap.delete(String(code || '').toUpperCase());
  scheduleSave();
}

function listRooms() {
  return Array.from(roomsMap.values());
}

function getUserByMobile(mobile) {
  const clean = String(mobile || '').trim();
  if (!clean) return null;
  for (const u of usersMap.values()) {
    if (u.mobile && String(u.mobile) === clean) return u;
  }
  return null;
}

function getUserByIdentifier(identifier) {
  const raw = String(identifier || '').trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  const digits = raw.replace(/\D/g, '');
  const normalizedMobile = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;

  for (const u of usersMap.values()) {
    if (u.username && String(u.username).toLowerCase() === lower) return u;
    if (normalizedMobile.length === 10 && u.mobile && String(u.mobile) === normalizedMobile) return u;
  }
  return null;
}

function getUserById(id) {
  return usersMap.get(String(id || '')) || null;
}

function createUser(user) {
  usersMap.set(String(user.id), user);
  flushStoreSync();
  return user;
}

function updateUserRole(id, role) {
  const u = usersMap.get(String(id || ''));
  if (!u) return null;
  u.role = role;
  flushStoreSync();
  return u;
}

function deleteUserById(id) {
  const ok = usersMap.delete(String(id || ''));
  if (ok) flushStoreSync();
  return ok;
}

function listUsers() {
  return Array.from(usersMap.values());
}

// ── Coins Wallet, Ledger, Requests & Settings ──
function getCoinSettings() {
  return {
    ...coinSettings,
    packs: Array.isArray(coinSettings.packs) ? coinSettings.packs : defaultCoinSettings().packs,
  };
}

function updateCoinSettings(patch = {}) {
  if (patch.upiId !== undefined) coinSettings.upiId = String(patch.upiId || '').trim();
  if (patch.payeeName !== undefined) {
    const clean = String(patch.payeeName || '').trim();
    if (clean) coinSettings.payeeName = clean;
  }
  if (patch.entryFee !== undefined) {
    const fee = Math.floor(Number(patch.entryFee));
    if (Number.isFinite(fee) && fee >= 0 && fee <= 1000) coinSettings.entryFee = fee;
  }
  if (patch.adminCommissionPct !== undefined) {
    const pct = Math.floor(Number(patch.adminCommissionPct));
    if (Number.isFinite(pct) && pct >= 0 && pct <= 30) coinSettings.adminCommissionPct = pct;
  }
  if (Array.isArray(patch.packs) && patch.packs.length > 0) {
    coinSettings.packs = patch.packs
      .filter((p) => p && Number(p.coins) > 0 && Number(p.priceInr) >= 0)
      .slice(0, 6)
      .map((p, idx) => ({
        id: String(p.id || `pack-${idx + 1}`),
        coins: Math.floor(Number(p.coins)),
        priceInr: Math.floor(Number(p.priceInr)),
        label: String(p.label || `${Math.floor(Number(p.coins))} Coins`).trim(),
      }));
  }
  flushStoreSync();
  return getCoinSettings();
}

function getUserCoins(userId) {
  const u = usersMap.get(String(userId || ''));
  if (!u) return 0;
  return Math.max(0, Math.floor(Number(u.coins) || 0));
}

function adjustUserCoins(userId, rawDelta, meta = {}) {
  const u = usersMap.get(String(userId || ''));
  if (!u) return { ok: false, reason: 'User not found.' };
  const delta = Math.round(Number(rawDelta) || 0);
  const current = Math.max(0, Math.floor(Number(u.coins) || 0));
  const next = current + delta;
  if (next < 0) {
    return { ok: false, reason: `Insufficient coins. Available: ${current} coins.` };
  }
  u.coins = next;
  const tx = {
    id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userId: u.id,
    type: String(meta.type || (delta >= 0 ? 'ADMIN_CREDIT' : 'ADMIN_DEBIT')),
    amount: delta,
    balanceAfter: next,
    ref: String(meta.ref || ''),
    note: String(meta.note || '').trim(),
    createdBy: String(meta.createdBy || 'System'),
    createdAt: Date.now(),
  };
  coinTransactions.push(tx);
  if (coinTransactions.length > 5000) {
    coinTransactions = coinTransactions.slice(-5000);
  }
  flushStoreSync();
  return { ok: true, coins: next, user: u, transaction: tx };
}

function listUserTransactions(userId, limit = 50) {
  return coinTransactions
    .filter((t) => t.userId === String(userId || ''))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, limit);
}

function createCoinRequest(reqObj) {
  coinRequests.push(reqObj);
  if (coinRequests.length > 1000) {
    coinRequests = coinRequests.slice(-1000);
  }
  flushStoreSync();
  return reqObj;
}

function getCoinRequestById(id) {
  return coinRequests.find((r) => r.id === String(id || '')) || null;
}

function listCoinRequests(userId = null) {
  const list = userId
    ? coinRequests.filter((r) => r.userId === String(userId))
    : coinRequests;
  return [...list].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

function saveCoinRequest(_reqObj) {
  flushStoreSync();
}

function getAdminCommissionTotal() {
  return adminCommissionTotal;
}

function recordAdminCommission(amount, ref = '', note = '') {
  const clean = Math.max(0, Math.floor(Number(amount) || 0));
  if (clean <= 0) return adminCommissionTotal;
  adminCommissionTotal += clean;
  coinTransactions.push({
    id: `tx-comm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId: 'PLATFORM_ADMIN',
    type: 'ADMIN_COMMISSION',
    amount: clean,
    balanceAfter: adminCommissionTotal,
    ref: String(ref || ''),
    note: String(note || `Platform commission (${clean} coins)`),
    createdBy: 'System',
    createdAt: Date.now(),
  });
  flushStoreSync();
  return adminCommissionTotal;
}

module.exports = {
  loadStore,
  flushStoreSync,
  scheduleSave,
  getRoom,
  setRoom,
  deleteRoom,
  listRooms,
  getUserByMobile,
  getUserByIdentifier,
  getUserById,
  createUser,
  updateUserRole,
  deleteUserById,
  listUsers,
  getCoinSettings,
  updateCoinSettings,
  getUserCoins,
  adjustUserCoins,
  listUserTransactions,
  createCoinRequest,
  getCoinRequestById,
  listCoinRequests,
  saveCoinRequest,
  getAdminCommissionTotal,
  recordAdminCommission,
};
