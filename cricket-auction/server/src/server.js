const express = require('express');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { execFile } = require('child_process');
const http = require('http');
const path = require('path');
const cors = require('cors');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');

const store = require('./store');
const engine = require('./auctionEngine');
const auth = require('./auth');
const { IPL_TEAMS, IPL_PLAYERS, CUSTOM_TOURNAMENT_TEAMS } = require('./data/iplPreset');

const PORT = parseInt(process.env.PORT || '20100', 10);

store.loadStore();
auth.seedDefaultAdmin(store);

// Cache player portrait URLs from Wikipedia to avoid repeated lookups (failure retries after 10 min)
const photoUrlCache = new Map(); // key -> { url: string | null, ts: number }
const photoBytesCache = new Map(); // nameKey -> { buf, contentType, ts }
const AUTO_PHOTOS_CACHE_DIR = path.join(__dirname, '..', 'data', 'player_photos_cache');
const PHOTO_HEADERS = {
  'User-Agent': 'CricketAuctionLive/1.0 (https://github.com/rajeshkinjarapu/JY-School)',
  Accept: 'application/json',
};

// Known Wikipedia title aliases for abbreviated/alternate IPL player names
const WIKI_NAME_ALIASES = {
  'varun chakravarthy': ['Varun Chakaravarthy', 'Varun Chakravarthy'],
  'dwayne pretorius': ['Dwaine Pretorius'],
  'ks bharat': ['Srikar Bharat', 'K. S. Bharat'],
  'allah ghazanfar': ['Allah Mohammad Ghazanfar', 'AM Ghazanfar'],
  'digvesh singh rathi': ['Digvesh Rathi', 'Digvesh Singh Rathi'],
  't natarajan': ['Thangarasu Natarajan', 'T. Natarajan'],
  'rasikh salam': ['Rasikh Salam', 'Rasikh Dar'],
  'mitchell santner': ['Mitchell Santner'],
  'daryl mitchell': ['Daryl Mitchell (cricketer)'],
  'anrich nortje': ['Anrich Nortje'],
  'kusal mendis': ['Kusal Mendis'],
  'pathum nissanka': ['Pathum Nissanka'],
  'tim david': ['Tim David'],
  'tristan stubbs': ['Tristan Stubbs'],
  'shardul thakur': ['Shardul Thakur'],
  'maheesh theekshana': ['Maheesh Theekshana'],
  'alzarri joseph': ['Alzarri Joseph'],
  'rahmanullah gurbaz': ['Rahmanullah Gurbaz'],
  'dewald brevis': ['Dewald Brevis'],
  'finn allen': ['Finn Allen (cricketer)'],
  'rovman powell': ['Rovman Powell'],
  'naveen-ul-haq': ['Naveen-ul-Haq'],
  'romario shepherd': ['Romario Shepherd'],
  'azmatullah omarzai': ['Azmatullah Omarzai'],
  'matheesha pathirana': ['Matheesha Pathirana'],
  'ravi bishnoi': ['Ravi Bishnoi'],
  'rajat patidar': ['Rajat Patidar'],
  'riyan parag': ['Riyan Parag'],
  'nitish rana': ['Nitish Rana'],
  'sandeep sharma': ['Sandeep Sharma'],
  'rahul chahar': ['Rahul Chahar'],
  'deepak hooda': ['Deepak Hooda'],
  'avesh khan': ['Avesh Khan'],
  'mukesh kumar': ['Mukesh Kumar (cricketer)'],
  'harshit rana': ['Harshit Rana'],
  'mayank yadav': ['Mayank Yadav'],
  'noor ahmad': ['Noor Ahmad'],
  'shashank singh': ['Shashank Singh'],
  'nehal wadhera': ['Nehal Wadhera'],
  'abhishek porel': ['Abhishek Porel'],
  'prabhsimran singh': ['Prabhsimran Singh'],
  'rahul tewatia': ['Rahul Tewatia'],
  'rahul tripathi': ['Rahul Tripathi'],
  'harpreet brar': ['Harpreet Brar'],
  'mohsin khan': ['Mohsin Khan (cricketer)'],
  'yash dayal': ['Yash Dayal'],
  'yash thakur': ['Yash Thakur'],
  'akash madhwal': ['Akash Madhwal'],
  'vaibhav arora': ['Vaibhav Arora'],
  'mayank markande': ['Mayank Markande'],
  'chetan sakariya': ['Chetan Sakariya'],
  'simarjeet singh': ['Simarjeet Singh'],
  'vyshak vijaykumar': ['Vijaykumar Vyshak', 'Vyshak Vijaykumar'],
  'vidwath kaverappa': ['Vidwath Kaverappa'],
  'shivam mavi': ['Shivam Mavi'],
  'navdeep saini': ['Navdeep Saini'],
  'kuldip sen': ['Kuldeep Sen', 'Kuldip Sen'],
  'anuj rawat': ['Anuj Rawat'],
  'vishnu vinod': ['Vishnu Vinod'],
  'kumar kushagra': ['Kumar Kushagra'],
  'abdul samad': ['Abdul Samad (cricketer)'],
  'abhinav manohar': ['Abhinav Manohar'],
  'yash dhull': ['Yash Dhull'],
  'priyam garg': ['Priyam Garg'],
  'ayush badoni': ['Ayush Badoni'],
  'ashutosh sharma': ['Ashutosh Sharma (cricketer)'],
  'angkrish raghuvanshi': ['Angkrish Raghuvanshi'],
  'mahipal lomror': ['Mahipal Lomror'],
  'ramandeep singh': ['Ramandeep Singh (cricketer)'],
  'naman dhir': ['Naman Dhir'],
  'swapnil singh': ['Swapnil Singh'],
  'lalit yadav': ['Lalit Yadav (Delhi cricketer)'],
  'rishi dhawan': ['Rishi Dhawan'],
  'rajvardhan hangargekar': ['Rajvardhan Hangargekar'],
  'krishnappa gowtham': ['Krishnappa Gowtham'],
  'arshad khan': ['Arshad Khan (Indian cricketer)'],
  'nuwan thushara': ['Nuwan Thushara'],
  'priyansh arya': ['Priyansh Arya'],
  'uday saharan': ['Uday Saharan'],
  'siddharth joon': ['Siddharth Joon'],
  'bailapudi yeswanth': ['Bailapudi Yeswanth'],
  'prince yadav': ['Prince Yadav (cricketer)', 'Prince Yadav'],
  'ashwin hebbar': ['Ashwin Hebbar'],
  'satyanarayana raju': ['Satyanarayana Raju', 'Penumatsa Venkata Satyanarayana Raju'],
  'sdnv prasad': ['SDNV Prasad', 'S. D. N. V. Prasad', 'Seeram Venkata Rahul'],
  'shaik rasheed': ['Shaik Rasheed'],
  'tripurana vijay': ['Tripurana Vijay'],
  'pyla avinash': ['Pyla Avinash'],
  'ricky bhui': ['Ricky Bhui'],
};

function ensureAutoPhotosCacheDir() {
  if (!fs.existsSync(AUTO_PHOTOS_CACHE_DIR)) {
    fs.mkdirSync(AUTO_PHOTOS_CACHE_DIR, { recursive: true });
  }
}

function findAutoCachedPhoto(name) {
  ensureAutoPhotosCacheDir();
  const slug = slugPlayerName(name);
  if (!slug) return null;
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    const fp = path.join(AUTO_PHOTOS_CACHE_DIR, `${slug}.${ext}`);
    if (fs.existsSync(fp)) {
      const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
      return { fp, mime };
    }
  }
  return null;
}

function saveAutoCachedPhoto(name, buf, contentType) {
  try {
    ensureAutoPhotosCacheDir();
    const slug = slugPlayerName(name);
    if (!slug || !buf || !buf.length) return;
    const ct = String(contentType || '').toLowerCase();
    const ext = ct.includes('png') ? 'png' : ct.includes('webp') ? 'webp' : 'jpg';
    const fp = path.join(AUTO_PHOTOS_CACHE_DIR, `${slug}.${ext}`);
    fs.writeFileSync(fp, buf);
  } catch (_) {}
}

async function fetchWikiSummaryThumb(title) {
  try {
    const apiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(String(title).trim().replace(/\s+/g, '_'))}`;
    const r = await fetch(apiUrl, { headers: PHOTO_HEADERS });
    if (!r.ok) return null;
    const data = await r.json();
    // Skip disambiguation pages so we never show wrong images
    if (data?.type === 'disambiguation') return null;
    return data?.thumbnail?.source || data?.originalimage?.source || null;
  } catch (_) {
    return null;
  }
}

async function searchWikiCricketerThumb(playerName) {
  try {
    const q = `${playerName.trim()} cricketer`;
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=5&prop=pageimages|description&piprop=thumbnail&pithumbsize=480&format=json`;
    const r = await fetch(searchUrl, { headers: PHOTO_HEADERS });
    if (!r.ok) return null;
    const data = await r.json();
    const pages = Object.values(data?.query?.pages || {});
    if (pages.length === 0) return null;
    // Prefer cricketer pages that have a thumbnail image
    const surname = playerName.trim().toLowerCase().split(/\s+/).pop() || '';
    const scorePage = (p) => {
      const t = String(p.title || '').toLowerCase();
      const d = String(p.description || '').toLowerCase();
      return (t.includes(surname) ? 3 : 0) + (d.includes('cricketer') ? 2 : 0) - (Number(p.index) || 10) * 0.1;
    };
    const ranked = pages
      .filter((p) => p?.thumbnail?.source)
      .sort((a, b) => scorePage(b) - scorePage(a));
    return ranked[0]?.thumbnail?.source || null;
  } catch (_) {
    return null;
  }
}

async function resolveWikiThumb(playerName) {
  const key = String(playerName || '').trim().toLowerCase();
  if (!key) return null;
  const cached = photoUrlCache.get(key);
  if (cached) {
    // Cache hits for 24h; retry misses after 10 minutes
    const ttl = cached.url ? 24 * 60 * 60 * 1000 : 10 * 60 * 1000;
    if (Date.now() - cached.ts < ttl) return cached.url;
  }

  const clean = playerName.trim();
  const aliases = WIKI_NAME_ALIASES[key] || [];
  const candidates = Array.from(new Set([
    ...aliases,
    clean,
    `${clean} (cricketer)`,
  ]));

  for (const title of candidates) {
    const thumb = await fetchWikiSummaryThumb(title);
    if (thumb) {
      photoUrlCache.set(key, { url: thumb, ts: Date.now() });
      return thumb;
    }
  }

  // Fallback: Wikipedia Search API with pageimages (catches middle names & alternate spellings!)
  const searched = await searchWikiCricketerThumb(clean);
  photoUrlCache.set(key, { url: searched, ts: Date.now() });
  return searched;
}

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use((req, res, next) => {
  if (req.path === '/api/admin/player-photo') return next();
  return express.json({ limit: '5mb' })(req, res, next);
});
app.use(express.static(path.join(__dirname, '..', 'public')));

// Persistent custom player photo storage (lives inside data/ so deploys NEVER wipe uploads!)
const CUSTOM_PHOTOS_DIR = path.join(__dirname, '..', 'data', 'player_photos');
const customPhotoVersions = new Map(); // lowerName -> timestamp ms
function ensureCustomPhotosDir() {
  if (!fs.existsSync(CUSTOM_PHOTOS_DIR)) {
    fs.mkdirSync(CUSTOM_PHOTOS_DIR, { recursive: true });
  }
}
function slugPlayerName(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
function findCustomPhotoFile(name) {
  ensureCustomPhotosDir();
  const slug = slugPlayerName(name);
  if (!slug) return null;
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    const fp = path.join(CUSTOM_PHOTOS_DIR, `${slug}.${ext}`);
    if (fs.existsSync(fp)) {
      const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
      return { fp, mime, ext };
    }
  }
  return null;
}
function loadCustomPhotoManifest() {
  ensureCustomPhotosDir();
  customPhotoVersions.clear();
  try {
    const manifestPath = path.join(CUSTOM_PHOTOS_DIR, 'manifest.json');
    if (fs.existsSync(manifestPath)) {
      const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          if (v) customPhotoVersions.set(String(k).toLowerCase(), Number(v) || Date.now());
        }
      }
    }
  } catch (_) {}
}
function saveCustomPhotoManifest() {
  ensureCustomPhotosDir();
  try {
    const obj = {};
    for (const [k, v] of customPhotoVersions.entries()) obj[k] = v;
    fs.writeFileSync(path.join(CUSTOM_PHOTOS_DIR, 'manifest.json'), JSON.stringify(obj, null, 2));
  } catch (_) {}
}
loadCustomPhotoManifest();

