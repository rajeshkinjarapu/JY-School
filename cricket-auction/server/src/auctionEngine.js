const { v4: uuidv4 } = require('uuid');
const {
  TEAM_SLOGANS,
  MODE_CONFIGS,
  MINI_RETENTIONS,
  IPL_TEAMS,
  IPL_PLAYERS,
  CUSTOM_TOURNAMENT_TEAMS,
} = require('./data/iplPreset');
const store = require('./store');

// Active timers per room code (in-memory, never persisted)
const roomTimers = new Map();
const botTimers = new Map();

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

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
  // Official IPL slabs (stored in Lakhs: 100 = 1 Cr) — +20L below ₹5 Cr, +25L at/above ₹5 Cr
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
  if (!team.ownerClientId) {
    return { ok: false, reason: 'This team is unclaimed. Only real members who claimed a team can bid.' };
  }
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

function hasTrait(players, keyword) {
  const k = keyword.toLowerCase();
  return players.some((p) => Array.isArray(p.traits) && p.traits.some((tr) => String(tr).toLowerCase().includes(k)));
}

function computePlayerStatScore(p) {
  const baseRating = Number(p.rating) || 75;
  const s = p.stats;
  if (!s || typeof s !== 'object') return baseRating;
  const m = Number(s.m) || 20;
  const expBonus = Math.min(12, m / 18);
  let raw = baseRating;
  if (p.role === 'BOWL') {
    const w = Number(s.w) || 20;
    const econ = Number(s.econ) || 8.5;
    raw = 50 + Math.min(24, w / 6.5) + Math.min(18, Math.max(0, (10.5 - econ) * 5.2)) + expBonus;
  } else if (p.role === 'AR') {
    const r = Number(s.r) || 400;
    const w = Number(s.w) || 15;
    const sr = Number(s.sr) || 125;
    raw = 52 + Math.min(14, r / 200) + Math.min(14, w / 6) + Math.min(10, Math.max(0, (sr - 110) * 0.25)) + expBonus;
  } else {
    const r = Number(s.r) || 800;
    const sr = Number(s.sr) || 125;
    raw = 50 + Math.min(22, r / 260) + Math.min(18, Math.max(0, (sr - 105) * 0.35)) + expBonus;
  }
  const clamped = Math.max(52, Math.min(99, raw));
  return clamped * 0.7 + baseRating * 0.3;
}

