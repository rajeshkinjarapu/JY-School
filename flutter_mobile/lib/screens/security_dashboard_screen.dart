import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../config/branding.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';
import '../widgets/custom_network_image.dart';
import '../widgets/global_announcement_banner.dart';
import '../widgets/remote_app_modules_grid.dart';
import 'announcements_screen.dart';
import 'gate_pass_screen.dart';
import 'leave_screen.dart';
import 'notifications_screen.dart';
import 'profile_screen.dart';
import 'security_analytics_screen.dart';
import 'security_broadcast_screen.dart';
import 'security_cctv_screen.dart';
import 'security_emergency_screen.dart';
import 'security_incident_screen.dart';
import 'security_lockdown_screen.dart';
import 'security_manual_entry_screen.dart';
import 'security_shift_screen.dart';
import 'security_visitor_screen.dart';
import 'security_watchlist_screen.dart';
import 'students_screen.dart';

class SecurityDashboardScreen extends StatefulWidget {
  const SecurityDashboardScreen({super.key});

  @override
  State<SecurityDashboardScreen> createState() => _SecurityDashboardScreenState();
}

class _SecurityDashboardScreenState extends State<SecurityDashboardScreen> {
  // Palette sourced from the central design system (theme/app_theme.dart).
  static const Color _bg = AppColors.bg;
  static const Color _ink = AppColors.ink;
  static const Color _muted = AppColors.muted;
  static const Color _navy = AppColors.navy;
  static const Color _navyBorder = AppColors.navyDeep;
  static const Color _amber = AppColors.amber;
  static const Color _teal = AppColors.teal;
  static const Color _emerald = AppColors.emerald;
  static const Color _rose = AppColors.rose;
  static const Color _indigo = AppColors.indigo;

  bool _loading = true;

  // Identity
  String _name = 'Security Officer';
  String _photoUrl = '';
  String _roleLabel = 'SECURITY';

  // Campus stats
  int _studentsInside = 0;
  int _studentsOut = 0;
  int _staffInside = 0;
  int _staffOut = 0;
  int _pending = 0;
  int _overdue = 0;

  int _unread = 0;
  List<Map<String, dynamic>> _recentPasses = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  int _toInt(dynamic v) => int.tryParse(v?.toString() ?? '0') ?? 0;

  Future<void> _load() async {
    final prefs = await SharedPreferences.getInstance();
    final userStr = prefs.getString('user');
    if (userStr != null) {
      try {
        final u = jsonDecode(userStr);
        if (u is Map) {
          if (u['name'] != null) _name = u['name'].toString();
          final avatar = u['photoUrl'] ?? u['avatar'] ?? u['photo'];
          if (avatar != null) _photoUrl = avatar.toString();
          if (u['role'] != null) _roleLabel = u['role'].toString().replaceAll('_', ' ');
        }
      } catch (_) {}
    }

    final results = await Future.wait([
      ApiService.getGatePassStats(),
      ApiService.getGatePasses(limit: 10),
      ApiService.getNotifications(),
    ]);

    if (!mounted) return;

    final statsRes = results[0];
    final listRes = results[1];
    final notifRes = results[2];

    if (statsRes['success'] == true && statsRes['data'] is Map) {
      final data = statsRes['data'] as Map;
      final student = (data['student'] ?? const {}) as Map;
      final staff = (data['staff'] ?? const {}) as Map;
      _studentsInside = _toInt(student['inside']);
      _studentsOut = _toInt(student['out']);
      _staffInside = _toInt(staff['inside']);
      _staffOut = _toInt(staff['out']);
      _pending = _toInt(student['pending']) + _toInt(staff['pending']);
      _overdue = _toInt(student['overdue']) + _toInt(staff['overdue']);
    }

    if (listRes['success'] == true && listRes['data'] is List) {
      _recentPasses = (listRes['data'] as List)
          .whereType<Map>()
          .map((e) => Map<String, dynamic>.from(e))
          .take(8)
          .toList();
    }

    if (notifRes['success'] == true && notifRes['data'] is Map) {
      _unread = _toInt((notifRes['data'] as Map)['unreadCount']);
    }

    setState(() => _loading = false);
  }