function compressPlayerPhotoViaPython(inputPath, outputPath) {
  return new Promise((resolve) => {
    const py = [
      'import sys',
      'from PIL import Image, ImageOps',
      'src, dst = sys.argv[1], sys.argv[2]',
      'img = Image.open(src)',
      'img = ImageOps.exif_transpose(img)',
      'if img.mode in ("RGBA", "LA", "P"):',
      '    bg = Image.new("RGB", img.size, (255, 255, 255))',
      '    if img.mode == "P": img = img.convert("RGBA")',
      '    bg.paste(img, mask=img.split()[-1] if img.mode in ("RGBA","LA") else None)',
      '    img = bg',
      'else:',
      '    img = img.convert("RGB")',
      'tw, th = 360, 440',
      'sw, sh = img.size',
      'scale = max(tw / sw, th / sh)',
      'nw, nh = max(tw, int(sw * scale)), max(th, int(sh * scale))',
      'img = img.resize((nw, nh), Image.Resampling.LANCZOS)',
      'left = max(0, (nw - tw) // 2)',
      'top = max(0, int((nh - th) * 0.15))',
      'img = img.crop((left, top, left + tw, top + th))',
      'img.save(dst, "JPEG", quality=80, optimize=True)',
    ].join('\n');
    execFile('python3', ['-c', py, inputPath, outputPath], { timeout: 15000 }, (err) => {
      resolve(!err && fs.existsSync(outputPath));
    });
  });
}

const server = http.createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 1e6, // 1 MB max for lightweight push-to-talk voice notes
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Bounded in-memory voice clip cache (NEVER written to auction_db.json!)
const voiceClips = new Map(); // id -> { buf, contentType, ts }
const MAX_VOICE_CLIPS = 200;
const MAX_VOICE_BYTES = 350 * 1024; // 350 KB cap (~15s opus/aac)
const VOICE_TTL_MS = 60 * 60 * 1000; // 1 hour

function pruneVoiceClips() {
  const now = Date.now();
  for (const [id, entry] of voiceClips.entries()) {
    if (now - entry.ts > VOICE_TTL_MS) voiceClips.delete(id);
  }
  while (voiceClips.size > MAX_VOICE_CLIPS) {
    const oldest = voiceClips.keys().next().value;
    if (!oldest) break;
    voiceClips.delete(oldest);
  }
}

app.get('/api/voice-clips/:id', (req, res) => {
  pruneVoiceClips();
  const id = String(req.params.id || '').trim();
  const entry = voiceClips.get(id);
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (!entry) {
    return res.status(404).json({ ok: false, message: 'Voice clip expired or not found.' });
  }
  res.setHeader('Content-Type', entry.contentType || 'audio/mp4');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  return res.send(entry.buf);
});

// Real-time presence helpers (online/offline tracking with 4s reconnect grace)
const disconnectGraceTimers = new Map(); // `${roomCode}:${uid}` -> timeout
const announcedOfflineUsers = new Set(); // `${roomCode}:${uid}`

function getOnlineUserIds(roomCode) {
  const code = String(roomCode || '').toUpperCase();
  const roomSet = io.sockets.adapter.rooms.get(code);
  if (!roomSet || roomSet.size === 0) return [];
  const ids = new Set();
  for (const sid of roomSet) {
    const s = io.sockets.sockets.get(sid);
    if (!s) continue;
    const uid = s.data?.user?.uid || s.data?.clientId;
    if (uid) ids.add(String(uid));
  }
  return Array.from(ids);
}

const emitRoom = (room) => {
  const snap = engine.getRoomSnapshot(room);
  snap.onlineUserIds = getOnlineUserIds(room.code);
  io.to(room.code).emit('room:state', snap);
};

// ─────────────────────────────────────────────────────────────────────────────
// REST API
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'cricket-auction-server',
    port: PORT,
    roomsActive: store.listRooms().length,
    usersCount: store.listUsers().length,
    serverTime: Date.now(),
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// AUTHENTICATION API (Role-based: ADMIN / PLAYER)
// ─────────────────────────────────────────────────────────────────────────────

const WELCOME_BONUS_COINS = 1000;

app.post('/api/auth/register', (req, res) => {
  const rawName = String(req.body?.name || '').trim();
  const mobile = auth.normalizeMobile(req.body?.mobile);
  const pin = String(req.body?.pin || '').trim();
  // Self-registration is strictly PLAYER-only and protected by a 4-6 digit PIN.
  const role = 'PLAYER';

  if (rawName.length < 2) {
    return res.status(400).json({ ok: false, message: 'Please enter your full name (min 2 characters).' });
  }
  if (!auth.isValidMobile(mobile)) {
    return res.status(400).json({ ok: false, message: 'Please enter a valid 10-digit mobile number.' });
  }
  if (!auth.isValidPin(pin)) {
    return res.status(400).json({ ok: false, message: 'Please create a 4 to 6 digit numeric PIN.' });
  }
  if (store.getUserByMobile(mobile)) {
    return res.status(409).json({ ok: false, message: 'This mobile number is already registered. Please sign in.' });
  }

  const user = {
    id: `u-${uuidv4()}`,
    name: rawName,
    mobile,
    role,
    coins: 0,
    pinHash: auth.hashPin(pin),
    createdAt: Date.now(),
  };
  store.createUser(user);
  store.adjustUserCoins(user.id, WELCOME_BONUS_COINS, {
    type: 'WELCOME_BONUS',
    ref: 'SIGNUP',
    note: `Free Welcome Bonus on registration (${WELCOME_BONUS_COINS} Coins)`,
    createdBy: 'System',
  });

  const token = auth.signToken(user);
  return res.status(201).json({
    ok: true,
    token,
    welcomeBonus: WELCOME_BONUS_COINS,
    user: auth.sanitizeUser(user),
  });
});

app.post('/api/auth/login', (req, res) => {
  const identifier = String(req.body?.identifier || req.body?.mobile || req.body?.username || '').trim();
  const pin = String(req.body?.pin || '').trim();

  if (!identifier) {
    return res.status(400).json({ ok: false, message: 'Please enter your mobile number.' });
  }

  const user = store.getUserByIdentifier(identifier);
  if (!user) {
    return res.status(401).json({ ok: false, message: 'Account not found. Please register first.' });
  }

  if (user.pinHash) {
    if (!pin) {
      return res.status(401).json({ ok: false, requirePin: true, message: 'Please enter your 4-6 digit PIN.' });
    }
    if (!auth.verifyPin(pin, user.pinHash)) {
      return res.status(401).json({ ok: false, requirePin: true, message: 'Invalid PIN. Please try again.' });
    }
  } else {
    // Graceful migration for legacy pre-PIN player accounts
    if (!pin) {
      return res.status(401).json({ ok: false, requirePin: true, message: 'Set a 4-6 digit PIN to secure your wallet.' });
    }
    if (!auth.isValidPin(pin)) {
      return res.status(400).json({ ok: false, requirePin: true, message: 'PIN must be 4 to 6 digits.' });
    }
    user.pinHash = auth.hashPin(pin);
    store.flushStoreSync();
  }

  const token = auth.signToken(user);
  return res.json({ ok: true, token, user: auth.sanitizeUser(user) });
});

app.get('/api/auth/me', auth.requireAuth, (req, res) => {
  const user = store.getUserById(req.user.uid);
  if (!user) {
    return res.status(401).json({ ok: false, message: 'Account not found. Please register again.' });
  }
  return res.json({ ok: true, user: auth.sanitizeUser(user) });
});

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN USER MANAGEMENT API
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/admin/users', auth.requireAdmin, (_req, res) => {
  const users = store
    .listUsers()
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .map((u) => auth.sanitizeUser(u));
  const admins = users.filter((u) => u.role === 'ADMIN').length;
  const players = users.filter((u) => u.role === 'PLAYER').length;
  res.json({
    ok: true,
    counts: { total: users.length, admins, players },
    users,
  });
});

app.patch('/api/admin/users/:id/role', auth.requireAdmin, (req, res) => {
  const targetId = String(req.params.id || '').trim();
  const nextRole = String(req.body?.role || '').trim().toUpperCase();
  if (nextRole !== 'ADMIN' && nextRole !== 'PLAYER') {
    return res.status(400).json({ ok: false, message: 'Invalid role. Choose ADMIN or PLAYER.' });
  }
  const target = store.getUserById(targetId);
  if (!target) {
    return res.status(404).json({ ok: false, message: 'User not found.' });
  }
  if (target.isDefaultAdmin && nextRole !== 'ADMIN') {
    return res.status(403).json({ ok: false, message: 'Default Admin role cannot be downgraded.' });
  }
  if (target.id === req.user.uid && nextRole !== 'ADMIN') {
    return res.status(400).json({ ok: false, message: 'You cannot remove your own Admin role.' });
  }
  const updated = store.updateUserRole(targetId, nextRole);
  res.json({ ok: true, user: auth.sanitizeUser(updated) });
});

app.patch('/api/admin/users/:id', auth.requireAdmin, (req, res) => {
  const targetId = String(req.params.id || '').trim();
  const target = store.getUserById(targetId);
  if (!target) {
    return res.status(404).json({ ok: false, message: 'User not found.' });
  }

  const patch = {};

  if (req.body?.name !== undefined) {
    const cleanName = String(req.body.name || '').trim();
    if (cleanName.length < 2) {
      return res.status(400).json({ ok: false, message: 'Name must be at least 2 characters.' });
    }
    patch.name = cleanName.slice(0, 60);
  }

  if (req.body?.mobile !== undefined) {
    const mobile = auth.normalizeMobile(req.body.mobile);
    if (!auth.isValidMobile(mobile)) {
      return res.status(400).json({ ok: false, message: 'Enter a valid 10-digit mobile number.' });
    }
    const existing = store.getUserByMobile(mobile);
    if (existing && existing.id !== target.id) {
      return res.status(409).json({ ok: false, message: 'This mobile number is already used by another account.' });
    }
    patch.mobile = mobile;
  }

  if (req.body?.role !== undefined) {
    const nextRole = String(req.body.role || '').trim().toUpperCase();
    if (nextRole !== 'ADMIN' && nextRole !== 'PLAYER') {
      return res.status(400).json({ ok: false, message: 'Invalid role. Choose ADMIN or PLAYER.' });
    }
    if (target.isDefaultAdmin && nextRole !== 'ADMIN') {
      return res.status(403).json({ ok: false, message: 'Default Admin role cannot be downgraded.' });
    }
    if (target.id === req.user.uid && nextRole !== 'ADMIN') {
      return res.status(400).json({ ok: false, message: 'You cannot remove your own Admin role.' });
    }
    patch.role = nextRole;
  }

  const rawPin = req.body?.newPin !== undefined ? String(req.body.newPin || '').trim() : '';
  if (rawPin.length > 0) {
    if (!auth.isValidPin(rawPin)) {
      return res.status(400).json({ ok: false, message: 'PIN must be 4 to 6 numeric digits.' });
    }
    patch.pinHash = auth.hashPin(rawPin);
  }

  if (Object.keys(patch).length === 0) {
    return res.status(400).json({ ok: false, message: 'No changes provided.' });
  }

  const updated = store.updateUserProfile(targetId, patch);
  return res.json({
    ok: true,
    user: auth.sanitizeUser(updated),
    message: `Updated ${updated.name} successfully.`,
  });
});

app.post('/api/admin/users', auth.requireAdmin, (req, res) => {
  const rawName = String(req.body?.name || '').trim().slice(0, 60);
  const mobile = auth.normalizeMobile(req.body?.mobile);
  const pin = String(req.body?.pin || '').trim();
  const rawRole = String(req.body?.role || 'PLAYER').trim().toUpperCase();
  const role = rawRole === 'ADMIN' ? 'ADMIN' : 'PLAYER';

  if (rawName.length < 2) {
    return res.status(400).json({ ok: false, message: 'Name must be at least 2 characters.' });
  }
  if (!auth.isValidMobile(mobile)) {
    return res.status(400).json({ ok: false, message: 'Enter a valid 10-digit mobile number.' });
  }
  if (!auth.isValidPin(pin)) {
    return res.status(400).json({ ok: false, message: 'PIN must be 4 to 6 numeric digits.' });
  }
  if (store.getUserByMobile(mobile)) {
    return res.status(409).json({ ok: false, message: 'This mobile number is already registered.' });
  }

  const user = {
    id: `u-${uuidv4()}`,
    name: rawName,
    mobile,
    role,
    coins: 0,
    pinHash: auth.hashPin(pin),
    createdAt: Date.now(),
  };
  store.createUser(user);
  if (role === 'PLAYER') {
    store.adjustUserCoins(user.id, WELCOME_BONUS_COINS, {
      type: 'WELCOME_BONUS',
      ref: 'SIGNUP',
      note: `Free Welcome Bonus on registration (${WELCOME_BONUS_COINS} Coins)`,
      createdBy: req.user.name || 'System',
    });
  }
  return res.status(201).json({
    ok: true,
    user: auth.sanitizeUser(user),
    message: role === 'PLAYER'
      ? `Created ${role} account for ${rawName} with ${WELCOME_BONUS_COINS} free welcome coins.`
      : `Created ${role} account for ${rawName}.`,
  });
});

