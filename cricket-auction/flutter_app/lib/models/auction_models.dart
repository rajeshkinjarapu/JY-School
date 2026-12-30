class AuctionRules {
  final int purse;
  final int minSquad;
  final int maxSquad;
  final int maxOverseas;
  final int timerSeconds;
  final String currencyMode; // LAKHS | POINTS | INR
  final int customIncrement;
  final bool enableBots;

  const AuctionRules({
    required this.purse,
    required this.minSquad,
    required this.maxSquad,
    required this.maxOverseas,
    required this.timerSeconds,
    required this.currencyMode,
    required this.customIncrement,
    required this.enableBots,
  });

  factory AuctionRules.fromJson(Map<String, dynamic> j) => AuctionRules(
        purse: (j['purse'] as num?)?.toInt() ?? 10000,
        minSquad: (j['minSquad'] as num?)?.toInt() ?? 11,
        maxSquad: (j['maxSquad'] as num?)?.toInt() ?? 25,
        maxOverseas: (j['maxOverseas'] as num?)?.toInt() ?? 8,
        timerSeconds: (j['timerSeconds'] as num?)?.toInt() ?? 15,
        currencyMode: j['currencyMode']?.toString() ?? 'LAKHS',
        customIncrement: (j['customIncrement'] as num?)?.toInt() ?? 50,
        enableBots: j['enableBots'] != false,
      );
}

class AuctionPlayer {
  final String id;
  final String name;
  final String role; // BAT | BOWL | AR | WK
  final String country;
  final bool overseas;
  final int basePrice;
  final String set;
  final int rating;
  final String? photoUrl;
  final Map<String, dynamic>? stats;
  final List<String> traits;
  final bool isRetained;
  final int? retentionPrice;
  String status; // PENDING | SOLD | UNSOLD
  String? soldToTeamId;
  String? soldToTeamCode;
  int? soldPrice;

  AuctionPlayer({
    required this.id,
    required this.name,
    required this.role,
    required this.country,
    required this.overseas,
    required this.basePrice,
    required this.set,
    required this.rating,
    this.photoUrl,
    this.stats,
    this.traits = const [],
    this.isRetained = false,
    this.retentionPrice,
    this.status = 'PENDING',
    this.soldToTeamId,
    this.soldToTeamCode,
    this.soldPrice,
  });

  factory AuctionPlayer.fromJson(Map<String, dynamic> j) => AuctionPlayer(
        id: j['id']?.toString() ?? '',
        name: j['name']?.toString() ?? 'Player',
        role: j['role']?.toString() ?? 'BAT',
        country: j['country']?.toString() ?? 'India',
        overseas: j['overseas'] == true,
        basePrice: (j['basePrice'] as num?)?.toInt() ?? 50,
        set: j['set']?.toString() ?? 'General',
        rating: (j['rating'] as num?)?.toInt() ?? 78,
        photoUrl: j['photoUrl']?.toString(),
        stats: j['stats'] is Map ? Map<String, dynamic>.from(j['stats'] as Map) : null,
        traits: ((j['traits'] as List?) ?? []).map((e) => e.toString()).toList(),
        isRetained: j['isRetained'] == true,
        retentionPrice: (j['retentionPrice'] as num?)?.toInt(),
        status: j['status']?.toString() ?? 'PENDING',
        soldToTeamId: j['soldToTeamId']?.toString(),
        soldToTeamCode: j['soldToTeamCode']?.toString(),
        soldPrice: (j['soldPrice'] as num?)?.toInt(),
      );

  AuctionPlayer copy() => AuctionPlayer(
        id: id,
        name: name,
        role: role,
        country: country,
        overseas: overseas,
        basePrice: basePrice,
        set: set,
        rating: rating,
        photoUrl: photoUrl,
        stats: stats == null ? null : Map<String, dynamic>.from(stats!),
        traits: List<String>.from(traits),
        isRetained: isRetained,
        retentionPrice: retentionPrice,
        status: status,
        soldToTeamId: soldToTeamId,
        soldToTeamCode: soldToTeamCode,
        soldPrice: soldPrice,
      );

  String get statsSummary {
    final s = stats;
    if (s == null || s.isEmpty) return '';
    final parts = <String>[];
    if (s['m'] != null) parts.add('${s['m']}M');
    if (role == 'BOWL') {
      if (s['w'] != null) parts.add('${s['w']}W');
      if (s['econ'] != null) parts.add('${s['econ']} EC');
    } else if (role == 'AR') {
      if (s['r'] != null) parts.add('${s['r']}R');
      if (s['w'] != null) parts.add('${s['w']}W');
    } else {
      if (s['r'] != null) parts.add('${s['r']}R');
      if (s['sr'] != null) parts.add('${s['sr']} SR');
    }
    return parts.join(' • ');
  }

