import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../config/app_config.dart';
import '../models/auction_models.dart';
import '../services/local_auction_engine.dart';
import '../services/socket_service.dart';
import '../services/voice_service.dart';
import '../utils/formatters.dart';
import 'results_screen.dart';

class AuctionRoomScreen extends StatefulWidget {
  final bool isSolo;
  final String? userTeamId;
  final String? roomCode;
  final AuctionRoomSnapshot? initialSnapshot;

  const AuctionRoomScreen._({
    required this.isSolo,
    this.userTeamId,
    this.roomCode,
    this.initialSnapshot,
  });

  factory AuctionRoomScreen.solo({required String userTeamId}) =>
      AuctionRoomScreen._(isSolo: true, userTeamId: userTeamId);

  factory AuctionRoomScreen.online({
    required String roomCode,
    AuctionRoomSnapshot? initialSnapshot,
  }) =>
      AuctionRoomScreen._(
        isSolo: false,
        roomCode: roomCode,
        initialSnapshot: initialSnapshot,
      );

  @override
  State<AuctionRoomScreen> createState() => _AuctionRoomScreenState();
}

class _AuctionRoomScreenState extends State<AuctionRoomScreen> with SingleTickerProviderStateMixin {
  LocalAuctionEngine? _local;
  SocketService? _socket;
  AuctionRoomSnapshot? _room;
  Timer? _uiTick;
  final TextEditingController _chatCtrl = TextEditingController();
  final AuctionVoiceService _voice = AuctionVoiceService();
  late TabController _tabCtrl;
  int _lastStampAt = 0;
  String? _lastSpokenPlayerId;
  String? _lastSpokenBidId;
  String? _lastCountdownKey;

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 4, vsync: this);
    _room = widget.initialSnapshot;

    if (widget.isSolo) {
      _local = LocalAuctionEngine(
        userTeamId: widget.userTeamId ?? 'csk',
        onUpdate: _handleSnapshot,
      );
      _room = _local!.snapshot();
      Future.delayed(const Duration(milliseconds: 500), () {
        _local?.start();
      });
    } else {
      _socket = SocketService();
      _socket!.onRoomState = _handleSnapshot;
      _socket!.onRoomDeleted = (delCode) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Room $delCode was deleted')),
        );
        Navigator.pop(context);
      };
      _socket!.onError = (msg) {
        if (!mounted) return;
        _showMsg(msg);
      };
      _socket!.connectAndJoin(widget.roomCode!);
    }

    _uiTick = Timer.periodic(const Duration(milliseconds: 250), (_) {
      if (!mounted || _room?.status != 'LIVE') return;
      final r = _room;
      final secs = _secondsLeft;
      if (r != null && r.currentPlayer != null && (secs == 3 || secs == 2 || secs == 1)) {
        final ck = '${r.currentPlayer!.id}-${r.bidHistory.length}-$secs';
        if (_lastCountdownKey != ck) {
          _lastCountdownKey = ck;
          _voice.speak(secs == 3 ? 'Going once!' : secs == 2 ? 'Going twice!' : 'Last call!');
        }
      }
      setState(() {});
    });
  }

  void _handleSnapshot(AuctionRoomSnapshot snap) {
    if (!mounted) return;
    if ((snap.status == 'SOLD_FLASH' || snap.status == 'UNSOLD_FLASH') && snap.lastResult != null) {
      final res = snap.lastResult!;
      final stampKey = res.playerName.hashCode ^ res.price;
      if (_lastStampAt != stampKey) {
        _lastStampAt = stampKey;
        if (snap.status == 'SOLD_FLASH') {
          HapticFeedback.heavyImpact();
          _voice.speak(
            'Sold! ${res.playerName} sold to ${res.teamName ?? ''} for ${AuctionVoiceService.spokenMoney(res.price, snap.rules.currencyMode)}!',
          );
        } else {
          HapticFeedback.mediumImpact();
          _voice.speak('Unsold! ${res.playerName} goes unsold.');
        }
      }
    } else if (snap.status == 'LIVE' && snap.currentPlayer != null) {
      final p = snap.currentPlayer!;
      if (_lastSpokenPlayerId != p.id) {
        _lastSpokenPlayerId = p.id;
        _lastSpokenBidId = null;
        _lastCountdownKey = null;
        _voice.speak(
          'Next player, ${p.name}. ${AuctionVoiceService.spokenRole(p.role)} from ${p.country}. Base price ${AuctionVoiceService.spokenMoney(p.basePrice, snap.rules.currencyMode)}.',
        );
      } else if (snap.bidHistory.isNotEmpty && _lastSpokenBidId != snap.bidHistory.first.id) {
        _lastSpokenBidId = snap.bidHistory.first.id;
        final b = snap.bidHistory.first;
        _voice.speak(
          '${AuctionVoiceService.spokenMoney(b.amount, snap.rules.currencyMode)} for ${b.teamName}!',
        );
      }
    }
    setState(() => _room = snap);
  }

  @override
  void dispose() {
    _uiTick?.cancel();
    if (_local != null) {
      _local!.onUpdate = null;
      _local!.dispose();
    }
    if (_socket != null) {
      _socket!.onRoomState = null;
      _socket!.onConnectionChange = null;
      _socket!.onRoomDeleted = null;
      _socket!.onError = null;
      _socket!.disconnect();
    }
    _voice.dispose();
    _chatCtrl.dispose();
    _tabCtrl.dispose();
    super.dispose();
  }

  AuctionTeam? get _myTeam {
    final r = _room;
    if (r == null) return null;
    if (widget.isSolo) {
      return r.teams.cast<AuctionTeam?>().firstWhere((t) => t?.id == widget.userTeamId, orElse: () => null);
    }
    return r.teams.cast<AuctionTeam?>().firstWhere((t) => t?.ownerClientId == AppConfig.clientId, orElse: () => null);
  }

  int get _secondsLeft {
    final r = _room;
    if (r == null || r.status != 'LIVE' || r.endsAt == null) return 0;
    final offset = widget.isSolo ? 0 : (_socket?.serverOffsetMs ?? 0);
    final nowSynced = DateTime.now().millisecondsSinceEpoch + offset;
    final left = ((r.endsAt! - nowSynced) / 1000).ceil();
    return left < 0 ? 0 : left;
  }

  void _bid() {
    final r = _room;
    final team = _myTeam;
    if (r == null || team == null) return;
    HapticFeedback.selectionClick();

    if (widget.isSolo) {
      final err = _local?.placeBid(team.id);
      if (err != null) _showMsg(err);
    } else {
      _socket?.placeBid(r.code, team.id, onDone: (err) {
        if (err != null && mounted) _showMsg(err);
      });
    }
  }

  void _showMsg(String text) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text), duration: const Duration(seconds: 2)));
  }

  void _host(String action) {
    final r = _room;
    if (r == null) return;
    if (widget.isSolo) {
      switch (action) {
        case 'room:pause':
          _local?.pause();
          break;
        case 'room:resume':
          _local?.resume();
          break;
        case 'room:force_sold':
          _local?.finalize(forcedUnsold: false);
          break;
        case 'room:mark_unsold':
          _local?.finalize(forcedUnsold: true);
          break;
        case 'room:undo_bid':
          _local?.undoBid();
          break;
        case 'room:next':
          _local?.nextPlayer();
          break;
        case 'room:restart_unsold':
          _local?.restartUnsoldRound();
          break;
      }
    } else {
      _socket?.hostAction(r.code, action);
    }
  }

  Future<void> _confirmDeleteRoom() async {
    final code = _room?.code ?? widget.roomCode;
    if (code == null || widget.isSolo) return;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: const Color(0xFF0F1A36),
        title: const Text('Delete Room?', style: TextStyle(fontWeight: FontWeight.w900)),
        content: Text('Permanently delete room $code? Everyone will be returned to Home.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Colors.redAccent, foregroundColor: Colors.white),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await _socket?.deleteRoom(code);
    } catch (e) {
      if (mounted) _showMsg('Failed to delete: $e');
    }
  }

  void _openResults() {
    final r = _room;
    if (r == null) return;
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => ResultsScreen(snapshot: r)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final r = _room;
    if (r == null) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    final myTeam = _myTeam;
    final secs = _secondsLeft;
    final isHost = widget.isSolo || AppConfig.isAdmin || (r.hostClientId == AppConfig.userId);
    final hiTeam = r.teams.cast<AuctionTeam?>().firstWhere((t) => t?.id == r.currentHighestTeamId, orElse: () => null);
    final iAmHighest = myTeam != null && myTeam.id == r.currentHighestTeamId;
    final timerColor = secs <= 5
        ? const Color(0xFFEF4444)
        : secs <= 8
            ? const Color(0xFFF5B700)
            : const Color(0xFF10B981);

    return Scaffold(
      appBar: AppBar(
        toolbarHeight: 72,
        title: Text(
          r.name,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w900),
        ),
        actions: [
          IconButton(
            onPressed: () async {
              await _voice.toggleMute();
              if (mounted) setState(() {});
            },
            icon: Icon(
              _voice.isMuted ? Icons.volume_off_rounded : Icons.volume_up_rounded,
              color: _voice.isMuted ? Colors.white54 : const Color(0xFF34D399),
            ),
            tooltip: _voice.isMuted ? 'Unmute Voice' : 'Mute Voice',
          ),
          IconButton(
            onPressed: _openResults,
            icon: const Icon(Icons.emoji_events_rounded, color: Color(0xFFF5B700)),
            tooltip: 'Standings & Squads',
          ),
          if (!widget.isSolo && isHost)
            IconButton(
              onPressed: _confirmDeleteRoom,
              icon: const Icon(Icons.delete_outline_rounded, color: Colors.redAccent),
              tooltip: 'Delete Room',
            ),
        ],
      ),
      body: Column(
        children: [
          // Slim Live Match Info Strip
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
            color: const Color(0xFF0A1638),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'CODE: ${r.code}',
                  style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFFF5B700), letterSpacing: 1),
                ),
                Text(
                  'Sold ${r.soldCount}/${r.totalCount}  •  Round ${r.round}',
                  style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Colors.white70),
                ),
              ],
            ),
          ),
          // Top Purse Bar
          if (myTeam != null)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              color: AuctionFormatters.hexToColor(myTeam.color).withOpacity(0.25),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: AuctionFormatters.hexToColor(myTeam.color),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          myTeam.code,
                          style: TextStyle(
                            color: AuctionFormatters.hexToColor(myTeam.textColor, fallback: Colors.white),
                            fontSize: 11,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        '${myTeam.players.length}/${r.rules.maxSquad} Players • OS ${myTeam.overseasCount}/${r.rules.maxOverseas}',
                        style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700),
                      ),
                    ],
                  ),
                  Text(
                    AuctionFormatters.formatMoney(myTeam.purse, r.rules.currencyMode),
                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: Color(0xFFFDE68A)),
                  ),
                ],
              ),
            ),

          // Live Stage Hero Card
          Container(
            margin: const EdgeInsets.fromLTRB(12, 10, 12, 8),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF162A5F), Color(0xFF0A1430)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(22),
              border: Border.all(color: const Color(0xFFF5B700), width: 1.5),
            ),
            child: Stack(
              children: [
                Padding(
                  padding: const EdgeInsets.all(14),
                  child: r.status == 'COMPLETED'
                      ? _buildCompletedStage(r)
                      : r.currentPlayer == null
                          ? const Padding(
                              padding: EdgeInsets.all(24),
                              child: Center(child: Text('Preparing next player...', style: TextStyle(fontWeight: FontWeight.w700))),
                            )
                          : _buildLivePlayerStage(r, secs, timerColor, hiTeam),
                ),

                // SOLD / UNSOLD Stamp Overlay
                if ((r.status == 'SOLD_FLASH' || r.status == 'UNSOLD_FLASH') && r.lastResult != null)
                  Positioned.fill(
                    child: Container(
                      decoration: BoxDecoration(
                        color: const Color(0xE8070D1F),
                        borderRadius: BorderRadius.circular(22),
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Transform.rotate(
                            angle: -0.1,
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 6),
                              decoration: BoxDecoration(
                                border: Border.all(
                                  color: r.status == 'SOLD_FLASH' ? const Color(0xFF34D399) : const Color(0xFFF87171),
                                  width: 4,
                                ),
                                borderRadius: BorderRadius.circular(14),
                              ),
                              child: Text(
                                r.status == 'SOLD_FLASH' ? 'SOLD!' : 'UNSOLD',
                                style: TextStyle(
                                  fontSize: 38,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 3,
                                  color: r.status == 'SOLD_FLASH' ? const Color(0xFF34D399) : const Color(0xFFF87171),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(height: 10),
                          Text(
                            r.lastResult!.playerName,
                            style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900),
                          ),
                          if (r.status == 'SOLD_FLASH')
                            Text(
                              '${r.lastResult!.teamName ?? ''} • ${AuctionFormatters.formatMoney(r.lastResult!.price, r.rules.currencyMode)}',
                              style: const TextStyle(fontSize: 14, color: Color(0xFFFDE68A), fontWeight: FontWeight.w800),
                            ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),

          // Host Quick Controls
          if (isHost && r.status != 'COMPLETED')
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Row(
                children: [
                  _MiniHostBtn(
                    label: r.status == 'PAUSED' ? 'Resume' : 'Pause',
                    icon: r.status == 'PAUSED' ? Icons.play_arrow_rounded : Icons.pause_rounded,
                    onTap: () => _host(r.status == 'PAUSED' ? 'room:resume' : 'room:pause'),
                  ),
                  _MiniHostBtn(label: 'SOLD', icon: Icons.gavel_rounded, color: const Color(0xFF10B981), onTap: () => _host('room:force_sold')),
                  _MiniHostBtn(label: 'Unsold', icon: Icons.close_rounded, color: const Color(0xFFEF4444), onTap: () => _host('room:mark_unsold')),
                  _MiniHostBtn(label: 'Undo', icon: Icons.undo_rounded, onTap: () => _host('room:undo_bid')),
                  _MiniHostBtn(label: 'Next', icon: Icons.skip_next_rounded, onTap: () => _host('room:next')),
                ],
              ),
            ),

          const SizedBox(height: 6),
          TabBar(
            controller: _tabCtrl,
            indicatorColor: const Color(0xFFF5B700),
            labelColor: const Color(0xFFFDE68A),
            unselectedLabelColor: Colors.white54,
            labelStyle: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900),
            tabs: const [
              Tab(text: 'Bids'),
              Tab(text: 'Teams'),
              Tab(text: 'My Squad'),
              Tab(text: 'Chat'),
            ],
          ),
          Expanded(
            child: TabBarView(
              controller: _tabCtrl,
              children: [
                _buildBidsTab(r),
                _buildTeamsTab(r),
                _buildMySquadTab(r, myTeam),
                _buildChatTab(r),
              ],
            ),
          ),

          // Sticky Big Bid Button wrapped in SafeArea!
          if (myTeam != null && r.status != 'COMPLETED')
            SafeArea(
              bottom: true,
              child: Container(
                padding: const EdgeInsets.fromLTRB(12, 8, 12, 10),
                decoration: const BoxDecoration(
                  color: Color(0xFF0B1430),
                  border: Border(top: BorderSide(color: Color(0x33F5B700))),
                ),
                child: SizedBox(
                  width: double.infinity,
                  height: 54,
                  child: FilledButton.icon(
                    onPressed: (r.status == 'LIVE' && !iAmHighest) ? _bid : null,
                    style: FilledButton.styleFrom(
                      backgroundColor: iAmHighest ? const Color(0xFF10B981) : const Color(0xFFF5B700),
                      foregroundColor: Colors.black,
                      disabledBackgroundColor: iAmHighest ? const Color(0x5510B981) : Colors.white12,
                      disabledForegroundColor: Colors.white70,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                    ),
                    icon: Icon(iAmHighest ? Icons.verified_rounded : Icons.gavel_rounded),
                    label: Text(
                      iAmHighest
                          ? 'HIGHEST BIDDER (${AuctionFormatters.formatMoney(r.currentBid, r.rules.currencyMode)})'
                          : 'BID  ${AuctionFormatters.formatMoney(r.nextBidAmount, r.rules.currencyMode)}',
                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, letterSpacing: 0.6),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildCompletedStage(AuctionRoomSnapshot r) {
    final winner = r.evaluations.isNotEmpty ? r.evaluations.first : null;
    return Column(
      children: [
        const Icon(Icons.emoji_events_rounded, size: 46, color: Color(0xFFF5B700)),
        const SizedBox(height: 6),
        const Text('AUCTION COMPLETED!', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w900)),
        if (winner != null)
          Text(
            'Winner: ${winner.name} (${winner.overallScore}/100)',
            style: const TextStyle(fontSize: 13, color: Color(0xFFFDE68A), fontWeight: FontWeight.w800),
          ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          children: [
            FilledButton.icon(
              onPressed: _openResults,
              icon: const Icon(Icons.leaderboard_rounded),
              label: const Text('VIEW LEADERBOARD'),
            ),
            if (r.unsoldCount > 0)
              OutlinedButton.icon(
                onPressed: () => _host('room:restart_unsold'),
                icon: const Icon(Icons.replay_rounded),
                label: Text('UNSOLD ROUND (${r.unsoldCount})'),
              ),
          ],
        ),
      ],
    );
  }

  Widget _buildLivePlayerStage(AuctionRoomSnapshot r, int secs, Color timerColor, AuctionTeam? hiTeam) {
    final p = r.currentPlayer!;
    final roleCol = AuctionFormatters.roleColor(p.role);
    return Column(
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Wrap(
              spacing: 6,
              children: [
                _Badge(label: p.set, color: const Color(0xFFF5B700)),
                _Badge(label: AuctionFormatters.roleLabel(p.role), color: roleCol),
                if (p.overseas) const _Badge(label: 'OVERSEAS', color: Color(0xFFFB7185)),
              ],
            ),
            Container(
              width: 48,
              height: 48,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: Colors.black38,
                border: Border.all(color: timerColor, width: 3.5),
              ),
              child: Text(
                r.status == 'PAUSED' ? 'II' : '$secs',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: timerColor),
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        _PlayerPortraitAvatar(
          name: p.name,
          photoUrl: (p.photoUrl != null && p.photoUrl!.trim().isNotEmpty)
              ? p.photoUrl!.trim()
              : '${AppConfig.serverUrl}/api/player-photo?name=${Uri.encodeComponent(p.name)}',
          accentColor: roleCol,
        ),
        const SizedBox(height: 8),
        Text(
          p.name,
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900),
        ),
        Text(
          '${p.country} • Rating ★ ${p.rating} • Base ${AuctionFormatters.formatMoney(p.basePrice, r.rules.currencyMode)}',
          style: const TextStyle(fontSize: 11, color: Colors.white70, fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 10),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 14),
          decoration: BoxDecoration(
            color: const Color(0xAA070D1F),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: const Color(0x44F5B700)),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('CURRENT BID', style: TextStyle(fontSize: 9, color: Colors.white54, fontWeight: FontWeight.w900)),
                  Text(
                    AuctionFormatters.formatMoney(r.currentBid, r.rules.currencyMode),
                    style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w900, color: Color(0xFFF5B700)),
                  ),
                ],
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  const Text('HIGHEST BIDDER', style: TextStyle(fontSize: 9, color: Colors.white54, fontWeight: FontWeight.w900)),
                  Text(
                    hiTeam != null ? hiTeam.code : 'OPENING',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w900,
                      color: hiTeam != null ? const Color(0xFF34D399) : Colors.white54,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildBidsTab(AuctionRoomSnapshot r) {
    if (r.bidHistory.isEmpty) {
      return const Center(child: Text('No bids yet for this player.', style: TextStyle(color: Colors.white54)));
    }
    return ListView.builder(
      padding: const EdgeInsets.all(10),
      itemCount: r.bidHistory.length,
      itemBuilder: (_, idx) {
        final b = r.bidHistory[idx];
        return ListTile(
          dense: true,
          leading: CircleAvatar(
            radius: 16,
            backgroundColor: AuctionFormatters.hexToColor(b.teamColor),
            child: Text(b.teamCode, style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w900, color: Colors.white)),
          ),
          title: Text(b.bidderName, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
          trailing: Text(
            AuctionFormatters.formatMoney(b.amount, r.rules.currencyMode),
            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: Color(0xFFFDE68A)),
          ),
        );
      },
    );
  }

  Widget _buildTeamsTab(AuctionRoomSnapshot r) {
    return ListView.builder(
      padding: const EdgeInsets.all(10),
      itemCount: r.teams.length,
      itemBuilder: (_, idx) {
        final t = r.teams[idx];
        return ListTile(
          dense: true,
          leading: CircleAvatar(
            radius: 17,
            backgroundColor: AuctionFormatters.hexToColor(t.color),
            child: Text(
              t.code,
              style: TextStyle(
                fontSize: 9,
                fontWeight: FontWeight.w900,
                color: AuctionFormatters.hexToColor(t.textColor, fallback: Colors.white),
              ),
            ),
          ),
          title: Text(t.name, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
          subtitle: Text('${t.players.length} players • OS ${t.overseasCount} • ${t.ownerName ?? 'Open'}', style: const TextStyle(fontSize: 10)),
          trailing: Text(
            AuctionFormatters.formatMoney(t.purse, r.rules.currencyMode),
            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Color(0xFF34D399)),
          ),
        );
      },
    );
  }

  Widget _buildMySquadTab(AuctionRoomSnapshot r, AuctionTeam? myTeam) {
    if (myTeam == null || myTeam.players.isEmpty) {
      return const Center(child: Text('No players bought yet. Place your bids!', style: TextStyle(color: Colors.white54)));
    }
    return ListView.builder(
      padding: const EdgeInsets.all(10),
      itemCount: myTeam.players.length,
      itemBuilder: (_, idx) {
        final p = myTeam.players[idx];
        return ListTile(
          dense: true,
          leading: CircleAvatar(
            radius: 15,
            backgroundColor: AuctionFormatters.roleColor(p.role).withOpacity(0.25),
            child: Text(p.role, style: TextStyle(fontSize: 8, fontWeight: FontWeight.w900, color: AuctionFormatters.roleColor(p.role))),
          ),
          title: Text(p.name, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
          subtitle: Text('${p.country} • ★ ${p.rating}', style: const TextStyle(fontSize: 10)),
          trailing: Text(
            AuctionFormatters.formatMoney(p.soldPrice ?? 0, r.rules.currencyMode),
            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Color(0xFFFDE68A)),
          ),
        );
      },
    );
  }

  Widget _buildChatTab(AuctionRoomSnapshot r) {
    return Column(
      children: [
        Expanded(
          child: ListView.builder(
            padding: const EdgeInsets.all(10),
            itemCount: r.chat.length,
            itemBuilder: (_, idx) {
              final m = r.chat[idx];
              return Padding(
                padding: const EdgeInsets.symmetric(vertical: 3),
                child: Text(
                  '${m.sender}: ${m.text}',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: m.isSystem ? FontWeight.w700 : FontWeight.w500,
                    color: m.isSystem ? const Color(0xFFFDE68A) : Colors.white,
                  ),
                ),
              );
            },
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          child: Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _chatCtrl,
                  decoration: InputDecoration(
                    hintText: 'Say something...',
                    isDense: true,
                    filled: true,
                    fillColor: const Color(0xFF0F1A36),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
              ),
              IconButton(
                onPressed: () {
                  final txt = _chatCtrl.text.trim();
                  if (txt.isEmpty) return;
                  if (widget.isSolo) {
                    _local?.sendChat(txt);
                  } else {
                    _socket?.sendChat(r.code, txt);
                  }
                  _chatCtrl.clear();
                },
                icon: const Icon(Icons.send_rounded, color: Color(0xFFF5B700)),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _PlayerPortraitAvatar extends StatelessWidget {
  final String name;
  final String photoUrl;
  final Color accentColor;

  const _PlayerPortraitAvatar({
    required this.name,
    required this.photoUrl,
    required this.accentColor,
  });

  String _initials(String raw) {
    final parts = raw.trim().split(RegExp(r'\s+')).where((e) => e.isNotEmpty).toList();
    if (parts.isEmpty) return '?';
    if (parts.length == 1) return parts.first.substring(0, parts.first.length >= 2 ? 2 : 1).toUpperCase();
    return (parts.first[0] + parts.last[0]).toUpperCase();
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 96,
      height: 96,
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        gradient: LinearGradient(
          colors: [const Color(0xFFF5B700), accentColor, const Color(0xFFFDE68A)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFFF5B700).withOpacity(0.32),
            blurRadius: 16,
            spreadRadius: 1,
          ),
        ],
      ),
      child: ClipOval(
        child: Container(
          color: const Color(0xFF0F1A36),
          child: Image.network(
            photoUrl,
            fit: BoxFit.cover,
            alignment: Alignment.topCenter,
            loadingBuilder: (context, child, progress) {
              if (progress == null) return child;
              return _fallback();
            },
            errorBuilder: (_, __, ___) => _fallback(),
          ),
        ),
      ),
    );
  }

  Widget _fallback() => Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [Color(0xFF1E3A8A), Color(0xFF0B1430)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
        ),
        alignment: Alignment.center,
        child: Text(
          _initials(name),
          style: const TextStyle(
            fontSize: 30,
            fontWeight: FontWeight.w900,
            color: Color(0xFFFDE68A),
          ),
        ),
      );
}

class _Badge extends StatelessWidget {
  final String label;
  final Color color;
  const _Badge({required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withOpacity(0.2),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: color.withOpacity(0.7)),
      ),
      child: Text(label, style: TextStyle(fontSize: 9, fontWeight: FontWeight.w900, color: color)),
    );
  }
}

class _MiniHostBtn extends StatelessWidget {
  final String label;
  final IconData icon;
  final Color color;
  final VoidCallback onTap;

  const _MiniHostBtn({
    required this.label,
    required this.icon,
    required this.onTap,
    this.color = const Color(0xFF94A3B8),
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 6),
      child: ActionChip(
        avatar: Icon(icon, size: 14, color: color),
        label: Text(label, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: color)),
        backgroundColor: const Color(0xFF0F1A36),
        side: BorderSide(color: color.withOpacity(0.45)),
        onPressed: onTap,
      ),
    );
  }
}