function computeEvaluations(room) {
  const mode = room.mode || 'MEGA';
  const minReq = Number(room.rules?.minSquad) || (mode === 'SPRINT_5' ? 5 : mode === 'CLASSIC_11' ? 11 : 15);
  const totalPurse = Number(room.rules?.purse) || 12000;
  const modeLabel = MODE_CONFIGS[mode]?.label || 'IPL Auction';

  return room.teams
    .map((team) => {
      const players = team.players || [];
      const count = players.length;
      const bat = players.filter((p) => p.role === 'BAT').length;
      const bowl = players.filter((p) => p.role === 'BOWL').length;
      const ar = players.filter((p) => p.role === 'AR').length;
      const wk = players.filter((p) => p.role === 'WK').length;
      const overseas = players.filter((p) => p.overseas).length;
      const indianCount = count - overseas;
      const spent = players.reduce((s, p) => s + (Number(p.soldPrice) || 0), 0);

      const avgRating =
        count > 0
          ? players.reduce((s, p) => s + (Number(p.rating) || 75), 0) / count
          : 0;
      const topCap = mode === 'SPRINT_5' ? 5 : 11;
      const playerStatScores = players.map((p) => ({ p, score: computePlayerStatScore(p) }));
      const topStatSlice = [...playerStatScores]
        .sort((a, b) => b.score - a.score)
        .slice(0, topCap);
      const statsScore =
        topStatSlice.length > 0
          ? topStatSlice.reduce((s, x) => s + x.score, 0) / topStatSlice.length
          : 0;

      const topSlice = [...players]
        .sort((a, b) => (Number(b.rating) || 75) - (Number(a.rating) || 75))
        .slice(0, topCap);
      const top11Rating =
        topSlice.length > 0
          ? topSlice.reduce((s, p) => s + (Number(p.rating) || 75), 0) / topSlice.length
          : 0;

      const hasDeath = hasTrait(players, 'death');
      const hasPowerplay = hasTrait(players, 'powerplay bowler') || hasTrait(players, 'swing');
      const hasSpinner = hasTrait(players, 'spin');
      const hasFinisher = hasTrait(players, 'finish') || hasTrait(players, 'power hitter');
      const hasCaptain = hasTrait(players, 'captain');
      const hasOpenerOrAnchor = hasTrait(players, 'opener') || hasTrait(players, 'anchor');

      // 1. Balance & Phase Specialists (0-100, weight 35%)
      let balance = 0;
      if (wk >= 1) balance += 20;
      if (bat >= (mode === 'SPRINT_5' ? 1 : 3)) balance += 22;
      else balance += bat * 6;
      if (bowl >= (mode === 'SPRINT_5' ? 1 : 3)) balance += 22;
      else balance += bowl * 6;
      if (ar >= (mode === 'SPRINT_5' ? 1 : 2)) balance += 16;
      else balance += ar * 7;
      if (hasDeath) balance += 5;
      if (hasPowerplay) balance += 5;
      if (hasSpinner) balance += 5;
      if (hasFinisher) balance += 5;
      balance = Math.min(100, balance);

      // 2. Value-for-Money / Smart Buys (0-100, weight 15%)
      let valueScore = 0;
      if (count > 0) {
        const fairPerSlot = totalPurse / Math.max(1, minReq);
        const totalVal = playerStatScores.reduce((sum, { p, score }) => {
          const expected = Math.max(50, fairPerSlot * (score / 82));
          const paid = Math.max(1, Number(p.soldPrice) || p.basePrice || 50);
          const ratio = paid / expected;
          const v = ratio <= 1 ? Math.min(100, 88 + (1 - ratio) * 12) : Math.max(45, 88 - (ratio - 1) * 34);
          return sum + v;
        }, 0);
        valueScore = Math.round(totalVal / count);
      }

      // 3. Chemistry & Leadership Depth (0-100, weight 10%)
      let chemistryScore = 0;
      if (hasCaptain) chemistryScore += 30;
      if (hasOpenerOrAnchor) chemistryScore += 25;
      if (count > 0 && (indianCount >= 4 || indianCount / count >= 0.5)) chemistryScore += 25;
      chemistryScore += count >= minReq ? 20 : Math.round((count / Math.max(1, minReq)) * 20);
      chemistryScore = Math.min(100, chemistryScore);

      const qualified = count >= minReq;
      // 4. Smart Purse Bonus (+0 to +8 PTS — QUALIFIED TEAMS ONLY!)
      const purseBonus =
        qualified && totalPurse > 0
          ? Math.min(8, Math.round((Math.max(0, team.purse) / totalPurse) * 20))
          : 0;

      const baseScore =
        count === 0
          ? 0
          : Math.round(statsScore * 0.4 + balance * 0.35 + valueScore * 0.15 + chemistryScore * 0.1);
      const overallScore = count === 0 ? 0 : Math.min(99, baseScore + purseBonus);

      let grade = 'C';
      if (overallScore >= 90) grade = 'A+';
      else if (overallScore >= 82) grade = 'A';
      else if (overallScore >= 75) grade = 'B+';
      else if (overallScore >= 68) grade = 'B';

      let title = 'Balanced Contender';
      let verdict = `Solid squad depth with dependable balance for ${modeLabel}.`;
      if (count === 0) {
        title = 'No Players Drafted';
        verdict = 'Draft players to receive a tactical squad grade.';
      } else if (!qualified) {
        title = 'Incomplete Squad';
        verdict = `Needs ${minReq - count} more player${minReq - count === 1 ? '' : 's'} (min ${minReq}) to qualify for the winner ranking.`;
      } else if (hasDeath && hasPowerplay && hasFinisher && hasSpinner && overallScore >= 84) {
        title = 'Complete Phase XI';
        verdict = 'Covers powerplay strikes, middle-overs spin, finishers & death bowling.';
      } else if (bowl >= 4 && bowl > bat) {
        title = 'Bowling Powerhouse';
        verdict = hasDeath ? 'Formidable attack with genuine death-over specialists.' : 'Strong bowling group with room for a death specialist.';
      } else if (bat >= 4 && bat > bowl) {
        title = 'Batting Heavyweights';
        verdict = hasFinisher ? 'Explosive batting lineup backed by proven finishers.' : 'Strong top order, slightly light on late-overs finishing.';
      } else if (ar >= 3) {
        title = 'Dynamic All-Round XI';
        verdict = 'Great tactical flexibility with multi-dimensional match-winners.';
      } else if (overallScore >= 85) {
        title = 'Tournament Favorites';
        verdict = 'Match-winners across batting, bowling and pressure overs.';
      }

      const sloganObj = TEAM_SLOGANS[team.code] || null;

      return {
        teamId: team.id,
        code: team.code,
        name: team.name,
        color: team.color,
        textColor: team.textColor,
        ownerName: team.ownerName || 'Unclaimed',
        isBot: false,
        slogan: sloganObj ? sloganObj.slogan : '',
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
        statsScore: Math.round(statsScore),
        valueScore,
        chemistryScore,
        purseBonus,
        balanceScore: balance,
        overallScore,
        grade,
        title,
        verdict,
        hasDeath,
        hasPowerplay,
        hasSpinner,
        hasFinisher,
        qualified,
      };
    })
    .sort((a, b) =>
      (Number(b.qualified) - Number(a.qualified)) ||
      (b.overallScore - a.overallScore) ||
      (b.purseLeft - a.purseLeft) ||
      (b.avgRating - a.avgRating)
    );
}

