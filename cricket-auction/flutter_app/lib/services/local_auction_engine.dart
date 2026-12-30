import 'dart:async';
import 'dart:math';
import '../config/app_config.dart';
import '../data/ipl_preset.dart';
import '../models/auction_models.dart';

class LocalAuctionEngine {
  final Random _rng = Random();
  late AuctionRules rules;
  late List<AuctionTeam> teams;
  late List<AuctionPlayer> players;

  final String mode;
  String status = 'LOBBY';
  int round = 1;
  int _roundSoldCount = 0;
  String? _lastSetKey;
  AuctionPlayer? currentPlayer;
  int currentBid = 0;
  String? currentHighestTeamId;
  int? endsAt;
  LastResult? lastResult;
  final List<BidEntry> bidHistory = [];
  final List<ChatMessage> chat = [];

  Timer? _countdownTimer;
  Timer? _botTimer;
  void Function(AuctionRoomSnapshot snapshot)? onUpdate;
  bool _disposed = false;

  LocalAuctionEngine({
    required String userTeamId,
    this.mode = 'MEGA',
    int timerSeconds = 12,
    this.onUpdate,
  }) {
    final preset = IplPreset.modeById(mode == 'IPL' ? 'MEGA' : mode);
    rules = AuctionRules(
      purse: preset.purse,
      minSquad: preset.minSquad,
      maxSquad: preset.maxSquad,
      maxOverseas: preset.maxOverseas,
      timerSeconds: timerSeconds,
      currencyMode: 'LAKHS',
      customIncrement: 20,
      enableBots: true,
    );
    teams = IplPreset.buildTeams(purse: preset.purse);
    for (final t in teams) {
      if (t.id == userTeamId) {
        t.isBot = false;
        t.ownerName = AppConfig.userName;
        t.ownerClientId = AppConfig.clientId;
      }
    }
    players = IplPreset.buildPlayers();
    // Apply fixed retained cores: 3 players for MEGA/MINI/CLASSIC_11 (₹43 Cr), 1 main player for SPRINT_5 (₹18 Cr)
    if (mode == 'MINI' || mode == 'MEGA' || mode == 'IPL' || mode == 'CLASSIC_11' || mode == 'SPRINT_5') {
      final retainCap = mode == 'SPRINT_5' ? 1 : 3;
      for (final t in teams) {
        final retList = (IplPreset.miniRetentions[t.code] ?? const []).take(retainCap).toList();
        for (final r in retList) {
          final match = players.cast<AuctionPlayer?>().firstWhere(
                (p) => p != null && p.status == 'PENDING' && p.name.toLowerCase() == r.$1.toLowerCase(),
                orElse: () => null,
              );
          if (match == null) continue;
          match.status = 'SOLD';
          match.soldToTeamId = t.id;
          match.soldToTeamCode = t.code;
          match.soldPrice = r.$2;
          t.players.add(AuctionPlayer(
            id: match.id,
            name: match.name,
            role: match.role,
            country: match.country,
            overseas: match.overseas,
            basePrice: match.basePrice,
            set: match.set,
            rating: match.rating,
            photoUrl: match.photoUrl,
            stats: match.stats,
            traits: match.traits,
            isRetained: true,
            retentionPrice: r.$2,
            status: 'SOLD',
            soldToTeamId: t.id,
            soldToTeamCode: t.code,
            soldPrice: r.$2,
          ));
          t.purse = max(0, t.purse - r.$2);
        }
      }
    }
    _scalePoolForTeams();
    _addSystem('Offline Solo (${preset.label}) ready vs 9 smart AI franchises • ${players.length} players.');
  }

  List<AuctionPlayer> _orderByAuctionSet(List<AuctionPlayer> list) {
    final buckets = <int, List<AuctionPlayer>>{};
    for (final p in list) {
      buckets.putIfAbsent(p.auctionSetRank, () => []).add(p);
    }
    final ranks = buckets.keys.toList()..sort();
    final ordered = <AuctionPlayer>[];
    for (final r in ranks) {
      final b = buckets[r]!..shuffle(_rng);
      ordered.addAll(b);
    }
    return ordered;
  }