app.delete('/api/admin/users/:id', auth.requireAdmin, (req, res) => {
  const targetId = String(req.params.id || '').trim();
  const target = store.getUserById(targetId);
  if (!target) {
    return res.status(404).json({ ok: false, message: 'User not found.' });
  }
  if (target.isDefaultAdmin) {
    return res.status(403).json({ ok: false, message: 'Default Admin account cannot be deleted.' });
  }
  if (target.id === req.user.uid) {
    return res.status(400).json({ ok: false, message: 'You cannot delete your own logged-in account.' });
  }
  store.deleteUserById(targetId);
  res.json({ ok: true, id: targetId, message: `User ${target.name} deleted.` });
});

// ─────────────────────────────────────────────────────────────────────────────
// COINS WALLET, TOP-UP REQUESTS & ADMIN APPROVAL API
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/wallet/me', auth.requireAuth, (req, res) => {
  const user = store.getUserById(req.user.uid);
  if (!user) return res.status(404).json({ ok: false, message: 'User not found.' });
  const settings = store.getCoinSettings();
  res.json({
    ok: true,
    coins: store.getUserCoins(user.id),
    entryFee: settings.entryFee,
    transferFeePct: settings.transferFeePct ?? 0,
    isAdmin: user.role === 'ADMIN',
    settings,
    requests: store.listCoinRequests(user.id).slice(0, 30),
    transactions: store.listUserTransactions(user.id, 40),
  });
});

// ── Person-to-Person (P2P) Coins Transfer by Mobile Number ──
app.get('/api/coins/lookup-user', auth.requireAuth, (req, res) => {
  const mobile = auth.normalizeMobile(req.query.mobile);
  if (!auth.isValidMobile(mobile)) {
    return res.status(400).json({ ok: false, message: 'Enter a valid 10-digit mobile number.' });
  }
  const target = store.getUserByMobile(mobile);
  if (!target) {
    return res.status(404).json({ ok: false, message: 'No registered player found with this mobile number.' });
  }
  if (target.id === req.user.uid) {
    return res.status(400).json({ ok: false, message: 'You cannot transfer coins to your own number.' });
  }
  const masked = `XXXXXX${mobile.slice(-4)}`;
  return res.json({
    ok: true,
    recipient: {
      name: target.name,
      maskedMobile: masked,
      role: target.role,
    },
  });
});

app.post('/api/coins/transfer', auth.requireAuth, (req, res) => {
  const sender = store.getUserById(req.user.uid);
  if (!sender) return res.status(404).json({ ok: false, message: 'Account not found.' });

  const mobile = auth.normalizeMobile(req.body?.mobile);
  const amount = Math.floor(Number(req.body?.amount) || 0);
  const pin = String(req.body?.pin || '').trim();
  const note = String(req.body?.note || '').trim().slice(0, 80);

  if (!auth.isValidMobile(mobile)) {
    return res.status(400).json({ ok: false, message: 'Enter a valid 10-digit mobile number.' });
  }
  if (amount < 1 || amount > 10000) {
    return res.status(400).json({ ok: false, message: 'Transfer amount must be between 1 and 10,000 coins.' });
  }
  if (!sender.pinHash) {
    return res.status(400).json({ ok: false, message: 'Please sign out and sign in once to set your 4-6 digit PIN.' });
  }
  if (!pin || !auth.verifyPin(pin, sender.pinHash)) {
    return res.status(401).json({ ok: false, message: 'Invalid PIN. Transfer cancelled.' });
  }

  const target = store.getUserByMobile(mobile);
  if (!target) {
    return res.status(404).json({ ok: false, message: 'Recipient mobile number not registered.' });
  }

  const feePct = store.getCoinSettings().transferFeePct ?? 0;
  const result = store.transferCoinsAtomic({
    fromUserId: sender.id,
    toUserId: target.id,
    amount,
    feePct,
    note,
  });
  if (!result.ok) {
    return res.status(400).json({ ok: false, message: result.reason });
  }
  return res.json({
    ok: true,
    coins: result.senderCoins,
    amount: result.amount,
    fee: result.fee,
    feePct: result.feePct,
    received: result.received,
    recipientName: result.recipientName,
    recipientMaskedMobile: result.recipientMaskedMobile,
    ref: result.ref,
    transaction: result.transaction,
    message: `Sent ${result.received} coins to ${result.recipientName}!`,
  });
});

// ── Admin Fund / Platform Treasury & Quick Add by Mobile ──
app.get('/api/admin/fund', auth.requireAdmin, (_req, res) => {
  res.json({ ok: true, fund: store.getAdminFundSummary() });
});

app.post('/api/admin/fund', auth.requireAdmin, (req, res) => {
  const delta = Math.round(Number(req.body?.delta) || 0);
  const note = String(req.body?.note || '').trim().slice(0, 120);
  if (delta === 0) {
    return res.status(400).json({ ok: false, message: 'Enter a non-zero coin amount.' });
  }
  const result = store.adjustAdminFund(delta, {
    note: note || (delta > 0 ? 'Admin fund added' : 'Admin fund withdrawn'),
    createdBy: req.user.name || 'Admin',
  });
  if (!result.ok) {
    return res.status(400).json({ ok: false, message: result.reason });
  }
  return res.json({ ok: true, fund: result.fund, transaction: result.transaction });
});

app.post('/api/admin/users/by-mobile/coins', auth.requireAdmin, (req, res) => {
  const mobile = auth.normalizeMobile(req.body?.mobile);
  const delta = Math.round(Number(req.body?.delta) || 0);
  const note = String(req.body?.note || '').trim().slice(0, 120);
  if (!auth.isValidMobile(mobile)) {
    return res.status(400).json({ ok: false, message: 'Enter a valid 10-digit mobile number.' });
  }
  if (delta === 0) {
    return res.status(400).json({ ok: false, message: 'Enter a non-zero coin amount.' });
  }
  const target = store.getUserByMobile(mobile);
  if (!target) {
    return res.status(404).json({ ok: false, message: 'No registered user found with this mobile number.' });
  }
  const result = store.adjustUserCoins(target.id, delta, {
    type: delta > 0 ? 'ADMIN_CREDIT' : 'ADMIN_DEBIT',
    ref: req.user.uid,
    note: note || (delta > 0 ? 'Added by Admin' : 'Deducted by Admin'),
    createdBy: req.user.name || 'Admin',
  });
  if (!result.ok) {
    return res.status(400).json({ ok: false, message: result.reason });
  }
  return res.json({ ok: true, user: auth.sanitizeUser(result.user), coins: result.coins, transaction: result.transaction });
});

app.post('/api/coins/request', auth.requireAuth, (req, res) => {
  const user = store.getUserById(req.user.uid);
  if (!user) return res.status(404).json({ ok: false, message: 'User not found.' });

  const coins = Math.floor(Number(req.body?.coins) || 0);
  const priceInr = Math.max(0, Math.floor(Number(req.body?.priceInr) || 0));
  const utr = String(req.body?.utr || '').trim().toUpperCase();
  const note = String(req.body?.note || '').trim().slice(0, 120);

  if (coins < 1 || coins > 100000) {
    return res.status(400).json({ ok: false, message: 'Enter a valid coin amount (1 to 100,000).' });
  }
  if (utr.length < 4) {
    return res.status(400).json({ ok: false, message: 'Please enter the UPI / Transaction Reference ID (UTR).' });
  }

  const reqObj = {
    id: `cr-${Date.now()}-${uuidv4().slice(0, 6)}`,
    userId: user.id,
    userName: user.name,
    userMobile: user.mobile || '',
    coins,
    priceInr,
    utr,
    note,
    status: 'PENDING',
    adminNote: '',
    createdAt: Date.now(),
    resolvedAt: null,
    resolvedBy: null,
  };
  store.createCoinRequest(reqObj);
  return res.status(201).json({ ok: true, request: reqObj, message: 'Top-up request submitted! Admin will verify & credit coins.' });
});

app.get('/api/admin/coin-requests', auth.requireAdmin, (_req, res) => {
  const list = store.listCoinRequests(null);
  const pendingCount = list.filter((r) => r.status === 'PENDING').length;
  res.json({ ok: true, pendingCount, requests: list.slice(0, 100) });
});

app.post('/api/admin/coin-requests/:id/approve', auth.requireAdmin, (req, res) => {
  const reqObj = store.getCoinRequestById(req.params.id);
  if (!reqObj) return res.status(404).json({ ok: false, message: 'Request not found.' });
  if (reqObj.status !== 'PENDING') {
    return res.status(409).json({ ok: false, message: `Request is already ${reqObj.status}.` });
  }

  const credit = store.adjustUserCoins(reqObj.userId, reqObj.coins, {
    type: 'PURCHASE_APPROVED',
    ref: reqObj.utr || reqObj.id,
    note: `Top-up approved (${reqObj.coins} coins${reqObj.priceInr ? ` / Rs.${reqObj.priceInr}` : ''})`,
    createdBy: req.user.name || 'Admin',
  });
  if (!credit.ok) {
    return res.status(400).json({ ok: false, message: credit.reason });
  }

  reqObj.status = 'APPROVED';
  reqObj.adminNote = String(req.body?.note || '').trim().slice(0, 120);
  reqObj.resolvedAt = Date.now();
  reqObj.resolvedBy = req.user.name || 'Admin';
  store.saveCoinRequest(reqObj);
  return res.json({ ok: true, request: reqObj, coins: credit.coins });
});

app.post('/api/admin/coin-requests/:id/reject', auth.requireAdmin, (req, res) => {
  const reqObj = store.getCoinRequestById(req.params.id);
  if (!reqObj) return res.status(404).json({ ok: false, message: 'Request not found.' });
  if (reqObj.status !== 'PENDING') {
    return res.status(409).json({ ok: false, message: `Request is already ${reqObj.status}.` });
  }

  reqObj.status = 'REJECTED';
  reqObj.adminNote = String(req.body?.note || 'Payment reference not verified').trim().slice(0, 120);
  reqObj.resolvedAt = Date.now();
  reqObj.resolvedBy = req.user.name || 'Admin';
  store.saveCoinRequest(reqObj);
  return res.json({ ok: true, request: reqObj });
});

app.post('/api/admin/users/:id/coins', auth.requireAdmin, (req, res) => {
  const targetId = String(req.params.id || '').trim();
  const delta = Math.round(Number(req.body?.delta) || 0);
  const note = String(req.body?.note || '').trim().slice(0, 120);
  if (delta === 0) {
    return res.status(400).json({ ok: false, message: 'Enter a non-zero coin amount.' });
  }
  const result = store.adjustUserCoins(targetId, delta, {
    type: delta > 0 ? 'ADMIN_CREDIT' : 'ADMIN_DEBIT',
    ref: req.user.uid,
    note: note || (delta > 0 ? 'Added by Admin' : 'Deducted by Admin'),
    createdBy: req.user.name || 'Admin',
  });
  if (!result.ok) {
    return res.status(400).json({ ok: false, message: result.reason });
  }
  return res.json({ ok: true, user: auth.sanitizeUser(result.user), coins: result.coins, transaction: result.transaction });
});

app.get('/api/admin/coin-settings', auth.requireAdmin, (_req, res) => {
  res.json({
    ok: true,
    settings: store.getCoinSettings(),
    adminCommissionTotal: store.getAdminCommissionTotal(),
    adminFund: store.getAdminFundSummary(),
  });
});

app.put('/api/admin/coin-settings', auth.requireAdmin, (req, res) => {
  const updated = store.updateCoinSettings(req.body || {});
  res.json({
    ok: true,
    settings: updated,
    adminCommissionTotal: store.getAdminCommissionTotal(),
    adminFund: store.getAdminFundSummary(),
    message: 'Coin settings saved.',
  });
});

