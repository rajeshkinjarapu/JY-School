import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../config/app_config.dart';
import '../models/auction_models.dart';
import '../services/socket_service.dart';
import '../utils/formatters.dart';
import 'auction_room_screen.dart';

class LobbyScreen extends StatefulWidget {
  final String roomCode;
  const LobbyScreen({super.key, required this.roomCode});

  @override
  State<LobbyScreen> createState() => _LobbyScreenState();
}

class _LobbyScreenState extends State<LobbyScreen> {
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
        SnackBar(content: Text(msg), backgroundColor: Colors.redAccent),
      );
    };
    _socket.connectAndJoin(widget.roomCode);
  }

  Future<void> _confirmDelete() async {
    final code = _room?.code ?? widget.roomCode;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: const Color(0xFF0F1A36),
        title: const Text('Delete Room?', style: TextStyle(fontWeight: FontWeight.w900)),
        content: Text('Permanently delete room $code?'),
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
      await _socket.deleteRoom(code);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed: $e'), backgroundColor: Colors.redAccent),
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
    final isHost = AppConfig.isAdmin;

    return Scaffold(
      appBar: AppBar(
        title: Text(r?.name ?? 'Room ${widget.roomCode}', style: const TextStyle(fontWeight: FontWeight.w900)),
        actions: [
          if (isHost)
            IconButton(
              onPressed: _confirmDelete,
              icon: const Icon(Icons.delete_outline_rounded, color: Colors.redAccent),
              tooltip: 'Delete Room',
            ),
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: Chip(
              avatar: Icon(
                Icons.circle,
                size: 10,
                color: _connected ? const Color(0xFF10B981) : Colors.redAccent,
              ),
              label: Text(_connected ? 'LIVE' : 'SYNC', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900)),
            ),
          ),
        ],
      ),
      body: r == null
          ? const Center(child: CircularProgressIndicator())
          : Column(
              children: [
                Container(
                  width: double.infinity,
                  margin: const EdgeInsets.all(16),
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(colors: [Color(0xFF162A5F), Color(0xFF0A1430)]),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: const Color(0xFFF5B700)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('ROOM CODE', style: TextStyle(fontSize: 10, color: Colors.white60, fontWeight: FontWeight.w800)),
                          Text(r.code, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w900, color: Color(0xFFF5B700), letterSpacing: 2)),
                          Text('${r.totalCount} Players • ${r.teams.length} Teams', style: const TextStyle(fontSize: 11, color: Colors.white70)),
                        ],
                      ),
                      FilledButton.tonalIcon(
                        onPressed: () {
                          Clipboard.setData(ClipboardData(text: r.code));
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Room code copied! Share with friends.')),
                          );
                        },
                        icon: const Icon(Icons.copy_rounded, size: 16),
                        label: const Text('COPY'),
                      ),
                    ],
                  ),
                ),
                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 16),
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: Text('Tap to Claim Your Franchise', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: Color(0xFFFDE68A))),
                  ),
                ),
                const SizedBox(height: 8),
                Expanded(
                  child: GridView.builder(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    itemCount: r.teams.length,
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      crossAxisSpacing: 10,
                      mainAxisSpacing: 10,
                      childAspectRatio: 1.75,
                    ),
                    itemBuilder: (_, idx) {
                      final t = r.teams[idx];
                      final isMine = myTeam?.id == t.id;
                      final bg = AuctionFormatters.hexToColor(t.color);
                      final fg = AuctionFormatters.hexToColor(t.textColor, fallback: Colors.white);
                      return InkWell(
                        borderRadius: BorderRadius.circular(16),
                        onTap: () => _socket.claimTeam(r.code, t.id),
                        child: Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: bg,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(
                              color: isMine ? Colors.white : Colors.white24,
                              width: isMine ? 3 : 1,
                            ),
                          ),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(t.code, style: TextStyle(color: fg, fontSize: 18, fontWeight: FontWeight.w900)),
                              Text(
                                t.name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(color: fg.withOpacity(0.9), fontSize: 10, fontWeight: FontWeight.w700),
                              ),
                              const SizedBox(height: 4),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                decoration: BoxDecoration(
                                  color: Colors.black38,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Text(
                                  isMine
                                      ? 'YOUR TEAM'
                                      : t.isBot
                                          ? 'AI BOT'
                                          : (t.ownerName ?? 'OPEN'),
                                  style: const TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.w900),
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
                SafeArea(
                  bottom: true,
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: isHost
                        ? SizedBox(
                            width: double.infinity,
                            height: 52,
                            child: FilledButton.icon(
                              onPressed: () => _socket.startAuction(r.code),
                              style: FilledButton.styleFrom(
                                backgroundColor: const Color(0xFF10B981),
                                foregroundColor: Colors.black,
                              ),
                              icon: const Icon(Icons.play_arrow_rounded),
                              label: const Text('START MEGA AUCTION', style: TextStyle(fontWeight: FontWeight.w900)),
                            ),
                          )
                        : Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: const Color(0xFF0F1A36),
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: const Text(
                              'Waiting for Admin to start the auction...',
                              textAlign: TextAlign.center,
                              style: TextStyle(fontWeight: FontWeight.w700, color: Colors.white70),
                            ),
                          ),
                  ),
                ),
              ],
            ),
    );
  }
}