  void _scalePoolForTeams() {
    if (players.isEmpty) return;
    final teamCount = max(2, teams.length);
    final targetTotal = min(
      players.length,
      max(teamCount * rules.maxSquad + 10, teamCount * rules.minSquad + 15),
    );
    if (players.length <= targetTotal) {
      final lockedAll = players.where((p) => p.isRetained || p.status == 'SOLD').toList();
      final pendingAll = players.where((p) => !p.isRetained && p.status != 'SOLD').toList();
      players = [...lockedAll, ..._orderByAuctionSet(pendingAll)];
      _lastSetKey = null;
      return;
    }

    final locked = players.where((p) => p.isRetained || p.status == 'SOLD').toList();
    final pending = players.where((p) => !p.isRetained && p.status != 'SOLD').toList();
    final needPending = max(0, targetTotal - locked.length);
    if (pending.length <= needPending) {
      players = [...locked, ..._orderByAuctionSet(pending)];
      _lastSetKey = null;
      return;
    }

    List<AuctionPlayer> sortTopRated(List<AuctionPlayer> list) {
      final copy = List<AuctionPlayer>.from(list)..shuffle(_rng);
      copy.sort((a, b) => b.rating.compareTo(a.rating));
      return copy;
    }

    final marquee = sortTopRated(pending.where((p) => p.set == 'Marquee').toList());
    final nonMarquee = pending.where((p) => p.set != 'Marquee').toList();
    final chosen = marquee.take(needPending).toList();
    final remainingSlots = max(0, needPending - chosen.length);

    if (remainingSlots > 0 && nonMarquee.isNotEmpty) {
      const roles = ['WK', 'BAT', 'AR', 'BOWL'];
      final buckets = <String, List<AuctionPlayer>>{
        for (final r in roles) r: sortTopRated(nonMarquee.where((p) => p.role == r).toList()),
      };
      final others = sortTopRated(nonMarquee.where((p) => !roles.contains(p.role)).toList());
      final totalNonMarquee = nonMarquee.length;
      final leftover = <AuctionPlayer>[];

      for (final r in roles) {
        final b = buckets[r]!;
        final share = (b.length / totalNonMarquee * remainingSlots).round();
        final take = min(b.length, share);
        chosen.addAll(b.take(take));
        leftover.addAll(b.skip(take));
      }
      leftover.addAll(others);
      final rankedLeftover = sortTopRated(leftover);

      if (chosen.length < needPending) {
        chosen.addAll(rankedLeftover.take(needPending - chosen.length));
      } else if (chosen.length > needPending) {
        chosen.removeRange(needPending, chosen.length);
      }
    }

    // Order final top-rated pool strictly by Option A Set Order (shuffled inside each set)
    players = [...locked, ..._orderByAuctionSet(chosen)];
    _lastSetKey = null;
  }

  int _incrementFor(int bid) {
    // Official IPL increment slabs
    if (bid < 500) return 20;
    return 25;
  }

  int get nextBidAmount {
    if (currentPlayer == null) return 0;
    if (currentHighestTeamId == null) return currentPlayer!.basePrice;
    return currentBid + _incrementFor(currentBid);
  }

  String? canBidError(String teamId, int amount) {
    if (status != 'LIVE' || currentPlayer == null) return 'Auction is not live.';
    final team = teams.cast<AuctionTeam?>().firstWhere((t) => t?.id == teamId, orElse: () => null);
    if (team == null) return 'Team not found.';
    if (currentHighestTeamId == teamId) return 'You are the highest bidder.';
    if (team.players.length >= rules.maxSquad) return 'Squad is full.';
    if (currentPlayer!.overseas && team.overseasCount >= rules.maxOverseas) {
      return 'Overseas quota full (${rules.maxOverseas}).';
    }
    if (amount > team.purse) return 'Insufficient purse.';
    final needed = max(0, rules.minSquad - (team.players.length + 1));
    if (team.purse - amount < needed * 50) {
      return 'Reserve budget for minimum squad.';
    }
    return null;
  }

  void start() {
    if (status == 'LOBBY') {
      _addSystem('Solo Mega Auction started!');
      nextPlayer();
    }
  }

  bool _canAnyTeamBuyPlayer(AuctionPlayer p) {
    return teams.any((t) {
      if (t.players.length >= rules.maxSquad) return false;
      if (p.overseas && t.overseasCount >= rules.maxOverseas) return false;
      final neededAfter = max(0, rules.minSquad - (t.players.length + 1));
      final reserve = neededAfter * 50;
      return t.purse >= p.basePrice && (t.purse - p.basePrice) >= reserve;
    });
  }

  bool _tryAutoUnsoldRound() {
    if (teams.isEmpty || teams.every((t) => t.players.length >= rules.maxSquad)) {
      return false;
    }
    // Always auto-trigger Round 2 once Round 1 finishes; subsequent rounds only if sales occurred (cap at 4)
    if (round >= 4) return false;
    if (round >= 2 && _roundSoldCount == 0) return false;

    final buyableUnsold = players
        .where((p) => p.status == 'UNSOLD' && _canAnyTeamBuyPlayer(p))
        .toList();
    if (buyableUnsold.isEmpty) return false;

    final reviveIds = buyableUnsold.map((p) => p.id).toSet();
    for (final p in players) {
      if (reviveIds.contains(p.id)) {
        p.status = 'PENDING';
      } else if (p.status == 'PENDING' && !_canAnyTeamBuyPlayer(p)) {
        p.status = 'UNSOLD';
      }
    }
    final nonPending = players.where((p) => p.status != 'PENDING').toList();
    final revivedPending = players.where((p) => p.status == 'PENDING').toList();
    players = [...nonPending, ..._orderByAuctionSet(revivedPending)];
    _lastSetKey = null;
    round += 1;
    _roundSoldCount = 0;
    _addSystem('Accelerated Unsold Round $round started automatically (${buyableUnsold.length} eligible players)!');
    return true;
  }

