import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../config/app_config.dart';
import '../data/ipl_preset.dart';
import '../models/auction_models.dart';
import '../services/local_auction_engine.dart';
import '../services/socket_service.dart';
import '../services/sound_service.dart';
import '../services/voice_service.dart';
import '../utils/formatters.dart';
import '../widgets/team_logo_badge.dart';
import 'results_screen.dart';

class AuctionRoomScreen extends StatefulWidget {
  final bool isSolo;
  final String? userTeamId;
  final String mode;
  final String? roomCode;
  final AuctionRoomSnapshot? initialSnapshot;

  const AuctionRoomScreen._({
    required this.isSolo,
    this.userTeamId,
    this.mode = 'MEGA',
    this.roomCode,
    this.initialSnapshot,
  });

  factory AuctionRoomScreen.solo({required String userTeamId, String mode = 'MEGA'}) =>
      AuctionRoomScreen._(isSolo: true, userTeamId: userTeamId, mode: mode);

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
  static const _bgCanvas = Color(0xFFEEF3FA);
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);

  LocalAuctionEngine? _local;
  SocketService? _socket;
  AuctionRoomSnapshot? _room;
  Timer? _uiTick;
  final TextEditingController _chatCtrl = TextEditingController();
  final AuctionVoiceService _voice = AuctionVoiceService();
  final AuctionSoundService _sound = AuctionSoundService();
  late TabController _tabCtrl;
  int _lastStampAt = 0;
  String? _lastSpokenPlayerId;
  String? _lastSpokenBidId;
  String? _lastCountdownKey;
  String _poolFilter = 'UPCOMING';
  String _poolQuery = '';
  String? _floatingReaction;
  Timer? _reactionTimer;

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 5, vsync: this);
    _room = widget.initialSnapshot;

    if (widget.isSolo) {
      _local = LocalAuctionEngine(
        userTeamId: widget.userTeamId ?? 'csk',
        mode: widget.mode,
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
      _socket!.onReaction = (data) {
        if (!mounted) return;
        final txt = '${data['emoji'] ?? '🔥'} ${data['teamCode'] ?? data['sender'] ?? ''}';
        _reactionTimer?.cancel();
        setState(() => _floatingReaction = txt.trim());
        _reactionTimer = Timer(const Duration(milliseconds: 2200), () {
          if (mounted) setState(() => _floatingReaction = null);
        });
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
        _voice.cancelPendingBid();
        if (snap.status == 'SOLD_FLASH') {
          HapticFeedback.heavyImpact();
          final teamLabel = (res.teamCode != null && res.teamCode!.isNotEmpty) ? res.teamCode! : (res.teamName ?? 'sold');
          _voice.speak(
            'Sold to $teamLabel, ${AuctionVoiceService.spokenMoney(res.price, snap.rules.currencyMode)}!',
          );
          _sound.playTeamSoldSong(res.teamCode);
        } else {
          HapticFeedback.mediumImpact();
          _voice.speak('Unsold.');
          _sound.playUnsoldSound();
        }
      }
    } else if (snap.status == 'PAUSED' && _room?.status != 'PAUSED') {
      _voice.cancelPendingBid();
      _sound.stop();
      _voice.speak('Paused.');
    } else if (snap.status == 'LIVE' && _room?.status == 'PAUSED') {
      _voice.cancelPendingBid();
      _voice.speak('Resumed.');
    } else if (snap.status == 'LIVE' && snap.currentPlayer != null) {
      final p = snap.currentPlayer!;
      if (_lastSpokenPlayerId != p.id) {
        _lastSpokenPlayerId = p.id;
        _lastSpokenBidId = null;
        _lastCountdownKey = null;
        _voice.cancelPendingBid();
        _sound.stop();
        _voice.speak(
          '${p.name}, base ${AuctionVoiceService.spokenMoney(p.basePrice, snap.rules.currencyMode)}.',
        );
      } else if (snap.bidHistory.isNotEmpty && _lastSpokenBidId != snap.bidHistory.first.id) {
        _lastSpokenBidId = snap.bidHistory.first.id;
        final b = snap.bidHistory.first;
        _voice.speakBidDebounced(
          '${b.teamCode}, ${AuctionVoiceService.spokenMoney(b.amount, snap.rules.currencyMode)}.',
        );
      }
    }
    setState(() => _room = snap);
  }

  Future<void> _openVoiceSheet() async {
    await _voice.refreshVoices();
    if (!mounted) return;
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: StatefulBuilder(
          builder: (ctx, setSheet) => SafeArea(
            bottom: true,
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(18, 14, 18, 20),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Auctioneer Voice', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: _ink)),
                      Row(
                        children: [
                          TextButton.icon(
                            onPressed: () => _voice.speak('Virat Kohli, base 2 crores. Sold to CSK, 14 crores 25 lakhs!'),
                            icon: const Icon(Icons.play_circle_fill_rounded, size: 18, color: _navy),
                            label: const Text('Test', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: _navy)),
                          ),
                          Switch(
                            value: !_voice.isMuted,
                            activeColor: Colors.white,
                            activeTrackColor: _navy,
                            onChanged: (_) async {
                              await _voice.toggleMute();
                              _sound.isMuted = _voice.isMuted;
                              if (_sound.isMuted) await _sound.stop();
                              setSheet(() {});
                              if (mounted) setState(() {});
                            },
                          ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      const Text('SPEED', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: _muted, letterSpacing: 0.6)),
                      const Spacer(),
                      Text('${_voice.speechRate.toStringAsFixed(2)}x', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: _navy)),
                    ],
                  ),
                  Slider(
                    value: _voice.speechRate.clamp(0.4, 1.8).toDouble(),
                    min: 0.4,
                    max: 1.8,
                    activeColor: _navy,
                    onChanged: (v) async {
                      await _voice.setSpeed(v);
                      setSheet(() {});
                    },
                  ),
                  Row(
                    children: [
                      const Text('PITCH', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: _muted, letterSpacing: 0.6)),
                      const Spacer(),
                      Text(_voice.pitch.toStringAsFixed(2), style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: _navy)),
                    ],
                  ),
                  Slider(
                    value: _voice.pitch.clamp(0.6, 1.4).toDouble(),
                    min: 0.6,
                    max: 1.4,
                    activeColor: _navy,
                    onChanged: (v) async {
                      await _voice.setPitchValue(v);
                      setSheet(() {});
                    },
                  ),
                  const Divider(height: 14, color: _border),
                  if (_voice.availableVoices.isEmpty)
                    const Text(
                      'Using default female English voice on this device. Open in Microsoft Edge for Neerja (Indian Female).',
                      style: TextStyle(fontSize: 12, color: _muted, fontWeight: FontWeight.w600),
                    )
                  else
                    ..._voice.availableVoices.map(
                      (v) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        leading: Icon(
                          _voice.selectedVoiceName == v.name ? Icons.radio_button_checked_rounded : Icons.radio_button_off_rounded,
                          color: _navy,
                        ),
                        title: Text(v.label, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: _ink)),
                        subtitle: Text(v.locale, style: const TextStyle(fontSize: 10.5, color: _muted)),
                        onTap: () async {
                          await _voice.selectVoice(v);
                          setSheet(() {});
                        },
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  void dispose() {
    _uiTick?.cancel();
    _reactionTimer?.cancel();
    if (_local != null) {
      _local!.onUpdate = null;
      _local!.dispose();
    }
    if (_socket != null) {
      _socket!.onRoomState = null;
      _socket!.onConnectionChange = null;
      _socket!.onRoomDeleted = null;
      _socket!.onError = null;
      _socket!.onReaction = null;
      _socket!.disconnect();
    }
    _voice.dispose();
    _sound.dispose();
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
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: AlertDialog(
          backgroundColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: const Text('Delete Room?', style: TextStyle(fontWeight: FontWeight.w900, color: _ink)),
          content: Text('Permanently delete room $code? Everyone will return to Home.', style: const TextStyle(color: _muted)),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: const Color(0xFFDC2626), foregroundColor: Colors.white),
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Delete'),
            ),
          ],
        ),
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
      MaterialPageRoute(
        builder: (_) => ResultsScreen(
          snapshot: r,
          userTeamId: _myTeam?.id,
          onExecuteTrade: ({required fromTeamId, required toTeamId, required offerIds, required requestIds}) async {
            if (widget.isSolo) {
              final err = _local?.executeTrade(
                fromTeamId: fromTeamId,
                toTeamId: toTeamId,
                offerIds: offerIds,
                requestIds: requestIds,
              );
              if (err != null) throw Exception(err);
              return _local!.snapshot();
            }
            return _socket!.proposeTrade(
              code: r.code,
              fromTeamId: fromTeamId,
              toTeamId: toTeamId,
              offerPlayerIds: offerIds,
              requestPlayerIds: requestIds,
            );
          },
        ),
      ),
    );
  }

  void _passLot() {
    final r = _room;
    if (r == null) return;
    HapticFeedback.lightImpact();
    if (widget.isSolo) {
      _local?.passLot();
    } else {
      _socket?.passLot(r.code, onDone: (err) {
        if (err != null && mounted) _showMsg(err);
      });
    }
  }

  void _sendReaction(String emoji) {
    final r = _room;
    if (r == null) return;
    if (widget.isSolo) {
      _reactionTimer?.cancel();
      setState(() => _floatingReaction = '$emoji ${_myTeam?.code ?? ''}');
      _reactionTimer = Timer(const Duration(milliseconds: 2000), () {
        if (mounted) setState(() => _floatingReaction = null);
      });
    } else {
      _socket?.sendReaction(r.code, emoji);
    }
  }

  @override
  Widget build(BuildContext context) {
    final r = _room;
    if (r == null) {
      return const Scaffold(
        backgroundColor: _bgCanvas,
        body: Center(child: CircularProgressIndicator(color: _navy)),
      );
    }

    final myTeam = _myTeam;
    final secs = _secondsLeft;
    final isHost = widget.isSolo || AppConfig.isAdmin || (r.hostClientId == AppConfig.userId);
    final hiTeam = r.teams.cast<AuctionTeam?>().firstWhere((t) => t?.id == r.currentHighestTeamId, orElse: () => null);
    final iAmHighest = myTeam != null && myTeam.id == r.currentHighestTeamId;
    final timerColor = secs <= 5
        ? const Color(0xFFDC2626)
        : secs <= 8
            ? const Color(0xFFD97706)
            : _emerald;

    return Theme(
      data: Theme.of(context).copyWith(
        brightness: Brightness.light,
        colorScheme: ColorScheme.fromSeed(
          seedColor: _navy,
          brightness: Brightness.light,
          primary: _navy,
          surface: Colors.white,
        ),
        textTheme: ThemeData.light().textTheme,
      ),
      child: Scaffold(
        backgroundColor: _bgCanvas,
        appBar: PreferredSize(
          preferredSize: const Size.fromHeight(78),
          child: Container(
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [_navyDark, _navy]),
              border: const Border(bottom: BorderSide(color: _gold, width: 3)),
              boxShadow: [
                BoxShadow(
                  color: _navyDark.withOpacity(0.18),
                  blurRadius: 14,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: SafeArea(
              bottom: false,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 10),
                child: Row(
                  children: [
                    IconButton(
                      icon: const Icon(Icons.arrow_back_rounded, color: Colors.white, size: 24),
                      onPressed: () => Navigator.pop(context),
                    ),
                    Expanded(
                      child: Text(
                        r.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w900, color: Colors.white),
                      ),
                    ),
                    GestureDetector(
                      onLongPress: _openVoiceSheet,
                      child: IconButton(
                        onPressed: () async {
                          await _voice.toggleMute();
                          _sound.isMuted = _voice.isMuted;
                          if (_sound.isMuted) await _sound.stop();
                          if (mounted) setState(() {});
                        },
                        icon: Icon(
                          _voice.isMuted ? Icons.volume_off_rounded : Icons.volume_up_rounded,
                          color: _voice.isMuted ? Colors.white54 : const Color(0xFF6EE7B7),
                          size: 23,
                        ),
                        tooltip: 'Tap: Mute/Unmute • Long Press: Pick Indian Voice',
                      ),
                    ),
                    IconButton(
                      onPressed: _openResults,
                      icon: const Icon(Icons.emoji_events_rounded, color: _gold, size: 24),
                      tooltip: 'Summary & Ratings',
                    ),
                    const SizedBox(width: 6),
                  ],
                ),
              ),
            ),
          ),
        ),
        body: Column(
          children: [
            // Premium Franchise Purse & Progress Strip (NO room code!)
            Container(
              width: double.infinity,
              margin: const EdgeInsets.fromLTRB(12, 10, 12, 0),
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(
                  color: myTeam != null
                      ? AuctionFormatters.hexToColor(myTeam.color).withOpacity(0.28)
                      : _border,
                  width: 1.2,
                ),
                boxShadow: [
                  BoxShadow(
                    color: (myTeam != null ? AuctionFormatters.hexToColor(myTeam.color) : _navyDark).withOpacity(0.08),
                    blurRadius: 14,
                    offset: const Offset(0, 5),
                  ),
                ],
              ),
              child: myTeam != null
                  ? Row(
                      children: [
                        // Team Logo + Code Pill
                        TeamLogoBadge(
                          code: myTeam.code,
                          hexColor: myTeam.color,
                          textHexColor: myTeam.textColor,
                          size: 38,
                          roundedCard: true,
                        ),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                          decoration: BoxDecoration(
                            color: AuctionFormatters.hexToColor(myTeam.color),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            myTeam.code,
                            style: TextStyle(
                              color: AuctionFormatters.hexToColor(myTeam.textColor, fallback: Colors.white),
                              fontSize: 11.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.4,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        // Balanced KPI Mini Tiles
                        Expanded(
                          child: Row(
                            children: [
                              Expanded(child: _StripKpi(label: 'SQUAD', value: '${myTeam.players.length}/${r.rules.maxSquad}')),
                              const SizedBox(width: 5),
                              Expanded(child: _StripKpi(label: 'OS', value: '${myTeam.overseasCount}/${r.rules.maxOverseas}')),
                              const SizedBox(width: 5),
                              Expanded(child: _StripKpi(label: 'SOLD', value: '${r.soldCount}/${r.totalCount}')),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        // Highlighted Gold Purse Tile
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 5),
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(
                              colors: [Color(0xFFFEF3C7), Color(0xFFFDE68A)],
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                            ),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: const Color(0xFFF59E0B).withOpacity(0.55)),
                          ),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              const Text(
                                'PURSE',
                                style: TextStyle(fontSize: 7.5, fontWeight: FontWeight.w900, color: Color(0xFFB45309), letterSpacing: 0.7),
                              ),
                              Text(
                                AuctionFormatters.formatMoney(myTeam.purse, r.rules.currencyMode),
                                style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: Color(0xFF78350F)),
                              ),
                            ],
                          ),
                        ),
                      ],
                    )
                  : Row(
                      children: [
                        Expanded(child: _StripKpi(label: 'SOLD', value: '${r.soldCount}/${r.totalCount}')),
                        const SizedBox(width: 6),
                        Expanded(child: _StripKpi(label: 'ROUND', value: '${r.round}')),
                        const SizedBox(width: 6),
                        Expanded(child: _StripKpi(label: 'STATUS', value: r.status)),
                      ],
                    ),
            ),

            // Elevated White Live Stage Hero Card
            Container(
              margin: const EdgeInsets.fromLTRB(12, 10, 12, 8),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: _border, width: 1.2),
                boxShadow: [
                  BoxShadow(
                    color: _navyDark.withOpacity(0.08),
                    blurRadius: 20,
                    offset: const Offset(0, 8),
                  ),
                ],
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
                                child: Center(child: Text('Preparing next player...', style: TextStyle(fontWeight: FontWeight.w800, color: _muted))),
                              )
                            : _buildLivePlayerStage(r, secs, timerColor, hiTeam),
                  ),

                  // SOLD / UNSOLD Stamp Overlay
                  if ((r.status == 'SOLD_FLASH' || r.status == 'UNSOLD_FLASH') && r.lastResult != null)
                    Positioned.fill(
                      child: Container(
                        decoration: BoxDecoration(
                          color: _navyDark.withOpacity(0.92),
                          borderRadius: BorderRadius.circular(24),
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Transform.rotate(
                              angle: -0.08,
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
                            Text(r.lastResult!.playerName, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w900, color: Colors.white)),
                            if (r.status == 'SOLD_FLASH') ...[
                              Text(
                                '${r.lastResult!.teamName ?? ''} • ${AuctionFormatters.formatMoney(r.lastResult!.price, r.rules.currencyMode)}',
                                style: const TextStyle(fontSize: 14, color: Color(0xFFFDE68A), fontWeight: FontWeight.w800),
                              ),
                              if ((IplPreset.teamSlogans[r.lastResult!.teamCode] ?? '').isNotEmpty)
                                Padding(
                                  padding: const EdgeInsets.only(top: 4),
                                  child: Text(
                                    IplPreset.teamSlogans[r.lastResult!.teamCode]!,
                                    style: const TextStyle(fontSize: 12, color: Color(0xFF6EE7B7), fontWeight: FontWeight.w900),
                                  ),
                                ),
                            ],
                          ],
                        ),
                      ),
                    ),

                  if (_floatingReaction != null)
                    Positioned(
                      top: 10,
                      left: 10,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: _navyDark,
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(color: _gold),
                        ),
                        child: Text(
                          _floatingReaction!,
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: Colors.white),
                        ),
                      ),
                    ),
                ],
              ),
            ),

            // Host Quick Controls Strip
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
                    _MiniHostBtn(label: 'SOLD', icon: Icons.gavel_rounded, color: _emerald, onTap: () => _host('room:force_sold')),
                    _MiniHostBtn(label: 'Unsold', icon: Icons.close_rounded, color: const Color(0xFFDC2626), onTap: () => _host('room:mark_unsold')),
                    _MiniHostBtn(label: 'Undo', icon: Icons.undo_rounded, onTap: () => _host('room:undo_bid')),
                    _MiniHostBtn(label: 'Next', icon: Icons.skip_next_rounded, onTap: () => _host('room:next')),
                    if (widget.isSolo)
                      _MiniHostBtn(
                        label: 'Finish',
                        icon: Icons.fast_forward_rounded,
                        color: const Color(0xFFB45309),
                        onTap: () => _local?.finishAuctionFast(),
                      ),
                  ],
                ),
              ),

            const SizedBox(height: 6),
            Container(
              color: Colors.white,
              child: TabBar(
                controller: _tabCtrl,
                isScrollable: true,
                tabAlignment: TabAlignment.start,
                indicatorColor: _navy,
                indicatorWeight: 3,
                labelColor: _navy,
                unselectedLabelColor: _muted,
                labelStyle: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900),
                tabs: const [
                  Tab(text: 'Bids'),
                  Tab(text: 'Pool'),
                  Tab(text: 'Teams'),
                  Tab(text: 'My Squad'),
                  Tab(text: 'Chat'),
                ],
              ),
            ),
            Expanded(
              child: Container(
                color: _bgCanvas,
                child: TabBarView(
                  controller: _tabCtrl,
                  children: [
                    _buildBidsTab(r),
                    _buildPoolTab(r),
                    _buildTeamsTab(r),
                    _buildMySquadTab(r, myTeam),
                    _buildChatTab(r),
                  ],
                ),
              ),
            ),

            // Sticky Clean Bottom Action Bar (NO emoji symbols!) wrapped in SafeArea!
            if (myTeam != null && r.status != 'COMPLETED')
              Container(
                decoration: BoxDecoration(
                  color: Colors.white,
                  border: const Border(top: BorderSide(color: _border)),
                  boxShadow: [
                    BoxShadow(
                      color: _navyDark.withOpacity(0.08),
                      blurRadius: 16,
                      offset: const Offset(0, -4),
                    ),
                  ],
                ),
                child: SafeArea(
                  bottom: true,
                  top: false,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
                    child: Row(
                      children: [
                        SizedBox(
                          height: 54,
                          child: OutlinedButton(
                            onPressed: (r.status == 'LIVE' && !iAmHighest) ? _passLot : null,
                            style: OutlinedButton.styleFrom(
                              foregroundColor: _ink,
                              side: const BorderSide(color: _border, width: 1.6),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                              padding: const EdgeInsets.symmetric(horizontal: 18),
                            ),
                            child: Text(
                              widget.isSolo
                                  ? 'PASS'
                                  : 'PASS${r.passedBy.isNotEmpty ? ' (${r.passedBy.length}/${r.passRequired})' : ''}',
                              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, letterSpacing: 0.4),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: SizedBox(
                            height: 54,
                            child: FilledButton.icon(
                              onPressed: (r.status == 'LIVE' && !iAmHighest) ? _bid : null,
                              style: FilledButton.styleFrom(
                                backgroundColor: iAmHighest ? _emerald : _navy,
                                foregroundColor: iAmHighest ? Colors.white : _gold,
                                disabledBackgroundColor: iAmHighest ? _emerald.withOpacity(0.85) : const Color(0xFFE2E8F0),
                                disabledForegroundColor: iAmHighest ? Colors.white : _muted,
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                              ),
                              icon: Icon(iAmHighest ? Icons.verified_rounded : Icons.gavel_rounded, size: 20),
                              label: Text(
                                iAmHighest
                                    ? 'HIGHEST (${AuctionFormatters.formatMoney(r.currentBid, r.rules.currencyMode)})'
                                    : 'BID  ${AuctionFormatters.formatMoney(r.nextBidAmount, r.rules.currencyMode)}',
                                style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w900, letterSpacing: 0.5),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildCompletedStage(AuctionRoomSnapshot r) {
    final winner = r.evaluations.isNotEmpty ? r.evaluations.first : null;
    return Column(
      children: [
        const Icon(Icons.emoji_events_rounded, size: 46, color: _gold),
        const SizedBox(height: 6),
        const Text('AUCTION COMPLETED!', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: _ink)),
        if (winner != null)
          Text(
            'Winner: ${winner.name} (${winner.grade} • ${winner.overallScore}/100)',
            style: const TextStyle(fontSize: 13, color: Color(0xFFB45309), fontWeight: FontWeight.w800),
          ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          children: [
            FilledButton.icon(
              onPressed: _openResults,
              style: FilledButton.styleFrom(backgroundColor: _navy, foregroundColor: _gold),
              icon: const Icon(Icons.leaderboard_rounded),
              label: const Text('VIEW SUMMARY', style: TextStyle(fontWeight: FontWeight.w900)),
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
    final statsRows = _buildStatsTableRows(p, r.rules.currencyMode);

    return Column(
      children: [
        // Top Card Header: Badges + Countdown Timer
        Row(
          children: [
            Expanded(
              child: Wrap(
                spacing: 6,
                runSpacing: 4,
                children: [
                  _Badge(label: p.set, color: const Color(0xFFB45309), bg: const Color(0xFFFEF3C7)),
                  _Badge(label: AuctionFormatters.roleLabel(p.role), color: _navy, bg: const Color(0xFFEEF2FF)),
                  if (p.overseas) const _Badge(label: 'OVERSEAS', color: Color(0xFFBE123C), bg: Color(0xFFFFF1F2)),
                ],
              ),
            ),
            const SizedBox(width: 8),
            Container(
              width: 46,
              height: 46,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: timerColor.withOpacity(0.1),
                border: Border.all(color: timerColor, width: 3.5),
              ),
              child: Text(
                r.status == 'PAUSED' ? 'II' : '$secs',
                style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: timerColor),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),

        // Broadcast Split Layout: LEFT = Large Portrait Card | RIGHT = Structured Info & Stats Table
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: _PlayerPortraitAvatar(
                name: p.name,
                rating: p.rating,
                photoUrl: (p.photoUrl != null && p.photoUrl!.trim().isNotEmpty)
                    ? p.photoUrl!.trim()
                    : '${AppConfig.serverUrl}/api/player-photo?name=${Uri.encodeComponent(p.name)}',
                accentColor: roleCol,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    p.name,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 20,
                      height: 1.15,
                      fontWeight: FontWeight.w900,
                      color: _ink,
                      letterSpacing: -0.3,
                    ),
                  ),
                  const SizedBox(height: 3),
                  Row(
                    children: [
                      Icon(
                        p.overseas ? Icons.flight_takeoff_rounded : Icons.location_on_rounded,
                        size: 12,
                        color: p.overseas ? const Color(0xFFBE123C) : _emerald,
                      ),
                      const SizedBox(width: 3),
                      Expanded(
                        child: Text(
                          p.country,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 11.5, color: _muted, fontWeight: FontWeight.w800),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),

                  // Clean Bordered Key-Value Broadcast Stats Table
                  Container(
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: _border, width: 1.1),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: Column(
                      children: [
                        for (int i = 0; i < statsRows.length; i++) ...[
                          if (i > 0) const Divider(height: 1, thickness: 1, color: _border),
                          Container(
                            color: i.isEven ? const Color(0xFFF8FAFC) : Colors.white,
                            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    statsRows[i].$1,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 9.5,
                                      fontWeight: FontWeight.w800,
                                      color: _muted,
                                      letterSpacing: 0.4,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  statsRows[i].$2,
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w900,
                                    color: statsRows[i].$3 ? _navy : _ink,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),

                  if (p.traits.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 7),
                      child: Wrap(
                        spacing: 4,
                        runSpacing: 4,
                        children: p.traits
                            .take(3)
                            .map(
                              (tr) => Container(
                                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2.5),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFEEF2FF),
                                  borderRadius: BorderRadius.circular(999),
                                  border: Border.all(color: const Color(0xFFC7D2FE)),
                                ),
                                child: Text(tr, style: const TextStyle(fontSize: 9, color: _navy, fontWeight: FontWeight.w800)),
                              ),
                            )
                            .toList(),
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),

        // Full-Width Current Bid & Highest Bidder Bar (with Team Logo!)
        Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(vertical: 11, horizontal: 15),
          decoration: BoxDecoration(
            gradient: const LinearGradient(colors: [_navyDark, _navy]),
            borderRadius: BorderRadius.circular(16),
            boxShadow: [
              BoxShadow(
                color: _navyDark.withOpacity(0.16),
                blurRadius: 12,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('CURRENT BID', style: TextStyle(fontSize: 9, color: Color(0xFFCBD5E1), fontWeight: FontWeight.w900, letterSpacing: 0.8)),
                  Text(
                    AuctionFormatters.formatMoney(r.currentBid, r.rules.currencyMode),
                    style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w900, color: _gold),
                  ),
                ],
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  const Text('HIGHEST BIDDER', style: TextStyle(fontSize: 9, color: Color(0xFFCBD5E1), fontWeight: FontWeight.w900, letterSpacing: 0.8)),
                  const SizedBox(height: 2),
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (hiTeam != null) ...[
                        TeamLogoBadge(
                          code: hiTeam.code,
                          hexColor: hiTeam.color,
                          textHexColor: hiTeam.textColor,
                          size: 26,
                          roundedCard: true,
                        ),
                        const SizedBox(width: 7),
                      ],
                      Text(
                        hiTeam != null ? hiTeam.code : 'OPENING',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w900,
                          color: hiTeam != null ? const Color(0xFF34D399) : Colors.white60,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }

  List<(String, String, bool)> _buildStatsTableRows(AuctionPlayer p, String currencyMode) {
    final s = p.stats ?? const <String, dynamic>{};
    final rows = <(String, String, bool)>[
      ('BASE PRICE', AuctionFormatters.formatMoney(p.basePrice, currencyMode), true),
    ];
    if (s['m'] != null) {
      rows.add(('MATCHES', '${s['m']}', false));
    }
    if (p.role == 'BOWL') {
      if (s['w'] != null) rows.add(('WICKETS', '${s['w']}', false));
      if (s['econ'] != null) rows.add(('ECONOMY', '${s['econ']}', false));
    } else if (p.role == 'AR') {
      if (s['r'] != null) rows.add(('RUNS', '${s['r']}', false));
      if (s['w'] != null) rows.add(('WICKETS', '${s['w']}', false));
    } else {
      if (s['r'] != null) rows.add(('RUNS', '${s['r']}', false));
      if (s['sr'] != null) rows.add(('STRIKE RATE', '${s['sr']}', false));
    }
    return rows;
  }

  Widget _buildPoolTab(AuctionRoomSnapshot r) {
    final source = _poolFilter == 'SOLD'
        ? r.soldPlayers
        : _poolFilter == 'UNSOLD'
            ? r.unsoldPlayers
            : r.upcomingPlayers;
    final q = _poolQuery.trim().toLowerCase();
    final filtered = q.isEmpty
        ? source
        : source.where((p) => p.name.toLowerCase().contains(q) || p.set.toLowerCase().contains(q) || p.role.toLowerCase().contains(q)).toList();

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(12, 8, 12, 4),
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                for (final f in [
                  ('UPCOMING', 'Upcoming (${r.upcomingCount})'),
                  ('SOLD', 'Sold (${r.soldCount})'),
                  ('UNSOLD', 'Unsold (${r.unsoldCount})'),
                ])
                  Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: ChoiceChip(
                      label: Text(
                        f.$2,
                        style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: _poolFilter == f.$1 ? _gold : _ink),
                      ),
                      selected: _poolFilter == f.$1,
                      selectedColor: _navy,
                      backgroundColor: Colors.white,
                      onSelected: (_) => setState(() => _poolFilter = f.$1),
                    ),
                  ),
              ],
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
          child: TextField(
            onChanged: (v) => setState(() => _poolQuery = v),
            style: const TextStyle(color: _ink, fontSize: 13, fontWeight: FontWeight.w700),
            decoration: InputDecoration(
              hintText: 'Search player, role or set...',
              isDense: true,
              prefixIcon: const Icon(Icons.search_rounded, size: 18, color: _navy),
              filled: true,
              fillColor: Colors.white,
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _border)),
              enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _border)),
            ),
          ),
        ),
        Expanded(
          child: filtered.isEmpty
              ? const Center(child: Text('No players in this list.', style: TextStyle(color: _muted, fontWeight: FontWeight.w700)))
              : ListView.builder(
                  padding: const EdgeInsets.all(10),
                  itemCount: filtered.length,
                  itemBuilder: (_, idx) {
                    final p = filtered[idx];
                    return Container(
                      margin: const EdgeInsets.only(bottom: 7),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: _border),
                      ),
                      child: ListTile(
                        dense: true,
                        leading: CircleAvatar(
                          radius: 16,
                          backgroundColor: const Color(0xFFEEF2FF),
                          child: Text(p.role, style: const TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, color: _navy)),
                        ),
                        title: Text(p.name, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: _ink)),
                        subtitle: Text('${p.set} • ★ ${p.rating}${p.statsSummary.isNotEmpty ? ' • ${p.statsSummary}' : ''}', style: const TextStyle(fontSize: 10, color: _muted)),
                        trailing: Text(
                          _poolFilter == 'SOLD'
                              ? '${p.soldToTeamCode ?? ''}\n${AuctionFormatters.formatMoney(p.soldPrice ?? 0, r.rules.currencyMode)}'
                              : AuctionFormatters.formatMoney(p.basePrice, r.rules.currencyMode),
                          textAlign: TextAlign.right,
                          style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: _navy),
                        ),
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }

  Widget _buildBidsTab(AuctionRoomSnapshot r) {
    if (r.bidHistory.isEmpty) {
      return const Center(child: Text('No bids yet for this player.', style: TextStyle(color: _muted, fontWeight: FontWeight.w700)));
    }
    return ListView.builder(
      padding: const EdgeInsets.all(10),
      itemCount: r.bidHistory.length,
      itemBuilder: (_, idx) {
        final b = r.bidHistory[idx];
        return Container(
          margin: const EdgeInsets.only(bottom: 7),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: _border),
          ),
          child: ListTile(
            dense: true,
            leading: TeamLogoBadge(code: b.teamCode, hexColor: b.teamColor, size: 36),
            title: Text(b.bidderName, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: _ink)),
            trailing: Text(
              AuctionFormatters.formatMoney(b.amount, r.rules.currencyMode),
              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: _emerald),
            ),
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
        return Container(
          margin: const EdgeInsets.only(bottom: 7),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: _border),
          ),
          child: ListTile(
            dense: true,
            leading: TeamLogoBadge(code: t.code, hexColor: t.color, textHexColor: t.textColor, size: 40),
            title: Text(t.name, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: _ink)),
            subtitle: Text('${t.players.length} players • OS ${t.overseasCount} • ${t.ownerName ?? 'Open'}', style: const TextStyle(fontSize: 10, color: _muted)),
            trailing: Text(
              AuctionFormatters.formatMoney(t.purse, r.rules.currencyMode),
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: _emerald),
            ),
          ),
        );
      },
    );
  }

  Widget _buildMySquadTab(AuctionRoomSnapshot r, AuctionTeam? myTeam) {
    if (myTeam == null || myTeam.players.isEmpty) {
      return const Center(child: Text('No players bought yet. Place your bids!', style: TextStyle(color: _muted, fontWeight: FontWeight.w700)));
    }
    return ListView.builder(
      padding: const EdgeInsets.all(10),
      itemCount: myTeam.players.length,
      itemBuilder: (_, idx) {
        final p = myTeam.players[idx];
        return Container(
          margin: const EdgeInsets.only(bottom: 7),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: _border),
          ),
          child: ListTile(
            dense: true,
            leading: CircleAvatar(
              radius: 15,
              backgroundColor: const Color(0xFFEEF2FF),
              child: Text(p.role, style: const TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, color: _navy)),
            ),
            title: Text('${p.name}${p.isRetained ? ' (R)' : ''}', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: _ink)),
            subtitle: Text('${p.country} • ★ ${p.rating}', style: const TextStyle(fontSize: 10, color: _muted)),
            trailing: Text(
              AuctionFormatters.formatMoney(p.soldPrice ?? 0, r.rules.currencyMode),
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: _navy),
            ),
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
              return Container(
                margin: const EdgeInsets.only(bottom: 5),
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                decoration: BoxDecoration(
                  color: m.isSystem ? const Color(0xFFFEF3C7) : Colors.white,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: m.isSystem ? const Color(0xFFFCD34D) : _border),
                ),
                child: Text(
                  '${m.sender}: ${m.text}',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: m.isSystem ? FontWeight.w800 : FontWeight.w600,
                    color: m.isSystem ? const Color(0xFF92400E) : _ink,
                  ),
                ),
              );
            },
          ),
        ),
        Container(
          color: Colors.white,
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          child: Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _chatCtrl,
                  style: const TextStyle(color: _ink, fontSize: 13),
                  decoration: InputDecoration(
                    hintText: 'Say something...',
                    isDense: true,
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _border)),
                    enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _border)),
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
                icon: const Icon(Icons.send_rounded, color: _navy),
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
  final int rating;
  final String photoUrl;
  final Color accentColor;

  const _PlayerPortraitAvatar({
    required this.name,
    required this.rating,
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
    return Stack(
      clipBehavior: Clip.none,
      alignment: Alignment.center,
      children: [
        Container(
          width: 126,
          height: 160,
          padding: const EdgeInsets.all(3.5),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(26),
            gradient: LinearGradient(
              colors: [const Color(0xFFF5B700), const Color(0xFF0E2666), accentColor],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF0A1638).withOpacity(0.22),
                blurRadius: 22,
                offset: const Offset(0, 10),
              ),
            ],
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(22),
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
        ),
        Positioned(
          bottom: -10,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 3),
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [Color(0xFFF5B700), Color(0xFFD97706)]),
              borderRadius: BorderRadius.circular(999),
              border: Border.all(color: Colors.white, width: 2),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.2),
                  blurRadius: 8,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            child: Text(
              '★ $rating',
              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFF0F172A)),
            ),
          ),
        ),
      ],
    );
  }

  Widget _fallback() => Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [Color(0xFF1E3A8A), Color(0xFF0A1638)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
        ),
        alignment: Alignment.center,
        child: Text(
          _initials(name),
          style: const TextStyle(fontSize: 42, fontWeight: FontWeight.w900, color: Color(0xFFFDE68A)),
        ),
      );
}

class _StripKpi extends StatelessWidget {
  final String label;
  final String value;
  const _StripKpi({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 5),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 7.5,
              fontWeight: FontWeight.w900,
              color: Color(0xFF64748B),
              letterSpacing: 0.6,
            ),
          ),
          const SizedBox(height: 1),
          Text(
            value,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 11.5,
              fontWeight: FontWeight.w900,
              color: Color(0xFF0F172A),
            ),
          ),
        ],
      ),
    );
  }
}

class _Badge extends StatelessWidget {
  final String label;
  final Color color;
  final Color bg;
  const _Badge({required this.label, required this.color, required this.bg});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: color.withOpacity(0.35)),
      ),
      child: Text(label, style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: color)),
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
    this.color = const Color(0xFF0E2666),
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 6),
      child: ActionChip(
        avatar: Icon(icon, size: 15, color: color),
        label: Text(label, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: color)),
        backgroundColor: Colors.white,
        side: BorderSide(color: color.withOpacity(0.35)),
        onPressed: onTap,
      ),
    );
  }
}
