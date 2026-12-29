import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../config/app_config.dart';
import '../models/auction_models.dart';
import '../services/socket_service.dart';
import '../utils/formatters.dart';
import '../widgets/team_logo_badge.dart';
import 'auction_room_screen.dart';

class LobbyScreen extends StatefulWidget {
  final String roomCode;
  const LobbyScreen({super.key, required this.roomCode});

  @override
  State<LobbyScreen> createState() => _LobbyScreenState();
}

class _LobbyScreenState extends State<LobbyScreen> {
  static const _bgCanvas = Color(0xFFEEF3FA);
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);

  final SocketService _socket = SocketService();
  AuctionRoomSnapshot? _room;
  bool _connected = false;
  bool _navigatedToArena = false;
  int _tabIndex = 0; // 0 = Franchises, 1 = Joined Players

  @override
  void initState() {
    super.initState();
    _socket.onConnectionChange = (ok) {
      if (mounted) setState(() => _connected = ok);
    };
    _socket.onRoomState = (snap) {
      if (!mounted) return;
      setState(() => _room = snap);
      if (!_navigatedToArena && snap.status != 'LOBBY') {
        _navigatedToArena = true;
        // Release lobby socket BEFORE opening AuctionRoomScreen to avoid any transition race
        _socket.onConnectionChange = null;
        _socket.onRoomState = null;
        _socket.onRoomDeleted = null;
        _socket.onError = null;
        _socket.disconnect();
        Navigator.pushReplacement(
          context,
          MaterialPageRoute(
            builder: (_) => AuctionRoomScreen.online(
              roomCode: snap.code,
              initialSnapshot: snap,
            ),
          ),
        );
      }
    };
    _socket.onRoomDeleted = (delCode) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Room $delCode was deleted')),
      );
      Navigator.pop(context);
    };
    _socket.onError = (msg) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(msg), backgroundColor: const Color(0xFFDC2626)),
      );
    };
    _socket.connectAndJoin(widget.roomCode);
  }

  Future<void> _confirmDelete() async {
    final code = _room?.code ?? widget.roomCode;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: AlertDialog(
          backgroundColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: const Text('Delete Room?', style: TextStyle(fontWeight: FontWeight.w900, color: _ink)),
          content: Text('Permanently delete room $code?', style: const TextStyle(color: _muted)),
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
      await _socket.deleteRoom(code);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed: $e'), backgroundColor: const Color(0xFFDC2626)),
      );
    }
  }

  @override
  void dispose() {
    _socket.onConnectionChange = null;
    _socket.onRoomState = null;
    _socket.onRoomDeleted = null;
    _socket.onError = null;
    _socket.disconnect();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final r = _room;
    final myTeam = r?.teams.cast<AuctionTeam?>().firstWhere((t) => t?.ownerClientId == AppConfig.clientId, orElse: () => null);
    final isHost = AppConfig.isAdmin || (r != null && r.hostClientId == AppConfig.userId);
    final joinedTeams = (r?.teams ?? const <AuctionTeam>[]).where((t) => t.ownerClientId != null && t.ownerClientId!.isNotEmpty).toList();

    return Theme(
      data: Theme.of(context).copyWith(
        brightness: Brightness.light,
        colorScheme: ColorScheme.fromSeed(
          seedColor: _navy,
          brightness: Brightness.light,
          primary: _navy,
          surface: Colors.white,
        ),
      ),
      child: Scaffold(
        backgroundColor: _bgCanvas,
        appBar: PreferredSize(
          preferredSize: const Size.fromHeight(78),
          child: Container(
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [_navyDark, _navy],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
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
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
                child: Row(
                  children: [
                    IconButton(
                      icon: const Icon(Icons.arrow_back_rounded, color: Colors.white, size: 24),
                      onPressed: () => Navigator.pop(context),
                    ),
                    Expanded(
                      child: Text(
                        r?.name ?? 'Room ${widget.roomCode}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w900),
                      ),
                    ),
                    if (isHost)
                      IconButton(
                        onPressed: _confirmDelete,
                        icon: const Icon(Icons.delete_outline_rounded, color: Color(0xFFFCA5A5), size: 23),
                        tooltip: 'Delete Room',
                      ),
                    Container(
                      margin: const EdgeInsets.only(right: 10),
                      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.12),
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Row(
                        children: [
                          Icon(Icons.circle, size: 8, color: _connected ? const Color(0xFF34D399) : const Color(0xFFF87171)),
                          const SizedBox(width: 5),
                          Text(_connected ? 'LIVE' : 'SYNC', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: Colors.white)),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        body: r == null
            ? const Center(child: CircularProgressIndicator(color: _navy))
            : Column(
                children: [
                  Container(
                    width: double.infinity,
                    margin: const EdgeInsets.fromLTRB(16, 14, 16, 10),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(colors: [_navyDark, Color(0xFF153482)]),
                      borderRadius: BorderRadius.circular(22),
                      boxShadow: [
                        BoxShadow(
                          color: _navyDark.withOpacity(0.18),
                          blurRadius: 16,
                          offset: const Offset(0, 6),
                        ),
                      ],
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                const Text('ROOM CODE', style: TextStyle(fontSize: 10, color: Color(0xFFCBD5E1), fontWeight: FontWeight.w800, letterSpacing: 1)),
                                const SizedBox(width: 8),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: joinedTeams.length >= 2 ? const Color(0xFF10B981).withOpacity(0.22) : _gold.withOpacity(0.22),
                                    borderRadius: BorderRadius.circular(999),
                                    border: Border.all(
                                      color: joinedTeams.length >= 2 ? const Color(0xFF34D399) : _gold,
                                    ),
                                  ),
                                  child: Text(
                                    '${joinedTeams.length}/${r.teams.length} JOINED',
                                    style: TextStyle(
                                      fontSize: 9.5,
                                      fontWeight: FontWeight.w900,
                                      color: joinedTeams.length >= 2 ? const Color(0xFF6EE7B7) : const Color(0xFFFDE68A),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            Text(r.code, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w900, color: _gold, letterSpacing: 2.5)),
                            Text(
                              '${r.totalCount} Players • ${r.mode} • ${r.entryFee == 0 ? 'FREE JOIN' : 'Entry: ${r.entryFee} Coins'}',
                              style: TextStyle(
                                fontSize: 11,
                                color: r.entryFee == 0 ? const Color(0xFF6EE7B7) : Colors.white70,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            if (r.prizePool != null && r.prizePool!.grossPool > 0)
                              Padding(
                                padding: const EdgeInsets.only(top: 5),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'Prize Pool: ${r.prizePool!.netPrize} Coins (${r.prizePool!.commissionPct}% Fee)',
                                      style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: Color(0xFF6EE7B7)),
                                    ),
                                    if (r.prizePool!.payoutPlan.isNotEmpty)
                                      Text(
                                        r.prizePool!.payoutPlan
                                            .map((s) => '#${s.rank}: ${s.coins}')
                                            .join('  •  '),
                                        style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: Color(0xFFFDE68A)),
                                      ),
                                  ],
                                ),
                              ),
                          ],
                        ),
                        FilledButton.icon(
                          onPressed: () {
                            Clipboard.setData(ClipboardData(text: r.code));
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Room code copied! Share with friends.')),
                            );
                          },
                          style: FilledButton.styleFrom(
                            backgroundColor: _gold,
                            foregroundColor: Colors.black,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                          icon: const Icon(Icons.copy_rounded, size: 16),
                          label: const Text('COPY', style: TextStyle(fontWeight: FontWeight.w900)),
                        ),
                      ],
                    ),
                  ),

                  // Live Joined Players Quick Strip (Visible on BOTH tabs!)
                  if (joinedTeams.isNotEmpty)
                    SizedBox(
                      height: 40,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        itemCount: joinedTeams.length,
                        separatorBuilder: (_, __) => const SizedBox(width: 8),
                        itemBuilder: (_, idx) {
                          final jt = joinedTeams[idx];
                          final isMe = jt.ownerClientId == AppConfig.clientId;
                          return GestureDetector(
                            onTap: () => setState(() => _tabIndex = 1),
                            child: Container(
                              padding: const EdgeInsets.fromLTRB(5, 4, 10, 4),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(999),
                                border: Border.all(
                                  color: isMe ? AuctionFormatters.hexToColor(jt.color) : _border,
                                  width: isMe ? 1.6 : 1,
                                ),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  TeamLogoBadge(
                                    code: jt.code,
                                    hexColor: jt.color,
                                    textHexColor: jt.textColor,
                                    size: 26,
                                  ),
                                  const SizedBox(width: 6),
                                  Text(
                                    '${jt.code} • ${jt.ownerName ?? 'Player'}${isMe ? ' (You)' : ''}',
                                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: _ink),
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                  const SizedBox(height: 10),

                  // 2-Tab Segmented Switcher: Franchises | Joined (N)
                  Container(
                    margin: const EdgeInsets.symmetric(horizontal: 16),
                    padding: const EdgeInsets.all(4),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: _border),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: GestureDetector(
                            onTap: () => setState(() => _tabIndex = 0),
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 160),
                              padding: const EdgeInsets.symmetric(vertical: 9),
                              decoration: BoxDecoration(
                                color: _tabIndex == 0 ? _navy : Colors.transparent,
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Icon(Icons.shield_rounded, size: 15, color: _tabIndex == 0 ? _gold : _muted),
                                  const SizedBox(width: 6),
                                  Text(
                                    'Franchises (${r.teams.length})',
                                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: _tabIndex == 0 ? Colors.white : _muted),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 4),
                        Expanded(
                          child: GestureDetector(
                            onTap: () => setState(() => _tabIndex = 1),
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 160),
                              padding: const EdgeInsets.symmetric(vertical: 9),
                              decoration: BoxDecoration(
                                color: _tabIndex == 1 ? _navy : Colors.transparent,
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Icon(Icons.groups_rounded, size: 16, color: _tabIndex == 1 ? _gold : _muted),
                                  const SizedBox(width: 6),
                                  Text(
                                    'Joined (${joinedTeams.length})',
                                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: _tabIndex == 1 ? Colors.white : _muted),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 8),
                  Expanded(
                    child: _tabIndex == 1
                        ? _buildJoinedPlayersTab(r, joinedTeams)
                        : GridView.builder(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                      itemCount: r.teams.length,
                      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: 2,
                        crossAxisSpacing: 12,
                        mainAxisSpacing: 12,
                        childAspectRatio: 1.08,
                      ),
                      itemBuilder: (_, idx) {
                        final t = r.teams[idx];
                        final isMine = myTeam?.id == t.id;
                        final bg = AuctionFormatters.hexToColor(t.color);
                        final isLightText = AuctionFormatters.hexToColor(t.textColor, fallback: Colors.white) == Colors.white;
                        return InkWell(
                          borderRadius: BorderRadius.circular(22),
                          onTap: () => _socket.claimTeam(r.code, t.id),
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 180),
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                colors: [
                                  bg.withOpacity(isMine ? 0.2 : 0.12),
                                  Colors.white,
                                  bg.withOpacity(0.06),
                                ],
                                begin: Alignment.topLeft,
                                end: Alignment.bottomRight,
                              ),
                              borderRadius: BorderRadius.circular(22),
                              border: Border.all(
                                color: isMine ? bg : bg.withOpacity(0.28),
                                width: isMine ? 2.6 : 1.3,
                              ),
                              boxShadow: [
                                BoxShadow(
                                  color: isMine ? bg.withOpacity(0.26) : _ink.withOpacity(0.05),
                                  blurRadius: isMine ? 16 : 10,
                                  offset: const Offset(0, 5),
                                ),
                              ],
                            ),
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(20),
                              child: Stack(
                                children: [
                                  // Top Franchise Color Accent Bar
                                  Positioned(
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    child: Container(height: 5, color: bg),
                                  ),
                                  // Subtle Watermark Code
                                  Positioned(
                                    right: -6,
                                    bottom: -10,
                                    child: Text(
                                      t.code,
                                      style: TextStyle(
                                        fontSize: 44,
                                        fontWeight: FontWeight.w900,
                                        color: bg.withOpacity(0.07),
                                        letterSpacing: 1,
                                      ),
                                    ),
                                  ),
                                  // Main Full-Width Logo Box & Team Info
                                  Padding(
                                    padding: const EdgeInsets.fromLTRB(12, 14, 12, 10),
                                    child: Column(
                                      mainAxisAlignment: MainAxisAlignment.center,
                                      children: [
                                        Expanded(
                                          child: TeamLogoBadge(
                                            code: t.code,
                                            hexColor: t.color,
                                            textHexColor: t.textColor,
                                            width: double.infinity,
                                            height: double.infinity,
                                            padding: const EdgeInsets.all(6),
                                            roundedCard: true,
                                          ),
                                        ),
                                        const SizedBox(height: 7),
                                        Text(t.code, style: const TextStyle(color: _ink, fontSize: 15.5, fontWeight: FontWeight.w900, letterSpacing: 0.4)),
                                        Text(
                                          t.name,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          textAlign: TextAlign.center,
                                          style: const TextStyle(color: _muted, fontSize: 9.5, fontWeight: FontWeight.w700),
                                        ),
                                        const SizedBox(height: 5),
                                        Container(
                                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                                          decoration: BoxDecoration(
                                            color: isMine
                                                ? bg
                                                : t.ownerName != null
                                                    ? const Color(0xFF0F172A)
                                                    : bg.withOpacity(0.14),
                                            borderRadius: BorderRadius.circular(999),
                                          ),
                                          child: Text(
                                            isMine ? '✓ YOUR TEAM' : (t.isBot && t.ownerName != null ? 'AI • ${t.ownerName}' : (t.ownerName ?? 'OPEN')),
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: TextStyle(
                                              color: isMine
                                                  ? AuctionFormatters.hexToColor(t.textColor, fallback: Colors.white)
                                                  : t.isBot && t.ownerName != null
                                                      ? _gold
                                                      : t.ownerName != null
                                                          ? Colors.white
                                                          : _ink,
                                              fontSize: 9.5,
                                              fontWeight: FontWeight.w900,
                                              letterSpacing: 0.3,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  // Check badge on top of logo corner when claimed by user
                                  if (isMine)
                                    Positioned(
                                      top: 10,
                                      right: 10,
                                      child: Container(
                                        padding: const EdgeInsets.all(4),
                                        decoration: BoxDecoration(
                                          color: bg,
                                          shape: BoxShape.circle,
                                          border: Border.all(color: Colors.white, width: 1.5),
                                        ),
                                        child: Icon(
                                          Icons.check_rounded,
                                          size: 13,
                                          color: isLightText ? Colors.white : const Color(0xFF0F172A),
                                        ),
                                      ),
                                    ),
                                ],
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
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
                        padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
                        child: isHost
                            ? Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    joinedTeams.length >= 2
                                        ? '${joinedTeams.length}/${r.teams.length} teams joined • Ready to start!'
                                        : 'Share code ${r.code} with friends (${joinedTeams.length}/${r.teams.length} joined)',
                                    style: TextStyle(
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w800,
                                      color: joinedTeams.length >= 2 ? _emerald : const Color(0xFFB45309),
                                    ),
                                  ),
                                  const SizedBox(height: 8),
                                  // Host/Admin Transparent AI Bot Control (Kiran • 9876543210)
                                  Builder(builder: (_) {
                                    final hasAiBot = r.teams.any((t) => t.isBot && t.ownerClientId != null);
                                    return Padding(
                                      padding: const EdgeInsets.only(bottom: 8),
                                      child: SizedBox(
                                        width: double.infinity,
                                        height: 40,
                                        child: OutlinedButton.icon(
                                          onPressed: () {
                                            if (hasAiBot) {
                                              _socket.removeAiBot(r.code, onDone: (err) {
                                                if (err != null && mounted) {
                                                  ScaffoldMessenger.of(context).showSnackBar(
                                                    SnackBar(content: Text(err), backgroundColor: const Color(0xFFDC2626)),
                                                  );
                                                }
                                              });
                                            } else {
                                              _socket.addAiBot(r.code, onDone: (err) {
                                                if (err != null && mounted) {
                                                  ScaffoldMessenger.of(context).showSnackBar(
                                                    SnackBar(content: Text(err), backgroundColor: const Color(0xFFDC2626)),
                                                  );
                                                }
                                              });
                                            }
                                          },
                                          style: OutlinedButton.styleFrom(
                                            foregroundColor: hasAiBot ? const Color(0xFFDC2626) : _navy,
                                            backgroundColor: hasAiBot ? const Color(0xFFFEF2F2) : const Color(0xFFEEF2FF),
                                            side: BorderSide(
                                              color: hasAiBot ? const Color(0xFFFCA5A5) : _navy.withOpacity(0.28),
                                              width: 1.2,
                                            ),
                                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                                          ),
                                          icon: Icon(hasAiBot ? Icons.person_remove_rounded : Icons.smart_toy_rounded, size: 17),
                                          label: Text(
                                            hasAiBot ? 'REMOVE KIRAN (AI BOT)' : 'ADD KIRAN (AI BOT)',
                                            style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900, letterSpacing: 0.4),
                                          ),
                                        ),
                                      ),
                                    );
                                  }),
                                  SizedBox(
                                    width: double.infinity,
                                    height: 52,
                                    child: FilledButton.icon(
                                      onPressed: () => _socket.startAuction(r.code),
                                      style: FilledButton.styleFrom(
                                        backgroundColor: _emerald,
                                        foregroundColor: Colors.white,
                                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                                      ),
                                      icon: const Icon(Icons.play_arrow_rounded, size: 22),
                                      label: const Text('START AUCTION', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w900, letterSpacing: 0.6)),
                                    ),
                                  ),
                                ],
                              )
                            : Container(
                                width: double.infinity,
                                padding: const EdgeInsets.all(14),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFF1F5F9),
                                  borderRadius: BorderRadius.circular(14),
                                ),
                                child: Text(
                                  'Waiting for Host to start... (${joinedTeams.length}/${r.teams.length} joined)',
                                  textAlign: TextAlign.center,
                                  style: const TextStyle(fontWeight: FontWeight.w800, color: _muted),
                                ),
                              ),
                      ),
                    ),
                  ),
                ],
              ),
      ),
    );
  }

  Widget _buildJoinedPlayersTab(AuctionRoomSnapshot r, List<AuctionTeam> joinedTeams) {
    if (joinedTeams.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 60,
                height: 60,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: _border),
                ),
                child: const Icon(Icons.groups_rounded, size: 30, color: _navy),
              ),
              const SizedBox(height: 12),
              const Text('No players joined yet', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: _ink)),
              const SizedBox(height: 4),
              Text(
                'Share room code ${r.code} and tap a franchise card to claim your team.',
                textAlign: TextAlign.center,
                style: const TextStyle(fontSize: 12, color: _muted, fontWeight: FontWeight.w600),
              ),
            ],
          ),
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
      itemCount: joinedTeams.length,
      itemBuilder: (_, idx) {
        final t = joinedTeams[idx];
        final isMe = t.ownerClientId == AppConfig.clientId;
        final isTeamHost = r.hostClientId != null && t.ownerClientId == r.hostClientId;
        final accent = AuctionFormatters.hexToColor(t.color, fallback: _navy);

        return Container(
          margin: const EdgeInsets.only(bottom: 9),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: isMe ? accent.withOpacity(0.55) : _border, width: isMe ? 1.6 : 1),
            boxShadow: [
              BoxShadow(color: _navyDark.withOpacity(0.04), blurRadius: 10, offset: const Offset(0, 3)),
            ],
          ),
          clipBehavior: Clip.antiAlias,
          child: IntrinsicHeight(
            child: Row(
              children: [
                Container(width: 5, color: accent),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
                    child: Row(
                      children: [
                        TeamLogoBadge(
                          code: t.code,
                          hexColor: t.color,
                          textHexColor: t.textColor,
                          size: 44,
                          roundedCard: true,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Row(
                                children: [
                                  Flexible(
                                    child: Text(
                                      t.ownerName ?? 'Player',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: _ink),
                                    ),
                                  ),
                                  if (t.isBot) ...[
                                    const SizedBox(width: 6),
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFF0A1638),
                                        borderRadius: BorderRadius.circular(6),
                                      ),
                                      child: const Text('AI BOT', style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, color: _gold)),
                                    ),
                                  ],
                                  if (isTeamHost) ...[
                                    const SizedBox(width: 6),
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFFFEF3C7),
                                        borderRadius: BorderRadius.circular(6),
                                        border: Border.all(color: const Color(0xFFFCD34D)),
                                      ),
                                      child: const Text('HOST', style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, color: Color(0xFF92400E))),
                                    ),
                                  ],
                                  if (isMe) ...[
                                    const SizedBox(width: 5),
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                      decoration: BoxDecoration(color: _navy, borderRadius: BorderRadius.circular(6)),
                                      child: const Text('YOU', style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, color: _gold)),
                                    ),
                                  ],
                                ],
                              ),
                              const SizedBox(height: 3),
                              Text(
                                '${t.name} (${t.code})',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontSize: 11.5, color: _muted, fontWeight: FontWeight.w700),
                              ),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                          decoration: BoxDecoration(
                            color: const Color(0xFFECFDF5),
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(color: _emerald.withOpacity(0.35)),
                          ),
                          child: const Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.circle, size: 7, color: _emerald),
                              SizedBox(width: 5),
                              Text('Ready', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: _emerald)),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