  String? _autoCompleteReason(List<AuctionPlayer> pending) {
    if (teams.isNotEmpty && teams.every((t) => t.players.length >= rules.maxSquad)) {
      return 'All teams completed their full squad — Auction Completed!';
    }
    if (pending.isEmpty) {
      return 'Auction Completed! Check Final Squads & Leaderboard.';
    }
    final anyCanBuy = pending.any(_canAnyTeamBuyPlayer);
    if (!anyCanBuy) {
      return 'No team can buy any remaining player — Auction Completed!';
    }
    return null;
  }

  void nextPlayer() {
    _cancelTimers();
    if (_disposed) return;
    var pending = players.where((p) => p.status == 'PENDING').toList();
    var doneReason = _autoCompleteReason(pending);
    AuctionPlayer? nextCandidate = doneReason != null
        ? null
        : pending.cast<AuctionPlayer?>().firstWhere(
              (p) => p != null && _canAnyTeamBuyPlayer(p),
              orElse: () => null,
            );

    // Before ending, automatically launch Accelerated Unsold Round if teams can still buy unsold players
    if (nextCandidate == null) {
      final allFull = teams.isNotEmpty && teams.every((t) => t.players.length >= rules.maxSquad);
      if (!allFull && _tryAutoUnsoldRound()) {
        pending = players.where((p) => p.status == 'PENDING').toList();
        doneReason = _autoCompleteReason(pending);
        nextCandidate = doneReason != null
            ? null
            : pending.cast<AuctionPlayer?>().firstWhere(
                  (p) => p != null && _canAnyTeamBuyPlayer(p),
                  orElse: () => null,
                );
      }
    }

    if (nextCandidate == null) {
      currentPlayer = null;
      currentBid = 0;
      currentHighestTeamId = null;
      endsAt = null;
      bidHistory.clear();
      status = 'COMPLETED';
      _addSystem(doneReason ?? 'Auction Completed! Check Final Squads & Leaderboard.');
      _emit();
      return;
    }
    currentPlayer = nextCandidate;
    currentBid = currentPlayer!.basePrice;
    currentHighestTeamId = null;
    bidHistory.clear();
    lastResult = null;
    status = 'LIVE';
    endsAt = DateTime.now().millisecondsSinceEpoch + rules.timerSeconds * 1000;
    final setKey = nextCandidate.auctionSetKey;
    if (_lastSetKey != setKey) {
      _lastSetKey = setKey;
      final prefix = round > 1 ? 'Round $round — ' : '';
      _addSystem('--- ${prefix}NOW ENTERING ${nextCandidate.auctionSetLabel} ---');
    }
    _emit();
    _scheduleEnd();
    _scheduleBot();
  }

  String? placeBid(String teamId, {bool isBot = false}) {
    final amount = nextBidAmount;
    final err = canBidError(teamId, amount);
    if (err != null) return err;
    final team = teams.firstWhere((t) => t.id == teamId);
    currentBid = amount;
    currentHighestTeamId = team.id;
    bidHistory.insert(
      0,
      BidEntry(
        id: 'b-${DateTime.now().microsecondsSinceEpoch}',
        teamId: team.id,
        teamCode: team.code,
        teamName: team.name,
        teamColor: team.color,
        amount: amount,
        bidderName: isBot ? team.name : AppConfig.userName,
        isBot: isBot,
        at: DateTime.now().millisecondsSinceEpoch,
      ),
    );
    if (bidHistory.length > 40) bidHistory.removeLast();
    final resetSecs = max(8, min(rules.timerSeconds, 12));
    endsAt = DateTime.now().millisecondsSinceEpoch + resetSecs * 1000;
    _emit();
    _scheduleEnd();
    _scheduleBot();
    return null;
  }

  void pause() {
    if (status != 'LIVE') return;
    _cancelTimers();
    status = 'PAUSED';
    endsAt = null;
    _addSystem('Auction paused.');
    _emit();
  }

  void resume() {
    if (status != 'PAUSED') return;
    status = 'LIVE';
    endsAt = DateTime.now().millisecondsSinceEpoch + rules.timerSeconds * 1000;
    _addSystem('Auction resumed!');
    _emit();
    _scheduleEnd();
    _scheduleBot();
  }

