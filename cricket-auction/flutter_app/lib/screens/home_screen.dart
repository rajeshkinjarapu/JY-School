import 'package:flutter/material.dart';
import '../config/app_config.dart';
import '../config/app_fonts.dart';
import '../models/auction_models.dart';
import '../services/socket_service.dart';
import '../widgets/app_logo_badge.dart';
import 'admin_users_screen.dart';
import 'create_room_screen.dart';
import 'lobby_screen.dart';
import 'login_screen.dart';
import 'players_directory_screen.dart';
import 'profile_screen.dart';
import 'rules_screen.dart';
import 'solo_setup_screen.dart';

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
  int _navIndex = 0; // 0: Home, 1: Players, 2: Rules, 3: Wallet, 4: Profile
  int _walletRefreshTick = 0;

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
      try {
        await _socketService.fetchMyWallet();
      } catch (_) {}
      try {
        await _socketService.fetchPlayerPhotoManifest();
      } catch (_) {}
      try {
        await _socketService.fetchCustomPlayers();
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
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => const SoloSetupScreen()),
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

  void _openProfile() {
    setState(() {
      _navIndex = 3; // Wallet tab
      _walletRefreshTick++;
    });
  }

  String _appBarTitle() {
    switch (_navIndex) {
      case 1:
        return 'Auction Players (${205 + AppConfig.customPlayers.length})';
      case 2:
        return 'Auction Rules';
      case 3:
        return 'My Wallet';
      case 4:
        return 'My Profile';
      case 0:
      default:
        return 'IPL Auction';
    }
  }

  void _onRefreshTap() {
    _refreshStatus();
    if (_navIndex == 3) {
      setState(() => _walletRefreshTick++);
    }
  }

  String _userInitials(String name) {
    final parts = name.trim().split(RegExp(r'\s+')).where((e) => e.isNotEmpty).toList();
    if (parts.isEmpty) return 'P';
    if (parts.length == 1) return parts.first.substring(0, parts.first.length >= 2 ? 2 : 1).toUpperCase();
    return (parts.first[0] + parts.last[0]).toUpperCase();
  }

  bool _hasEnoughCoins([int? requiredFee]) {
    final fee = requiredFee ?? AppConfig.entryFee;
    if (AppConfig.isAdmin || fee <= 0) return true;
    if (AppConfig.coins >= fee) return true;
    showDialog(
      context: context,
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: AlertDialog(
          backgroundColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          title: Row(
            children: [
              const Icon(Icons.monetization_on_rounded, color: _gold, size: 26),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Minimum $fee Coins Required',
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: _ink),
                ),
              ),
            ],
          ),
          content: Text(
            'Your wallet balance is ${AppConfig.coins} coins. This room requires $fee coins to enter.\n\nSolo vs Bots practice is FREE!',
            style: const TextStyle(fontSize: 13, color: _muted, height: 1.4),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: _emerald, foregroundColor: Colors.white),
              onPressed: () {
                Navigator.pop(ctx);
                _openProfile();
              },
              icon: const Icon(Icons.add_circle_rounded, size: 18),
              label: const Text('Add Coins', style: TextStyle(fontWeight: FontWeight.w900)),
            ),
          ],
        ),
      ),
    );
    return false;
  }

  Future<void> _joinByCode(String rawCode, [int? requiredFee]) async {
    final code = rawCode.trim().toUpperCase();
    if (code.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter a room code')),
      );
      return;
    }
    int? resolvedFee = requiredFee;
    if (resolvedFee == null && !AppConfig.isAdmin) {
      try {
        resolvedFee = await _socketService.fetchRoomEntryFee(code);
      } catch (e) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(e.toString().replaceFirst('Exception: ', '')),
            backgroundColor: const Color(0xFFDC2626),
          ),
        );
        return;
      }
    }
    if (!mounted) return;
    if (!_hasEnoughCoins(resolvedFee)) return;
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => LobbyScreen(roomCode: code)),
    ).then((_) => _refreshStatus());
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: _navIndex == 0,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && _navIndex != 0) {
          setState(() => _navIndex = 0);
        }
      },
      child: Theme(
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
                      const AppLogoBadge(size: 50),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          _appBarTitle(),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppFonts.display(size: 19, color: Colors.white, letterSpacing: 0.2),
                        ),
                      ),
                      const SizedBox(width: 8),
                    ],
                  ),
                ),
              ),
            ),
          ),
          body: IndexedStack(
            index: _navIndex,
            children: [
              _buildHomeTab(),
              const PlayersDirectoryScreen(embedded: true),
              const RulesScreen(embedded: true),
              ProfileScreen(
                embedded: true,
                showUserHeader: false,
                refreshTick: _walletRefreshTick,
                onWalletChanged: () {
                  if (mounted) setState(() {});
                },
              ),
              _buildProfileTab(),
            ],
          ),
          bottomNavigationBar: _buildBottomNav(),
        ),
      ),
    );
  }

  Widget _buildBottomNav() {
    final lowCoins = !AppConfig.isAdmin && AppConfig.coins < AppConfig.entryFee;
    final items = <(IconData, IconData, String, bool)>[
      (Icons.home_outlined, Icons.home_rounded, 'Home', false),
      (Icons.groups_outlined, Icons.groups_rounded, 'Players', false),
      (Icons.menu_book_outlined, Icons.menu_book_rounded, 'Rules', false),
      (Icons.account_balance_wallet_outlined, Icons.account_balance_wallet_rounded, 'Wallet', lowCoins),
      (Icons.person_outline_rounded, Icons.person_rounded, 'Profile', false),
    ];

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        border: const Border(top: BorderSide(color: _border, width: 1.1)),
        boxShadow: [
          BoxShadow(
            color: _navyDark.withOpacity(0.08),
            blurRadius: 18,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SafeArea(
        bottom: true,
        top: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 7),
          child: Row(
            children: List.generate(items.length, (i) {
              final item = items[i];
              final active = _navIndex == i;
              return Expanded(
                child: InkWell(
                  borderRadius: BorderRadius.circular(14),
                  onTap: () {
                    setState(() {
                      _navIndex = i;
                      if (i == 3) _walletRefreshTick++;
                    });
                  },
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 160),
                    padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 4),
                    decoration: BoxDecoration(
                      color: active ? _navy : Colors.transparent,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Stack(
                          clipBehavior: Clip.none,
                          children: [
                            Icon(
                              active ? item.$2 : item.$1,
                              size: 22,
                              color: active ? _gold : _muted,
                            ),
                            if (item.$4 && !active)
                              Positioned(
                                right: -3,
                                top: -2,
                                child: Container(
                                  width: 8,
                                  height: 8,
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFF59E0B),
                                    shape: BoxShape.circle,
                                    border: Border.all(color: Colors.white, width: 1.3),
                                  ),
                                ),
                              ),
                          ],
                        ),
                        const SizedBox(height: 2.5),
                        Text(
                          item.$3,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: active ? FontWeight.w900 : FontWeight.w700,
                            color: active ? Colors.white : _muted,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }),
          ),
        ),
      ),
    );
  }

  Widget _buildProfileTab() {
    final isAdmin = AppConfig.isAdmin;
    return RefreshIndicator(
      onRefresh: _refreshStatus,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: [
          // User Hero Card
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [_navyDark, Color(0xFF153482)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: _gold.withOpacity(0.5), width: 1.3),
              boxShadow: [
                BoxShadow(
                  color: _navyDark.withOpacity(0.18),
                  blurRadius: 18,
                  offset: const Offset(0, 8),
                ),
              ],
            ),
            child: Column(
              children: [
                Row(
                  children: [
                    Container(
                      width: 60,
                      height: 60,
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          colors: isAdmin
                              ? const [Color(0xFFFDE047), Color(0xFFF59E0B)]
                              : const [Color(0xFF34D399), Color(0xFF059669)],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        borderRadius: BorderRadius.circular(18),
                        border: Border.all(color: Colors.white.withOpacity(0.8), width: 2),
                      ),
                      alignment: Alignment.center,
                      child: Text(
                        _userInitials(AppConfig.userName),
                        style: AppFonts.display(
                          size: 22,
                          color: isAdmin ? _navyDark : Colors.white,
                        ),
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            AppConfig.userName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: AppFonts.display(size: 20, color: Colors.white),
                          ),
                          const SizedBox(height: 3),
                          Row(
                            children: [
                              const Icon(Icons.phone_android_rounded, size: 13.5, color: Color(0xFFCBD5E1)),
                              const SizedBox(width: 4),
                              Text(
                                AppConfig.userMobile.isNotEmpty ? '+91 ${AppConfig.userMobile}' : 'Account Active',
                                style: const TextStyle(fontSize: 12.5, color: Color(0xFFCBD5E1), fontWeight: FontWeight.w700),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 11),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(15),
                    border: Border.all(color: Colors.white.withOpacity(0.14)),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: _ProfileQuickStat(
                          label: 'ROLE',
                          value: AppConfig.userRole,
                          color: isAdmin ? const Color(0xFFFDE68A) : const Color(0xFF6EE7B7),
                        ),
                      ),
                      Container(width: 1, height: 24, color: Colors.white.withOpacity(0.16)),
                      Expanded(
                        child: _ProfileQuickStat(
                          label: 'COINS',
                          value: isAdmin ? '∞' : '${AppConfig.coins}',
                          color: _gold,
                        ),
                      ),
                      Container(width: 1, height: 24, color: Colors.white.withOpacity(0.16)),
                      Expanded(
                        child: _ProfileQuickStat(
                          label: 'SERVER',
                          value: _serverOnline == true ? 'Online' : _serverOnline == false ? 'Offline' : 'Sync...',
                          color: _serverOnline == true ? const Color(0xFF6EE7B7) : const Color(0xFFFCA5A5),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Quick Menu Card
          Container(
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: _border),
              boxShadow: [BoxShadow(color: _navyDark.withOpacity(0.04), blurRadius: 14, offset: const Offset(0, 5))],
            ),
            child: Column(
              children: [
                if (isAdmin) ...[
                  _ProfileMenuTile(
                    icon: Icons.manage_accounts_rounded,
                    iconBg: const Color(0xFFFEF3C7),
                    iconColor: const Color(0xFFB45309),
                    title: 'Admin Panel & Fund Treasury',
                    subtitle: 'Users, coin approvals, commission & fund',
                    onTap: () => Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const AdminUsersScreen()),
                    ),
                  ),
                  const Divider(height: 1, indent: 60, color: _border),
                ],
                _ProfileMenuTile(
                  icon: Icons.account_balance_wallet_rounded,
                  iconBg: const Color(0xFFECFDF5),
                  iconColor: _emerald,
                  title: 'My Wallet & Transfers',
                  subtitle: isAdmin ? 'Admin unlimited balance' : '${AppConfig.coins} Coins available • Add or Send',
                  onTap: () => setState(() {
                    _navIndex = 3;
                    _walletRefreshTick++;
                  }),
                ),
                const Divider(height: 1, indent: 60, color: _border),
                _ProfileMenuTile(
                  icon: Icons.groups_rounded,
                  iconBg: const Color(0xFFEFF6FF),
                  iconColor: const Color(0xFF2563EB),
                  title: 'Auction Players List (${205 + AppConfig.customPlayers.length})',
                  subtitle: 'Browse stats, roles & base prices',
                  onTap: () => setState(() => _navIndex = 1),
                ),
                const Divider(height: 1, indent: 60, color: _border),
                _ProfileMenuTile(
                  icon: Icons.menu_book_rounded,
                  iconBg: const Color(0xFFF5F3FF),
                  iconColor: const Color(0xFF7C3AED),
                  title: 'Auction Rules & Payouts',
                  subtitle: 'Squad limits, points formula & rewards',
                  onTap: () => setState(() => _navIndex = 2),
                ),
                const Divider(height: 1, indent: 60, color: _border),
                _ProfileMenuTile(
                  icon: Icons.refresh_rounded,
                  iconBg: const Color(0xFFF1F5F9),
                  iconColor: _navy,
                  title: 'Refresh Account & Rooms',
                  subtitle: 'Sync latest wallet balance and live lobbies',
                  onTap: _onRefreshTap,
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Prominent Logout Card
          SizedBox(
            width: double.infinity,
            height: 52,
            child: FilledButton.icon(
              onPressed: _confirmLogout,
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFFFEF2F2),
                foregroundColor: const Color(0xFFDC2626),
                elevation: 0,
                side: const BorderSide(color: Color(0xFFFECACA), width: 1.4),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              ),
              icon: const Icon(Icons.logout_rounded, size: 20),
              label: const Text('LOGOUT', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, letterSpacing: 0.7)),
            ),
          ),
          const SizedBox(height: 12),
        ],
      ),
    );
  }

  Widget _buildHomeTab() {
    return RefreshIndicator(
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
                        subtitle: 'FREE Practice',
                        gradient: const [Color(0xFF059669), Color(0xFF047857)],
                        onTap: _openSoloTeamPicker,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: _ActionTile(
                        icon: Icons.add_circle_rounded,
                        title: 'Host Room',
                        subtitle: AppConfig.isAdmin ? 'Admin Free' : 'FREE Mega • ${AppConfig.entryFee}+ Paid',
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
                  Container(
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: const Color(0xFFCBD5E1), width: 1.15),
                      boxShadow: [
                        BoxShadow(
                          color: _navyDark.withOpacity(0.06),
                          blurRadius: 14,
                          offset: const Offset(0, 5),
                        ),
                      ],
                    ),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(16.8),
                      child: Table(
                        columnWidths: const {
                          0: FlexColumnWidth(3.2),
                          1: FlexColumnWidth(1.4),
                          2: FlexColumnWidth(1.25),
                          3: FlexColumnWidth(2.05),
                        },
                        defaultVerticalAlignment: TableCellVerticalAlignment.middle,
                        border: const TableBorder(
                          horizontalInside: BorderSide(color: _border, width: 1),
                          verticalInside: BorderSide(color: _border, width: 1),
                        ),
                        children: [
                          const TableRow(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(colors: [_navyDark, _navy]),
                            ),
                            children: [
                              Padding(
                                padding: EdgeInsets.symmetric(horizontal: 10, vertical: 10),
                                child: Text(
                                  'ROOM',
                                  style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: Colors.white, letterSpacing: 0.5),
                                ),
                              ),
                              Padding(
                                padding: EdgeInsets.symmetric(horizontal: 4, vertical: 10),
                                child: Text(
                                  'TEAMS',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: Colors.white, letterSpacing: 0.5),
                                ),
                              ),
                              Padding(
                                padding: EdgeInsets.symmetric(horizontal: 4, vertical: 10),
                                child: Text(
                                  'FEE',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: Colors.white, letterSpacing: 0.5),
                                ),
                              ),
                              Padding(
                                padding: EdgeInsets.symmetric(horizontal: 6, vertical: 10),
                                child: Text(
                                  'ACTION',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: Colors.white, letterSpacing: 0.5),
                                ),
                              ),
                            ],
                          ),
                          ..._publicRooms.asMap().entries.map((entry) {
                            final idx = entry.key;
                            final r = entry.value;
                            final isLive = r.status == 'LIVE';
                            final canDelete = AppConfig.isAdmin || r.hostClientId == AppConfig.userId;
                            return TableRow(
                              decoration: BoxDecoration(
                                color: idx.isEven ? Colors.white : const Color(0xFFF8FAFC),
                              ),
                              children: [
                                // ROOM cell: Name + Code + Status + Voice icon
                                Padding(
                                  padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 10),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        r.name,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12.2, color: _ink),
                                      ),
                                      const SizedBox(height: 4),
                                      Wrap(
                                        spacing: 4,
                                        runSpacing: 3,
                                        crossAxisAlignment: WrapCrossAlignment.center,
                                        children: [
                                          Container(
                                            padding: const EdgeInsets.symmetric(horizontal: 5.5, vertical: 1.5),
                                            decoration: BoxDecoration(
                                              color: const Color(0xFFEEF2FF),
                                              borderRadius: BorderRadius.circular(5),
                                            ),
                                            child: Text(
                                              r.code,
                                              style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w900, color: _navy, letterSpacing: 0.4),
                                            ),
                                          ),
                                          Container(
                                            padding: const EdgeInsets.symmetric(horizontal: 5.5, vertical: 1.5),
                                            decoration: BoxDecoration(
                                              color: isLive ? const Color(0xFFECFDF5) : const Color(0xFFFEF3C7),
                                              borderRadius: BorderRadius.circular(999),
                                            ),
                                            child: Row(
                                              mainAxisSize: MainAxisSize.min,
                                              children: [
                                                Container(
                                                  width: 5,
                                                  height: 5,
                                                  decoration: BoxDecoration(
                                                    shape: BoxShape.circle,
                                                    color: isLive ? _emerald : const Color(0xFFD97706),
                                                  ),
                                                ),
                                                const SizedBox(width: 3),
                                                Text(
                                                  r.status,
                                                  style: TextStyle(
                                                    fontSize: 8.2,
                                                    fontWeight: FontWeight.w900,
                                                    color: isLive ? _emerald : const Color(0xFF92400E),
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ),
                                          if (r.liveVoiceEnabled)
                                            Container(
                                              padding: const EdgeInsets.symmetric(horizontal: 4.5, vertical: 1.5),
                                              decoration: BoxDecoration(
                                                color: const Color(0xFFE0F2FE),
                                                borderRadius: BorderRadius.circular(5),
                                              ),
                                              child: const Icon(Icons.headset_mic_rounded, size: 10, color: Color(0xFF0369A1)),
                                            ),
                                        ],
                                      ),
                                    ],
                                  ),
                                ),
                                // TEAMS cell
                                Padding(
                                  padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
                                  child: Column(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Text(
                                        '${r.humanTeams}/${r.teamsCount}',
                                        style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: _ink),
                                      ),
                                      const SizedBox(height: 1),
                                      Text(
                                        '${r.soldPlayers}/${r.totalPlayers}',
                                        style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w700, color: _muted),
                                      ),
                                    ],
                                  ),
                                ),
                                // FEE cell
                                Padding(
                                  padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
                                  child: Center(
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                                      decoration: BoxDecoration(
                                        color: r.entryFee == 0 ? const Color(0xFFECFDF5) : const Color(0xFFFFFBEB),
                                        borderRadius: BorderRadius.circular(7),
                                        border: Border.all(
                                          color: r.entryFee == 0 ? _emerald.withOpacity(0.4) : const Color(0xFFFCD34D),
                                        ),
                                      ),
                                      child: Text(
                                        r.entryFee == 0 ? 'FREE' : '${r.entryFee} C',
                                        style: TextStyle(
                                          fontSize: 9.2,
                                          fontWeight: FontWeight.w900,
                                          color: r.entryFee == 0 ? _emerald : const Color(0xFF92400E),
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                                // ACTION cell
                                Padding(
                                  padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 8),
                                  child: Row(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Flexible(
                                        child: SizedBox(
                                          height: 31,
                                          child: FilledButton(
                                            onPressed: () => _joinByCode(r.code, r.entryFee),
                                            style: FilledButton.styleFrom(
                                              backgroundColor: _navy,
                                              foregroundColor: _gold,
                                              padding: const EdgeInsets.symmetric(horizontal: 10),
                                              minimumSize: Size.zero,
                                              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(9)),
                                            ),
                                            child: const Text('OPEN', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900)),
                                          ),
                                        ),
                                      ),
                                      if (canDelete) ...[
                                        const SizedBox(width: 2),
                                        InkWell(
                                          borderRadius: BorderRadius.circular(8),
                                          onTap: () => _confirmDeleteRoom(r),
                                          child: const Padding(
                                            padding: EdgeInsets.all(4),
                                            child: Icon(Icons.delete_outline_rounded, color: Color(0xFFDC2626), size: 17),
                                          ),
                                        ),
                                      ],
                                    ],
                                  ),
                                ),
                              ],
                            );
                          }),
                        ],
                      ),
                    ),
                  ),
              ],
      ),
    );
  }
}

class _ProfileQuickStat extends StatelessWidget {
  final String label;
  final String value;
  final Color color;
  const _ProfileQuickStat({required this.label, required this.value, required this.color});

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(value, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppFonts.display(size: 14, color: color)),
        const SizedBox(height: 1),
        Text(label, style: const TextStyle(fontSize: 8.5, fontWeight: FontWeight.w800, color: Color(0xFFCBD5E1), letterSpacing: 0.5)),
      ],
    );
  }
}

class _ProfileMenuTile extends StatelessWidget {
  final IconData icon;
  final Color iconBg;
  final Color iconColor;
  final String title;
  final String subtitle;
  final VoidCallback onTap;
  const _ProfileMenuTile({
    required this.icon,
    required this.iconBg,
    required this.iconColor,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(18),
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
        child: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(color: iconBg, borderRadius: BorderRadius.circular(12)),
              child: Icon(icon, color: iconColor, size: 21),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: Color(0xFF0F172A))),
                  const SizedBox(height: 1),
                  Text(subtitle, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Color(0xFF64748B))),
                ],
              ),
            ),
            const Icon(Icons.chevron_right_rounded, color: Color(0xFF94A3B8), size: 22),
          ],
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