  /// Option A Set-by-Set Auction Order:
  /// 1=WK, 2=BAT, 3=AR, 4=Death Over Bowlers, 5=Pace & Powerplay Bowlers, 6=Spinners
  String get auctionSetKey {
    final r = role.toUpperCase();
    final lowerTraits = traits.map((t) => t.toLowerCase()).toList();
    final hasDeath = lowerTraits.any((t) => t.contains('death'));
    final hasSpin = lowerTraits.any((t) => t.contains('spin'));
    if (r == 'WK') return 'WK';
    if (r == 'BAT') return 'BAT';
    if (r == 'AR') return 'AR';
    if (r == 'BOWL') {
      if (hasDeath) return 'DEATH';
      if (hasSpin) return 'SPIN';
      return 'PACE';
    }
    return 'OTHER';
  }

  int get auctionSetRank {
    switch (auctionSetKey) {
      case 'WK':
        return 1;
      case 'BAT':
        return 2;
      case 'AR':
        return 3;
      case 'DEATH':
        return 4;
      case 'PACE':
        return 5;
      case 'SPIN':
        return 6;
      default:
        return 7;
    }
  }

  String get auctionSetLabel {
    switch (auctionSetKey) {
      case 'WK':
        return 'SET 1 • WICKET-KEEPERS';
      case 'BAT':
        return 'SET 2 • BATSMEN';
      case 'AR':
        return 'SET 3 • ALL-ROUNDERS';
      case 'DEATH':
        return 'SET 4 • DEATH OVER BOWLERS';
      case 'PACE':
        return 'SET 5 • PACE & POWERPLAY BOWLERS';
      case 'SPIN':
        return 'SET 6 • SPINNERS';
      default:
        return 'SET 7 • SPECIALIST POOL';
    }
  }

  String get auctionSetShortLabel {
    switch (auctionSetKey) {
      case 'WK':
        return 'SET 1 • WK';
      case 'BAT':
        return 'SET 2 • BATTERS';
      case 'AR':
        return 'SET 3 • ALL-ROUNDERS';
      case 'DEATH':
        return 'SET 4 • DEATH OVERS';
      case 'PACE':
        return 'SET 5 • PACE';
      case 'SPIN':
        return 'SET 6 • SPINNERS';
      default:
        return 'SET 7 • POOL';
    }
  }
}

class AuctionTeam {
  final String id;
  final String code;
  final String name;
  final String color;
  final String textColor;
  final String botStyle;
  String? ownerName;
  String? ownerClientId;
  bool isBot;
  int purse;
  final List<AuctionPlayer> players;

  AuctionTeam({
    required this.id,
    required this.code,
    required this.name,
    required this.color,
    required this.textColor,
    required this.botStyle,
    this.ownerName,
    this.ownerClientId,
    required this.isBot,
    required this.purse,
    required this.players,
  });

  factory AuctionTeam.fromJson(Map<String, dynamic> j) => AuctionTeam(
        id: j['id']?.toString() ?? '',
        code: j['code']?.toString() ?? 'TM',
        name: j['name']?.toString() ?? 'Team',
        color: j['color']?.toString() ?? '#0E2666',
        textColor: j['textColor']?.toString() ?? '#FFFFFF',
        botStyle: j['botStyle']?.toString() ?? 'BALANCED',
        ownerName: j['ownerName']?.toString(),
        ownerClientId: j['ownerClientId']?.toString(),
        isBot: j['isBot'] == true,
        purse: (j['purse'] as num?)?.toInt() ?? 0,
        players: ((j['players'] as List?) ?? [])
            .map((p) => AuctionPlayer.fromJson(Map<String, dynamic>.from(p as Map)))
            .toList(),
      );

  int get overseasCount => players.where((p) => p.overseas).length;
}

class BidEntry {
  final String id;
  final String teamId;
  final String teamCode;
  final String teamName;
  final String teamColor;
  final int amount;
  final String bidderName;
  final bool isBot;
  final int at;

  const BidEntry({
    required this.id,
    required this.teamId,
    required this.teamCode,
    required this.teamName,
    required this.teamColor,
    required this.amount,
    required this.bidderName,
    required this.isBot,
    required this.at,
  });