  void undoBid() {
    if (status != 'LIVE' || bidHistory.isEmpty) return;
    bidHistory.removeAt(0);
    if (bidHistory.isNotEmpty) {
      currentBid = bidHistory.first.amount;
      currentHighestTeamId = bidHistory.first.teamId;
    } else {
      currentBid = currentPlayer?.basePrice ?? 0;
      currentHighestTeamId = null;
    }
    endsAt = DateTime.now().millisecondsSinceEpoch + rules.timerSeconds * 1000;
    _addSystem('Last bid reverted.');
    _emit();
    _scheduleEnd();
  }

  double _calcBotMaxWilling(AuctionTeam t, AuctionPlayer p) {
    final roleCount = t.players.where((pl) => pl.role == p.role).length;
    double roleBoost = 1.0;
    if (p.role == 'WK' && roleCount < 1) roleBoost = 1.35;
    if (p.role == 'AR' && roleCount < 3) roleBoost = 1.22;
    if ((p.role == 'BAT' || p.role == 'BOWL') && roleCount < 4) roleBoost = 1.15;
    if (roleCount >= 5) roleBoost = 0.6;
    final style = t.botStyle == 'AGGRESSIVE'
        ? 1.2
        : t.botStyle == 'SNIPER'
            ? 1.08
            : t.botStyle == 'VALUE_HUNTER'
                ? 0.88
                : 1.0;
    final rNorm = max(0.45, (p.rating - 60) / 40.0);
    return max(
      p.basePrice * 1.1,
      rules.purse * (0.04 + rNorm * 0.14) * roleBoost * style * (0.85 + _rng.nextDouble() * 0.3),
    );
  }

  /// Resolves "Sell Now" fairly in Solo vs Bots mode:
  /// Runs the remaining AI bot competition instantly up to the player's true highest competing bid
  /// so superstars can never be stolen cheaply, then triggers SOLD! at that final highest bid.
  void sellNowWithBotCompetition() {
    _cancelTimers();
    if (_disposed || currentPlayer == null) return;
    final p = currentPlayer!;

    // Lock each eligible bot's realistic max valuation for this lot
    final botCaps = <String, double>{};
    for (final t in teams) {
      if (!t.isBot) continue;
      if (canBidError(t.id, p.basePrice) != null) continue;
      botCaps[t.id] = _calcBotMaxWilling(t, p);
    }

    // Run instant fair bidding war until no eligible bot wants to outbid the leader
    int safety = 0;
    while (safety < 160) {
      safety++;
      final amt = nextBidAmount;
      final contenders = <AuctionTeam>[];
      for (final t in teams) {
        if (!t.isBot || currentHighestTeamId == t.id) continue;
        final cap = botCaps[t.id];
        if (cap == null || amt > cap) continue;
        if (canBidError(t.id, amt) != null) continue;
        contenders.add(t);
      }
      if (contenders.isEmpty) break;
      // Highest remaining cap leads, matching real auction dynamics
      contenders.sort((a, b) => (botCaps[b.id] ?? 0).compareTo(botCaps[a.id] ?? 0));
      final pick = contenders.length >= 2 ? contenders[_rng.nextInt(2)] : contenders.first;
      currentBid = amt;
      currentHighestTeamId = pick.id;
      bidHistory.insert(
        0,
        BidEntry(
          id: 'b-${DateTime.now().microsecondsSinceEpoch}-$safety',
          teamId: pick.id,
          teamCode: pick.code,
          teamName: pick.name,
          teamColor: pick.color,
          amount: amt,
          bidderName: '${pick.code} AI',
          isBot: true,
          at: DateTime.now().millisecondsSinceEpoch,
        ),
      );
      if (bidHistory.length > 40) bidHistory.removeLast();
    }

    finalize(forcedUnsold: currentHighestTeamId == null);
  }

