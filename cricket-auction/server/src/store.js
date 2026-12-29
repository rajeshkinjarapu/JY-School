const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'auction_db.json');

let roomsMap = new Map();
let usersMap = new Map(); // mobile -> user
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
        roomsMap.set(r.code, r);
      }
    }
    for (const u of users) {
      if (u && u.mobile && u.id) {
        usersMap.set(String(u.mobile), u);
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
  return usersMap.get(String(mobile || '')) || null;
}

function getUserById(id) {
  for (const u of usersMap.values()) {
    if (u.id === id) return u;
  }
  return null;
}

function createUser(user) {
  usersMap.set(String(user.mobile), user);
  flushStoreSync();
  return user;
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
  getUserById,
  createUser,
  listUsers,
};