  factory BidEntry.fromJson(Map<String, dynamic> j) => BidEntry(
        id: j['id']?.toString() ?? '',
        teamId: j['teamId']?.toString() ?? '',
        teamCode: j['teamCode']?.toString() ?? '',
        teamName: j['teamName']?.toString() ?? '',
        teamColor: j['teamColor']?.toString() ?? '#0E2666',
        amount: (j['amount'] as num?)?.toInt() ?? 0,
        bidderName: j['bidderName']?.toString() ?? '',
        isBot: j['isBot'] == true,
        at: (j['at'] as num?)?.toInt() ?? 0,
      );
}

class ChatMessage {
  final String id;
  final String sender;
  final String senderId;
  final String teamCode;
  final String text;
  final String? voiceClipId;
  final int voiceDurationMs;
  final int at;
  final bool isSystem;

  const ChatMessage({
    required this.id,
    required this.sender,
    this.senderId = '',
    this.teamCode = '',
    required this.text,
    this.voiceClipId,
    this.voiceDurationMs = 0,
    required this.at,
    required this.isSystem,
  });

  bool get isVoiceNote => voiceClipId != null && voiceClipId!.isNotEmpty;

  factory ChatMessage.fromJson(Map<String, dynamic> j) => ChatMessage(
        id: j['id']?.toString() ?? '',
        sender: j['sender']?.toString() ?? '',
        senderId: j['senderId']?.toString() ?? '',
        teamCode: j['teamCode']?.toString() ?? '',
        text: j['text']?.toString() ?? '',
        voiceClipId: j['voiceClipId']?.toString(),
        voiceDurationMs: (j['voiceDurationMs'] as num?)?.toInt() ?? 0,
        at: (j['at'] as num?)?.toInt() ?? 0,
        isSystem: j['isSystem'] == true,
      );
}

class LastResult {
  final String type; // SOLD | UNSOLD
  final String playerName;
  final String role;
  final String? teamCode;
  final String? teamName;
  final String? teamColor;
  final int price;

  const LastResult({
    required this.type,
    required this.playerName,
    required this.role,
    this.teamCode,
    this.teamName,
    this.teamColor,
    required this.price,
  });

  factory LastResult.fromJson(Map<String, dynamic> j) => LastResult(
        type: j['type']?.toString() ?? 'UNSOLD',
        playerName: j['playerName']?.toString() ?? '',
        role: j['role']?.toString() ?? '',
        teamCode: j['teamCode']?.toString(),
        teamName: j['teamName']?.toString(),
        teamColor: j['teamColor']?.toString(),
        price: (j['price'] as num?)?.toInt() ?? 0,
      );
}

class SquadEvaluation {
  final String teamId;
  final String code;
  final String name;
  final String color;
  final String textColor;
  final String ownerName;
  final bool isBot;
  final int playerCount;
  final int spent;
  final int purseLeft;
  final int bat;
  final int bowl;
  final int ar;
  final int wk;
  final int overseas;
  final double avgRating;
  final double top11Rating;
  final int statsScore;
  final int valueScore;
  final int chemistryScore;
  final int purseBonus;
  final int balanceScore;
  final int overallScore;
  final String grade;
  final String title;
  final String verdict;
  final String slogan;
  final bool hasDeath;
  final bool hasPowerplay;
  final bool hasSpinner;
  final bool hasFinisher;
  final bool qualified;

  const SquadEvaluation({
    required this.teamId,
    required this.code,
    required this.name,
    required this.color,
    required this.textColor,
    required this.ownerName,
    required this.isBot,
    required this.playerCount,
    required this.spent,
    required this.purseLeft,
    required this.bat,
    required this.bowl,
    required this.ar,
    required this.wk,
    required this.overseas,
    required this.avgRating,
    required this.top11Rating,
    this.statsScore = 0,
    this.valueScore = 0,
    this.chemistryScore = 0,
    this.purseBonus = 0,
    required this.balanceScore,
    required this.overallScore,
    this.grade = 'B',
    this.title = 'Balanced Contender',
    this.verdict = '',
    this.slogan = '',
    this.hasDeath = false,
    this.hasPowerplay = false,
    this.hasSpinner = false,
    this.hasFinisher = false,
    this.qualified = true,
  });