function getRoomSnapshot(room) {
  const soldPlayers = room.players.filter((p) => p.status === 'SOLD');
  const unsoldPlayers = room.players.filter((p) => p.status === 'UNSOLD');
  const upcomingPlayers = room.players.filter((p) => p.status === 'PENDING');
  const topBuys = [...soldPlayers]
    .sort((a, b) => (b.soldPrice || 0) - (a.soldPrice || 0))
    .slice(0, 5);

  const activeHumans = room.teams.filter(
    (t) => t.ownerClientId && t.id !== room.currentHighestTeamId
  );
  const passedBy = Array.isArray(room.passedBy) ? room.passedBy : [];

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
    passedBy,
    passRequired: Math.max(1, activeHumans.length),
    counts: {
      total: room.players.length,
      sold: soldPlayers.length,
      unsold: unsoldPlayers.length,
      upcoming: upcomingPlayers.length,
    },
    upcomingPlayers: upcomingPlayers.slice(0, 60),
    soldPlayers: soldPlayers.slice(0, 60),
    unsoldPlayers: unsoldPlayers.slice(0, 60),
    topBuys,
    lastResult: room.lastResult || null,
    chat: room.chat.slice(-40),
    endsAt: room.endsAt,
    serverTime: Date.now(),
    evaluations: computeEvaluations(room),
    teamSlogans: TEAM_SLOGANS,
    entryFee: room.isFreeRoom ? 0 : (room.entryFee !== undefined ? Number(room.entryFee) : store.getCoinSettings().entryFee),
    isFreeRoom: Boolean(room.isFreeRoom || (room.entryFee !== undefined && Number(room.entryFee) === 0)),
    prizePool: computePrizePool(room),
  };
}

function getPayoutShares(paidCount, qualifiedCount = null) {
  let base;
  if (paidCount >= 7) base = [50, 30, 20];
  else if (paidCount >= 5) base = [70, 30];
  else if (paidCount >= 1) base = [100];
  else base = [];

  if (qualifiedCount === null) return base;
  if (qualifiedCount <= 0) return [];
  if (qualifiedCount === 1) return [100];
  if (qualifiedCount === 2 && base.length >= 2) return [70, 30];
  return base.slice(0, qualifiedCount);
}

function buildPayoutAmounts(netPrize, shares) {
  if (!shares || shares.length === 0 || netPrize <= 0) return [];
  const plan = shares.map((pct, idx) => ({
    rank: idx + 1,
    pct,
    coins: idx === 0 ? 0 : Math.floor((netPrize * pct) / 100),
  }));
  const othersSum = plan.slice(1).reduce((s, item) => s + item.coins, 0);
  plan[0].coins = Math.max(0, netPrize - othersSum);
  return plan;
}

function computePrizePool(room) {
  const settings = store.getCoinSettings();
  const charged = Array.isArray(room.chargedUsers) ? room.chargedUsers : [];
  const entryFee = room.entryFee !== undefined ? Math.max(0, Number(room.entryFee) || 0) : Number(settings.entryFee) || 0;
  const commissionPct = Math.max(0, Math.min(30, Number(settings.adminCommissionPct ?? 5) || 0));
  const grossPool = charged.length * entryFee;
  const adminFee = Math.floor((grossPool * commissionPct) / 100);
  const netPrize = Math.max(0, grossPool - adminFee);
  const shares = getPayoutShares(charged.length);
  const payoutPlan = buildPayoutAmounts(netPrize, shares);
  return {
    paidPlayers: charged.length,
    entryFee,
    grossPool,
    commissionPct,
    adminFee,
    netPrize,
    payoutPlan,
    settled: Boolean(room.prizeSettled),
    result: room.prizeResult || null,
  };
}

