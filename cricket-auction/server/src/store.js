const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'auction_db.json');

let roomsMap = new Map();
let usersMap = new Map(); // id -> user
let saveTimer = null;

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
    return roomsMap;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed?.rooms) ? parsed.rooms : [];
    const users = Array.isArray(parsed?.users) ? parsed.users : [];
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
        roomsMap.set(r.code, r);
      }
    }
    for (const u of users) {
      if (u && u.id) {
        usersMap.set(String(u.id), u);
      }
    }
    console.log(`[Store] Loaded ${roomsMap.size} room(s) and ${usersMap.size} user(s) from ${DB_FILE}`);
  } catch (err) {
    console.error('[Store] Failed loading store, starting fresh:', err.message);
    roomsMap = new Map();
    usersMap = new Map();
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
};