app.get('/api/presets', (_req, res) => {
  res.json({
    ok: true,
    iplTeams: IPL_TEAMS,
    iplPlayers: [...IPL_PLAYERS, ...store.listCustomPlayers()],
    customTeams: CUSTOM_TOURNAMENT_TEAMS,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// CUSTOM AUCTION PLAYERS (Admin-added cricketers persisted in data/auction_db.json)
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/custom-players', (_req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const players = store.listCustomPlayers();
  res.json({ ok: true, count: players.length, players });
});

app.post('/api/admin/custom-players', auth.requireAdmin, (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 60);
  if (name.length < 2) {
    return res.status(400).json({ ok: false, message: 'Player name must be at least 2 characters.' });
  }
  const lower = name.toLowerCase();
  const existsBuiltIn = IPL_PLAYERS.some((p) => String(p.name || '').trim().toLowerCase() === lower);
  const existsCustom = Boolean(store.getCustomPlayerByName(name));
  if (existsBuiltIn || existsCustom) {
    return res.status(409).json({ ok: false, message: `"${name}" is already in the auction pool.` });
  }

  const rawRole = String(req.body?.role || 'BAT').trim().toUpperCase();
  const role = ['BAT', 'BOWL', 'AR', 'WK'].includes(rawRole) ? rawRole : 'BAT';
  const country = String(req.body?.country || 'India').trim().slice(0, 40) || 'India';
  const overseas = req.body?.overseas !== undefined
    ? Boolean(req.body.overseas)
    : country.toLowerCase() !== 'india';
  const basePrice = Math.max(20, Math.min(5000, Math.round(Number(req.body?.basePrice) || 50)));
  const rating = Math.max(50, Math.min(99, Math.round(Number(req.body?.rating) || 78)));
  const defaultSetByRole = { BAT: 'Batters', BOWL: 'Bowlers', AR: 'All-Rounders', WK: 'Wicketkeepers' };
  const rawSet = String(req.body?.set || '').trim();
  const set = ['Marquee', 'Batters', 'Bowlers', 'All-Rounders', 'Wicketkeepers'].includes(rawSet)
    ? rawSet
    : defaultSetByRole[role];

  const rawStats = req.body?.stats && typeof req.body.stats === 'object' ? req.body.stats : {};
  const stats = {};
  const m = Number(rawStats.m);
  const r = Number(rawStats.r);
  const w = Number(rawStats.w);
  const sr = Number(rawStats.sr);
  const econ = Number(rawStats.econ);
  if (Number.isFinite(m) && m > 0) stats.m = Math.round(m);
  if (Number.isFinite(r) && r >= 0 && rawStats.r !== '' && rawStats.r !== null && rawStats.r !== undefined) stats.r = Math.round(r);
  if (Number.isFinite(w) && w >= 0 && rawStats.w !== '' && rawStats.w !== null && rawStats.w !== undefined) stats.w = Math.round(w);
  if (Number.isFinite(sr) && sr > 0) stats.sr = Number(sr.toFixed(1));
  if (Number.isFinite(econ) && econ > 0) stats.econ = Number(econ.toFixed(2));

  const traits = Array.isArray(req.body?.traits)
    ? req.body.traits.map((t) => String(t).trim()).filter(Boolean).slice(0, 5)
    : ['Emerging Star'];

  const player = {
    id: `cp-${Date.now()}-${uuidv4().slice(0, 6)}`,
    name,
    role,
    country,
    overseas,
    basePrice,
    set,
    rating,
    stats: Object.keys(stats).length > 0 ? stats : null,
    traits,
    isCustom: true,
    createdBy: req.user.name || 'Admin',
    createdAt: Date.now(),
  };

  store.addCustomPlayer(player);
  return res.status(201).json({
    ok: true,
    player,
    message: `Added "${name}" to the auction pool!`,
  });
});

app.post('/api/admin/custom-players/bulk', auth.requireAdmin, (req, res) => {
  const rows = Array.isArray(req.body?.players) ? req.body.players : [];
  if (rows.length === 0) {
    return res.status(400).json({ ok: false, message: 'Provide a non-empty players array.' });
  }
  if (rows.length > 300) {
    return res.status(400).json({ ok: false, message: 'Maximum 300 players can be imported per batch.' });
  }

  const defaultSetByRole = { BAT: 'Batters', BOWL: 'Bowlers', AR: 'All-Rounders', WK: 'Wicketkeepers' };
  const existingLower = new Set([
    ...IPL_PLAYERS.map((p) => String(p.name || '').trim().toLowerCase()),
    ...store.listCustomPlayers().map((p) => String(p.name || '').trim().toLowerCase()),
  ]);

  const added = [];
  const skipped = [];

  for (const row of rows) {
    const name = String(row?.name || '').trim().slice(0, 60);
    if (name.length < 2) {
      skipped.push({ name: name || '(empty)', reason: 'Name too short' });
      continue;
    }
    const lower = name.toLowerCase();
    if (existingLower.has(lower)) {
      skipped.push({ name, reason: 'Already exists' });
      continue;
    }

    const rawRole = String(row?.role || 'BAT').trim().toUpperCase();
    const role = ['BAT', 'BOWL', 'AR', 'WK'].includes(rawRole)
      ? rawRole
      : rawRole.startsWith('WICK')
        ? 'WK'
        : rawRole.startsWith('BOW')
          ? 'BOWL'
          : rawRole.startsWith('ALL')
            ? 'AR'
            : 'BAT';

    const country = String(row?.country || 'India').trim().slice(0, 40) || 'India';
    const rawOs = row?.overseas;
    const overseas = rawOs === true || String(rawOs).toLowerCase() === 'true' || String(rawOs).toLowerCase() === 'yes' || rawOs === 1
      ? true
      : rawOs === false || String(rawOs).toLowerCase() === 'false' || String(rawOs).toLowerCase() === 'no' || rawOs === 0
        ? false
        : country.toLowerCase() !== 'india';

    const basePrice = Math.max(20, Math.min(5000, Math.round(Number(row?.basePrice) || 50)));
    const rating = Math.max(50, Math.min(99, Math.round(Number(row?.rating) || 78)));
    const rawSet = String(row?.set || '').trim();
    const set = ['Marquee', 'Batters', 'Bowlers', 'All-Rounders', 'Wicketkeepers'].includes(rawSet)
      ? rawSet
      : defaultSetByRole[role];

    const rawStats = row?.stats && typeof row.stats === 'object' ? row.stats : row || {};
    const stats = {};
    const m = Number(rawStats.m ?? rawStats.matches);
    const r = rawStats.r ?? rawStats.runs;
    const w = rawStats.w ?? rawStats.wickets;
    const sr = Number(rawStats.sr);
    const econ = Number(rawStats.econ);
    if (Number.isFinite(m) && m > 0) stats.m = Math.round(m);
    if (r !== '' && r !== null && r !== undefined && Number.isFinite(Number(r)) && Number(r) >= 0) stats.r = Math.round(Number(r));
    if (w !== '' && w !== null && w !== undefined && Number.isFinite(Number(w)) && Number(w) >= 0) stats.w = Math.round(Number(w));
    if (Number.isFinite(sr) && sr > 0) stats.sr = Number(sr.toFixed(1));
    if (Number.isFinite(econ) && econ > 0) stats.econ = Number(econ.toFixed(2));

    let traits = ['Emerging Star'];
    if (Array.isArray(row?.traits)) {
      traits = row.traits.map((t) => String(t).trim()).filter(Boolean).slice(0, 5);
    } else if (typeof row?.traits === 'string' && row.traits.trim()) {
      traits = row.traits.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 5);
    }
    if (traits.length === 0) traits = ['Emerging Star'];

    const player = {
      id: `cp-${Date.now()}-${uuidv4().slice(0, 6)}`,
      name,
      role,
      country,
      overseas,
      basePrice,
      set,
      rating,
      stats: Object.keys(stats).length > 0 ? stats : null,
      traits,
      isCustom: true,
      createdBy: req.user.name || 'Admin',
      createdAt: Date.now(),
    };
    store.addCustomPlayer(player);
    existingLower.add(lower);
    added.push(player);
  }

  return res.status(201).json({
    ok: true,
    addedCount: added.length,
    skippedCount: skipped.length,
    skipped,
    players: added,
    message: `Imported ${added.length} player(s). Skipped ${skipped.length}.`,
  });
});

app.patch('/api/admin/custom-players/:id', auth.requireAdmin, (req, res) => {
  const id = String(req.params.id || '').trim();
  const existing = store.getCustomPlayerById(id);
  if (!existing) {
    return res.status(404).json({ ok: false, message: 'Custom player not found.' });
  }

  const patch = {};
  if (req.body?.name !== undefined) {
    const cleanName = String(req.body.name || '').trim().slice(0, 60);
    if (cleanName.length < 2) {
      return res.status(400).json({ ok: false, message: 'Player name must be at least 2 characters.' });
    }
    const lower = cleanName.toLowerCase();
    const conflictBuiltIn = IPL_PLAYERS.some((p) => String(p.name || '').trim().toLowerCase() === lower);
    const conflictOther = store.listCustomPlayers().some(
      (p) => p && String(p.id) !== id && String(p.name || '').trim().toLowerCase() === lower
    );
    if (conflictBuiltIn || conflictOther) {
      return res.status(409).json({ ok: false, message: `"${cleanName}" already exists in the auction pool.` });
    }
    patch.name = cleanName;
  }

  const defaultSetByRole = { BAT: 'Batters', BOWL: 'Bowlers', AR: 'All-Rounders', WK: 'Wicketkeepers' };
  if (req.body?.role !== undefined) {
    const rawRole = String(req.body.role || 'BAT').trim().toUpperCase();
    patch.role = ['BAT', 'BOWL', 'AR', 'WK'].includes(rawRole) ? rawRole : 'BAT';
  }
  if (req.body?.country !== undefined) {
    patch.country = String(req.body.country || 'India').trim().slice(0, 40) || 'India';
  }
  if (req.body?.overseas !== undefined) {
    patch.overseas = Boolean(req.body.overseas);
  } else if (patch.country !== undefined) {
    patch.overseas = patch.country.toLowerCase() !== 'india';
  }
  if (req.body?.basePrice !== undefined) {
    patch.basePrice = Math.max(20, Math.min(5000, Math.round(Number(req.body.basePrice) || 50)));
  }
  if (req.body?.rating !== undefined) {
    patch.rating = Math.max(50, Math.min(99, Math.round(Number(req.body.rating) || 78)));
  }
  if (req.body?.set !== undefined) {
    const rawSet = String(req.body.set || '').trim();
    patch.set = ['Marquee', 'Batters', 'Bowlers', 'All-Rounders', 'Wicketkeepers'].includes(rawSet)
      ? rawSet
      : defaultSetByRole[patch.role || existing.role];
  }
  if (req.body?.stats !== undefined) {
    const rawStats = req.body.stats && typeof req.body.stats === 'object' ? req.body.stats : {};
    const stats = {};
    const m = Number(rawStats.m);
    const r = Number(rawStats.r);
    const w = Number(rawStats.w);
    const sr = Number(rawStats.sr);
    const econ = Number(rawStats.econ);
    if (Number.isFinite(m) && m > 0) stats.m = Math.round(m);
    if (Number.isFinite(r) && r >= 0 && rawStats.r !== '' && rawStats.r !== null && rawStats.r !== undefined) stats.r = Math.round(r);
    if (Number.isFinite(w) && w >= 0 && rawStats.w !== '' && rawStats.w !== null && rawStats.w !== undefined) stats.w = Math.round(w);
    if (Number.isFinite(sr) && sr > 0) stats.sr = Number(sr.toFixed(1));
    if (Number.isFinite(econ) && econ > 0) stats.econ = Number(econ.toFixed(2));
    patch.stats = Object.keys(stats).length > 0 ? stats : null;
  }
  if (req.body?.traits !== undefined) {
    patch.traits = Array.isArray(req.body.traits)
      ? req.body.traits.map((t) => String(t).trim()).filter(Boolean).slice(0, 5)
      : [];
  }

  const oldName = String(existing.name || '');
  const updated = store.updateCustomPlayer(id, patch);

  // If player was renamed, carry over any custom uploaded photo file cleanly
  if (patch.name && patch.name.toLowerCase() !== oldName.toLowerCase()) {
    const oldFile = findCustomPhotoFile(oldName);
    const newSlug = slugPlayerName(patch.name);
    if (oldFile && newSlug) {
      const nextFp = path.join(CUSTOM_PHOTOS_DIR, `${newSlug}.${oldFile.ext}`);
      try { fs.renameSync(oldFile.fp, nextFp); } catch (_) {}
      const oldVer = customPhotoVersions.get(oldName.toLowerCase()) || Date.now();
      customPhotoVersions.delete(oldName.toLowerCase());
      customPhotoVersions.set(patch.name.toLowerCase(), oldVer);
      saveCustomPhotoManifest();
      photoBytesCache.delete(oldName.toLowerCase());
      photoBytesCache.delete(patch.name.toLowerCase());
    }
  }

  return res.json({ ok: true, player: updated, message: `Updated "${updated.name}".` });
});