function settleRoomPrize(room) {
  if (!room || room.prizeSettled) return room?.prizeResult || null;
  const pool = computePrizePool(room);
  room.prizeSettled = true;

  if (pool.grossPool <= 0) {
    room.prizeResult = {
      status: 'NO_POOL',
      grossPool: 0,
      adminFee: 0,
      commissionPct: pool.commissionPct,
      netPrize: 0,
      winners: [],
      settledAt: Date.now(),
    };
    return room.prizeResult;
  }

  const evals = computeEvaluations(room);
  const qualifiedWinners = evals
    .filter((e) => e.qualified)
    .map((e) => ({ evalObj: e, team: room.teams.find((t) => t.id === e.teamId) }))
    // Fair coin rule: AI Bot plays visibly for Trophy/Ranking and NEVER takes real players' prize coins
    .filter((x) => x.team && x.team.ownerClientId && !x.team.isBot);

  const shares = getPayoutShares(pool.paidPlayers, qualifiedWinners.length);
  const plan = buildPayoutAmounts(pool.netPrize, shares);

  if (plan.length > 0) {
    const winners = [];
    for (let i = 0; i < plan.length; i += 1) {
      const slot = plan[i];
      const { evalObj, team } = qualifiedWinners[i];
      if (slot.coins > 0) {
        store.adjustUserCoins(team.ownerClientId, slot.coins, {
          type: 'PRIZE_WON',
          ref: room.code,
          note: `Rank #${slot.rank} Prize (${slot.pct}% • Room ${room.code} • ${evalObj.code})`,
          createdBy: 'System',
        });
      }
      winners.push({
        rank: slot.rank,
        pct: slot.pct,
        coins: slot.coins,
        teamCode: evalObj.code,
        ownerName: evalObj.ownerName || team.ownerName || 'Winner',
        userId: team.ownerClientId,
      });
    }

    if (pool.adminFee > 0) {
      store.recordAdminCommission(
        pool.adminFee,
        room.code,
        `${pool.commissionPct}% admin charge from Room ${room.code}`
      );
    }

    const champion = winners[0];
    room.prizeResult = {
      status: 'PAID',
      grossPool: pool.grossPool,
      adminFee: pool.adminFee,
      commissionPct: pool.commissionPct,
      netPrize: pool.netPrize,
      winnerName: champion.ownerName,
      winnerCode: champion.teamCode,
      winnerUserId: champion.userId,
      winners,
      settledAt: Date.now(),
    };
    const summaryText = winners.map((w) => `#${w.rank} ${w.teamCode} (${w.ownerName}): +${w.coins}`).join(' • ');
    pushSystemChat(
      room,
      `🏆 PRIZES CREDITED: ${summaryText} (Pool ${pool.grossPool} − ${pool.commissionPct}% Admin Fee ${pool.adminFee})`
    );
  } else {
    // No qualified winner — auto-refund every paid player fairly!
    let refundedCount = 0;
    for (const uid of room.chargedUsers || []) {
      const r = store.adjustUserCoins(uid, pool.entryFee, {
        type: 'REFUND',
        ref: room.code,
        note: `Auto-refund (No qualified winner in Room ${room.code})`,
        createdBy: 'System',
      });
      if (r.ok) refundedCount += 1;
    }
    room.prizeResult = {
      status: 'REFUNDED',
      grossPool: pool.grossPool,
      adminFee: 0,
      commissionPct: pool.commissionPct,
      netPrize: 0,
      winners: [],
      refundedCount,
      settledAt: Date.now(),
    };
    pushSystemChat(room, `No team met minimum squad — ${refundedCount} player(s) refunded.`);
  }
  return room.prizeResult;
}

