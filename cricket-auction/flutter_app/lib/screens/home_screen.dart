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
  static const _bgCanvas = Color(0xFFEEF3FA);
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);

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
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: AlertDialog(
          backgroundColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: const Text('Logout?', style: TextStyle(fontWeight: FontWeight.w900, color: _ink)),
          content: Text('Sign out from ${AppConfig.userName} (${AppConfig.userRole})?', style: const TextStyle(color: _muted)),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: const Color(0xFFDC2626), foregroundColor: Colors.white),
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Logout'),
            ),
          ],
        ),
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
      backgroundColor: Colors.white,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: StatefulBuilder(
          builder: (ctx, setSheetState) => SafeArea(
            bottom: true,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 14, 20, 20),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Container(
                      width: 42,
                      height: 4,
                      decoration: BoxDecoration(color: _border, borderRadius: BorderRadius.circular(999)),
                    ),
                  ),
                  const SizedBox(height: 14),
                  const Text(
                    'Solo vs 9 AI Bots',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: _ink),
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: soloModes.map((m) {
                      final active = selectedMode == m.id;
                      return ChoiceChip(
                        label: Text(
                          m.label,
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w800,
                            color: active ? _gold : _ink,
                          ),
                        ),
                        selected: active,
                        selectedColor: _navy,
                        backgroundColor: const Color(0xFFF1F5F9),
                        onSelected: (_) => setSheetState(() => selectedMode = m.id),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    IplPreset.modeById(selectedMode).shortDesc,
                    style: const TextStyle(fontSize: 11.5, color: _muted, fontWeight: FontWeight.w700),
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
                        childAspectRatio: 2.25,
                      ),
                      itemBuilder: (_, idx) {
                        final t = teams[idx];
                        final bg = AuctionFormatters.hexToColor(t.color);
                        final fg = AuctionFormatters.hexToColor(t.textColor, fallback: Colors.white);
                        return InkWell(
                          borderRadius: BorderRadius.circular(16),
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
                              borderRadius: BorderRadius.circular(16),
                              boxShadow: [
                                BoxShadow(
                                  color: bg.withOpacity(0.28),
                                  blurRadius: 8,
                                  offset: const Offset(0, 3),
                                ),
                              ],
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
      ),
    );
  }

  Future<void> _confirmDeleteRoom(PublicRoomSummary room) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: AlertDialog(
          backgroundColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: const Text('Delete Room?', style: TextStyle(fontWeight: FontWeight.w900, color: _ink)),
          content: Text('Delete "${room.name}" (${room.code}) permanently? All active bids will stop.', style: const TextStyle(color: _muted)),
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
      await _socketService.deleteRoom(room.code);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Room ${room.code} deleted')),
      );
      _refreshStatus();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed: $e'), backgroundColor: const Color(0xFFDC2626)),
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
                  color: _navyDark.withOpacity(0.2),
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
                        color: _gold.withOpacity(0.18),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: _gold.withOpacity(0.75), width: 1.4),
                      ),
                      child: const Icon(Icons.gavel_rounded, color: _gold, size: 22),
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
                      icon: const Icon(Icons.logout_rounded, color: Color(0xFFFCA5A5), size: 24),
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
          top: false,
          child: RefreshIndicator(
            onRefresh: _refreshStatus,
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
              children: [
                // Elevated Royal Navy Hero Banner
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [_navyDark, Color(0xFF153482)],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: BorderRadius.circular(24),
                    boxShadow: [
                      BoxShadow(
                        color: _navyDark.withOpacity(0.18),
                        blurRadius: 20,
                        offset: const Offset(0, 8),
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: AppConfig.isAdmin ? _gold.withOpacity(0.22) : _emerald.withOpacity(0.25),
                              borderRadius: BorderRadius.circular(999),
                              border: Border.all(color: AppConfig.isAdmin ? _gold : const Color(0xFF34D399)),
                            ),
                            child: Text(
                              AppConfig.isAdmin ? '★ ADMIN' : '● PLAYER',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w900,
                                color: AppConfig.isAdmin ? const Color(0xFFFDE68A) : const Color(0xFF6EE7B7),
                                letterSpacing: 1,
                              ),
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                            decoration: BoxDecoration(
                              color: Colors.white.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Row(
                              children: [
                                Container(
                                  width: 7,
                                  height: 7,
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    color: _serverOnline == true
                                        ? const Color(0xFF34D399)
                                        : _serverOnline == false
                                            ? const Color(0xFFF87171)
                                            : _gold,
                                  ),
                                ),
                                const SizedBox(width: 5),
                                Text(
                                  _serverOnline == true
                                      ? 'Online'
                                      : _serverOnline == false
                                          ? 'Offline'
                                          : 'Sync...',
                                  style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Colors.white),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      Text(
                        'Welcome, ${AppConfig.userName}',
                        style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w900, color: Colors.white, height: 1.15),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        AppConfig.userMobile.isNotEmpty
                            ? '+91 ${AppConfig.userMobile} • Ready for live bidding'
                            : 'Manage auctions, rooms & registered players',
                        style: const TextStyle(fontSize: 12, color: Color(0xFFCBD5E1), fontWeight: FontWeight.w600),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),

                // Action Mode Cards (Both Admin & Player!)
                Row(
                  children: [
                    Expanded(
                      child: _ActionTile(
                        icon: Icons.smart_toy_rounded,
                        title: 'Solo vs Bots',
                        subtitle: '4 Offline Modes',
                        gradient: const [Color(0xFF059669), Color(0xFF047857)],
                        onTap: _openSoloTeamPicker,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: _ActionTile(
                        icon: Icons.add_circle_rounded,
                        title: 'Host Room',
                        subtitle: 'Real Members Only',
                        gradient: const [Color(0xFFF5B700), Color(0xFFD97706)],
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

                // Admin-Only Users Management Card
                if (AppConfig.isAdmin) ...[
                  const SizedBox(height: 14),
                  InkWell(
                    borderRadius: BorderRadius.circular(20),
                    onTap: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => const AdminUsersScreen()),
                      );
                    },
                    child: Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: _border),
                        boxShadow: [
                          BoxShadow(
                            color: _ink.withOpacity(0.05),
                            blurRadius: 16,
                            offset: const Offset(0, 6),
                          ),
                        ],
                      ),
                      child: Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFEF3C7),
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: const Icon(Icons.manage_accounts_rounded, color: Color(0xFFB45309), size: 22),
                          ),
                          const SizedBox(width: 12),
                          const Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Manage Registered Users', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w900, color: _ink)),
                                Text('View players, change roles & remove accounts', style: TextStyle(fontSize: 11, color: _muted, fontWeight: FontWeight.w600)),
                              ],
                            ),
                          ),
                          const Icon(Icons.chevron_right_rounded, color: _navy, size: 24),
                        ],
                      ),
                    ),
                  ),
                ],
                const SizedBox(height: 14),

                // Join Room Card
                Container(
                  padding: const EdgeInsets.all(18),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(22),
                    border: Border.all(color: _border),
                    boxShadow: [
                      BoxShadow(
                        color: _ink.withOpacity(0.05),
                        blurRadius: 16,
                        offset: const Offset(0, 6),
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Join Live Room', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: _ink)),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Expanded(
                            child: TextField(
                              controller: _joinCodeCtrl,
                              textCapitalization: TextCapitalization.characters,
                              style: const TextStyle(color: _ink, fontSize: 14.5, fontWeight: FontWeight.w800, letterSpacing: 1.4),
                              decoration: InputDecoration(
                                hintText: '6-digit code (e.g. FWNZQD)',
                                hintStyle: const TextStyle(color: Color(0xFF94A3B8), fontSize: 12.5, letterSpacing: 0),
                                prefixIcon: const Icon(Icons.meeting_room_rounded, color: _navy, size: 19),
                                filled: true,
                                fillColor: const Color(0xFFF8FAFC),
                                contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                                enabledBorder: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(14),
                                  borderSide: const BorderSide(color: _border, width: 1.2),
                                ),
                                focusedBorder: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(14),
                                  borderSide: const BorderSide(color: _navy, width: 1.8),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          SizedBox(
                            height: 50,
                            child: FilledButton(
                              onPressed: () => _joinByCode(_joinCodeCtrl.text),
                              style: FilledButton.styleFrom(
                                backgroundColor: _navy,
                                foregroundColor: _gold,
                                padding: const EdgeInsets.symmetric(horizontal: 22),
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                              ),
                              child: const Text('JOIN', style: TextStyle(fontWeight: FontWeight.w900, letterSpacing: 0.6)),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 18),

                // Public Live Rooms Section
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Active Public Rooms', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: _ink)),
                    if (_loadingRooms)
                      const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: _navy))
                    else
                      Text(
                        '${_publicRooms.length} rooms',
                        style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: _muted),
                      ),
                  ],
                ),
                const SizedBox(height: 10),
                if (_publicRooms.isEmpty)
                  Container(
                    padding: const EdgeInsets.all(24),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: _border),
                    ),
                    child: Text(
                      _serverOnline == false
                          ? 'Unable to connect right now. Pull to refresh or play Solo offline.'
                          : 'No active public rooms right now. Tap "Host Room" to create one!',
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: _muted, fontSize: 12.5, fontWeight: FontWeight.w600),
                    ),
                  )
                else
                  ..._publicRooms.map(
                    (r) => Container(
                      margin: const EdgeInsets.only(bottom: 10),
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: _border),
                        boxShadow: [
                          BoxShadow(
                            color: _ink.withOpacity(0.04),
                            blurRadius: 12,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Row(
                        children: [
                          Container(
                            width: 44,
                            height: 44,
                            decoration: BoxDecoration(
                              color: r.status == 'LIVE' ? const Color(0xFFECFDF5) : const Color(0xFFFEF3C7),
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: Icon(
                              r.status == 'LIVE' ? Icons.bolt_rounded : Icons.meeting_room_rounded,
                              color: r.status == 'LIVE' ? _emerald : const Color(0xFFB45309),
                              size: 22,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(r.name, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14.5, color: _ink)),
                                const SizedBox(height: 2),
                                Text(
                                  '${r.code} • ${r.status} • ${r.soldPlayers}/${r.totalPlayers} sold • ${r.teamsCount} teams',
                                  style: const TextStyle(fontSize: 11, color: _muted, fontWeight: FontWeight.w600),
                                ),
                              ],
                            ),
                          ),
                          FilledButton(
                            onPressed: () => _joinByCode(r.code),
                            style: FilledButton.styleFrom(
                              backgroundColor: _navy,
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                            ),
                            child: const Text('OPEN', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w900)),
                          ),
                          if (AppConfig.isAdmin || r.hostClientId == AppConfig.userId) ...[
                            const SizedBox(width: 2),
                            IconButton(
                              onPressed: () => _confirmDeleteRoom(r),
                              icon: const Icon(Icons.delete_outline_rounded, color: Color(0xFFDC2626), size: 21),
                              tooltip: 'Delete Room',
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _ActionTile extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final List<Color> gradient;
  final bool darkText;
  final VoidCallback onTap;

  const _ActionTile({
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
      borderRadius: BorderRadius.circular(22),
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(
          gradient: LinearGradient(colors: gradient, begin: Alignment.topLeft, end: Alignment.bottomRight),
          borderRadius: BorderRadius.circular(22),
          boxShadow: [
            BoxShadow(
              color: gradient.first.withOpacity(0.28),
              blurRadius: 14,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: darkText ? Colors.black.withOpacity(0.08) : Colors.white.withOpacity(0.2),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, color: fg, size: 24),
            ),
            const SizedBox(height: 14),
            Text(title, style: TextStyle(color: fg, fontSize: 16, fontWeight: FontWeight.w900)),
            const SizedBox(height: 2),
            Text(subtitle, style: TextStyle(color: fg.withOpacity(0.85), fontSize: 11, fontWeight: FontWeight.w700)),
          ],
        ),
      ),
    );
  }
}
