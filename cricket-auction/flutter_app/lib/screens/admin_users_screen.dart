import 'package:flutter/material.dart';
import '../config/app_config.dart';
import '../services/socket_service.dart';

class AdminUsersScreen extends StatefulWidget {
  const AdminUsersScreen({super.key});

  @override
  State<AdminUsersScreen> createState() => _AdminUsersScreenState();
}

class _AdminUsersScreenState extends State<AdminUsersScreen> {
  static const _bgCanvas = Color(0xFFEEF3FA);
  static const _navyDark = Color(0xFF0A1638);
  static const _navy = Color(0xFF0E2666);
  static const _ink = Color(0xFF0F172A);
  static const _muted = Color(0xFF64748B);
  static const _border = Color(0xFFE2E8F0);
  static const _gold = Color(0xFFF5B700);
  static const _emerald = Color(0xFF059669);

  final SocketService _socket = SocketService();
  final TextEditingController _searchCtrl = TextEditingController();
  List<Map<String, dynamic>> _users = [];
  int _total = 0;
  int _admins = 0;
  int _players = 0;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadUsers();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadUsers() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final body = await _socket.fetchAdminUsers();
      final counts = Map<String, dynamic>.from((body['counts'] as Map?) ?? {});
      final rawList = (body['users'] as List?) ?? [];
      if (!mounted) return;
      setState(() {
        _users = rawList.map((e) => Map<String, dynamic>.from(e as Map)).toList();
        _total = (counts['total'] as num?)?.toInt() ?? _users.length;
        _admins = (counts['admins'] as num?)?.toInt() ?? 0;
        _players = (counts['players'] as num?)?.toInt() ?? 0;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString().replaceFirst('Exception: ', '');
        _loading = false;
      });
    }
  }

  Future<void> _toggleRole(Map<String, dynamic> user) async {
    final currentRole = (user['role'] ?? 'PLAYER').toString().toUpperCase();
    final nextRole = currentRole == 'ADMIN' ? 'PLAYER' : 'ADMIN';
    final name = (user['name'] ?? 'User').toString();

    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: AlertDialog(
          backgroundColor: Colors.white,
          title: const Text('Change Role?', style: TextStyle(fontWeight: FontWeight.w900, color: _ink)),
          content: Text('Change "$name" from $currentRole to $nextRole?'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: _navy, foregroundColor: Colors.white),
              onPressed: () => Navigator.pop(ctx, true),
              child: Text('Make $nextRole'),
            ),
          ],
        ),
      ),
    );
    if (ok != true) return;

    try {
      await _socket.updateUserRole(user['id'].toString(), nextRole);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('$name updated to $nextRole')),
      );
      _loadUsers();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', '')), backgroundColor: Colors.redAccent),
      );
    }
  }

  Future<void> _deleteUser(Map<String, dynamic> user) async {
    final name = (user['name'] ?? 'User').toString();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => Theme(
        data: ThemeData.light(useMaterial3: true),
        child: AlertDialog(
          backgroundColor: Colors.white,
          title: const Text('Delete Account?', style: TextStyle(fontWeight: FontWeight.w900, color: _ink)),
          content: Text('Permanently delete "$name"?'),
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
      await _socket.deleteUser(user['id'].toString());
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('$name deleted')),
      );
      _loadUsers();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', '')), backgroundColor: Colors.redAccent),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final q = _searchCtrl.text.trim().toLowerCase();
    final filtered = q.isEmpty
        ? _users
        : _users.where((u) {
            final name = (u['name'] ?? '').toString().toLowerCase();
            final mobile = (u['mobile'] ?? '').toString().toLowerCase();
            final username = (u['username'] ?? '').toString().toLowerCase();
            return name.contains(q) || mobile.contains(q) || username.contains(q);
          }).toList();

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
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: _gold.withOpacity(0.18),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: _gold.withOpacity(0.7), width: 1.4),
                      ),
                      child: const Icon(Icons.manage_accounts_rounded, color: _gold, size: 22),
                    ),
                    const SizedBox(width: 14),
                    const Expanded(
                      child: Text(
                        'Registered Users',
                        style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w900, letterSpacing: 0.3),
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.refresh_rounded, color: Colors.white, size: 24),
                      onPressed: _loadUsers,
                      tooltip: 'Refresh',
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
            onRefresh: _loadUsers,
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                // KPI Strip
                Row(
                  children: [
                    Expanded(child: _KpiTile(label: 'TOTAL', value: '$_total', color: _navy, bg: Colors.white)),
                    const SizedBox(width: 10),
                    Expanded(child: _KpiTile(label: 'ADMINS', value: '$_admins', color: const Color(0xFFB45309), bg: Colors.white)),
                    const SizedBox(width: 10),
                    Expanded(child: _KpiTile(label: 'PLAYERS', value: '$_players', color: _emerald, bg: Colors.white)),
                  ],
                ),
                const SizedBox(height: 14),

                // Search Bar
                TextField(
                  controller: _searchCtrl,
                  onChanged: (_) => setState(() {}),
                  style: const TextStyle(color: _ink, fontSize: 14, fontWeight: FontWeight.w700),
                  decoration: InputDecoration(
                    hintText: 'Search by name, mobile or username...',
                    hintStyle: const TextStyle(color: Color(0xFF94A3B8), fontSize: 13),
                    prefixIcon: const Icon(Icons.search_rounded, color: _navy),
                    filled: true,
                    fillColor: Colors.white,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: const BorderSide(color: _border),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: const BorderSide(color: _navy, width: 1.6),
                    ),
                  ),
                ),
                const SizedBox(height: 14),

                if (_loading)
                  const Padding(
                    padding: EdgeInsets.all(36),
                    child: Center(child: CircularProgressIndicator()),
                  )
                else if (_error != null)
                  Container(
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEF2F2),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: const Color(0xFFFECACA)),
                    ),
                    child: Text(_error!, textAlign: TextAlign.center, style: const TextStyle(color: Color(0xFF991B1B), fontWeight: FontWeight.w700)),
                  )
                else if (filtered.isEmpty)
                  Container(
                    padding: const EdgeInsets.all(28),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: _border),
                    ),
                    child: const Text('No users found.', textAlign: TextAlign.center, style: TextStyle(color: _muted, fontWeight: FontWeight.w700)),
                  )
                else
                  ...filtered.map((u) {
                    final role = (u['role'] ?? 'PLAYER').toString().toUpperCase();
                    final isAdm = role == 'ADMIN';
                    final isDefault = u['isDefaultAdmin'] == true;
                    final isMe = u['id']?.toString() == AppConfig.userId;
                    final protectedAcc = isDefault || isMe;
                    final username = (u['username'] ?? '').toString();
                    final mobile = (u['mobile'] ?? '').toString();
                    final sub = username.isNotEmpty ? '@$username' : (mobile.isNotEmpty ? '+91 $mobile' : '-');
                    final name = (u['name'] ?? 'User').toString();

                    return Container(
                      margin: const EdgeInsets.only(bottom: 10),
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(18),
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
                          CircleAvatar(
                            radius: 21,
                            backgroundColor: isAdm ? const Color(0xFFFEF3C7) : const Color(0xFFECFDF5),
                            child: Icon(
                              isAdm ? Icons.admin_panel_settings_rounded : Icons.sports_cricket_rounded,
                              color: isAdm ? const Color(0xFFB45309) : _emerald,
                              size: 20,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Wrap(
                                  spacing: 6,
                                  crossAxisAlignment: WrapCrossAlignment.center,
                                  children: [
                                    Text(name, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: _ink)),
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                                      decoration: BoxDecoration(
                                        color: isAdm ? const Color(0xFFFEF3C7) : const Color(0xFFECFDF5),
                                        borderRadius: BorderRadius.circular(999),
                                      ),
                                      child: Text(
                                        role,
                                        style: TextStyle(
                                          fontSize: 9.5,
                                          fontWeight: FontWeight.w900,
                                          color: isAdm ? const Color(0xFF92400E) : _emerald,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  '$sub${isDefault ? ' • Default Admin' : (isMe ? ' • You' : '')}',
                                  style: const TextStyle(fontSize: 11.5, color: _muted, fontWeight: FontWeight.w600),
                                ),
                              ],
                            ),
                          ),
                          if (protectedAcc)
                            const Icon(Icons.shield_rounded, color: Color(0xFF94A3B8), size: 20)
                          else
                            Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                IconButton(
                                  onPressed: () => _toggleRole(u),
                                  icon: Icon(
                                    isAdm ? Icons.arrow_downward_rounded : Icons.upgrade_rounded,
                                    color: _navy,
                                    size: 20,
                                  ),
                                  tooltip: isAdm ? 'Make Player' : 'Make Admin',
                                ),
                                IconButton(
                                  onPressed: () => _deleteUser(u),
                                  icon: const Icon(Icons.delete_outline_rounded, color: Color(0xFFDC2626), size: 20),
                                  tooltip: 'Delete User',
                                ),
                              ],
                            ),
                        ],
                      ),
                    );
                  }),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _KpiTile extends StatelessWidget {
  final String label;
  final String value;
  final Color color;
  final Color bg;

  const _KpiTile({required this.label, required this.value, required this.color, required this.bg});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 10),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withOpacity(0.03),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        children: [
          Text(value, style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: color)),
          const SizedBox(height: 2),
          Text(label, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: Color(0xFF64748B), letterSpacing: 0.6)),
        ],
      ),
    );
  }
}