function createRoom(options = {}) {
  const rawMode = String(options.mode || 'MEGA').toUpperCase();
  const mode = rawMode === 'IPL'
    ? 'MEGA'
    : Object.prototype.hasOwnProperty.call(MODE_CONFIGS, rawMode)
      ? rawMode
      : 'MEGA';
  const preset = MODE_CONFIGS[mode];
  const isCustom = mode === 'CUSTOM';

  const rules = {
    purse: Number(options.purse) || preset.purse,
    minSquad: Number(options.minSquad) || preset.minSquad,
    maxSquad: Number(options.maxSquad) || preset.maxSquad,
    maxOverseas: options.maxOverseas !== undefined ? Number(options.maxOverseas) : preset.maxOverseas,
    timerSeconds: Math.max(8, Math.min(60, Number(options.timerSeconds) || 15)),
    currencyMode: options.currencyMode || preset.currencyMode,
    customIncrement: Number(options.customIncrement) || 50,
    enableBots: false,
  };

  const baseTeams =
    Array.isArray(options.teams) && options.teams.length >= 2
      ? options.teams
      : isCustom
        ? CUSTOM_TOURNAMENT_TEAMS
        : IPL_TEAMS;

  const teams = baseTeams.map((t, idx) => ({
    id: t.id || `team-${idx + 1}`,
    code: String(t.code || `T${idx + 1}`).toUpperCase().slice(0, 6),
    name: String(t.name || `Team ${idx + 1}`).trim(),
    color: t.color || IPL_TEAMS[idx % IPL_TEAMS.length].color,
    textColor: t.textColor || '#FFFFFF',
    botStyle: t.botStyle || ['BALANCED', 'AGGRESSIVE', 'SNIPER', 'VALUE_HUNTER'][idx % 4],
    ownerName: null,
    ownerClientId: null,
    isBot: false,
    purse: rules.purse,
    players: [],
  }));

  const rawPlayers =
    Array.isArray(options.players) && options.players.length > 0
      ? options.players
      : isCustom
        ? IPL_PLAYERS.slice(0, 24)
        : IPL_PLAYERS;

  const retainedNames = new Set();
  const formattedAll = rawPlayers.map((p, idx) => ({
    id: p.id || `p-${idx + 1}-${uuidv4().slice(0, 6)}`,
    name: String(p.name || `Player ${idx + 1}`).trim(),
    role: ['BAT', 'BOWL', 'AR', 'WK'].includes(String(p.role || '').toUpperCase())
      ? String(p.role).toUpperCase()
      : 'BAT',
    country: String(p.country || 'India').trim(),
    overseas: Boolean(p.overseas),
    basePrice: Math.max(1, Number(p.basePrice) || (isCustom ? 100 : 50)),
    set: String(p.set || 'General').trim(),
    rating: Math.max(50, Math.min(99, Number(p.rating) || 78)),
    photoUrl: p.photoUrl || null,
    stats: p.stats || null,
    traits: Array.isArray(p.traits) ? p.traits : [],
    isRetained: false,
    retentionPrice: null,
    status: 'PENDING', // PENDING | SOLD | UNSOLD
    soldToTeamId: null,
    soldToTeamCode: null,
    soldPrice: null,
  }));

  // Apply pre-retained cores for IPL Mini 2027 mode
  if (mode === 'MINI') {
    for (const team of teams) {
      const retList = MINI_RETENTIONS[team.code] || [];
      for (const r of retList) {
        const match = formattedAll.find((p) => p.name.toLowerCase() === r.name.toLowerCase());
        if (!match || retainedNames.has(match.name.toLowerCase())) continue;
        retainedNames.add(match.name.toLowerCase());
        const retRec = {
          ...match,
          status: 'SOLD',
          isRetained: true,
          retentionPrice: r.price,
          soldToTeamId: team.id,
          soldToTeamCode: team.code,
          soldPrice: r.price,
        };
        match.status = 'SOLD';
        match.isRetained = true;
        match.retentionPrice = r.price;
        match.soldToTeamId = team.id;
        match.soldToTeamCode = team.code;
        match.soldPrice = r.price;
        team.players.push(retRec);
        team.purse = Math.max(0, team.purse - r.price);
      }
    }
  }

  const players = shuffleInPlace(formattedAll);

  const code = generateRoomCode();
  const room = {
    code,
    name: String(options.name || preset.label).trim(),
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
    passedBy: [],
    lastResult: null,
    chat: [
      {
        id: uuidv4(),
        sender: 'System',
        text: `Room ${code} (${preset.label}) created! Share this code so owners can claim their franchise.`,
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

function computeChampionAiMaxBid(room, team, player) {
  const rules = room.rules || {};
  const basePurse = Number(rules.purse) > 0 ? Number(rules.purse) : 12000;
  const purseScale = Math.max(0.4, Math.min(2.0, basePurse / 12000));
  const rating = Number(player.rating) || 78;
  const statScore = computePlayerStatScore(player);
  const blended = statScore * 0.55 + rating * 0.45;

  let mid;
  if (blended >= 93) mid = 1400 + (blended - 93) * 160;
  else if (blended >= 88) mid = 900 + (blended - 88) * 100;
  else if (blended >= 83) mid = 480 + (blended - 83) * 84;
  else if (blended >= 78) mid = 210 + (blended - 78) * 54;
  else mid = 75 + Math.max(0, blended - 70) * 18;

  // Role scarcity, marquee & domestic Indian value
  if (player.role === 'AR') mid *= 1.12;
  if (player.role === 'WK') mid *= 1.08;
  if (player.set === 'Marquee') mid *= 1.10;
  if (!player.overseas) mid *= 1.07;
  mid *= purseScale;

  // Live squad needs boost (Champion AI builds balanced, winning squads)
  const sq = Array.isArray(team.players) ? team.players : [];
  const bat = sq.filter((p) => p.role === 'BAT').length;
  const bowl = sq.filter((p) => p.role === 'BOWL').length;
  const ar = sq.filter((p) => p.role === 'AR').length;
  const wk = sq.filter((p) => p.role === 'WK').length;

  let needMult = 1.0;
  if (player.role === 'WK' && wk === 0) needMult += 0.22;
  else if (player.role === 'WK' && wk >= 2) needMult -= 0.18;
  if (player.role === 'BAT' && bat < 3) needMult += 0.12;
  else if (player.role === 'BAT' && bat >= 6) needMult -= 0.16;
  if (player.role === 'BOWL' && bowl < 3) needMult += 0.14;
  else if (player.role === 'BOWL' && bowl >= 6) needMult -= 0.16;
  if (player.role === 'AR' && ar < 2) needMult += 0.14;

  // Specialist coverage boost
  const traits = Array.isArray(player.traits) ? player.traits.map((t) => String(t).toLowerCase()) : [];
  if (traits.some((t) => t.includes('death')) && !hasTrait(sq, 'death')) needMult += 0.08;
  if (traits.some((t) => t.includes('opener')) && !hasTrait(sq, 'opener')) needMult += 0.07;
  if (traits.some((t) => t.includes('finish')) && !hasTrait(sq, 'finish')) needMult += 0.07;
  if (traits.some((t) => t.includes('spin')) && !hasTrait(sq, 'spin')) needMult += 0.06;
  if (traits.some((t) => t.includes('captain') || t.includes('leader')) && !hasTrait(sq, 'captain')) needMult += 0.06;

  // Slight natural variance (+/- 6%) so bidding feels lively
  const jitter = 0.94 + Math.random() * 0.12;
  let willing = mid * needMult * jitter;

  // Budget pacing & Smart Purse Bonus discipline
  const reserve = getMinReserveForTeam(room, team, true);
  const spendable = Math.max(0, team.purse - reserve);
  const slotsLeft = Math.max(1, (Number(rules.minSquad) || 15) - sq.length);
  const avgPerSlot = spendable / slotsLeft;
  const maxSafe = slotsLeft <= 2 ? spendable : Math.min(spendable, Math.max(player.basePrice + 100, avgPerSlot * 2.6));
  willing = Math.min(willing, maxSafe);

  const step = rules.currencyMode === 'LAKHS' ? 25 : Math.max(10, Number(rules.customIncrement) || 25);
  return Math.max(player.basePrice, Math.floor(willing / step) * step);
}

function addAiBotToRoom(room, preferredTeamId) {
  if (!room || room.status !== 'LOBBY') {
    return { ok: false, message: 'AI Bot can only be added while in the Lobby.' };
  }
  const bot = store.CHAMPION_AI_BOT;
  const existing = room.teams.find((t) => t.isAiBot === true || t.ownerClientId === bot.id);
  if (existing) {
    return { ok: false, message: `${bot.name} (AI BOT) is already in this room (${existing.code}).` };
  }
  let target = null;
  if (preferredTeamId) {
    target = room.teams.find((t) => t.id === preferredTeamId && !t.ownerClientId);
  }
  if (!target) {
    target = room.teams.find((t) => !t.ownerClientId);
  }
  if (!target) {
    return { ok: false, message: 'No unclaimed team slots left.' };
  }
  target.ownerClientId = bot.id;
  target.ownerName = bot.name;
  target.isBot = true;
  target.isAiBot = true;
  room.rules.enableBots = true;
  pushSystemChat(room, `🤖 ${bot.name} (AI BOT • ${bot.mobile}) joined ${target.name} (${target.code})!`);
  store.setRoom(room);
  return { ok: true, team: target };
}

function removeAiBotFromRoom(room) {
  if (!room || room.status !== 'LOBBY') {
    return { ok: false, message: 'AI Bot can only be removed while in the Lobby.' };
  }
  const bot = store.CHAMPION_AI_BOT;
  const target = room.teams.find((t) => t.isAiBot === true || t.ownerClientId === bot.id);
  if (!target) {
    return { ok: false, message: 'AI Bot is not in this room.' };
  }
  target.ownerClientId = null;
  target.ownerName = null;
  target.isBot = false;
  target.isAiBot = false;
  room.rules.enableBots = room.teams.some((t) => t.isAiBot === true);
  pushSystemChat(room, `Removed ${bot.name} (AI BOT) from ${target.code}.`);
  store.setRoom(room);
  return { ok: true, team: target };
}

function scheduleBotBid(room, emit) {
  const existing = botTimers.get(room.code);
  if (existing) {
    clearTimeout(existing);
    botTimers.delete(room.code);
  }
  if (!room || room.status !== 'LIVE' || !room.currentPlayer || !room.endsAt) return;

  const aiTeam = room.teams.find((t) => t.isBot === true && t.isAiBot === true && t.ownerClientId);
  if (!aiTeam) return;
  if (room.currentHighestTeamId === aiTeam.id) return;

  const nextAmount = getNextBidAmount(room);
  const check = canTeamBid(room, aiTeam.id, nextAmount);
  if (!check.ok) return;

  const maxWilling = computeChampionAiMaxBid(room, aiTeam, room.currentPlayer);
  if (nextAmount > maxWilling) return;

  const msLeft = room.endsAt - Date.now();
  if (msLeft < 900) return;
  const delay = Math.min(Math.max(850, msLeft - 950), 1200 + Math.floor(Math.random() * 1400));

  const timer = setTimeout(() => {
    botTimers.delete(room.code);
    const liveRoom = store.getRoom(room.code);
    if (!liveRoom || liveRoom.status !== 'LIVE' || !liveRoom.currentPlayer) return;
    if (liveRoom.currentHighestTeamId === aiTeam.id) return;
    const liveTeam = liveRoom.teams.find((t) => t.id === aiTeam.id && t.isBot && t.isAiBot);
    if (!liveTeam) return;
    const liveNext = getNextBidAmount(liveRoom);
    if (liveNext > maxWilling) return;
    placeBid(liveRoom.code, liveTeam.id, liveTeam.ownerName || store.CHAMPION_AI_BOT.name, emit, true);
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
    settleRoomPrize(room);
    pushSystemChat(room, 'Auction Completed! Check Final Squads & Winner Leaderboard.');
    store.setRoom(room);
    emit(room);
    return;
  }

  room.currentPlayer = next;
  room.currentBid = next.basePrice;
  room.currentHighestTeamId = null;
  room.bidHistory = [];
  room.passedBy = [];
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

  // Celebration stamp hold so team anthem (5–6s) plays cleanly before next player
  const holdMs = room.status === 'SOLD_FLASH' ? 6500 : 3500;
  const t = setTimeout(() => {
    roomTimers.delete(room.code);
    const liveRoom = store.getRoom(room.code);
    if (!liveRoom || (liveRoom.status !== 'SOLD_FLASH' && liveRoom.status !== 'UNSOLD_FLASH')) return;
    startNextPlayer(liveRoom, emit);
  }, holdMs);
  roomTimers.set(room.code, t);
}

function placeBid(code, teamId, bidderName, emit, isBot = false) {
  const room = store.getRoom(code);
  if (!room) return { ok: false, reason: 'Room not found.' };
  const amount = getNextBidAmount(room);
  const check = canTeamBid(room, teamId, amount);
  if (!check.ok) return check;

  const team = room.teams.find((t) => t.id === teamId);
  if (!team) return { ok: false, reason: 'Team not found.' };
  if (!team.ownerClientId) {
    return { ok: false, reason: 'This team is unclaimed. Only real members who claimed a team can bid.' };
  }
  room.currentBid = amount;
  room.currentHighestTeamId = team.id;
  room.passedBy = [];
  room.bidHistory.unshift({
    id: uuidv4(),
    teamId: team.id,
    teamCode: team.code,
    teamName: team.name,
    teamColor: team.color,
    amount,
    bidderName: bidderName || team.ownerName || team.name,
    isBot: Boolean(isBot || team.isBot),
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
  shuffleInPlace(room.players);
  room.round += 1;
  pushSystemChat(room, `Accelerated Unsold Round ${room.round} started (${count} players)!`);
  startNextPlayer(room, emit);
  return { ok: true, count };
}

function votePassLot(room, userId, emit) {
  if (!room || room.status !== 'LIVE' || !room.currentPlayer) {
    return { ok: false, reason: 'No active player lot right now.' };
  }
  const myTeam = room.teams.find((t) => t.ownerClientId === userId);
  if (myTeam && myTeam.id === room.currentHighestTeamId) {
    return { ok: false, reason: 'You are the highest bidder and cannot pass.' };
  }
  if (!Array.isArray(room.passedBy)) room.passedBy = [];
  if (!room.passedBy.includes(userId)) {
    room.passedBy.push(userId);
  }
  const eligibleHumans = room.teams.filter(
    (t) => t.ownerClientId && t.id !== room.currentHighestTeamId
  );
  const required = Math.max(1, eligibleHumans.length);
  const passedCount = eligibleHumans.filter((t) => room.passedBy.includes(t.ownerClientId)).length;

  if (passedCount >= required) {
    // Unanimous pass consensus reached — settle immediately (SOLD if bid exists, else UNSOLD)
    finalizeCurrentPlayer(room, emit, !room.currentHighestTeamId);
    return { ok: true, settled: true };
  }
  store.setRoom(room);
  emit(room);
  return { ok: true, settled: false, passedCount, required };
}

function executeTrade(room, { fromTeamId, toTeamId, offerPlayerIds = [], requestPlayerIds = [] }) {
  const fromTeam = room.teams.find((t) => t.id === fromTeamId);
  const toTeam = room.teams.find((t) => t.id === toTeamId);
  if (!fromTeam || !toTeam || fromTeam.id === toTeam.id) {
    return { ok: false, reason: 'Select two different franchises to trade.' };
  }
  const offerSet = new Set(offerPlayerIds);
  const reqSet = new Set(requestPlayerIds);
  if (offerSet.size === 0 && reqSet.size === 0) {
    return { ok: false, reason: 'Select at least one player to trade.' };
  }

  const offerPlayers = fromTeam.players.filter((p) => offerSet.has(p.id));
  const reqPlayers = toTeam.players.filter((p) => reqSet.has(p.id));
  if (offerPlayers.length !== offerSet.size || reqPlayers.length !== reqSet.size) {
    return { ok: false, reason: 'One or more selected players are not in those squads.' };
  }

  const newFromSize = fromTeam.players.length - offerPlayers.length + reqPlayers.length;
  const newToSize = toTeam.players.length - reqPlayers.length + offerPlayers.length;
  if (newFromSize > room.rules.maxSquad || newToSize > room.rules.maxSquad) {
    return { ok: false, reason: `Trade exceeds squad limit (${room.rules.maxSquad}).` };
  }

  const newFromOs =
    fromTeam.players.filter((p) => !offerSet.has(p.id) && p.overseas).length +
    reqPlayers.filter((p) => p.overseas).length;
  const newToOs =
    toTeam.players.filter((p) => !reqSet.has(p.id) && p.overseas).length +
    offerPlayers.filter((p) => p.overseas).length;
  if (newFromOs > room.rules.maxOverseas || newToOs > room.rules.maxOverseas) {
    return { ok: false, reason: `Trade exceeds overseas limit (${room.rules.maxOverseas}).` };
  }

  const offerVal = offerPlayers.reduce((s, p) => s + (Number(p.soldPrice) || 0), 0);
  const reqVal = reqPlayers.reduce((s, p) => s + (Number(p.soldPrice) || 0), 0);
  const diff = reqVal - offerVal; // positive => fromTeam pays toTeam
  if (diff > 0 && fromTeam.purse < diff) {
    return { ok: false, reason: `${fromTeam.code} does not have enough purse for this trade.` };
  }
  if (diff < 0 && toTeam.purse < Math.abs(diff)) {
    return { ok: false, reason: `${toTeam.code} does not have enough purse for this trade.` };
  }

  fromTeam.players = [
    ...fromTeam.players.filter((p) => !offerSet.has(p.id)),
    ...reqPlayers.map((p) => ({ ...p, soldToTeamId: fromTeam.id, soldToTeamCode: fromTeam.code, isTraded: true })),
  ];
  toTeam.players = [
    ...toTeam.players.filter((p) => !reqSet.has(p.id)),
    ...offerPlayers.map((p) => ({ ...p, soldToTeamId: toTeam.id, soldToTeamCode: toTeam.code, isTraded: true })),
  ];
  fromTeam.purse = Math.max(0, fromTeam.purse - diff);
  toTeam.purse = Math.max(0, toTeam.purse + diff);

  pushSystemChat(room, `TRADE: ${fromTeam.code} swapped ${offerPlayers.map((p) => p.name).join(', ') || 'Purse'} with ${toTeam.code} for ${reqPlayers.map((p) => p.name).join(', ') || 'Purse'}!`);
  store.setRoom(room);
  return { ok: true };
}

function scalePoolForTeams(room) {
  if (!room || !Array.isArray(room.players) || room.players.length === 0) return 0;
  if (room.mode === 'CUSTOM') {
    store.setRoom(room);
    return room.players.length;
  }

  const teamCount = Math.max(2, room.teams.length);
  const minSquad = Number(room.rules?.minSquad) || 15;
  const maxSquad = Number(room.rules?.maxSquad) || 18;
  const targetTotal = Math.min(
    room.players.length,
    Math.max(teamCount * maxSquad + 10, teamCount * minSquad + 15)
  );

  if (room.players.length <= targetTotal) {
    store.setRoom(room);
    return room.players.length;
  }

  // Always preserve retained / already sold players (e.g. MINI 2027 cores)
  const locked = room.players.filter((p) => p.isRetained || p.status === 'SOLD');
  const pending = room.players.filter((p) => !p.isRetained && p.status !== 'SOLD');
  const needPending = Math.max(0, targetTotal - locked.length);

  if (pending.length <= needPending) {
    store.setRoom(room);
    return room.players.length;
  }

  // Always keep Marquee players first so star power is guaranteed even in 2-team lobbies
  const marquee = shuffleInPlace(pending.filter((p) => p.set === 'Marquee'));
  const nonMarquee = pending.filter((p) => p.set !== 'Marquee');
  const chosenPending = marquee.slice(0, needPending);
  const remainingSlots = Math.max(0, needPending - chosenPending.length);

  if (remainingSlots > 0 && nonMarquee.length > 0) {
    const roles = ['WK', 'BAT', 'AR', 'BOWL'];
    const buckets = {
      WK: shuffleInPlace(nonMarquee.filter((p) => p.role === 'WK')),
      BAT: shuffleInPlace(nonMarquee.filter((p) => p.role === 'BAT')),
      AR: shuffleInPlace(nonMarquee.filter((p) => p.role === 'AR')),
      BOWL: shuffleInPlace(nonMarquee.filter((p) => p.role === 'BOWL')),
    };
    const others = shuffleInPlace(nonMarquee.filter((p) => !roles.includes(p.role)));
    const totalNonMarquee = nonMarquee.length;
    const leftover = [];

    for (const r of roles) {
      const share = Math.round((buckets[r].length / totalNonMarquee) * remainingSlots);
      const take = Math.min(buckets[r].length, share);
      chosenPending.push(...buckets[r].slice(0, take));
      leftover.push(...buckets[r].slice(take));
    }
    leftover.push(...others);
    shuffleInPlace(leftover);

    // Fill or trim precisely to needPending
    if (chosenPending.length < needPending) {
      chosenPending.push(...leftover.slice(0, needPending - chosenPending.length));
    } else if (chosenPending.length > needPending) {
      chosenPending.length = needPending;
    }
  }

  room.players = [...locked, ...shuffleInPlace(chosenPending)];
  store.setRoom(room);
  return room.players.length;
}

module.exports = {
  createRoom,
  getRoomSnapshot,
  startNextPlayer,
  finalizeCurrentPlayer,
  placeBid,
  votePassLot,
  executeTrade,
  undoLastBid,
  restartUnsoldRound,
  scalePoolForTeams,
  addAiBotToRoom,
  removeAiBotFromRoom,
  clearTimers,
  scheduleCountdownEnd,
  scheduleBotBid,
  pushSystemChat,
  computeEvaluations,
};