  void finalize({bool forcedUnsold = false}) {
    _cancelTimers();
    if (_disposed || currentPlayer == null) return;
    final p = currentPlayer!;
    if (!forcedUnsold && currentHighestTeamId != null) {
      final t = teams.firstWhere((tm) => tm.id == currentHighestTeamId);
      t.purse = max(0, t.purse - currentBid);
      final sold = p.copy()
        ..status = 'SOLD'
        ..soldToTeamId = t.id
        ..soldToTeamCode = t.code
        ..soldPrice = currentBid;
      t.players.add(sold);
      p.status = 'SOLD';
      p.soldToTeamId = t.id;
      p.soldToTeamCode = t.code;
      p.soldPrice = currentBid;
      lastResult = LastResult(
        type: 'SOLD',
        playerName: p.name,
        role: p.role,
        teamCode: t.code,
        teamName: t.name,
        teamColor: t.color,
        price: currentBid,
      );
      status = 'SOLD_FLASH';
      _roundSoldCount += 1;
      _addSystem('SOLD! ${p.name} to ${t.name}!');
    } else {
      p.status = 'UNSOLD';
      lastResult = LastResult(
        type: 'UNSOLD',
        playerName: p.name,
        role: p.role,
        price: p.basePrice,
      );
      status = 'UNSOLD_FLASH';
      _addSystem('UNSOLD — ${p.name}');
    }
    endsAt = null;
    _emit();
    final holdMs = status == 'SOLD_FLASH' ? 6500 : 3500;
    _countdownTimer = Timer(Duration(milliseconds: holdMs), () {
      if (!_disposed && (status == 'SOLD_FLASH' || status == 'UNSOLD_FLASH')) {
        nextPlayer();
      }
    });
  }

  void passLot() {
    if (status != 'LIVE' || currentPlayer == null) return;
    finalize(forcedUnsold: currentHighestTeamId == null);
  }

  void finishAuctionFast() {
    _cancelTimers();
    if (_disposed) return;
    final pending = players.where((p) => p.status == 'PENDING').toList();
    for (final p in pending) {
      final eligible = teams.where((t) => t.isBot && t.players.length < rules.maxSquad && t.purse >= p.basePrice && (!p.overseas || t.overseasCount < rules.maxOverseas)).toList();
      if (eligible.isEmpty) {
        p.status = 'UNSOLD';
        continue;
      }
      eligible.sort((a, b) => b.purse.compareTo(a.purse));
      final pick = eligible[_rng.nextInt(min(3, eligible.length))];
      final price = min(pick.purse, max(p.basePrice, (p.basePrice * (1.2 + _rng.nextDouble() * 2.2)).round()));
      pick.purse = max(0, pick.purse - price);
      final sold = p.copy()
        ..status = 'SOLD'
        ..soldToTeamId = pick.id
        ..soldToTeamCode = pick.code
        ..soldPrice = price;
      pick.players.add(sold);
      p.status = 'SOLD';
      p.soldToTeamId = pick.id;
      p.soldToTeamCode = pick.code;
      p.soldPrice = price;
    }
    currentPlayer = null;
    currentBid = 0;
    currentHighestTeamId = null;
    endsAt = null;
    bidHistory.clear();
    status = 'COMPLETED';
    _addSystem('Auction fast-forwarded! View grades & Playing XI.');
    _emit();
  }

  String? executeTrade({
    required String fromTeamId,
    required String toTeamId,
    required List<String> offerIds,
    required List<String> requestIds,
  }) {
    final from = teams.cast<AuctionTeam?>().firstWhere((t) => t?.id == fromTeamId, orElse: () => null);
    final to = teams.cast<AuctionTeam?>().firstWhere((t) => t?.id == toTeamId, orElse: () => null);
    if (from == null || to == null || from.id == to.id) return 'Select two different teams.';
    final oSet = offerIds.toSet();
    final rSet = requestIds.toSet();
    final oList = from.players.where((p) => oSet.contains(p.id)).toList();
    final rList = to.players.where((p) => rSet.contains(p.id)).toList();
    if (oList.isEmpty && rList.isEmpty) return 'Select at least one player.';
    final newFromSize = from.players.length - oList.length + rList.length;
    final newToSize = to.players.length - rList.length + oList.length;
    if (newFromSize > rules.maxSquad || newToSize > rules.maxSquad) return 'Trade exceeds squad limit.';
    final newFromOs = from.players.where((p) => !oSet.contains(p.id) && p.overseas).length + rList.where((p) => p.overseas).length;
    final newToOs = to.players.where((p) => !rSet.contains(p.id) && p.overseas).length + oList.where((p) => p.overseas).length;
    if (newFromOs > rules.maxOverseas || newToOs > rules.maxOverseas) return 'Trade exceeds overseas limit.';
    final oVal = oList.fold<int>(0, (s, p) => s + (p.soldPrice ?? 0));
    final rVal = rList.fold<int>(0, (s, p) => s + (p.soldPrice ?? 0));
    final diff = rVal - oVal;
    if (diff > 0 && from.purse < diff) return '${from.code} has insufficient purse.';
    if (diff < 0 && to.purse < diff.abs()) return '${to.code} has insufficient purse.';
    from.players.removeWhere((p) => oSet.contains(p.id));
    to.players.removeWhere((p) => rSet.contains(p.id));
    from.players.addAll(rList.map((p) => p.copy()..soldToTeamId = from.id..soldToTeamCode = from.code));
    to.players.addAll(oList.map((p) => p.copy()..soldToTeamId = to.id..soldToTeamCode = to.code));
    from.purse = max(0, from.purse - diff);
    to.purse = max(0, to.purse + diff);
    _addSystem('TRADE: ${from.code} ↔ ${to.code} completed!');
    _emit();
    return null;
  }