app.delete('/api/admin/custom-players/:id', auth.requireAdmin, (req, res) => {
  const id = String(req.params.id || '').trim();
  const removed = store.deleteCustomPlayerById(id);
  if (!removed) {
    return res.status(404).json({ ok: false, message: 'Custom player not found.' });
  }
  const slug = slugPlayerName(removed.name);
  if (slug) {
    ensureCustomPhotosDir();
    for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
      const oldPath = path.join(CUSTOM_PHOTOS_DIR, `${slug}.${ext}`);
      try { if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath); } catch (_) {}
    }
    const key = String(removed.name || '').toLowerCase();
    customPhotoVersions.delete(key);
    saveCustomPhotoManifest();
    photoBytesCache.delete(key);
  }
  return res.json({ ok: true, id, name: removed.name, message: `Removed "${removed.name}".` });
});

const TEAM_WIKI_TITLES = {
  CSK: 'Chennai Super Kings',
  MI: 'Mumbai Indians',
  RCB: 'Royal Challengers Bengaluru',
  KKR: 'Kolkata Knight Riders',
  SRH: 'Sunrisers Hyderabad',
  RR: 'Rajasthan Royals',
  DC: 'Delhi Capitals',
  PBKS: 'Punjab Kings',
  LSG: 'Lucknow Super Giants',
  GT: 'Gujarat Titans',
};

const logoBytesCache = new Map();