  void _openNotifications() {
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => const NotificationsScreen()),
    ).then((_) => _load());
  }

  void _openProfile() {
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => const ProfileScreen(showDrawer: false)),
    );
  }

  String _greeting() {
    final h = DateTime.now().hour;
    if (h < 12) return 'GOOD MORNING';
    if (h < 17) return 'GOOD AFTERNOON';
    return 'GOOD EVENING';
  }

  String _todayLabel() {
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    const weekdays = [
      'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
    ];
    final now = DateTime.now();
    return '${weekdays[now.weekday - 1]}, ${now.day} ${months[now.month - 1]} ${now.year}';
  }

  @override
  Widget build(BuildContext context) {
    final double s = (MediaQuery.of(context).size.width / 392.0).clamp(0.82, 1.04);

    return Scaffold(
      backgroundColor: _bg,
      appBar: AppBar(
        backgroundColor: _navy,
        surfaceTintColor: _navy,
        elevation: 0,
        iconTheme: const IconThemeData(color: Colors.white),
        title: Text(
          'Security Officer',
          style: GoogleFonts.outfit(
            color: Colors.white,
            fontWeight: FontWeight.w800,
            fontSize: 18,
          ),
        ),
        actions: [
          Stack(
            clipBehavior: Clip.none,
            children: [
              IconButton(
                tooltip: 'Notifications',
                icon: const Icon(Icons.notifications_rounded, color: Colors.white),
                onPressed: _openNotifications,
              ),
              if (_unread > 0)
                Positioned(
                  right: 8,
                  top: 8,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
                    constraints: const BoxConstraints(minWidth: 16),
                    decoration: BoxDecoration(
                      color: _rose,
                      borderRadius: BorderRadius.circular(9),
                      border: Border.all(color: _navy, width: 1.5),
                    ),
                    child: Text(
                      _unread > 9 ? '9+' : '$_unread',
                      textAlign: TextAlign.center,
                      style: GoogleFonts.outfit(
                        color: Colors.white,
                        fontSize: 9,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(height: 1, color: _navyBorder),
        ),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: () async {
                setState(() => _loading = true);
                await _load();
              },
              color: _navy,
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: EdgeInsets.fromLTRB(
                    14 * s, 14 * s, 14 * s, 24 + MediaQuery.of(context).padding.bottom),
                children: [
                  _buildHero(s),
                  SizedBox(height: 14 * s),
                  const GlobalAnnouncementBanner(
                    userRole: 'SECURITY',
                    margin: EdgeInsets.zero,
                  ),
                  SizedBox(height: 18 * s),
                  _sectionTitle('Live Campus Status'),
                  SizedBox(height: 10 * s),
                  _buildStatGrid(s),
                  if (_overdue > 0) ...[
                    SizedBox(height: 18 * s),
                    _buildEscalation(s),
                  ],
                  SizedBox(height: 18 * s),
                  RemoteAppModulesGrid(
                    scope: 'security',
                    sectionTitle: 'Quick Gate Actions',
                    iconResolver: _securityModuleIcon,
                    colorResolver: _securityModuleColor,
                    onOpenModule: _openSecurityModule,
                  ),
                  SizedBox(height: 20 * s),
                  _sectionTitle('Recent Gate Passes'),
                  SizedBox(height: 8 * s),
                  _buildRecentPasses(s),
                ],
              ),
            ),
    );
  }

  Widget _sectionTitle(String text) {
    return Text(
      text,
      style: GoogleFonts.outfit(
        color: _ink,
        fontSize: 15,
        fontWeight: FontWeight.w800,
      ),
    );
  }

  IconData _securityModuleIcon(String slug) {
    switch (slug) {
      case 'gate-pass':
        return Icons.badge_rounded;
      case 'scan-pass':
        return Icons.qr_code_scanner_rounded;
      case 'visitors':
        return Icons.groups_rounded;
      case 'manual-entry':
        return Icons.edit_note_rounded;
      case 'incidents':
        return Icons.report_problem_rounded;
      case 'emergency':
        return Icons.emergency_rounded;
      case 'watchlist':
        return Icons.visibility_rounded;
      case 'broadcast':
        return Icons.campaign_rounded;
      case 'shifts':
        return Icons.schedule_rounded;
      case 'lockdown':
        return Icons.lock_rounded;
      case 'cctv':
        return Icons.videocam_rounded;
      case 'analytics':
        return Icons.analytics_rounded;
      case 'students':
        return Icons.contacts_rounded;
      case 'announcements':
        return Icons.notifications_active_rounded;
      case 'leave':
        return Icons.event_busy_rounded;
      default:
        return Icons.security_rounded;
    }
  }

  Color _securityModuleColor(String slug) {
    switch (slug) {
      case 'gate-pass':
        return _amber;
      case 'scan-pass':
        return _indigo;
      case 'visitors':
        return _emerald;
      case 'manual-entry':
        return _teal;
      case 'incidents':
      case 'emergency':
      case 'lockdown':
        return _rose;
      case 'watchlist':
        return const Color(0xFF8B5CF6);
      case 'broadcast':
      case 'announcements':
        return _indigo;
      case 'leave':
        return _emerald;
      default:
        return _navy;
    }
  }

  void _openSecurityModule(String slug, String link) {
    final key = slug.isNotEmpty ? slug : link;
    Widget? target;
    switch (key) {
      case 'gate-pass':
        target = const GatePassScreen(initialTab: 0);
        break;
      case 'scan-pass':
        target = const GatePassScreen(initialTab: 1);
        break;
      case 'visitors':
        target = const SecurityVisitorScreen();
        break;
      case 'manual-entry':
        target = const SecurityManualEntryScreen();
        break;
      case 'incidents':
        target = const SecurityIncidentScreen();
        break;
      case 'emergency':
        target = const SecurityEmergencyScreen();
        break;
      case 'watchlist':
        target = const SecurityWatchlistScreen();
        break;
      case 'broadcast':
        target = const SecurityBroadcastScreen();
        break;
      case 'shifts':
        target = const SecurityShiftScreen();
        break;
      case 'lockdown':
        target = const SecurityLockdownScreen();
        break;
      case 'cctv':
        target = const SecurityCctvScreen();
        break;
      case 'analytics':
        target = const SecurityAnalyticsScreen();
        break;
      case 'students':
        target = const StudentsScreen();
        break;
      case 'announcements':
        target = const AnnouncementsScreen();
        break;
      case 'leave':
        target = const LeaveScreen();
        break;
      default:
        break;
    }
    if (target != null) {
      Navigator.push(context, MaterialPageRoute(builder: (_) => target!)).then((_) => _load());
    }
  }

  // ---------------------------------------------------------------- HERO -----
  // Mirrors the Teacher app hero card (light gradient profile card).
  Widget _buildHero(double s) {
    final double avatarSize = (66 * s).clamp(54.0, 74.0);
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 16 * s, vertical: 14 * s),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFFFFFFFF), Color(0xFFF0F5FF), Color(0xFFECFDF5)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: const Color(0xFFC7D2FE), width: 1.4),
        boxShadow: [
          BoxShadow(
            color: _indigo.withOpacity(0.10),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                  decoration: BoxDecoration(
                    color: const Color(0xFFEEF2FF),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: const Color(0xFFC7D2FE)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 7,
                        height: 7,
                        decoration: const BoxDecoration(
                          color: Color(0xFF10B981),
                          shape: BoxShape.circle,
                        ),
                      ),
                      const SizedBox(width: 6),
                      Text(
                        _greeting(),
                        style: GoogleFonts.poppins(
                          color: const Color(0xFF4338CA),
                          fontSize: 10.5,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 1.0,
                        ),
                      ),
                    ],
                  ),
                ),
                SizedBox(height: 8 * s),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Text(
                    _name,
                    maxLines: 1,
                    style: GoogleFonts.outfit(
                      color: _ink,
                      fontSize: 21,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                SizedBox(height: 6 * s),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: const Color(0xFFECFDF5),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: const Color(0xFFA7F3D0)),
                  ),
                  child: Text(
                    '$_roleLabel • ${Branding.schoolShortName}',
                    style: GoogleFonts.poppins(
                      color: const Color(0xFF047857),
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                SizedBox(height: 6 * s),
                Text(
                  _todayLabel(),
                  style: GoogleFonts.poppins(
                    color: _muted,
                    fontSize: 10.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
          SizedBox(width: 12 * s),
          GestureDetector(
            onTap: _openProfile,
            child: Container(
              width: avatarSize,
              height: avatarSize,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: const Color(0xFF818CF8), width: 2),
                boxShadow: [
                  BoxShadow(
                    color: _indigo.withOpacity(0.14),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(16),
                child: _avatar(_photoUrl, 38, const Color(0xFFEEF2FF), _indigo),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _avatar(String url, double iconSize, Color bg, Color fg) {
    if (url.isNotEmpty && url != 'null' && url != 'undefined') {
      return CustomNetworkImage(
        ApiService.getImageUrl(url),
        fit: BoxFit.cover,
        headers: const {'ngrok-skip-browser-warning': '69420'},
        errorBuilder: (c, e, st) => Container(
          color: bg,
          child: Icon(Icons.person_rounded, color: fg, size: iconSize),
        ),
      );
    }
    return Container(
      color: bg,
      child: Icon(Icons.person_rounded, color: fg, size: iconSize),
    );
  }

  // --------------------------------------------------------------- STATS -----
  Widget _buildStatGrid(double s) {
    final tiles = [
      _StatData('Inside Campus', _studentsInside + _staffInside, Icons.groups_rounded, _indigo,
          'Present in school'),
      _StatData('Outside Now', _studentsOut + _staffOut, Icons.directions_run_rounded, _teal,
          'Checked out, not returned'),
      _StatData('Pending', _pending, Icons.hourglass_top_rounded, _amber,
          'Gate pass awaiting approval'),
      _StatData('Overdue', _overdue, Icons.warning_amber_rounded, _rose,
          'Return time crossed'),
    ];

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: tiles.length,
      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 10 * s,
        mainAxisSpacing: 10 * s,
        childAspectRatio: 1.28,
      ),
      itemBuilder: (context, i) => _statTile(tiles[i], s),
    );
  }

  // ------------------------------------------------- OVERDUE ESCALATION -----
  Widget _buildEscalation(double s) {
    return GestureDetector(
      onTap: () {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (_) => const GatePassScreen(initialTab: 1),
          ),
        ).then((_) => _load());
      },
      child: Container(
        padding: EdgeInsets.all(14 * s),
        decoration: BoxDecoration(
          color: AppColors.roseTint,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: AppColors.roseBorder, width: 1.3),
          boxShadow: AppShadow.tinted(_rose, opacity: 0.12),
        ),
        child: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: _rose.withOpacity(0.14),
                borderRadius: BorderRadius.circular(13),
              ),
              child: const Icon(Icons.notification_important_rounded,
                  color: AppColors.rose, size: 21),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Overdue Escalation',
                    style: GoogleFonts.outfit(
                      color: _ink,
                      fontSize: 13.5,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    '$_overdue gate pass${_overdue == 1 ? '' : 'es'} past return time — escalate to admin.',
                    style: GoogleFonts.poppins(
                      color: _muted,
                      fontSize: 11.5,
                      fontWeight: FontWeight.w500,
                      height: 1.3,
                    ),
                  ),
                ],
              ),
            ),
            const Icon(Icons.arrow_forward_ios_rounded,
                size: 14, color: AppColors.rose),
          ],
        ),
      ),
    );
  }

  Widget _statTile(_StatData d, double s) {
    return Container(
      padding: EdgeInsets.all(14 * s),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: d.color.withOpacity(0.10),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: d.color.withOpacity(0.12),
              borderRadius: BorderRadius.circular(11),
            ),
            child: Icon(d.icon, color: d.color, size: 19),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '${d.value}',
                style: GoogleFonts.outfit(
                  color: _ink,
                  fontSize: 22,
                  fontWeight: FontWeight.w800,
                  height: 1.0,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                d.label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.outfit(
                  color: _muted,
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 1),
              Text(
                d.hint,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.outfit(
                  color: const Color(0xFF94A3B8),
                  fontSize: 9.5,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // ------------------------------------------------------------ PASSES -----
  Widget _buildRecentPasses(double s) {
    if (_recentPasses.isEmpty) {
      return Container(
        width: double.infinity,
        padding: EdgeInsets.symmetric(vertical: 26 * s, horizontal: 16 * s),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Column(
          children: [
            const Icon(Icons.qr_code_2_rounded, color: _teal, size: 34),
            const SizedBox(height: 8),
            Text(
              'No gate passes yet',
              style: GoogleFonts.outfit(
                color: _ink,
                fontSize: 14,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 3),
            Text(
              'Recently issued gate passes will appear here.',
              textAlign: TextAlign.center,
              style: GoogleFonts.outfit(color: _muted, fontSize: 12, fontWeight: FontWeight.w500),
            ),
          ],
        ),
      );
    }

    return Column(
      children: _recentPasses.map((p) => _buildPassCard(p, s)).toList(),
    );
  }

  Widget _buildPassCard(Map<String, dynamic> p, double s) {
    final student = p['student'];
    final requester = p['requester'];
    final String name = (student is Map && student['user'] is Map && student['user']['name'] != null)
        ? student['user']['name'].toString()
        : (requester is Map && requester['name'] != null ? requester['name'].toString() : 'Unknown');
    final String cls = (student is Map && student['class'] is Map)
        ? '${student['class']['name'] ?? ''}-${student['class']['section'] ?? ''}'
        : 'Staff';
    final String slip = (p['slipNumber'] ?? '—').toString();
    final String destination = (p['destination'] ?? 'On campus').toString();
    final String status = (p['status'] ?? 'PENDING').toString().toUpperCase();
    final bool overdue = status == 'OVERDUE' || _isOverdue(p['expectedReturnTime'], status);
    final Color statusColor = overdue ? _rose : _statusColor(status);
    final String time = _timeLabel(p['actualExitTime'] ?? p['exitTime'] ?? p['createdAt']);

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: EdgeInsets.all(13 * s),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: overdue ? _rose.withOpacity(0.35) : const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.03),
            blurRadius: 8,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: statusColor.withOpacity(0.12),
              borderRadius: BorderRadius.circular(13),
            ),
            child: Icon(
              overdue ? Icons.warning_amber_rounded : Icons.qr_code_2_rounded,
              color: statusColor,
              size: 20,
            ),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.outfit(
                          color: _ink,
                          fontSize: 13.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    Text(
                      time,
                      style: GoogleFonts.outfit(
                        color: _muted,
                        fontSize: 10.5,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 3),
                Text(
                  '$cls  •  To: $destination',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.outfit(
                    color: _muted,
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                      decoration: BoxDecoration(
                        color: _amber.withOpacity(0.12),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(
                        slip,
                        style: GoogleFonts.outfit(
                          color: _amber,
                          fontSize: 10,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                      decoration: BoxDecoration(
                        color: statusColor.withOpacity(0.12),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(
                        _statusLabel(status),
                        style: GoogleFonts.outfit(
                          color: statusColor,
                          fontSize: 10,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Color _statusColor(String st) {
    switch (st) {
      case 'PENDING':
        return _amber;
      case 'APPROVED':
        return _indigo;
      case 'ACTIVE':
        return _teal;
      case 'COMPLETED':
        return _emerald;
      case 'REJECTED':
        return _rose;
      case 'OVERDUE':
        return _rose;
      default:
        return _muted;
    }
  }

  String _statusLabel(String st) {
    if (st.isEmpty) return 'Unknown';
    return st[0].toUpperCase() + st.substring(1).toLowerCase();
  }

  String _timeLabel(dynamic raw) {
    if (raw == null) return '';
    final parsed = DateTime.tryParse(raw.toString());
    if (parsed == null) return '';
    final local = parsed.toLocal();
    final h = local.hour % 12 == 0 ? 12 : local.hour % 12;
    final m = local.minute.toString().padLeft(2, '0');
    final ap = local.hour < 12 ? 'AM' : 'PM';
    return '$h:$m $ap';
  }

  bool _isOverdue(dynamic expectedReturnTime, String status) {
    if (status == 'COMPLETED' || status == 'REJECTED') return false;
    if (expectedReturnTime == null) return false;
    final parsed = DateTime.tryParse(expectedReturnTime.toString());
    if (parsed == null) return false;
    return parsed.isBefore(DateTime.now());
  }
}

class _StatData {
  final String label;
  final int value;
  final IconData icon;
  final Color color;
  final String hint;
  const _StatData(this.label, this.value, this.icon, this.color, this.hint);
}