  void restartUnsoldRound() {
    int count = 0;
    for (final p in players) {
      if (p.status == 'UNSOLD') {
        p.status = 'PENDING';
        count++;
      }
    }
    if (count == 0) return;
    final nonPending = players.where((p) => p.status != 'PENDING').toList();
    final revivedPending = players.where((p) => p.status == 'PENDING').toList();
    players = [...nonPending, ..._orderByAuctionSet(revivedPending)];
    _lastSetKey = null;
    round += 1;
    _roundSoldCount = 0;
    _addSystem('Unsold Round $round started ($count players)!');
    nextPlayer();
  }

  void sendChat(String text, {String? voiceClipId, int voiceDurationMs = 0}) {
    final clean = text.trim();
    if (clean.isEmpty) return;
    chat.add(
      ChatMessage(
        id: 'c-${DateTime.now().microsecondsSinceEpoch}',
        sender: AppConfig.userName,
        senderId: AppConfig.clientId,
        text: clean,
        voiceClipId: voiceClipId,
        voiceDurationMs: voiceDurationMs,
        at: DateTime.now().millisecondsSinceEpoch,
        isSystem: false,
      ),
    );
    _emit();
  }

  void _scheduleEnd() {
    _countdownTimer?.cancel();
    if (status != 'LIVE' || endsAt == null) return;
    final ms = max(120, endsAt! - DateTime.now().millisecondsSinceEpoch);
    _countdownTimer = Timer(Duration(milliseconds: ms), () {
      if (!_disposed && status == 'LIVE') finalize();
    });
  }

  void _scheduleBot() {
    _botTimer?.cancel();
    if (status != 'LIVE' || currentPlayer == null) return;
    final delay = 1200 + _rng.nextInt(2200);
    _botTimer = Timer(Duration(milliseconds: delay), () {
      if (_disposed || status != 'LIVE' || currentPlayer == null) return;
      final amt = nextBidAmount;
      final p = currentPlayer!;
      final interested = <AuctionTeam>[];
      for (final t in teams) {
        if (!t.isBot || currentHighestTeamId == t.id) continue;
        if (canBidError(t.id, amt) != null) continue;
        final maxWilling = _calcBotMaxWilling(t, p);
        if (amt <= maxWilling) interested.add(t);
      }
      if (interested.isNotEmpty) {
        final pick = interested[_rng.nextInt(interested.length)];
        placeBid(pick.id, isBot: true);
      }
    });
  }

  bool _hasTrait(List<AuctionPlayer> list, String keyword) {
    final k = keyword.toLowerCase();
    return list.any((p) => p.traits.any((t) => t.toLowerCase().contains(k)));
  }

