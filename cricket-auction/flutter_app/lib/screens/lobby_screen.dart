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
                    margin: const EdgeInsets.fromLTRB(16, 16, 16, 12),
                    padding: const EdgeInsets.all(18),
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
                            const Text('ROOM CODE', style: TextStyle(fontSize: 10, color: Color(0xFFCBD5E1), fontWeight: FontWeight.w800, letterSpacing: 1)),
                            Text(r.code, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w900, color: _gold, letterSpacing: 2.5)),
                            Text('${r.totalCount} Players • ${r.teams.length} Teams • ${r.mode}', style: const TextStyle(fontSize: 11, color: Colors.white70, fontWeight: FontWeight.w600)),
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
                  const Padding(
                    padding: EdgeInsets.symmetric(horizontal: 18),
                    child: Align(
                      alignment: Alignment.centerLeft,
                      child: Text('Claim Your Franchise', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: _ink)),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Expanded(
                    child: GridView.builder(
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
                                            isMine ? '✓ YOUR TEAM' : (t.ownerName ?? 'OPEN'),
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: TextStyle(
                                              color: isMine
                                                  ? AuctionFormatters.hexToColor(t.textColor, fallback: Colors.white)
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
                            ? SizedBox(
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
                              )
                            : Container(
                                width: double.infinity,
                                padding: const EdgeInsets.all(14),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFF1F5F9),
                                  borderRadius: BorderRadius.circular(14),
                                ),
                                child: const Text(
                                  'Waiting for Host to start the auction...',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(fontWeight: FontWeight.w800, color: _muted),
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
}