  factory SquadEvaluation.fromJson(Map<String, dynamic> j) => SquadEvaluation(
        teamId: j['teamId']?.toString() ?? '',
        code: j['code']?.toString() ?? '',
        name: j['name']?.toString() ?? '',
        color: j['color']?.toString() ?? '#0E2666',
        textColor: j['textColor']?.toString() ?? '#FFFFFF',
        ownerName: j['ownerName']?.toString() ?? '',
        isBot: j['isBot'] == true,
        playerCount: (j['playerCount'] as num?)?.toInt() ?? 0,
        spent: (j['spent'] as num?)?.toInt() ?? 0,
        purseLeft: (j['purseLeft'] as num?)?.toInt() ?? 0,
        bat: (j['bat'] as num?)?.toInt() ?? 0,
        bowl: (j['bowl'] as num?)?.toInt() ?? 0,
        ar: (j['ar'] as num?)?.toInt() ?? 0,
        wk: (j['wk'] as num?)?.toInt() ?? 0,
        overseas: (j['overseas'] as num?)?.toInt() ?? 0,
        avgRating: (j['avgRating'] as num?)?.toDouble() ?? 0,
        top11Rating: (j['top11Rating'] as num?)?.toDouble() ?? 0,
        statsScore: (j['statsScore'] as num?)?.toInt() ?? 0,
        valueScore: (j['valueScore'] as num?)?.toInt() ?? 0,
        chemistryScore: (j['chemistryScore'] as num?)?.toInt() ?? 0,
        purseBonus: (j['purseBonus'] as num?)?.toInt() ?? 0,
        balanceScore: (j['balanceScore'] as num?)?.toInt() ?? 0,
        overallScore: (j['overallScore'] as num?)?.toInt() ?? 0,
        grade: j['grade']?.toString() ?? 'B',
        title: j['title']?.toString() ?? 'Balanced Contender',
        verdict: j['verdict']?.toString() ?? '',
        slogan: j['slogan']?.toString() ?? '',
        hasDeath: j['hasDeath'] == true,
        hasPowerplay: j['hasPowerplay'] == true,
        hasSpinner: j['hasSpinner'] == true,
        hasFinisher: j['hasFinisher'] == true,
        qualified: j['qualified'] != false,
      );
}

class PrizePayoutSlot {
  final int rank;
  final int pct;
  final int coins;
  final String? teamCode;
  final String? ownerName;
  final String? userId;

  const PrizePayoutSlot({
    required this.rank,
    required this.pct,
    required this.coins,
    this.teamCode,
    this.ownerName,
    this.userId,
  });

  factory PrizePayoutSlot.fromJson(Map<String, dynamic> j) => PrizePayoutSlot(
        rank: (j['rank'] as num?)?.toInt() ?? 1,
        pct: (j['pct'] as num?)?.toInt() ?? 100,
        coins: (j['coins'] as num?)?.toInt() ?? 0,
        teamCode: j['teamCode']?.toString(),
        ownerName: j['ownerName']?.toString(),
        userId: j['userId']?.toString(),
      );
}

class PrizePoolInfo {
  final int paidPlayers;
  final int entryFee;
  final int grossPool;
  final int commissionPct;
  final int adminFee;
  final int netPrize;
  final List<PrizePayoutSlot> payoutPlan;
  final List<PrizePayoutSlot> winners;
  final bool settled;
  final String? resultStatus; // PAID | REFUNDED | NO_POOL
  final int refundedCount;

  const PrizePoolInfo({
    this.paidPlayers = 0,
    this.entryFee = 10,
    this.grossPool = 0,
    this.commissionPct = 5,
    this.adminFee = 0,
    this.netPrize = 0,
    this.payoutPlan = const [],
    this.winners = const [],
    this.settled = false,
    this.resultStatus,
    this.refundedCount = 0,
  });

