const { v4: uuidv4 } = require('uuid');
const { IPL_TEAMS, IPL_PLAYERS, CUSTOM_TOURNAMENT_TEAMS } = require('./data/iplPreset');
const store = require('./store');

// Active timers per room code (in-memory, never persisted)
const roomTimers = new Map();
const botTimers = new Map();

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return store.getRoom(code) ? generateRoomCode() : code;
}

function getBidIncrement(currentBid, rules) {
  if (rules.currencyMode === 'POINTS' || rules.currencyMode === 'INR') {
    const inc = Number(rules.customIncrement) || 50;
    return inc;
  }
  // IPL slabs (stored in Lakhs: 100 = 1 Cr)
  if (currentBid < 100) return 5;
  if (currentBid < 200) return 10;
  if (currentBid < 500) return 20;
  return 25;
}

function getNextBidAmount(room) {
  if (!room.currentPlayer) return 0;
  if (!room.currentHighestTeamId) return room.currentPlayer.basePrice;
  return room.currentBid + getBidIncrement(room.currentBid, room.rules);
}

function getMinReserveForTeam(room, team, pendingPlayerIsCounted) {
  const squadCount = team.players.length + (pendingPlayerIsCounted ? 1 : 0);
  const remainingMinNeeded = Math.max(0, room.rules.minSquad - squadCount);
  const minBase = room.rules.currencyMode === 'LAKHS' ? 50 : Math.max(10, Number(room.rules.customIncrement) || 50);
  return remainingMinNeeded * minBase;
}

function canTeamBid(room, teamId, bidAmount) {
  if (room.status !== 'LIVE' || !room.currentPlayer) {
    return { ok: false, reason: 'Auction is not live right now.' };
  }
  const team = room.teams.find((t) => t.id === teamId);
  if (!team) return { ok: false, reason: 'Team not found.' };
  if (room.currentHighestTeamId === teamId) {
    return { ok: false, reason: 'You are already the highest bidder.' };
  }
  if (team.players.length >= room.rules.maxSquad) {
    return { ok: false, reason: `Squad is full (${room.rules.maxSquad}/${room.rules.maxSquad}).` };
  }
  if (room.currentPlayer.overseas) {
    const osCount = team.players.filter((p) => p.overseas).length;
    if (osCount >= room.rules.maxOverseas) {
      return { ok: false, reason: `Overseas limit reached (${room.rules.maxOverseas}).` };
    }
  }
  if (bidAmount > team.purse) {
    return { ok: false, reason: 'Insufficient purse remaining.' };
  }
  const reserve = getMinReserveForTeam(room, team, true);
  if (team.purse - bidAmount < reserve) {
    return { ok: false, reason: 'Must reserve budget to complete minimum squad.' };
  }
  return { ok: true };
}

function computeEvaluations(room) {
  return room.teams
    .map((team) => {
      const players = team.players || [];
      const count = players.length;
      const bat = players.filter((p) => p.role === 'BAT').length;
      const bowl = players.filter((p) => p.role === 'BOWL').length;
      const ar = players.filter((p) => p.role === 'AR').length;
      const wk = players.filter((p) => p.role === 'WK').length;
      const overseas = players.filter((p) => p.overseas).length;
      const spent = players.reduce((s, p) => s + (Number(p.soldPrice) || 0), 0);

      const avgRating =
        count > 0
          ? players.reduce((s, p) => s + (Number(p.rating) || 75), 0) / count
          : 0;
      const top11 = [...players]
        .sort((a, b) => (Number(b.rating) || 75) - (Number(a.rating) || 75))
        .slice(0, 11);
      const top11Rating =
        top11.length > 0
          ? top11.reduce((s, p) => s + (Number(p.rating) || 75), 0) / top11.length
          : 0;

      // Balance bonus out of 100
      let balance = 0;
      if (wk >= 1) balance += 20;
      if (bat >= 3) balance += 25;
      else balance += bat * 7;
      if (bowl >= 3) balance += 25;
      else balance += bowl * 7;
      if (ar >= 2) balance += 20;
      else balance += ar * 8;
      if (count >= Math.min(11, room.rules.minSquad)) balance += 10;
      balance = Math.min(100, balance);

      const overallScore =
        count === 0 ? 0 : Math.round(top11Rating * 0.65 + balance * 0.35);

      return {
        teamId: team.id,
        code: team.code,
        name: team.name,
        color: team.color,
        textColor: team.textColor,
        ownerName: team.ownerName || (team.isBot ? 'AI Bot' : 'Unclaimed'),
        isBot: team.isBot,
        playerCount: count,
        spent,
        purseLeft: team.purse,
        bat,
        bowl,
        ar,
        wk,
        overseas,
        avgRating: Number(avgRating.toFixed(1)),
        top11Rating: Number(top11Rating.toFixed(1)),
        balanceScore: balance,
        overallScore,
      };
    })
    .sort((a, b) => b.overallScore - a.overallScore || b.avgRating - a.avgRating);
}