  List<SquadEvaluation> _evaluations() {
    final preset = IplPreset.modeById(mode == 'IPL' ? 'MEGA' : mode);
    final list = teams.map((t) {
      final count = t.players.length;
      final bat = t.players.where((p) => p.role == 'BAT').length;
      final bowl = t.players.where((p) => p.role == 'BOWL').length;
      final ar = t.players.where((p) => p.role == 'AR').length;
      final wk = t.players.where((p) => p.role == 'WK').length;
      final spent = t.players.fold<int>(0, (s, p) => s + (p.soldPrice ?? 0));
      final indianCount = count - t.overseasCount;
      final avg = count > 0
          ? t.players.fold<int>(0, (s, p) => s + p.rating) / count
          : 0.0;
      final sorted = [...t.players]..sort((a, b) => b.rating.compareTo(a.rating));
      final topCap = mode == 'SPRINT_5' ? 5 : 11;
      final top11 = sorted.take(topCap).toList();
      final top11Avg = top11.isNotEmpty
          ? top11.fold<int>(0, (s, p) => s + p.rating) / top11.length
          : 0.0;

      // Per-Match Impact Formula (40% per-match stats + 60% recent rating — fair to young & veteran stars!)
      double statOf(AuctionPlayer p) {
        final s = p.stats;
        if (s == null || s.isEmpty) return p.rating.toDouble();
        final m = max(1.0, (s['m'] as num?)?.toDouble() ?? 15.0);
        final exp = min(5.0, m / 35.0);
        double raw;
        if (p.role == 'BOWL') {
          final wpm = ((s['w'] as num?)?.toDouble() ?? 0.0) / m;
          final econ = (s['econ'] as num?)?.toDouble() ?? 8.5;
          raw = 58 + min(20.0, wpm * 12.5) + min(18.0, max(0.0, (10.2 - econ) * 5.6)) + exp;
        } else if (p.role == 'AR') {
          final rpm = ((s['r'] as num?)?.toDouble() ?? 0.0) / m;
          final wpm = ((s['w'] as num?)?.toDouble() ?? 0.0) / m;
          final sr = (s['sr'] as num?)?.toDouble() ?? 135.0;
          raw = 58 + min(15.0, rpm * 0.55) + min(15.0, wpm * 13.0) + min(8.0, max(0.0, (sr - 115.0) * 0.18)) + exp;
        } else {
          final rpm = ((s['r'] as num?)?.toDouble() ?? 0.0) / m;
          final sr = (s['sr'] as num?)?.toDouble() ?? 130.0;
          raw = 56 + min(20.0, rpm * 0.58) + min(20.0, max(0.0, (sr - 110.0) * 0.34)) + exp;
        }
        final clamped = raw.clamp(55.0, 99.0).toDouble();
        return clamped * 0.4 + p.rating * 0.6;
      }

      final statEntries = t.players.map((p) => (p, statOf(p))).toList();
      final topStats = [...statEntries]..sort((a, b) => b.$2.compareTo(a.$2));
      final topStatSlice = topStats.take(topCap).toList();
      final statsScore = topStatSlice.isNotEmpty
          ? topStatSlice.fold<double>(0.0, (s, x) => s + x.$2) / topStatSlice.length
          : 0.0;

      final hasDeath = _hasTrait(t.players, 'death');
      final hasPowerplay = _hasTrait(t.players, 'powerplay bowler') || _hasTrait(t.players, 'swing');
      final hasSpinner = _hasTrait(t.players, 'spin');
      final hasFinisher = _hasTrait(t.players, 'finish') || _hasTrait(t.players, 'power hitter');
      final hasCaptain = _hasTrait(t.players, 'captain');
      final hasOpenerOrAnchor = _hasTrait(t.players, 'opener') || _hasTrait(t.players, 'anchor');

      int bal = 0;
      if (wk >= 1) bal += 20;
      bal += bat >= (mode == 'SPRINT_5' ? 1 : 3) ? 22 : bat * 6;
      bal += bowl >= (mode == 'SPRINT_5' ? 1 : 3) ? 22 : bowl * 6;
      bal += ar >= (mode == 'SPRINT_5' ? 1 : 2) ? 16 : ar * 7;
      if (hasDeath) bal += 5;
      if (hasPowerplay) bal += 5;
      if (hasSpinner) bal += 5;
      if (hasFinisher) bal += 5;
      bal = min(100, bal);

      // Value-for-Money / Smart Buy Score (0-100, weight 15%)
      int valueScore = 0;
      if (count > 0) {
        final fairPerSlot = rules.purse / max(1, rules.minSquad);
        final valSum = statEntries.fold<double>(0.0, (sum, entry) {
          final p = entry.$1;
          final expected = max(50.0, fairPerSlot * (entry.$2 / 82.0));
          final paid = max(1, p.soldPrice ?? p.basePrice).toDouble();
          final ratio = paid / expected;
          final v = ratio <= 1 ? min(100.0, 88.0 + (1 - ratio) * 12.0) : max(45.0, 88.0 - (ratio - 1) * 34.0);
          return sum + v;
        });
        valueScore = (valSum / count).round();
      }

      // Chemistry & Leadership Depth (0-100, weight 10%)
      int chemistryScore = 0;
      if (hasCaptain) chemistryScore += 30;
      if (hasOpenerOrAnchor) chemistryScore += 25;
      if (count > 0 && (indianCount >= 4 || indianCount / count >= 0.5)) chemistryScore += 25;
      chemistryScore += count >= rules.minSquad ? 20 : ((count / max(1, rules.minSquad)) * 20).round();
      chemistryScore = min(100, chemistryScore);

      final qualified = count >= rules.minSquad;
      // Leftover purse gives 0 bonus points (prevents cheap-player hoarding); used ONLY as tie-breaker!
      const purseBonus = 0;

      final baseScore = count == 0
          ? 0
          : (statsScore * 0.40 + bal * 0.35 + valueScore * 0.15 + chemistryScore * 0.10).round();
      final overall = count == 0 ? 0 : min(99, baseScore);
      final grade = overall >= 90
          ? 'A+'
          : overall >= 82
              ? 'A'
              : overall >= 75
                  ? 'B+'
                  : overall >= 68
                      ? 'B'
                      : 'C';
      String title = 'Balanced Contender';
      String verdict = 'Solid balance for ${preset.label}.';
      if (count == 0) {
        title = 'No Players Drafted';
        verdict = 'Draft players to see your grade.';
      } else if (!qualified) {
        title = 'Incomplete Squad';
        final need = rules.minSquad - count;
        verdict = 'Needs $need more player${need == 1 ? '' : 's'} (min ${rules.minSquad}) to qualify for the winner ranking.';
      } else if (hasDeath && hasPowerplay && hasFinisher && hasSpinner && overall >= 84) {
        title = 'Complete Phase XI';
        verdict = 'Powerplay, spin, finishers & death bowling all covered!';
      } else if (bowl >= 4 && bowl > bat) {
        title = 'Bowling Powerhouse';
        verdict = hasDeath ? 'Strong attack with death specialists.' : 'Good bowling core; add death overs punch.';
      } else if (bat >= 4 && bat > bowl) {
        title = 'Batting Heavyweights';
        verdict = hasFinisher ? 'Deep batting backed by finishers.' : 'Strong top order; add a finisher.';
      } else if (ar >= 3) {
        title = 'Dynamic All-Round XI';
        verdict = 'Flexible lineup full of match-winners.';
      } else if (overall >= 85) {
        title = 'Tournament Favorites';
        verdict = 'Complete roster across every department.';
      }
      return SquadEvaluation(
        teamId: t.id,
        code: t.code,
        name: t.name,
        color: t.color,
        textColor: t.textColor,
        ownerName: t.ownerName ?? 'AI Bot',
        isBot: t.isBot,
        playerCount: count,
        spent: spent,
        purseLeft: t.purse,
        bat: bat,
        bowl: bowl,
        ar: ar,
        wk: wk,
        overseas: t.overseasCount,
        avgRating: double.parse(avg.toStringAsFixed(1)),
        top11Rating: double.parse(top11Avg.toStringAsFixed(1)),
        statsScore: statsScore.round(),
        valueScore: valueScore,
        chemistryScore: chemistryScore,
        purseBonus: purseBonus,
        balanceScore: bal,
        overallScore: overall,
        grade: grade,
        title: title,
        verdict: verdict,
        slogan: IplPreset.teamSlogans[t.code] ?? '',
        hasDeath: hasDeath,
        hasPowerplay: hasPowerplay,
        hasSpinner: hasSpinner,
        hasFinisher: hasFinisher,
        qualified: qualified,
      );
    }).toList();
    list.sort((a, b) {
      if (a.qualified != b.qualified) return a.qualified ? -1 : 1;
      if (b.overallScore != a.overallScore) return b.overallScore.compareTo(a.overallScore);
      if (b.purseLeft != a.purseLeft) return b.purseLeft.compareTo(a.purseLeft);
      return b.avgRating.compareTo(a.avgRating);
    });
    return list;
  }