  factory PrizePoolInfo.fromJson(Map<String, dynamic> j) {
    final res = j['result'] is Map ? Map<String, dynamic>.from(j['result'] as Map) : null;
    final planRaw = (j['payoutPlan'] as List?) ?? const [];
    final winnersRaw = (res?['winners'] as List?) ?? const [];
    return PrizePoolInfo(
      paidPlayers: (j['paidPlayers'] as num?)?.toInt() ?? 0,
      entryFee: (j['entryFee'] as num?)?.toInt() ?? 10,
      grossPool: (j['grossPool'] as num?)?.toInt() ?? 0,
      commissionPct: (j['commissionPct'] as num?)?.toInt() ?? 5,
      adminFee: (j['adminFee'] as num?)?.toInt() ?? 0,
      netPrize: (j['netPrize'] as num?)?.toInt() ?? 0,
      payoutPlan: planRaw
          .map((e) => PrizePayoutSlot.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList(),
      winners: winnersRaw
          .map((e) => PrizePayoutSlot.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList(),
      settled: j['settled'] == true,
      resultStatus: res?['status']?.toString(),
      refundedCount: (res?['refundedCount'] as num?)?.toInt() ?? 0,
    );
  }
}

class AuctionRoomSnapshot {
  final String code;
  final String name;
  final String mode;
  final bool isPublic;
  final String hostName;
  final String? hostClientId;
  final String status; // LOBBY | LIVE | PAUSED | SOLD_FLASH | UNSOLD_FLASH | COMPLETED
  final int round;
  final AuctionRules rules;
  final List<AuctionTeam> teams;
  final AuctionPlayer? currentPlayer;
  final int currentBid;
  final String? currentHighestTeamId;
  final int nextBidAmount;
  final List<BidEntry> bidHistory;
  final List<String> passedBy;
  final int passRequired;
  final int totalCount;
  final int soldCount;
  final int unsoldCount;
  final int upcomingCount;
  final List<AuctionPlayer> upcomingPlayers;
  final List<AuctionPlayer> soldPlayers;
  final List<AuctionPlayer> unsoldPlayers;
  final List<AuctionPlayer> topBuys;
  final LastResult? lastResult;
  final List<ChatMessage> chat;
  final int? endsAt;
  final int serverTime;
  final List<SquadEvaluation> evaluations;
  final int entryFee;
  final bool liveVoiceEnabled;
  final PrizePoolInfo? prizePool;
  final List<String> onlineUserIds;

  const AuctionRoomSnapshot({
    required this.code,
    required this.name,
    required this.mode,
    required this.isPublic,
    required this.hostName,
    this.hostClientId,
    required this.status,
    required this.round,
    required this.rules,
    required this.teams,
    this.currentPlayer,
    required this.currentBid,
    this.currentHighestTeamId,
    required this.nextBidAmount,
    required this.bidHistory,
    this.passedBy = const [],
    this.passRequired = 1,
    required this.totalCount,
    required this.soldCount,
    required this.unsoldCount,
    required this.upcomingCount,
    required this.upcomingPlayers,
    this.soldPlayers = const [],
    this.unsoldPlayers = const [],
    required this.topBuys,
    this.lastResult,
    required this.chat,
    this.endsAt,
    required this.serverTime,
    required this.evaluations,
    this.entryFee = 10,
    this.liveVoiceEnabled = false,
    this.prizePool,
    this.onlineUserIds = const [],
  });

  factory AuctionRoomSnapshot.fromJson(Map<String, dynamic> j) {
    final counts = (j['counts'] as Map?) ?? {};
    return AuctionRoomSnapshot(
      code: j['code']?.toString() ?? '',
      name: j['name']?.toString() ?? 'Cricket Auction',
      mode: j['mode']?.toString() ?? 'MEGA',
      isPublic: j['isPublic'] == true,
      hostName: j['hostName']?.toString() ?? 'Host',
      hostClientId: j['hostClientId']?.toString(),
      status: j['status']?.toString() ?? 'LOBBY',
      round: (j['round'] as num?)?.toInt() ?? 1,
      rules: AuctionRules.fromJson(Map<String, dynamic>.from((j['rules'] as Map?) ?? {})),
      teams: ((j['teams'] as List?) ?? [])
          .map((t) => AuctionTeam.fromJson(Map<String, dynamic>.from(t as Map)))
          .toList(),
      currentPlayer: j['currentPlayer'] is Map
          ? AuctionPlayer.fromJson(Map<String, dynamic>.from(j['currentPlayer'] as Map))
          : null,
      currentBid: (j['currentBid'] as num?)?.toInt() ?? 0,
      currentHighestTeamId: j['currentHighestTeamId']?.toString(),
      nextBidAmount: (j['nextBidAmount'] as num?)?.toInt() ?? 0,
      bidHistory: ((j['bidHistory'] as List?) ?? [])
          .map((b) => BidEntry.fromJson(Map<String, dynamic>.from(b as Map)))
          .toList(),
      passedBy: ((j['passedBy'] as List?) ?? []).map((e) => e.toString()).toList(),
      passRequired: (j['passRequired'] as num?)?.toInt() ?? 1,
      totalCount: (counts['total'] as num?)?.toInt() ?? 0,
      soldCount: (counts['sold'] as num?)?.toInt() ?? 0,
      unsoldCount: (counts['unsold'] as num?)?.toInt() ?? 0,
      upcomingCount: (counts['upcoming'] as num?)?.toInt() ?? 0,
      upcomingPlayers: ((j['upcomingPlayers'] as List?) ?? [])
          .map((p) => AuctionPlayer.fromJson(Map<String, dynamic>.from(p as Map)))
          .toList(),
      soldPlayers: ((j['soldPlayers'] as List?) ?? [])
          .map((p) => AuctionPlayer.fromJson(Map<String, dynamic>.from(p as Map)))
          .toList(),
      unsoldPlayers: ((j['unsoldPlayers'] as List?) ?? [])
          .map((p) => AuctionPlayer.fromJson(Map<String, dynamic>.from(p as Map)))
          .toList(),
      topBuys: ((j['topBuys'] as List?) ?? [])
          .map((p) => AuctionPlayer.fromJson(Map<String, dynamic>.from(p as Map)))
          .toList(),
      lastResult: j['lastResult'] is Map
          ? LastResult.fromJson(Map<String, dynamic>.from(j['lastResult'] as Map))
          : null,
      chat: ((j['chat'] as List?) ?? [])
          .map((c) => ChatMessage.fromJson(Map<String, dynamic>.from(c as Map)))
          .toList(),
      endsAt: (j['endsAt'] as num?)?.toInt(),
      serverTime: (j['serverTime'] as num?)?.toInt() ?? DateTime.now().millisecondsSinceEpoch,
      evaluations: ((j['evaluations'] as List?) ?? [])
          .map((e) => SquadEvaluation.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList(),
      entryFee: (j['entryFee'] as num?)?.toInt() ?? 10,
      liveVoiceEnabled: j['liveVoiceEnabled'] == true,
      prizePool: j['prizePool'] is Map
          ? PrizePoolInfo.fromJson(Map<String, dynamic>.from(j['prizePool'] as Map))
          : null,
      onlineUserIds: ((j['onlineUserIds'] as List?) ?? []).map((e) => e.toString()).toList(),
    );
  }
}

class PublicRoomSummary {
  final String code;
  final String name;
  final String mode;
  final String status;
  final String hostName;
  final String? hostClientId;
  final int teamsCount;
  final int humanTeams;
  final int totalPlayers;
  final int soldPlayers;
  final int entryFee;
  final bool liveVoiceEnabled;
  final int? createdAt;
  final String? winnerName;
  final String? winnerTeamCode;
  final int? winnerScore;
  final int winnerPrize;

  const PublicRoomSummary({
    required this.code,
    required this.name,
    required this.mode,
    required this.status,
    this.hostName = 'Host',
    this.hostClientId,
    required this.teamsCount,
    required this.humanTeams,
    required this.totalPlayers,
    required this.soldPlayers,
    this.entryFee = 10,
    this.liveVoiceEnabled = false,
    this.createdAt,
    this.winnerName,
    this.winnerTeamCode,
    this.winnerScore,
    this.winnerPrize = 0,
  });

  factory PublicRoomSummary.fromJson(Map<String, dynamic> j) => PublicRoomSummary(
        code: j['code']?.toString() ?? '',
        name: j['name']?.toString() ?? '',
        mode: j['mode']?.toString() ?? 'IPL',
        status: j['status']?.toString() ?? 'LOBBY',
        hostName: (j['hostName']?.toString().trim().isNotEmpty == true)
            ? j['hostName'].toString().trim()
            : 'Host',
        hostClientId: j['hostClientId']?.toString(),
        teamsCount: (j['teamsCount'] as num?)?.toInt() ?? 0,
        humanTeams: (j['humanTeams'] as num?)?.toInt() ?? 0,
        totalPlayers: (j['totalPlayers'] as num?)?.toInt() ?? 0,
        soldPlayers: (j['soldPlayers'] as num?)?.toInt() ?? 0,
        entryFee: (j['entryFee'] as num?)?.toInt() ?? 10,
        liveVoiceEnabled: j['liveVoiceEnabled'] == true,
        createdAt: (j['createdAt'] as num?)?.toInt(),
        winnerName: j['winnerName']?.toString(),
        winnerTeamCode: j['winnerTeamCode']?.toString(),
        winnerScore: (j['winnerScore'] as num?)?.toInt(),
        winnerPrize: (j['winnerPrize'] as num?)?.toInt() ?? 0,
      );
}