function getRoomSnapshot(room) {
  const soldPlayers = room.players.filter((p) => p.status === 'SOLD');
  const unsoldPlayers = room.players.filter((p) => p.status === 'UNSOLD');
  const upcomingPlayers = room.players.filter((p) => p.status === 'PENDING');
  const topBuys = [...soldPlayers]
    .sort((a, b) => (b.soldPrice || 0) - (a.soldPrice || 0))
    .slice(0, 5);

  return {
    code: room.code,
    name: room.name,
    mode: room.mode,
    isPublic: room.isPublic,
    hostName: room.hostName,
    hostClientId: room.hostClientId,
    status: room.status, // LOBBY | LIVE | PAUSED | SOLD_FLASH | UNSOLD_FLASH | COMPLETED
    round: room.round,
    rules: room.rules,
    teams: room.teams,
    currentPlayer: room.currentPlayer,
    currentBid: room.currentBid,
    currentHighestTeamId: room.currentHighestTeamId,
    nextBidAmount: getNextBidAmount(room),
    bidHistory: room.bidHistory.slice(0, 25),
    counts: {
      total: room.players.length,
      sold: soldPlayers.length,
      unsold: unsoldPlayers.length,
      upcoming: upcomingPlayers.length,
    },
    upcomingPlayers: upcomingPlayers.slice(0, 20),
    unsoldPlayers: unsoldPlayers.slice(0, 30),
    topBuys,
    lastResult: room.lastResult || null,
    chat: room.chat.slice(-40),
    endsAt: room.endsAt,
    serverTime: Date.now(),
    evaluations: computeEvaluations(room),
  };
}