// CORS-free official IPL team logo proxy (PNG thumbnail via Wikipedia + in-memory cache)
app.get('/api/team-logo', async (req, res) => {
  const code = String(req.query.code || '').trim().toUpperCase();
  if (!code || !TEAM_WIKI_TITLES[code]) {
    return res.status(404).json({ ok: false, message: 'Team logo not found' });
  }

  try {
    const cached = logoBytesCache.get(code);
    if (cached && Date.now() - cached.ts < 7 * 24 * 60 * 60 * 1000) {
      res.setHeader('Content-Type', cached.contentType);
      res.setHeader('Cache-Control', 'public, max-age=604800');
      res.setHeader('Access-Control-Allow-Origin', '*');
      return res.send(cached.buf);
    }

    const title = TEAM_WIKI_TITLES[code];
    const apiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/\s+/g, '_'))}`;
    const metaRes = await fetch(apiUrl, { headers: PHOTO_HEADERS });
    if (!metaRes.ok) return res.status(404).json({ ok: false, message: 'Logo lookup failed' });
    const data = await metaRes.json();
    const imgUrl = data?.thumbnail?.source || data?.originalimage?.source || null;
    if (!imgUrl) return res.status(404).json({ ok: false, message: 'Logo URL unavailable' });

    const imgRes = await fetch(imgUrl, { headers: { 'User-Agent': 'CricketAuctionLive/1.0' } });
    if (!imgRes.ok) return res.status(404).json({ ok: false, message: 'Logo fetch failed' });

    const contentType = imgRes.headers.get('content-type') || 'image/png';
    const arrBuf = await imgRes.arrayBuffer();
    const buf = Buffer.from(arrBuf);
    logoBytesCache.set(code, { buf, contentType, ts: Date.now() });

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.send(buf);
  } catch (err) {
    return res.status(404).json({ ok: false, message: err?.message || 'Logo unavailable' });
  }
});

// CORS-free player portrait proxy (Wikipedia + in-memory cache for Chrome & Android)
const ALLOWED_NEURAL_VOICES = new Set([
  'en-IN-NeerjaNeural',
  'en-IN-NeerjaExpressiveNeural',
  'en-IN-PrabhatNeural',
  'en-US-AriaNeural',
]);
const ttsCache = new Map(); // cacheKey -> Buffer (max 800 entries ~12MB)
const ttsInFlight = new Map(); // cacheKey -> Promise<Buffer>
let edgeTtsReady = null; // null = unknown, true/false

function probeEdgeTts() {
  return new Promise((resolve) => {
    execFile('python3', ['-m', 'edge_tts', '--help'], { timeout: 4000 }, (err) => {
      edgeTtsReady = !err;
      resolve(edgeTtsReady);
    });
  });
}

function synthesizeNeuralTts(voice, rateArg, text, cacheKey) {
  if (ttsCache.has(cacheKey)) return Promise.resolve(ttsCache.get(cacheKey));
  if (ttsInFlight.has(cacheKey)) return ttsInFlight.get(cacheKey);

  const p = new Promise((resolve, reject) => {
    const tmpFile = path.join(os.tmpdir(), `ca-tts-${cacheKey}-${Date.now()}.mp3`);
    execFile(
      'python3',
      ['-m', 'edge_tts', '--voice', voice, `--rate=${rateArg}`, '--text', text, '--write-media', tmpFile],
      { timeout: 10000 },
      (err) => {
        if (err || !fs.existsSync(tmpFile)) {
          if (err && /No module named edge_tts/i.test(String(err.message || ''))) {
            edgeTtsReady = false;
          }
          try { if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile); } catch (_) {}
          return reject(new Error('TTS synthesis unavailable'));
        }
        edgeTtsReady = true;
        try {
          const buf = fs.readFileSync(tmpFile);
          try { fs.unlinkSync(tmpFile); } catch (_) {}
          if (ttsCache.size >= 800) {
            const oldest = ttsCache.keys().next().value;
            if (oldest) ttsCache.delete(oldest);
          }
          ttsCache.set(cacheKey, buf);
          return resolve(buf);
        } catch (readErr) {
          return reject(readErr);
        }
      }
    );
  }).finally(() => {
    ttsInFlight.delete(cacheKey);
  });

  ttsInFlight.set(cacheKey, p);
  return p;
}

// Pre-warm common auctioneer calls in RAM right after boot for instant playback!
setTimeout(async () => {
  const ok = await probeEdgeTts();
  if (!ok) return;
  const phrases = ['Going once!', 'Going twice!', 'Last call!', 'Unsold.', 'Paused.', 'Resumed.'];
  for (const text of phrases) {
    const voice = 'en-IN-NeerjaNeural';
    const rateArg = '+22%';
    const key = crypto.createHash('sha1').update(`${voice}|${rateArg}|${text}`).digest('hex');
    try { await synthesizeNeuralTts(voice, rateArg, text, key); } catch (_) {}
  }
}, 2000);

app.get('/api/tts/status', async (_req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const ok = edgeTtsReady === true ? true : await probeEdgeTts();
  return res.json({
    ok,
    defaultVoice: 'en-IN-NeerjaNeural',
    voices: [
      { name: 'en-IN-NeerjaNeural', locale: 'en-IN', label: 'Neerja (Authentic Indian Female)' },
      { name: 'en-IN-NeerjaExpressiveNeural', locale: 'en-IN', label: 'Neerja Expressive (Indian Female)' },
      { name: 'en-IN-PrabhatNeural', locale: 'en-IN', label: 'Prabhat (Indian Male)' },
      { name: 'en-US-AriaNeural', locale: 'en-US', label: 'Aria (Clear US Female)' },
    ],
  });
});

app.get('/api/tts', async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const text = String(req.query.text || '').trim().slice(0, 220);
  if (!text) return res.status(400).json({ ok: false, message: 'text required' });

  const requestedVoice = String(req.query.voice || 'en-IN-NeerjaNeural').trim();
  const voice = ALLOWED_NEURAL_VOICES.has(requestedVoice) ? requestedVoice : 'en-IN-NeerjaNeural';

  // Clamp speed percentage safely (-25% .. +50%), default +22% brisk IPL auctioneer pace
  const rawRate = parseInt(String(req.query.rate || '22'), 10);
  const clampedRate = Number.isFinite(rawRate) ? Math.max(-25, Math.min(50, rawRate)) : 22;
  const rateArg = clampedRate >= 0 ? `+${clampedRate}%` : `${clampedRate}%`;

  const cacheKey = crypto.createHash('sha1').update(`${voice}|${rateArg}|${text}`).digest('hex');
  if (ttsCache.has(cacheKey)) {
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=604800');
    return res.send(ttsCache.get(cacheKey));
  }

  if (edgeTtsReady === false) {
    return res.status(503).json({ ok: false, message: 'edge-tts not installed on server yet' });
  }

  try {
    const buf = await synthesizeNeuralTts(voice, rateArg, text, cacheKey);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=604800');
    return res.send(buf);
  } catch (err) {
    return res.status(503).json({ ok: false, message: err?.message || 'TTS synthesis unavailable' });
  }
});

const TEAM_AUDIO_MAP = {
  CSK: 'CSK.mp3',
  MI: 'MI.mp3',
  RCB: 'RCB.mp3',
  KKR: 'KKR.mp3',
  DC: 'DC.mp3',
  PBKS: 'PBKS.mp3',
  RR: 'RR.mp3',
  SRH: 'SRH.mp3',
  LSG: 'LSG.mp3',
  GT: 'GT.mp3',
  SOLD: 'sold-celebration.mp3',
  UNSOLD: 'unsold1.mpeg',
};

// Stream team celebration songs & unsold sound from public/audio/ (fallback: public/)
app.get('/api/team-song', (req, res) => {
  const code = String(req.query.code || '').trim().toUpperCase();
  const candidates = [];
  if (code === 'UNSOLD') {
    candidates.push(TEAM_AUDIO_MAP.UNSOLD);
  } else if (TEAM_AUDIO_MAP[code]) {
    candidates.push(TEAM_AUDIO_MAP[code], TEAM_AUDIO_MAP.SOLD);
  } else {
    candidates.push(TEAM_AUDIO_MAP.SOLD);
  }

  const publicRoot = path.join(__dirname, '..', 'public');
  const audioDir = path.join(publicRoot, 'audio');
  let foundPath = null;
  for (const fileName of candidates) {
    const p1 = path.join(audioDir, fileName);
    if (fs.existsSync(p1)) {
      foundPath = p1;
      break;
    }
    const p2 = path.join(publicRoot, fileName);
    if (fs.existsSync(p2)) {
      foundPath = p2;
      break;
    }
  }

  res.setHeader('Access-Control-Allow-Origin', '*');
  if (!foundPath) {
    return res.status(404).json({ ok: false, message: `Audio file not found for ${code || 'SOLD'}` });
  }
  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('Cache-Control', 'public, max-age=604800');
  return res.sendFile(foundPath);
});

app.get('/api/player-photos/manifest', (_req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const versions = {};
  for (const [k, v] of customPhotoVersions.entries()) versions[k] = v;
  return res.json({ ok: true, count: Object.keys(versions).length, versions });
});

app.post(
  '/api/admin/player-photo',
  express.json({ limit: '30mb' }),
  auth.requireAdmin,
  async (req, res) => {
    try {
      const name = String(req.body?.name || '').trim();
      const rawB64 = String(req.body?.imageBase64 || '').trim();
      if (!name || !rawB64) {
        return res.status(400).json({ ok: false, message: 'Player name and image are required.' });
      }
      const slug = slugPlayerName(name);
      if (!slug) return res.status(400).json({ ok: false, message: 'Invalid player name.' });

      const cleanB64 = rawB64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
      const rawBuf = Buffer.from(cleanB64, 'base64');
      if (!rawBuf.length) return res.status(400).json({ ok: false, message: 'Empty image file.' });
      if (rawBuf.length > 25 * 1024 * 1024) {
        return res.status(413).json({ ok: false, message: 'Max image upload size is 25 MB.' });
      }

      ensureCustomPhotosDir();
      // Remove any previous custom photo extensions for this player
      for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
        const oldPath = path.join(CUSTOM_PHOTOS_DIR, `${slug}.${ext}`);
        try { if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath); } catch (_) {}
      }

      const tmpIn = path.join(os.tmpdir(), `ca-photo-in-${slug}-${Date.now()}`);
      const finalJpg = path.join(CUSTOM_PHOTOS_DIR, `${slug}.jpg`);
      fs.writeFileSync(tmpIn, rawBuf);

      const compressed = await compressPlayerPhotoViaPython(tmpIn, finalJpg);
      let outBytes = rawBuf.length;
      if (compressed) {
        try { fs.unlinkSync(tmpIn); } catch (_) {}
        outBytes = fs.statSync(finalJpg).size;
      } else {
        // Fallback: save raw bytes if Pillow isn't installed yet (Flutter already pre-compressed!)
        fs.renameSync(tmpIn, finalJpg);
        outBytes = rawBuf.length;
      }

      const key = name.toLowerCase();
      const version = Date.now();
      customPhotoVersions.set(key, version);
      saveCustomPhotoManifest();
      photoBytesCache.delete(key);

      return res.json({
        ok: true,
        name,
        version,
        bytes: outBytes,
        compressed,
        url: `/api/player-photo?name=${encodeURIComponent(name)}&v=${version}`,
      });
    } catch (err) {
      return res.status(500).json({ ok: false, message: err?.message || 'Failed to save player photo.' });
    }
  }
);

app.post('/api/admin/player-photo-url', auth.requireAdmin, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const rawUrl = String(req.body?.url || '').trim();
    if (!name || !rawUrl) {
      return res.status(400).json({ ok: false, message: 'Player name and image URL are required.' });
    }
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch (_) {
      return res.status(400).json({ ok: false, message: 'Please enter a valid http/https image URL.' });
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return res.status(400).json({ ok: false, message: 'Only http:// or https:// image URLs are allowed.' });
    }
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.startsWith('10.') || host.startsWith('192.168.') || host.startsWith('169.254.')) {
      return res.status(400).json({ ok: false, message: 'Private/local image URLs are not allowed.' });
    }

    const slug = slugPlayerName(name);
    if (!slug) return res.status(400).json({ ok: false, message: 'Invalid player name.' });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    let imgRes;
    try {
      imgRes = await fetch(parsed.toString(), {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; IPL-Auction-Admin/1.0)',
          Accept: 'image/*',
        },
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!imgRes.ok) {
      return res.status(400).json({ ok: false, message: `Image download failed (HTTP ${imgRes.status}).` });
    }
    const ct = String(imgRes.headers.get('content-type') || '').toLowerCase();
    if (!ct.startsWith('image/')) {
      return res.status(400).json({ ok: false, message: 'URL did not return an image file.' });
    }
    const arrBuf = await imgRes.arrayBuffer();
    const rawBuf = Buffer.from(arrBuf);
    if (!rawBuf.length) {
      return res.status(400).json({ ok: false, message: 'Downloaded image is empty.' });
    }
    if (rawBuf.length > 15 * 1024 * 1024) {
      return res.status(413).json({ ok: false, message: 'Image must be 15 MB or smaller.' });
    }

    ensureCustomPhotosDir();
    for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
      const oldPath = path.join(CUSTOM_PHOTOS_DIR, `${slug}.${ext}`);
      try { if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath); } catch (_) {}
    }

    const tmpIn = path.join(os.tmpdir(), `ca-photo-url-${slug}-${Date.now()}`);
    const finalJpg = path.join(CUSTOM_PHOTOS_DIR, `${slug}.jpg`);
    fs.writeFileSync(tmpIn, rawBuf);

    const compressed = await compressPlayerPhotoViaPython(tmpIn, finalJpg);
    let outBytes = rawBuf.length;
    if (compressed) {
      try { fs.unlinkSync(tmpIn); } catch (_) {}
      outBytes = fs.statSync(finalJpg).size;
    } else {
      fs.renameSync(tmpIn, finalJpg);
    }

    const key = name.toLowerCase();
    const version = Date.now();
    customPhotoVersions.set(key, version);
    saveCustomPhotoManifest();
    photoBytesCache.delete(key);

    return res.json({
      ok: true,
      name,
      version,
      bytes: outBytes,
      compressed,
      url: `/api/player-photo?name=${encodeURIComponent(name)}&v=${version}`,
      message: `Photo saved for "${name}"!`,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err?.message || 'Failed to fetch image URL.' });
  }
});

app.delete('/api/admin/player-photo', auth.requireAdmin, (req, res) => {
  const name = String(req.query.name || '').trim();
  if (!name) return res.status(400).json({ ok: false, message: 'name query param required' });
  const slug = slugPlayerName(name);
  ensureCustomPhotosDir();
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    const oldPath = path.join(CUSTOM_PHOTOS_DIR, `${slug}.${ext}`);
    try { if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath); } catch (_) {}
  }
  const key = name.toLowerCase();
  customPhotoVersions.delete(key);
  saveCustomPhotoManifest();
  photoBytesCache.delete(key);
  return res.json({ ok: true, name });
});

app.get('/api/player-photo', async (req, res) => {
  const name = String(req.query.name || '').trim();
  if (!name) return res.status(400).json({ ok: false, message: 'name query param required' });
  const key = name.toLowerCase();

  try {
    // 1. Priority 1: Admin-uploaded persistent custom photo
    const custom = findCustomPhotoFile(name);
    if (custom) {
      res.setHeader('Content-Type', custom.mime);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Access-Control-Allow-Origin', '*');
      return res.sendFile(custom.fp);
    }

    // 2. Priority 2: Bounded RAM cache (300 entries > 204 players)
    const cached = photoBytesCache.get(key);
    if (cached && Date.now() - cached.ts < 24 * 60 * 60 * 1000) {
      res.setHeader('Content-Type', cached.contentType);
      res.setHeader('Cache-Control', 'public, max-age=604800');
      res.setHeader('Access-Control-Allow-Origin', '*');
      return res.send(cached.buf);
    }

    // 3. Priority 3: Persistent auto-cached portrait on disk (survives PM2 restarts!)
    const diskCached = findAutoCachedPhoto(name);
    if (diskCached) {
      res.setHeader('Content-Type', diskCached.mime);
      res.setHeader('Cache-Control', 'public, max-age=604800');
      res.setHeader('Access-Control-Allow-Origin', '*');
      return res.sendFile(diskCached.fp);
    }

    // 4. Priority 4: Multi-strategy Wikipedia Summary + Search API lookup
    const thumbUrl = await resolveWikiThumb(name);
    if (!thumbUrl) return res.status(404).json({ ok: false, message: 'Photo not found' });

    const imgRes = await fetch(thumbUrl, {
      headers: { 'User-Agent': 'CricketAuctionLive/1.0 (https://github.com/rajeshkinjarapu/JY-School)' },
    });
    if (!imgRes.ok) return res.status(404).json({ ok: false, message: 'Image fetch failed' });

    const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
    const arrBuf = await imgRes.arrayBuffer();
    const buf = Buffer.from(arrBuf);

    // Keep RAM cache sized above full 204-player pool
    if (photoBytesCache.size >= 300) {
      const oldestKey = photoBytesCache.keys().next().value;
      if (oldestKey) photoBytesCache.delete(oldestKey);
    }
    photoBytesCache.set(key, { buf, contentType, ts: Date.now() });
    saveAutoCachedPhoto(name, buf, contentType);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.send(buf);
  } catch (err) {
    return res.status(404).json({ ok: false, message: err?.message || 'Photo unavailable' });
  }
});

app.get('/api/rooms', (_req, res) => {
  const list = store
    .listRooms()
    .filter((r) => r.isPublic || r.status === 'LIVE' || r.status === 'LOBBY')
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 40)
    .map((r) => {
      const entryFee = r.entryFee !== undefined ? Number(r.entryFee) : store.getCoinSettings().entryFee;
      let winnerName = null;
      let winnerTeamCode = null;
      let winnerScore = null;
      let winnerPrize = 0;

      if (r.status === 'COMPLETED') {
        const evals = engine.computeEvaluations(r);
        if (r.prizeResult && r.prizeResult.status === 'PAID' && Array.isArray(r.prizeResult.winners) && r.prizeResult.winners.length > 0) {
          const champ = r.prizeResult.winners[0];
          const matchEval = evals.find((e) => e.code === champ.teamCode);
          winnerName = champ.ownerName || matchEval?.ownerName || champ.teamCode || 'Winner';
          winnerTeamCode = champ.teamCode || matchEval?.code || null;
          winnerScore = matchEval ? Number(matchEval.overallScore) : null;
          winnerPrize = Number(champ.coins) || 0;
        } else {
          const top =
            evals.find((e) => e.qualified && e.playerCount > 0 && e.ownerName && e.ownerName !== 'Unclaimed') ||
            evals.find((e) => e.playerCount > 0 && e.ownerName && e.ownerName !== 'Unclaimed') ||
            evals.find((e) => e.playerCount > 0) ||
            null;
          if (top) {
            winnerName = top.ownerName && top.ownerName !== 'Unclaimed' ? top.ownerName : top.name;
            winnerTeamCode = top.code || null;
            winnerScore = Number(top.overallScore);
          }
        }
      }

      return {
        code: r.code,
        name: r.name,
        mode: r.mode,
        isPublic: r.isPublic,
        hostName: (r.hostName && String(r.hostName).trim()) ? String(r.hostName).trim() : 'Host',
        hostClientId: r.hostClientId || null,
        status: r.status,
        teamsCount: r.teams.length,
        humanTeams: r.teams.filter((t) => !t.isBot && t.ownerClientId).length,
        totalPlayers: r.players.length,
        soldPlayers: r.players.filter((p) => p.status === 'SOLD').length,
        entryFee,
        isFreeRoom: entryFee === 0,
        liveVoiceEnabled: Boolean(r.liveVoiceEnabled),
        currencyMode: r.rules.currencyMode,
        createdAt: r.createdAt,
        winnerName,
        winnerTeamCode,
        winnerScore,
        winnerPrize,
      };
    });
  res.json({ ok: true, rooms: list });
});

function canManageRoom(room, user) {
  if (!room || !user) return false;
  return user.role === 'ADMIN' || (room.hostClientId && room.hostClientId === user.uid);
}

app.post('/api/rooms', auth.requireAuth, (req, res) => {
  try {
    const isAdminUser = req.user.role === 'ADMIN';
    const rawMode = String(req.body?.mode || 'MEGA').toUpperCase();
    const isMegaMode = rawMode === 'MEGA' || rawMode === 'IPL';
    // Normal players get FREE entry ONLY in IPL Mega mode; all other modes stay paid!
    const minEntryFee = (isAdminUser || isMegaMode) ? 0 : Math.max(0, Number(store.getCoinSettings().entryFee) || 0);
    const defaultFee = (isAdminUser || isMegaMode) ? 0 : minEntryFee;
    const requestedFeeRaw = req.body?.entryFee;
    const requestedFee = requestedFeeRaw !== undefined && requestedFeeRaw !== null && requestedFeeRaw !== ''
      ? Math.floor(Number(requestedFeeRaw))
      : defaultFee;
    if (!Number.isFinite(requestedFee) || requestedFee < minEntryFee || requestedFee > 10000) {
      return res.status(400).json({
        ok: false,
        message: (isAdminUser || isMegaMode)
          ? 'Room entry fee must be between 0 (FREE) and 10,000 coins.'
          : `Room entry fee must be between ${minEntryFee} and 10,000 coins.`,
      });
    }
    const roomEntryFee = requestedFee;
    if (!isAdminUser && roomEntryFee > 0) {
      const balance = store.getUserCoins(req.user.uid);
      if (balance < roomEntryFee) {
        return res.status(402).json({
          ok: false,
          code: 'INSUFFICIENT_COINS',
          required: roomEntryFee,
          coins: balance,
          message: `Minimum ${roomEntryFee} coins required to create this room. Your balance: ${balance} coins.`,
        });
      }
    }

    const payload = {
      ...(req.body || {}),
      hostName: req.user.name,
      hostClientId: req.user.uid,
    };
    const room = engine.createRoom(payload);
    room.entryFee = roomEntryFee;
    room.isFreeRoom = roomEntryFee === 0;
    // Admin-only gate: Agora Live Voice is strictly enabled ONLY for Admin-created rooms
    room.liveVoiceEnabled = isAdminUser && req.body?.liveVoiceEnabled !== false;
    room.chargedUsers = [];
    if (!isAdminUser && roomEntryFee > 0) {
      const debit = store.adjustUserCoins(req.user.uid, -roomEntryFee, {
        type: 'ROOM_CREATE_FEE',
        ref: room.code,
        note: `Room created: ${room.code} (Entry ${roomEntryFee})`,
        createdBy: 'System',
      });
      if (!debit.ok) {
        store.deleteRoom(room.code);
        return res.status(402).json({ ok: false, code: 'INSUFFICIENT_COINS', message: debit.reason });
      }
      room.chargedUsers.push(req.user.uid);
    }
    store.setRoom(room);

    res.status(201).json({
      ok: true,
      room: engine.getRoomSnapshot(room),
      coins: store.getUserCoins(req.user.uid),
    });
  } catch (err) {
    res.status(400).json({ ok: false, message: err.message || 'Failed to create room' });
  }
});

app.get('/api/rooms/:code', (req, res) => {
  const room = store.getRoom(req.params.code);
  if (!room) return res.status(404).json({ ok: false, message: 'Room not found' });
  res.json({ ok: true, room: engine.getRoomSnapshot(room) });
});

app.delete('/api/rooms/:code', auth.requireAuth, (req, res) => {
  const room = store.getRoom(req.params.code);
  if (!room) return res.status(404).json({ ok: false, message: 'Room not found' });
  if (!canManageRoom(room, req.user)) {
    return res.status(403).json({ ok: false, message: 'Only the Room Host or Admin can delete this room.' });
  }
  const code = room.code;
  // Auto-refund entry coins if room is deleted BEFORE auction starts (still in LOBBY)!
  let refundedCount = 0;
  if (room.status === 'LOBBY' && Array.isArray(room.chargedUsers) && room.chargedUsers.length > 0) {
    const entryFee = room.entryFee !== undefined ? Math.max(0, Number(room.entryFee) || 0) : store.getCoinSettings().entryFee;
    if (entryFee > 0) {
      for (const uid of room.chargedUsers) {
        const resRef = store.adjustUserCoins(uid, entryFee, {
          type: 'REFUND',
          ref: code,
          note: `Auto-refund (Lobby ${code} deleted)`,
          createdBy: 'System',
        });
        if (resRef.ok) refundedCount += 1;
      }
    }
  }
  engine.clearTimers(code);
  io.to(code).emit('room:deleted', { code });
  store.deleteRoom(code);
  res.json({
    ok: true,
    code,
    refundedCount,
    message: refundedCount > 0 ? `Room ${code} deleted & ${refundedCount} player(s) refunded.` : `Room ${code} deleted.`,
  });
});

app.post('/api/rooms/:code/import-players', auth.requireAuth, (req, res) => {
  const room = store.getRoom(req.params.code);
  if (!room) return res.status(404).json({ ok: false, message: 'Room not found' });
  if (!canManageRoom(room, req.user)) {
    return res.status(403).json({ ok: false, message: 'Only the Room Host or Admin can import players.' });
  }
  const incoming = Array.isArray(req.body?.players) ? req.body.players : [];
  if (incoming.length === 0) {
    return res.status(400).json({ ok: false, message: 'Provide a non-empty players array.' });
  }
  const replace = Boolean(req.body?.replace);
  const formatted = incoming.map((p, idx) => ({
    id: `imp-${Date.now()}-${idx}-${uuidv4().slice(0, 5)}`,
    name: String(p.name || `Player ${idx + 1}`).trim(),
    role: ['BAT', 'BOWL', 'AR', 'WK'].includes(String(p.role || '').toUpperCase())
      ? String(p.role).toUpperCase()
      : 'BAT',
    country: String(p.country || 'Local').trim(),
    overseas: Boolean(p.overseas),
    basePrice: Math.max(1, Number(p.basePrice) || 100),
    set: String(p.set || 'Custom').trim(),
    rating: Math.max(50, Math.min(99, Number(p.rating) || 78)),
    photoUrl: p.photoUrl || null,
    status: 'PENDING',
    soldToTeamId: null,
    soldToTeamCode: null,
    soldPrice: null,
  }));

  if (replace) {
    room.players = formatted;
  } else {
    room.players.push(...formatted);
  }
  engine.pushSystemChat(room, `${formatted.length} custom player(s) imported!`);
  store.setRoom(room);
  emitRoom(room);
  res.json({ ok: true, added: formatted.length, total: room.players.length });
});

app.post('/api/rooms/:code/trade', auth.requireAuth, (req, res) => {
  const room = store.getRoom(req.params.code);
  if (!room) return res.status(404).json({ ok: false, message: 'Room not found' });
  const { fromTeamId, toTeamId, offerPlayerIds, requestPlayerIds } = req.body || {};
  const fromTeam = room.teams.find((t) => t.id === fromTeamId);
  const allowed = canManageRoom(room, req.user) || (fromTeam && fromTeam.ownerClientId === req.user.uid);
  if (!allowed) {
    return res.status(403).json({ ok: false, message: 'Only the team owner, Room Host, or Admin can execute this trade.' });
  }
  const result = engine.executeTrade(room, { fromTeamId, toTeamId, offerPlayerIds, requestPlayerIds });
  if (!result.ok) {
    return res.status(400).json({ ok: false, message: result.reason });
  }
  emitRoom(room);
  res.json({ ok: true, room: engine.getRoomSnapshot(room) });
});

app.get('/api/rooms/:code/export', (req, res) => {
  const room = store.getRoom(req.params.code);
  if (!room) return res.status(404).json({ ok: false, message: 'Room not found' });
  res.json({
    ok: true,
    code: room.code,
    name: room.name,
    rules: room.rules,
    evaluations: engine.computeEvaluations(room),
    teams: room.teams.map((t) => ({
      code: t.code,
      name: t.name,
      ownerName: t.ownerName,
      purseLeft: t.purse,
      players: t.players,
    })),
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SOCKET.IO REAL-TIME EVENTS
// ─────────────────────────────────────────────────────────────────────────────

function isRoomHostOrAdmin(socket, room) {
  return canManageRoom(room, socket.data.user);
}

function rejectUnauthorizedHost(socket, cb) {
  const msg = 'Only the Room Host or Admin can perform this action.';
  socket.emit('room:error', { message: msg });
  if (typeof cb === 'function') cb({ ok: false, message: msg });
}

io.on('connection', (socket) => {
  const handshakeToken = socket.handshake?.auth?.token;
  if (handshakeToken) {
    const decoded = auth.verifyToken(handshakeToken);
    if (decoded) {
      socket.data.user = decoded;
      socket.data.clientId = decoded.uid;
      socket.data.name = decoded.name;
    }
  }

  socket.on('time:ping', (cb) => {
    if (typeof cb === 'function') cb({ serverTime: Date.now() });
  });

  socket.on('room:join', ({ code, name, clientId, token } = {}, cb) => {
    if (token) {
      const decoded = auth.verifyToken(token);
      if (decoded) {
        socket.data.user = decoded;
      }
    }
    const room = store.getRoom(code);
    if (!room) {
      if (typeof cb === 'function') cb({ ok: false, message: 'Room not found.' });
      return;
    }
    const cleanCode = room.code;
    socket.join(cleanCode);
    socket.data.roomCode = cleanCode;
    socket.data.clientId = socket.data.user?.uid || clientId || socket.id;
    socket.data.name = socket.data.user?.name || name || 'Guest';

    const presenceKey = `${cleanCode}:${socket.data.clientId}`;
    const pendingTimer = disconnectGraceTimers.get(presenceKey);
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      disconnectGraceTimers.delete(presenceKey);
    }

    if (!room.hostClientId && socket.data.user?.uid) {
      room.hostClientId = socket.data.user.uid;
      room.hostName = socket.data.user.name || room.hostName;
      store.setRoom(room);
    }

    if (announcedOfflineUsers.delete(presenceKey)) {
      const team = room.teams.find((t) => t.ownerClientId === socket.data.clientId);
      const tag = team ? ` (${team.code})` : '';
      engine.pushSystemChat(room, `${socket.data.name}${tag} is back online!`);
      store.setRoom(room);
    }

    const snap = engine.getRoomSnapshot(room);
    snap.onlineUserIds = getOnlineUserIds(cleanCode);
    emitRoom(room);
    if (typeof cb === 'function') cb({ ok: true, room: snap });
  });

  socket.on('room:claim_team', ({ code, teamId, ownerName, clientId } = {}, cb) => {
    const room = store.getRoom(code || socket.data.roomCode);
    if (!room) return typeof cb === 'function' && cb({ ok: false, message: 'Room not found.' });
    const team = room.teams.find((t) => t.id === teamId);
    if (!team) return typeof cb === 'function' && cb({ ok: false, message: 'Team not found.' });

    const cId = socket.data.user?.uid || clientId || socket.data.clientId || socket.id;
    if (!team.isBot && team.ownerClientId && team.ownerClientId !== cId) {
      return typeof cb === 'function' && cb({ ok: false, message: 'Team already claimed by another owner.' });
    }

    // Release any previous team held by this client in this room
    const alreadyOwnedInRoom = room.teams.some((t) => t.ownerClientId === cId);
    if (!Array.isArray(room.chargedUsers)) room.chargedUsers = [];
    const userRec = socket.data.user?.uid ? store.getUserById(socket.data.user.uid) : null;
    const isAdminUser = userRec?.role === 'ADMIN';
    const entryFee = room.isFreeRoom
      ? 0
      : (room.entryFee !== undefined ? Math.max(0, Number(room.entryFee) || 0) : store.getCoinSettings().entryFee);

    // Charge room.entryFee ONCE per player per room (team switch inside lobby = FREE; Host already paid on create!)
    if (!alreadyOwnedInRoom && !room.chargedUsers.includes(cId) && !isAdminUser && entryFee > 0) {
      if (!userRec) {
        const msg = 'Please sign in to claim a team.';
        socket.emit('room:error', { message: msg });
        return typeof cb === 'function' && cb({ ok: false, message: msg });
      }
      const debit = store.adjustUserCoins(userRec.id, -entryFee, {
        type: 'ROOM_JOIN_FEE',
        ref: room.code,
        note: `Joined auction room ${room.code} (${team.code}) • Entry ${entryFee}`,
        createdBy: 'System',
      });
      if (!debit.ok) {
        const msg = `Minimum ${entryFee} coins required to join. Your balance: ${store.getUserCoins(userRec.id)} coins.`;
        socket.emit('room:error', { message: msg, code: 'INSUFFICIENT_COINS' });
        return typeof cb === 'function' && cb({ ok: false, code: 'INSUFFICIENT_COINS', message: msg });
      }
      room.chargedUsers.push(cId);
    }

    for (const t of room.teams) {
      if (t.ownerClientId === cId && t.id !== teamId) {
        t.ownerClientId = null;
        t.ownerName = null;
        t.isBot = false;
      }
    }

    team.ownerClientId = cId;
    team.ownerName = String(socket.data.user?.name || ownerName || socket.data.name || 'Owner').trim();
    team.isBot = false;
    engine.pushSystemChat(room, `${team.ownerName} claimed ${team.name} (${team.code})!`);
    store.setRoom(room);
    emitRoom(room);
    if (typeof cb === 'function') cb({ ok: true });
  });

  socket.on('room:start', ({ code } = {}, cb) => {
    const room = store.getRoom(code || socket.data.roomCode);
    if (!room) return typeof cb === 'function' && cb({ ok: false, message: 'Room not found.' });
    if (!isRoomHostOrAdmin(socket, room)) return rejectUnauthorizedHost(socket, cb);
    if (room.status === 'LOBBY') {
      const claimedTeams = room.teams.filter((t) => t.ownerClientId && !t.isBot);
      if (claimedTeams.length < 2) {
        const msg = 'At least 2 players must claim a team before starting the auction.';
        socket.emit('room:error', { message: msg });
        if (typeof cb === 'function') cb({ ok: false, message: msg });
        return;
      }

      // Remove all unclaimed teams so ONLY joined players' franchises enter the auction
      const removedIds = new Set(room.teams.filter((t) => !t.ownerClientId || t.isBot).map((t) => t.id));
      if (removedIds.size > 0) {
        for (const p of room.players) {
          if (p.isRetained && removedIds.has(p.soldToTeamId)) {
            p.status = 'PENDING';
            p.isRetained = false;
            p.retentionPrice = null;
            p.soldToTeamId = null;
            p.soldToTeamCode = null;
            p.soldPrice = null;
          }
        }
        room.teams = claimedTeams;
      }

      const poolTotal = engine.scalePoolForTeams(room);
      engine.pushSystemChat(
        room,
        `Auction is LIVE with ${claimedTeams.length} teams & ${poolTotal} players (${claimedTeams.map((t) => t.code).join(', ')})!`
      );
      engine.startNextPlayer(room, emitRoom);
    }
    if (typeof cb === 'function') cb({ ok: true });
  });

  socket.on('room:bid', ({ code, teamId, bidderName } = {}, cb) => {
    const res = engine.placeBid(code || socket.data.roomCode, teamId, socket.data.user?.name || bidderName || socket.data.name, emitRoom, false);
    if (typeof cb === 'function') cb(res);
  });

  socket.on('room:pass', ({ code } = {}, cb) => {
    const room = store.getRoom(code || socket.data.roomCode);
    if (!room) return typeof cb === 'function' && cb({ ok: false, message: 'Room not found.' });
    const uid = socket.data.user?.uid || socket.data.clientId || socket.id;
    const res = engine.votePassLot(room, uid, emitRoom);
    if (typeof cb === 'function') cb(res);
  });

  socket.on('room:reaction', ({ code, emoji } = {}) => {
    const room = store.getRoom(code || socket.data.roomCode);
    if (!room) return;
    const allowed = ['🔥', '🔨', '👏', '💰', '😱', '😂', '👑', '⚡'];
    const clean = allowed.includes(emoji) ? emoji : '🔥';
    const uid = socket.data.user?.uid || socket.data.clientId;
    const team = room.teams.find((t) => t.ownerClientId === uid);
    io.to(room.code).emit('room:reaction', {
      emoji: clean,
      sender: socket.data.user?.name || socket.data.name || 'Owner',
      teamCode: team ? team.code : '',
      at: Date.now(),
    });
  });

  socket.on('room:pause', ({ code } = {}, cb) => {
    const room = store.getRoom(code || socket.data.roomCode);
    if (!room || room.status !== 'LIVE') return;
    if (!isRoomHostOrAdmin(socket, room)) return rejectUnauthorizedHost(socket, cb);
    engine.clearTimers(room.code);
    room.status = 'PAUSED';
    room.endsAt = null;
    engine.pushSystemChat(room, 'Auction paused by Host.');
    store.setRoom(room);
    emitRoom(room);
    if (typeof cb === 'function') cb({ ok: true });
  });

  socket.on('room:resume', ({ code } = {}, cb) => {
    const room = store.getRoom(code || socket.data.roomCode);
    if (!room || room.status !== 'PAUSED') return;
    if (!isRoomHostOrAdmin(socket, room)) return rejectUnauthorizedHost(socket, cb);
    room.status = 'LIVE';
    room.endsAt = Date.now() + room.rules.timerSeconds * 1000;
    engine.pushSystemChat(room, 'Auction resumed!');
    store.setRoom(room);
    emitRoom(room);
    engine.scheduleCountdownEnd(room, emitRoom);
    engine.scheduleBotBid(room, emitRoom);
    if (typeof cb === 'function') cb({ ok: true });
  });

  socket.on('room:force_sold', ({ code } = {}, cb) => {
    const room = store.getRoom(code || socket.data.roomCode);
    if (!room || !room.currentPlayer) return;
    if (!isRoomHostOrAdmin(socket, room)) return rejectUnauthorizedHost(socket, cb);
    engine.finalizeCurrentPlayer(room, emitRoom, false);
    if (typeof cb === 'function') cb({ ok: true });
  });

  socket.on('room:mark_unsold', ({ code } = {}, cb) => {
    const room = store.getRoom(code || socket.data.roomCode);
    if (!room || !room.currentPlayer) return;
    if (!isRoomHostOrAdmin(socket, room)) return rejectUnauthorizedHost(socket, cb);
    engine.finalizeCurrentPlayer(room, emitRoom, true);
    if (typeof cb === 'function') cb({ ok: true });
  });

  socket.on('room:next', ({ code } = {}, cb) => {
    const room = store.getRoom(code || socket.data.roomCode);
    if (!room) return;
    if (!isRoomHostOrAdmin(socket, room)) return rejectUnauthorizedHost(socket, cb);
    engine.startNextPlayer(room, emitRoom);
    if (typeof cb === 'function') cb({ ok: true });
  });

  socket.on('room:undo_bid', ({ code } = {}, cb) => {
    const room = store.getRoom(code || socket.data.roomCode);
    if (!room) return;
    if (!isRoomHostOrAdmin(socket, room)) return rejectUnauthorizedHost(socket, cb);
    const res = engine.undoLastBid(room, emitRoom);
    if (typeof cb === 'function') cb(res);
  });

  socket.on('room:restart_unsold', ({ code } = {}, cb) => {
    const room = store.getRoom(code || socket.data.roomCode);
    if (!room) return;
    if (!isRoomHostOrAdmin(socket, room)) return rejectUnauthorizedHost(socket, cb);
    if (room.status === 'COMPLETED' || room.prizeSettled) {
      const msg = 'Auction is already completed and settled.';
      socket.emit('room:error', { message: msg });
      if (typeof cb === 'function') cb({ ok: false, message: msg });
      return;
    }
    const res = engine.restartUnsoldRound(room, emitRoom);
    if (typeof cb === 'function') cb(res);
  });

  socket.on('room:delete', ({ code } = {}, cb) => {
    const room = store.getRoom(code || socket.data.roomCode);
    if (!room) return typeof cb === 'function' && cb({ ok: false, message: 'Room not found.' });
    if (!isRoomHostOrAdmin(socket, room)) return rejectUnauthorizedHost(socket, cb);
    const targetCode = room.code;
    engine.clearTimers(targetCode);
    io.to(targetCode).emit('room:deleted', { code: targetCode });
    store.deleteRoom(targetCode);
    if (typeof cb === 'function') cb({ ok: true, code: targetCode });
  });

  socket.on('room:chat', ({ code, sender, text } = {}, cb) => {
    const room = store.getRoom(code || socket.data.roomCode);
    const cleanText = String(text || '').trim().slice(0, 280);
    if (!room || !cleanText) return;
    const uid = socket.data.user?.uid || socket.data.clientId;
    const team = room.teams.find((t) => t.ownerClientId === uid);
    room.chat.push({
      id: uuidv4(),
      sender: String(socket.data.user?.name || sender || socket.data.name || 'Owner').trim(),
      teamCode: team ? team.code : '',
      text: cleanText,
      at: Date.now(),
      isSystem: false,
    });
    if (room.chat.length > 80) room.chat = room.chat.slice(-80);
    store.setRoom(room);
    emitRoom(room);
    if (typeof cb === 'function') cb({ ok: true });
  });

  socket.on('room:voice_note', ({ code, audioBase64, mimeType, durationMs } = {}, cb) => {
    const room = store.getRoom(code || socket.data.roomCode);
    if (!room) return typeof cb === 'function' && cb({ ok: false, message: 'Room not found.' });
    const raw = String(audioBase64 || '').trim();
    if (!raw) return typeof cb === 'function' && cb({ ok: false, message: 'Empty audio clip.' });

    let buf;
    try {
      buf = Buffer.from(raw, 'base64');
    } catch (_) {
      return typeof cb === 'function' && cb({ ok: false, message: 'Invalid audio data.' });
    }
    if (!buf || buf.length < 100 || buf.length > MAX_VOICE_BYTES) {
      return typeof cb === 'function' && cb({ ok: false, message: 'Voice note must be under 15 seconds (350 KB).' });
    }

    const allowedTypes = new Set(['audio/webm', 'audio/mp4', 'audio/m4a', 'audio/aac', 'audio/ogg', 'audio/wav']);
    const cleanMime = String(mimeType || 'audio/mp4').split(';')[0].trim().toLowerCase();
    const contentType = allowedTypes.has(cleanMime) ? cleanMime : 'audio/mp4';

    const clipId = `vc-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    pruneVoiceClips();
    voiceClips.set(clipId, { buf, contentType, ts: Date.now() });

    const uid = socket.data.user?.uid || socket.data.clientId;
    const team = room.teams.find((t) => t.ownerClientId === uid);
    const secs = Math.max(1, Math.min(15, Math.round((Number(durationMs) || 1000) / 1000)));
    const senderName = String(socket.data.user?.name || socket.data.name || 'Owner').trim();
    const msg = {
      id: uuidv4(),
      sender: senderName,
      senderId: uid || '',
      teamCode: team ? team.code : '',
      text: `Voice note (${secs}s)`,
      voiceClipId: clipId,
      voiceDurationMs: Math.max(500, Math.min(15000, Math.round(Number(durationMs) || secs * 1000))),
      at: Date.now(),
      isSystem: false,
    };

    room.chat.push(msg);
    if (room.chat.length > 80) room.chat = room.chat.slice(-80);
    store.setRoom(room);
    emitRoom(room);

    io.to(room.code).emit('room:voice_note', {
      code: room.code,
      senderId: uid || '',
      message: msg,
      clipUrl: `/api/voice-clips/${clipId}`,
    });
    if (typeof cb === 'function') cb({ ok: true, clipId });
  });

  socket.on('disconnect', () => {
    const cleanCode = socket.data?.roomCode;
    const uid = socket.data?.user?.uid || socket.data?.clientId;
    if (!cleanCode || !uid) return;
    const room = store.getRoom(cleanCode);
    if (!room) return;

    // Immediately push updated onlineUserIds so status dots update instantly
    emitRoom(room);

    // Wait 4s before announcing in Chat so quick reconnects never spam
    const presenceKey = `${cleanCode}:${uid}`;
    if (disconnectGraceTimers.has(presenceKey)) {
      clearTimeout(disconnectGraceTimers.get(presenceKey));
    }
    const timer = setTimeout(() => {
      disconnectGraceTimers.delete(presenceKey);
      const liveRoom = store.getRoom(cleanCode);
      if (!liveRoom) return;
      const onlineNow = getOnlineUserIds(cleanCode);
      if (onlineNow.includes(String(uid))) return;
      const team = liveRoom.teams.find((t) => t.ownerClientId === String(uid));
      const isHost = liveRoom.hostClientId === String(uid);
      if (!team && !isHost) return;
      if (!announcedOfflineUsers.has(presenceKey)) {
        announcedOfflineUsers.add(presenceKey);
        const name = team?.ownerName || socket.data?.name || 'Player';
        const tag = team ? ` (${team.code})` : '';
        engine.pushSystemChat(liveRoom, `${name}${tag} went offline.`);
        store.setRoom(liveRoom);
        emitRoom(liveRoom);
      }
    }, 4000);
    disconnectGraceTimers.set(presenceKey, timer);
  });
});

