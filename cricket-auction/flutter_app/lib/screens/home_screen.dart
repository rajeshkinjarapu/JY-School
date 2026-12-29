import 'package:flutter/material.dart';
import '../config/app_config.dart';
import '../data/ipl_preset.dart';
import '../models/auction_models.dart';
import '../services/socket_service.dart';
import '../utils/formatters.dart';
import 'admin_users_screen.dart';
import 'auction_room_screen.dart';
import 'create_room_screen.dart';
import 'lobby_screen.dart';
import 'login_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final SocketService _socketService = SocketService();
  final TextEditingController _joinCodeCtrl = TextEditingController();
  List<PublicRoomSummary> _publicRooms = [];
  bool _loadingRooms = false;
  bool? _serverOnline;

  @override
  void initState() {
    super.initState();
    _checkSessionAndRefresh();
  }

  Future<void> _checkSessionAndRefresh() async {
    final valid = await _socketService.verifySession();
    if (!valid && mounted) {
      await AppConfig.clearSession();
      if (!mounted) return;
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(builder: (_) => const LoginScreen()),
        (_) => false,
      );
      return;
    }
    _refreshStatus();
  }

  Future<void> _confirmLogout() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: const Color(0xFF0F1A36),
        title: const Text('Logout?', style: TextStyle(fontWeight: FontWeight.w900)),
        content: Text('Sign out from ${AppConfig.userName} (${AppConfig.userRole})?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Colors.redAccent, foregroundColor: Colors.white),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Logout'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    await AppConfig.clearSession();
    if (!mounted) return;
    Navigator.pushAndRemoveUntil(
      context,
      MaterialPageRoute(builder: (_) => const LoginScreen()),
      (_) => false,
    );
  }

  @override
  void dispose() {
    _joinCodeCtrl.dispose();
    super.dispose();
  }

  Future<void> _refreshStatus() async {
    setState(() => _loadingRooms = true);
    final ok = await _socketService.checkHealth();
    List<PublicRoomSummary> list = [];
    if (ok) {
      try {
        list = await _socketService.fetchPublicRooms();
      } catch (_) {}
    }
    if (!mounted) return;
    setState(() {
      _serverOnline = ok;
      _publicRooms = list;
      _loadingRooms = false;
    });
  }

  void _openSoloTeamPicker() {
    final teams = IplPreset.buildTeams();
    String selectedMode = 'MEGA';
    final soloModes = IplPreset.modes.where((m) => m.id != 'CUSTOM').toList();
    showModalBottomSheet(
      context: context,
      backgroundColor: const Color(0xFF0F1A36),
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) => SafeArea(
          bottom: true,
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Solo vs 9 AI Bots (Offline)',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: Color(0xFFF5B700)),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: soloModes.map((m) {
                    final active = selectedMode == m.id;
                    return ChoiceChip(
                      label: Text(m.label, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: active ? Colors.black : Colors.white)),
                      selected: active,
                      selectedColor: const Color(0xFFF5B700),
                      backgroundColor: const Color(0xFF16244A),
                      onSelected: (_) => setSheetState(() => selectedMode = m.id),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 6),
                Text(
                  IplPreset.modeById(selectedMode).shortDesc,
                  style: const TextStyle(fontSize: 11, color: Colors.white60, fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 12),
                SizedBox(
                  height: 300,
                  child: GridView.builder(
                    itemCount: teams.length,
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      mainAxisSpacing: 10,
                      crossAxisSpacing: 10,
                      childAspectRatio: 2.2,
                    ),
                    itemBuilder: (_, idx) {
                      final t = teams[idx];
                      final bg = AuctionFormatters.hexToColor(t.color);
                      final fg = AuctionFormatters.hexToColor(t.textColor, fallback: Colors.white);
                      return InkWell(
                        borderRadius: BorderRadius.circular(14),
                        onTap: () {
                          Navigator.pop(ctx);
                          Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => AuctionRoomScreen.solo(userTeamId: t.id, mode: selectedMode),
                            ),
                          );
                        },
                        child: Container(
                          decoration: BoxDecoration(
                            color: bg,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: Colors.white24),
                          ),
                          padding: const EdgeInsets.all(10),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(t.code, style: TextStyle(color: fg, fontSize: 16, fontWeight: FontWeight.w900)),
                              Text(
                                t.name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(color: fg.withOpacity(0.9), fontSize: 10, fontWeight: FontWeight.w700),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _confirmDeleteRoom(PublicRoomSummary room) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: const Color(0xFF0F1A36),
        title: const Text('Delete Room?', style: TextStyle(fontWeight: FontWeight.w900)),
        content: Text('Delete "${room.name}" (${room.code}) permanently? All active bids will stop.'),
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
      await _socketService.deleteRoom(room.code);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Room ${room.code} deleted')),
      );
      _refreshStatus();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed: $e'), backgroundColor: Colors.redAccent),
      );
    }
  }

  void _joinByCode(String rawCode) {
    final code = rawCode.trim().toUpperCase();
    if (code.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter a room code')),
      );
      return;
    }
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => LobbyScreen(roomCode: code)),
    ).then((_) => _refreshStatus());
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(78),
        child: Container(
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [Color(0xFF0A1638), Color(0xFF0E2666)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            border: const Border(bottom: BorderSide(color: Color(0xFFF5B700), width: 3)),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF0A1638).withOpacity(0.28),
                blurRadius: 14,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: SafeArea(
            bottom: false,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
              child: Row(
                children: [
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: const Color(0x33F5B700),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: const Color(0xFFF5B700), width: 1.4),
                    ),
                    child: const Icon(Icons.gavel_rounded, color: Color(0xFFF5B700), size: 22),
                  ),
                  const SizedBox(width: 14),
                  const Expanded(
                    child: Text(
                      'Cricket Auction Live',
                      style: TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 20, letterSpacing: 0.3),
                    ),
                  ),
                  IconButton(
                    onPressed: _refreshStatus,
                    icon: const Icon(Icons.refresh_rounded, color: Colors.white, size: 24),
                    tooltip: 'Refresh',
                  ),
                  IconButton(
                    onPressed: _confirmLogout,
                    icon: const Icon(Icons.logout_rounded, color: Colors.redAccent, size: 24),
                    tooltip: 'Logout',
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
      body: SafeArea(
        bottom: true,
        child: RefreshIndicator(
          onRefresh: _refreshStatus,
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              // Stadium Hero Banner
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFF162A5F), Color(0xFF0A1430)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(color: const Color(0x88F5B700), width: 1.5),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                              decoration: BoxDecoration(
                                color: const Color(0x33F5B700),
                                borderRadius: BorderRadius.circular(999),
                                border: Border.all(color: const Color(0xFFF5B700)),
                              ),
                              child: const Text(
                                'STADIUM EDITION',
                                style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: Color(0xFFFDE68A), letterSpacing: 1.2),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                              decoration: BoxDecoration(
                                color: AppConfig.isAdmin ? const Color(0x33F5B700) : const Color(0x3310B981),
                                borderRadius: BorderRadius.circular(999),
                                border: Border.all(
                                  color: AppConfig.isAdmin ? const Color(0xFFF5B700) : const Color(0xFF10B981),
                                ),
                              ),
                              child: Text(
                                AppConfig.isAdmin ? 'ADMIN' : 'PLAYER',
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w900,
                                  color: AppConfig.isAdmin ? const Color(0xFFFDE68A) : const Color(0xFF6EE7B7),
                                  letterSpacing: 1,
                                ),
                              ),
                            ),
                          ],
                        ),
                        Row(
                          children: [
                            Container(
                              width: 8,
                              height: 8,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: _serverOnline == true
                                    ? const Color(0xFF10B981)
                                    : _serverOnline == false
                                        ? const Color(0xFFEF4444)
                                        : Colors.amber,
                              ),
                            ),
                            const SizedBox(width: 6),
                            Text(
                              _serverOnline == true
                                  ? 'Online'
                                  : _serverOnline == false
                                      ? 'Offline'
                                      : 'Connecting...',
                              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Colors.white70),
                            ),
                          ],
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    const Text(
                      'Build Your Dream\nCricket Franchise',
                      style: TextStyle(fontSize: 26, fontWeight: FontWeight.w900, height: 1.15),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Welcome, ${AppConfig.userName}${AppConfig.userMobile.isNotEmpty ? ' (${AppConfig.userMobile})' : ''} • ${AppConfig.isAdmin ? 'Host & control live auctions' : 'Join live rooms & place winning bids'}.',
                      style: const TextStyle(fontSize: 12, color: Colors.white70),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // Primary Mode Cards (Both Admin & Player can Host a Room!)
              Row(
                children: [
                  Expanded(
                    child: _ModeCard(
                      icon: Icons.smart_toy_rounded,
                      title: 'Solo vs Bots',
                      subtitle: '100% Offline IPL',
                      gradient: const [Color(0xFF10B981), Color(0xFF047857)],
                      onTap: _openSoloTeamPicker,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _ModeCard(
                      icon: Icons.add_circle_outline_rounded,
                      title: 'Host Room',
                      subtitle: 'Real Members Only',
                      gradient: const [Color(0xFFF5B700), Color(0xFFB45309)],
                      darkText: true,
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(builder: (_) => const CreateRoomScreen()),
                        ).then((_) => _refreshStatus());
                      },
                    ),
                  ),
                ],
              ),
              if (AppConfig.isAdmin) ...[
                const SizedBox(height: 12),
                InkWell(
                  borderRadius: BorderRadius.circular(18),
                  onTap: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const AdminUsersScreen()),
                    );
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                    decoration: BoxDecoration(
                      color: const Color(0xFF0F1A36),
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: const Color(0x55F5B700)),
                    ),
                    child: const Row(
                      children: [
                        CircleAvatar(
                          radius: 19,
                          backgroundColor: Color(0x33F5B700),
                          child: Icon(Icons.manage_accounts_rounded, color: Color(0xFFF5B700), size: 20),
                        ),
                        SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Manage Registered Users', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: Colors.white)),
                              Text('View players, change roles & remove accounts', style: TextStyle(fontSize: 11, color: Colors.white60)),
                            ],
                          ),
                        ),
                        Icon(Icons.arrow_forward_ios_rounded, size: 15, color: Color(0xFFF5B700)),
                      ],
                    ),
                  ),
                ),
              ],
              const SizedBox(height: 16),

              // Join Room Card
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Join Live Room', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: Color(0xFFFDE68A))),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Expanded(
                            child: TextField(
                              controller: _joinCodeCtrl,
                              textCapitalization: TextCapitalization.characters,
                              decoration: InputDecoration(
                                hintText: '6-digit code (e.g. AB12CD)',
                                filled: true,
                                fillColor: const Color(0xFF070D1F),
                                contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          FilledButton(
                            onPressed: () => _joinByCode(_joinCodeCtrl.text),
                            style: FilledButton.styleFrom(
                              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
                              backgroundColor: const Color(0xFFF5B700),
                              foregroundColor: Colors.black,
                            ),
                            child: const Text('JOIN', style: TextStyle(fontWeight: FontWeight.w900)),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),

              // Public Live Rooms
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('Active Public Rooms', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900)),
                  if (_loadingRooms)
                    const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)),
                ],
              ),
              const SizedBox(height: 8),
              if (_publicRooms.isEmpty)
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: const Color(0xFF0F1A36),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: Colors.white12),
                  ),
                  child: Text(
                    _serverOnline == false
                        ? 'Unable to connect right now. Pull to refresh or play Solo offline.'
                        : 'No active public rooms right now.',
                    textAlign: TextAlign.center,
                    style: const TextStyle(color: Colors.white60, fontSize: 12),
                  ),
                )
              else
                ..._publicRooms.map(
                  (r) => Card(
                    margin: const EdgeInsets.only(bottom: 10),
                    child: ListTile(
                      leading: CircleAvatar(
                        backgroundColor: r.status == 'LIVE' ? const Color(0xFF10B981) : const Color(0xFFF5B700),
                        child: Icon(
                          r.status == 'LIVE' ? Icons.bolt_rounded : Icons.meeting_room_rounded,
                          color: Colors.black,
                        ),
                      ),
                      title: Text(r.name, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14)),
                      subtitle: Text(
                        '${r.code} • ${r.status} • ${r.soldPlayers}/${r.totalPlayers} sold • ${r.teamsCount} teams',
                        style: const TextStyle(fontSize: 11, color: Colors.white60),
                      ),
                      trailing: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          OutlinedButton(
                            onPressed: () => _joinByCode(r.code),
                            child: const Text('OPEN'),
                          ),
                          if (AppConfig.isAdmin || r.hostClientId == AppConfig.userId) ...[
                            const SizedBox(width: 4),
                            IconButton(
                              onPressed: () => _confirmDeleteRoom(r),
                              icon: const Icon(Icons.delete_outline_rounded, color: Colors.redAccent, size: 20),
                              tooltip: 'Delete Room',
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ModeCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final List<Color> gradient;
  final bool darkText;
  final VoidCallback onTap;

  const _ModeCard({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.gradient,
    required this.onTap,
    this.darkText = false,
  });

  @override
  Widget build(BuildContext context) {
    final fg = darkText ? const Color(0xFF0F172A) : Colors.white;
    return InkWell(
      borderRadius: BorderRadius.circular(20),
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          gradient: LinearGradient(colors: gradient, begin: Alignment.topLeft, end: Alignment.bottomRight),
          borderRadius: BorderRadius.circular(20),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: fg, size: 30),
            const SizedBox(height: 12),
            Text(title, style: TextStyle(color: fg, fontSize: 16, fontWeight: FontWeight.w900)),
            const SizedBox(height: 2),
            Text(subtitle, style: TextStyle(color: fg.withOpacity(0.8), fontSize: 11, fontWeight: FontWeight.w700)),
          ],
        ),
      ),
    );
  }
}