function createRoom(options = {}) {
  const mode = options.mode === 'CUSTOM' ? 'CUSTOM' : 'IPL';
  const isIPL = mode === 'IPL';

  const rules = {
    purse: Number(options.purse) || (isIPL ? 10000 : 10000), // 10000 Lakhs = 100 Cr
    minSquad: Number(options.minSquad) || (isIPL ? 11 : 8),
    maxSquad: Number(options.maxSquad) || (isIPL ? 25 : 15),
    maxOverseas: options.maxOverseas !== undefined ? Number(options.maxOverseas) : (isIPL ? 8 : 15),
    timerSeconds: Math.max(8, Math.min(60, Number(options.timerSeconds) || 15)),
    currencyMode: options.currencyMode || (isIPL ? 'LAKHS' : 'POINTS'),
    customIncrement: Number(options.customIncrement) || 50,
    enableBots: options.enableBots !== false,
  };

  const baseTeams =
    Array.isArray(options.teams) && options.teams.length >= 2
      ? options.teams
      : isIPL
        ? IPL_TEAMS
        : CUSTOM_TOURNAMENT_TEAMS;

  const teams = baseTeams.map((t, idx) => ({
    id: t.id || `team-${idx + 1}`,
    code: String(t.code || `T${idx + 1}`).toUpperCase().slice(0, 6),
    name: String(t.name || `Team ${idx + 1}`).trim(),
    color: t.color || IPL_TEAMS[idx % IPL_TEAMS.length].color,
    textColor: t.textColor || '#FFFFFF',
    botStyle: t.botStyle || ['BALANCED', 'AGGRESSIVE', 'SNIPER', 'VALUE_HUNTER'][idx % 4],
    ownerName: null,
    ownerClientId: null,
    isBot: Boolean(rules.enableBots),
    purse: rules.purse,
    players: [],
  }));

  const rawPlayers =
    Array.isArray(options.players) && options.players.length > 0
      ? options.players
      : isIPL
        ? IPL_PLAYERS
        : IPL_PLAYERS.slice(0, 24);

  const players = rawPlayers.map((p, idx) => ({
    id: p.id || `p-${idx + 1}-${uuidv4().slice(0, 6)}`,
    name: String(p.name || `Player ${idx + 1}`).trim(),
    role: ['BAT', 'BOWL', 'AR', 'WK'].includes(String(p.role || '').toUpperCase())
      ? String(p.role).toUpperCase()
      : 'BAT',
    country: String(p.country || 'India').trim(),
    overseas: Boolean(p.overseas),
    basePrice: Math.max(1, Number(p.basePrice) || (isIPL ? 50 : 100)),
    set: String(p.set || 'General').trim(),
    rating: Math.max(50, Math.min(99, Number(p.rating) || 78)),
    photoUrl: p.photoUrl || null,
    status: 'PENDING', // PENDING | SOLD | UNSOLD
    soldToTeamId: null,
    soldToTeamCode: null,
    soldPrice: null,
  }));

  const code = generateRoomCode();
  const room = {
    code,
    name: String(options.name || (isIPL ? 'IPL Mega Auction' : 'Local Cricket Auction')).trim(),
    mode,
    isPublic: Boolean(options.isPublic),
    hostName: String(options.hostName || 'Host').trim(),
    hostClientId: options.hostClientId || null,
    status: 'LOBBY',
    round: 1,
    rules,
    teams,
    players,
    currentPlayer: null,
    currentBid: 0,
    currentHighestTeamId: null,
    bidHistory: [],
    lastResult: null,
    chat: [
      {
        id: uuidv4(),
        sender: 'System',
        text: `Room ${code} created! Share this code so owners can claim their franchise.`,
        at: Date.now(),
        isSystem: true,
      },
    ],
    endsAt: null,
    createdAt: Date.now(),
  };

  store.setRoom(room);
  return room;
}

function clearTimers(code) {
  const t = roomTimers.get(code);
  if (t) {
    clearTimeout(t);
    roomTimers.delete(code);
  }
  const b = botTimers.get(code);
  if (b) {
    clearTimeout(b);
    botTimers.delete(code);
  }
}

function pushSystemChat(room, text) {
  room.chat.push({
    id: uuidv4(),
    sender: 'Auctioneer',
    text,
    at: Date.now(),
    isSystem: true,
  });
  if (room.chat.length > 80) room.chat = room.chat.slice(-80);
}