  AuctionRoomSnapshot snapshot() {
    final preset = IplPreset.modeById(mode == 'IPL' ? 'MEGA' : mode);
    final sold = players.where((p) => p.status == 'SOLD').toList();
    final unsold = players.where((p) => p.status == 'UNSOLD').toList();
    final pending = players.where((p) => p.status == 'PENDING').toList();
    final topBuys = [...sold]..sort((a, b) => (b.soldPrice ?? 0).compareTo(a.soldPrice ?? 0));
    return AuctionRoomSnapshot(
      code: 'SOLO',
      name: 'Solo ${preset.label}',
      mode: preset.id,
      isPublic: false,
      hostName: AppConfig.userName,
      hostClientId: AppConfig.clientId,
      status: status,
      round: round,
      rules: rules,
      teams: teams,
      currentPlayer: currentPlayer,
      currentBid: currentBid,
      currentHighestTeamId: currentHighestTeamId,
      nextBidAmount: nextBidAmount,
      bidHistory: List.unmodifiable(bidHistory),
      totalCount: players.length,
      soldCount: sold.length,
      unsoldCount: unsold.length,
      upcomingCount: pending.length,
      upcomingPlayers: pending,
      soldPlayers: sold,
      unsoldPlayers: unsold,
      topBuys: topBuys.take(5).toList(),
      lastResult: lastResult,
      chat: List.unmodifiable(chat.length > 40 ? chat.sublist(chat.length - 40) : chat),
      endsAt: endsAt,
      serverTime: DateTime.now().millisecondsSinceEpoch,
      evaluations: _evaluations(),
    );
  }

  void _addSystem(String text) {
    chat.add(
      ChatMessage(
        id: 'sys-${DateTime.now().microsecondsSinceEpoch}',
        sender: 'Auctioneer',
        text: text,
        at: DateTime.now().millisecondsSinceEpoch,
        isSystem: true,
      ),
    );
  }

  void _emit() {
    if (!_disposed) onUpdate?.call(snapshot());
  }

  void _cancelTimers() {
    _countdownTimer?.cancel();
    _botTimer?.cancel();
  }

  void dispose() {
    _disposed = true;
    _cancelTimers();
  }
}