// Admin-Only Agora RTC Live Voice Token Gate
function hashUidToInt(str) {
  const hash = crypto.createHash('sha1').update(String(str || 'guest')).digest();
  // Positive 31-bit non-zero integer UID required by Agora
  return (hash.readUInt32BE(0) & 0x7fffffff) || 1;
}

app.get('/api/voice/agora-token', auth.requireAuth, (req, res) => {
  const code = String(req.query.room || '').trim().toUpperCase();
  if (!code) {
    return res.status(400).json({ ok: false, message: 'Room code is required.' });
  }
  const room = store.getRoom(code);
  if (!room) {
    return res.status(404).json({ ok: false, message: 'Room not found.' });
  }
  if (!room.liveVoiceEnabled) {
    return res.status(403).json({
      ok: false,
      code: 'LIVE_VOICE_DISABLED',
      message: 'Live Voice Call is enabled only for Admin-hosted rooms.',
    });
  }

  const appId = String(process.env.AGORA_APP_ID || '').trim();
  const appCertificate = String(process.env.AGORA_APP_CERTIFICATE || '').trim();
  if (!appId) {
    return res.status(503).json({
      ok: false,
      code: 'AGORA_NOT_CONFIGURED',
      message: 'Agora App ID is not configured on the server yet.',
    });
  }

  const channel = `auction_${room.code}`;
  const uid = hashUidToInt(req.user.uid || req.user.id || req.user.mobile);
  const expireSeconds = 7200; // 2 hours
  let token = '';

  if (appCertificate) {
    try {
      const { RtcTokenBuilder, RtcRole } = require('agora-token');
      token = RtcTokenBuilder.buildTokenWithUid(
        appId,
        appCertificate,
        channel,
        uid,
        RtcRole.PUBLISHER,
        expireSeconds,
        expireSeconds
      );
    } catch (err) {
      return res.status(500).json({
        ok: false,
        message: `Failed to generate Agora token: ${err?.message || 'install agora-token'}`,
      });
    }
  }

  return res.json({
    ok: true,
    appId,
    channel,
    uid,
    token,
    expiresIn: expireSeconds,
  });
});

// Ensure unknown /api/* routes always return JSON (never HTML)
app.all('/api/*', (_req, res) => {
  res.status(404).json({ ok: false, message: 'API endpoint not found. Please update server.' });
});

// Fallback SPA
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

process.on('SIGINT', () => {
  store.flushStoreSync();
  process.exit(0);
});
process.on('SIGTERM', () => {
  store.flushStoreSync();
  process.exit(0);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🏏 Cricket Auction Server running on http://0.0.0.0:${PORT}`);
});