function scheduleBotBid(room, emit) {
  if (!room.rules.enableBots || room.status !== 'LIVE' || !room.currentPlayer) return;
  const existing = botTimers.get(room.code);
  if (existing) clearTimeout(existing);

  const delay = 1400 + Math.floor(Math.random() * 2400);
  const timer = setTimeout(() => {
    botTimers.delete(room.code);
    const liveRoom = store.getRoom(room.code);
    if (!liveRoom || liveRoom.status !== 'LIVE' || !liveRoom.currentPlayer) return;

    const nextBid = getNextBidAmount(liveRoom);
    const player = liveRoom.currentPlayer;

    // Evaluate all AI bot teams willing to bid
    const interested = [];
    for (const team of liveRoom.teams) {
      if (!team.isBot) continue;
      if (liveRoom.currentHighestTeamId === team.id) continue;
      const check = canTeamBid(liveRoom, team.id, nextBid);
      if (!check.ok) continue;

      const roleNeedCount = team.players.filter((p) => p.role === player.role).length;
      let roleBoost = 1;
      if (player.role === 'WK' && roleNeedCount < 1) roleBoost = 1.35;
      if (player.role === 'AR' && roleNeedCount < 3) roleBoost = 1.25;
      if (player.role === 'BAT' && roleNeedCount < 4) roleBoost = 1.18;
      if (player.role === 'BOWL' && roleNeedCount < 4) roleBoost = 1.18;
      if (roleNeedCount >= 5) roleBoost = 0.65;

      const styleFactor =
        team.botStyle === 'AGGRESSIVE'
          ? 1.2
          : team.botStyle === 'SNIPER'
            ? 1.08
            : team.botStyle === 'VALUE_HUNTER'
              ? 0.88
              : 1.0;

      const ratingNorm = Math.max(0.45, ((Number(player.rating) || 75) - 60) / 40);
      const baseMax = liveRoom.rules.purse * (0.04 + ratingNorm * 0.14);
      const randomJitter = 0.85 + Math.random() * 0.35;
      const maxWilling = Math.max(player.basePrice * 1.1, baseMax * roleBoost * styleFactor * randomJitter);

      if (nextBid <= maxWilling) {
        interested.push(team);
      }
    }

    if (interested.length > 0) {
      const bot = interested[Math.floor(Math.random() * interested.length)];
      placeBid(liveRoom.code, bot.id, bot.name, emit, true);
    }
  }, delay);

  botTimers.set(room.code, timer);
}

function scheduleCountdownEnd(room, emit) {
  const existing = roomTimers.get(room.code);
  if (existing) clearTimeout(existing);
  if (room.status !== 'LIVE' || !room.endsAt) return;

  const waitMs = Math.max(100, room.endsAt - Date.now());
  const timer = setTimeout(() => {
    roomTimers.delete(room.code);
    const liveRoom = store.getRoom(room.code);
    if (!liveRoom || liveRoom.status !== 'LIVE' || !liveRoom.currentPlayer) return;
    finalizeCurrentPlayer(liveRoom, emit);
  }, waitMs);

  roomTimers.set(room.code, timer);
}

function pickNextPlayer(room) {
  const pending = room.players.filter((p) => p.status === 'PENDING');
  if (pending.length === 0) return null;
  return pending[0];
}

function startNextPlayer(room, emit) {
  clearTimers(room.code);
  const next = pickNextPlayer(room);
  if (!next) {
    room.currentPlayer = null;
    room.currentBid = 0;
    room.currentHighestTeamId = null;
    room.bidHistory = [];
    room.endsAt = null;
    room.status = 'COMPLETED';
    pushSystemChat(room, 'Auction Completed! Check Final Squads & Winner Leaderboard.');
    store.setRoom(room);
    emit(room);
    return;
  }

  room.currentPlayer = next;
  room.currentBid = next.basePrice;
  room.currentHighestTeamId = null;
  room.bidHistory = [];
  room.lastResult = null;
  room.status = 'LIVE';
  room.endsAt = Date.now() + room.rules.timerSeconds * 1000;
  store.setRoom(room);
  emit(room);
  scheduleCountdownEnd(room, emit);
  scheduleBotBid(room, emit);
}

function finalizeCurrentPlayer(room, emit, forcedUnsold = false) {
  clearTimers(room.code);
  const player = room.currentPlayer;
  if (!player) return;

  const dbPlayer = room.players.find((p) => p.id === player.id);
  if (!forcedUnsold && room.currentHighestTeamId) {
    const team = room.teams.find((t) => t.id === room.currentHighestTeamId);
    if (team) {
      team.purse = Math.max(0, team.purse - room.currentBid);
      const soldRecord = {
        ...player,
        status: 'SOLD',
        soldToTeamId: team.id,
        soldToTeamCode: team.code,
        soldPrice: room.currentBid,
      };
      team.players.push(soldRecord);
      if (dbPlayer) {
        dbPlayer.status = 'SOLD';
        dbPlayer.soldToTeamId = team.id;
        dbPlayer.soldToTeamCode = team.code;
        dbPlayer.soldPrice = room.currentBid;
      }
      room.lastResult = {
        type: 'SOLD',
        playerName: player.name,
        role: player.role,
        teamId: team.id,
        teamCode: team.code,
        teamName: team.name,
        teamColor: team.color,
        price: room.currentBid,
        at: Date.now(),
      };
      room.status = 'SOLD_FLASH';
      pushSystemChat(room, `SOLD! ${player.name} to ${team.name} (${team.code})!`);
    }
  } else {
    if (dbPlayer) dbPlayer.status = 'UNSOLD';
    room.lastResult = {
      type: 'UNSOLD',
      playerName: player.name,
      role: player.role,
      price: player.basePrice,
      at: Date.now(),
    };
    room.status = 'UNSOLD_FLASH';
    pushSystemChat(room, `UNSOLD — ${player.name}`);
  }

  room.endsAt = null;
  store.setRoom(room);
  emit(room);

  // Brief celebration stamp before automatically bringing next player
  const t = setTimeout(() => {
    roomTimers.delete(room.code);
    const liveRoom = store.getRoom(room.code);
    if (!liveRoom || (liveRoom.status !== 'SOLD_FLASH' && liveRoom.status !== 'UNSOLD_FLASH')) return;
    startNextPlayer(liveRoom, emit);
  }, 2600);
  roomTimers.set(room.code, t);
}

function placeBid(code, teamId, bidderName, emit, isBot = false) {
  const room = store.getRoom(code);
  if (!room) return { ok: false, reason: 'Room not found.' };
  const amount = getNextBidAmount(room);
  const check = canTeamBid(room, teamId, amount);
  if (!check.ok) return check;

  const team = room.teams.find((t) => t.id === teamId);
  room.currentBid = amount;
  room.currentHighestTeamId = team.id;
  room.bidHistory.unshift({
    id: uuidv4(),
    teamId: team.id,
    teamCode: team.code,
    teamName: team.name,
    teamColor: team.color,
    amount,
    bidderName: bidderName || team.ownerName || team.name,
    isBot,
    at: Date.now(),
  });
  if (room.bidHistory.length > 40) room.bidHistory = room.bidHistory.slice(0, 40);

  // Reset countdown nicely so rivals always get a fair chance
  const resetSecs = Math.max(8, Math.min(room.rules.timerSeconds, 12));
  room.endsAt = Date.now() + resetSecs * 1000;
  store.setRoom(room);
  emit(room);
  scheduleCountdownEnd(room, emit);
  scheduleBotBid(room, emit);
  return { ok: true, amount };
}

function undoLastBid(room, emit) {
  if (room.status !== 'LIVE' || room.bidHistory.length === 0) {
    return { ok: false, reason: 'No bids to undo.' };
  }
  room.bidHistory.shift();
  const prev = room.bidHistory[0];
  if (prev) {
    room.currentBid = prev.amount;
    room.currentHighestTeamId = prev.teamId;
  } else {
    room.currentBid = room.currentPlayer ? room.currentPlayer.basePrice : 0;
    room.currentHighestTeamId = null;
  }
  room.endsAt = Date.now() + room.rules.timerSeconds * 1000;
  pushSystemChat(room, 'Auctioneer reverted the last bid.');
  store.setRoom(room);
  emit(room);
  scheduleCountdownEnd(room, emit);
  return { ok: true };
}

function restartUnsoldRound(room, emit) {
  let count = 0;
  for (const p of room.players) {
    if (p.status === 'UNSOLD') {
      p.status = 'PENDING';
      count += 1;
    }
  }
  if (count === 0) return { ok: false, reason: 'No unsold players available.' };
  room.round += 1;
  pushSystemChat(room, `Accelerated Unsold Round ${room.round} started (${count} players)!`);
  startNextPlayer(room, emit);
  return { ok: true, count };
}

module.exports = {
  createRoom,
  getRoomSnapshot,
  startNextPlayer,
  finalizeCurrentPlayer,
  placeBid,
  undoLastBid,
  restartUnsoldRound,
  clearTimers,
  scheduleCountdownEnd,
  scheduleBotBid,
  pushSystemChat,
  computeEvaluations,
};
