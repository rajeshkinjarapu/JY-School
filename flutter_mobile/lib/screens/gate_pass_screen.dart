import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../config/app_config.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';
import '../widgets/app_drawer.dart';
import 'create_gate_pass_screen.dart';
import 'gate_pass_view_screen.dart';

class GatePassScreen extends StatefulWidget {
  final int initialTab;

  /// When false the screen is embedded inside the app's main bottom navigation
  /// (e.g. the Security app "Scan" tab), so its own bottom nav, back arrow and
  /// side drawer are hidden to avoid a double navigation bar.
  final bool showInternalNav;

  const GatePassScreen({super.key, this.initialTab = 0, this.showInternalNav = true});

  @override
  State<GatePassScreen> createState() => _GatePassScreenState();
}

class _GatePassScreenState extends State<GatePassScreen> {
  late int _currentIndex;
  String? _userRole;
  int _refreshToken = 0;

  @override
  void initState() {
    super.initState();
    _currentIndex = widget.initialTab;
    _loadRole();
  }

  Future<void> _loadRole() async {
    final prefs = await SharedPreferences.getInstance();
    final userString = prefs.getString('user');
    if (userString != null && mounted) {
      setState(() {
        _userRole = jsonDecode(userString)['role'];
      });
    }
  }

  void _triggerRefresh() {
    if (mounted) setState(() => _refreshToken++);
  }

  void _switchTab(int index) {
    if (mounted) setState(() => _currentIndex = index);
  }

  Future<void> _openCreatePass() async {
    final changed = await Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => CreateGatePassScreen(userRole: _userRole)),
    );
    if (changed == true) {
      _triggerRefresh();
    }
  }

  Widget _buildBody() {
    final role = (_userRole ?? '').toUpperCase();
    final isStudent = role == 'STUDENT';
    final isAdmin = role == 'ADMIN' || role == 'SUPER_ADMIN' || role == 'GROUP_CHAIRMAN';
    final isSecurity = role == 'SECURITY';

    switch (_currentIndex) {
      case 0:
        return _DashboardTab(
          key: ValueKey('dash_$_refreshToken'),
          isStudent: isStudent,
          isAdmin: isAdmin,
          isSecurity: isSecurity,
          userRole: _userRole,
          onNavigateTab: _switchTab,
          onIssuePass: _openCreatePass,
        );
      case 1:
        return _LiveListTab(
          key: ValueKey('live_$_refreshToken'),
          isStudent: isStudent,
          canManage: isAdmin || isSecurity,
          userRole: _userRole,
          onDataChanged: _triggerRefresh,
        );
      case 2:
        return _ApprovalsTab(
          key: ValueKey('approvals_$_refreshToken'),
          isStudent: isStudent,
          isAdmin: isAdmin,
          userRole: _userRole,
          onDataChanged: _triggerRefresh,
        );
      case 3:
        return _HistorySearchTab(
          key: ValueKey('history_$_refreshToken'),
          isStudent: isStudent,
          isAdmin: isAdmin,
          userRole: _userRole,
          onDataChanged: _triggerRefresh,
        );
      case 4:
        return _QRScannerTab(
          userRole: _userRole,
          isAdmin: isAdmin,
          onStatusChanged: _triggerRefresh,
        );
      default:
        return _DashboardTab(
          key: ValueKey('dash_$_refreshToken'),
          isStudent: isStudent,
          isAdmin: isAdmin,
          isSecurity: isSecurity,
          userRole: _userRole,
          onNavigateTab: _switchTab,
          onIssuePass: _openCreatePass,
        );
    }
  }

  @override
  Widget build(BuildContext context) {
    final role = (_userRole ?? '').toUpperCase();
    final isStudent = role == 'STUDENT';
    final hasFullAccess = role == 'SUPER_ADMIN' ||
        role == 'ADMIN' ||
        role == 'GROUP_CHAIRMAN' ||
        role == 'SECURITY' ||
        role == 'TEACHER';
    final hasAccess = hasFullAccess || isStudent;
    final canScan = role == 'SUPER_ADMIN' ||
        role == 'ADMIN' ||
        role == 'GROUP_CHAIRMAN' ||
        role == 'SECURITY';

    final String subtitleText = role == 'SECURITY'
        ? 'Security Guard Gate Check & QR Scanner'
        : isStudent
            ? 'Student Pass Requests & Digital QR'
            : 'Campus Movement · QR & Gate Pass Control';

    // Security flavor uses the Deep Navy header (no refresh action) per the
    // Security Officer design standards; other flavors keep the light header.
    final bool security = AppConfig.isSecurity;

    return Scaffold(
      backgroundColor: security ? AppColors.bg : const Color(0xFFF4F7FC),
      drawer: widget.showInternalNav ? const AppDrawer(currentRoute: 'gatepass') : null,
      appBar: AppBar(
        backgroundColor: security ? AppColors.navy : Colors.white,
        surfaceTintColor: security ? AppColors.navy : Colors.white,
        elevation: 0,
        automaticallyImplyLeading: false,
        leading: widget.showInternalNav
            ? IconButton(
                icon: Icon(Icons.arrow_back_ios_new_rounded,
                    color: security ? Colors.white : const Color(0xFF0F172A), size: 20),
                onPressed: () => Navigator.pop(context),
              )
            : null,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Security Gate Pass',
              style: GoogleFonts.outfit(
                fontWeight: FontWeight.w800,
                color: security ? Colors.white : const Color(0xFF0F172A),
                fontSize: 18,
              ),
            ),
            Text(
              subtitleText,
              style: GoogleFonts.poppins(
                color: security ? AppColors.onNavyMuted : const Color(0xFF64748B),
                fontSize: 11,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        actions: [
          if (canScan && _currentIndex != 4)
            Padding(
              padding: const EdgeInsets.only(right: 6),
              child: TextButton.icon(
                onPressed: () => _switchTab(4),
                icon: Icon(Icons.qr_code_scanner_rounded, size: 17,
                    color: security ? Colors.white : const Color(0xFF4F46E5)),
                label: Text(
                  'Scan',
                  style: GoogleFonts.outfit(
                    color: security ? Colors.white : const Color(0xFF4F46E5),
                    fontWeight: FontWeight.w700,
                    fontSize: 13,
                  ),
                ),
                style: TextButton.styleFrom(
                  backgroundColor: security
                      ? Colors.white.withOpacity(0.14)
                      : const Color(0xFFEEF2FF),
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
              ),
            ),
          if (!security)
            IconButton(
              onPressed: _triggerRefresh,
              icon: const Icon(Icons.refresh_rounded, color: Color(0xFF475569)),
              tooltip: 'Refresh',
            ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(
              height: 1,
              color: security ? AppColors.navyDeep : const Color(0xFFE2E8F0)),
        ),
      ),
      body: hasAccess
          ? _buildBody()
          : Center(
              child: Text(
                'You do not have access to the Gate Pass module.',
                style: GoogleFonts.poppins(color: const Color(0xFF64748B)),
              ),
            ),
      floatingActionButton: (hasAccess && _currentIndex != 4)
          ? FloatingActionButton.extended(
              onPressed: _openCreatePass,
              backgroundColor: const Color(0xFF4F46E5),
              elevation: 3,
              icon: const Icon(Icons.qr_code_2_rounded, color: Colors.white),
              label: Text(
                isStudent ? 'Request Pass' : 'Issue Pass',
                style: GoogleFonts.outfit(fontWeight: FontWeight.w700, color: Colors.white),
              ),
            )
          : null,
      bottomNavigationBar: !widget.showInternalNav
          ? null
          : hasFullAccess
              ? SafeArea(
                  bottom: true,
                  child: Container(
                    decoration: const BoxDecoration(
                      color: Colors.white,
                      border: Border(top: BorderSide(color: Color(0xFFE2E8F0))),
                    ),
                    child: BottomNavigationBar(
                      currentIndex: _currentIndex,
                      onTap: _switchTab,
                      type: BottomNavigationBarType.fixed,
                      backgroundColor: Colors.white,
                      elevation: 0,
                      selectedItemColor: const Color(0xFF4F46E5),
                      unselectedItemColor: const Color(0xFF94A3B8),
                      selectedLabelStyle: GoogleFonts.poppins(fontSize: 10, fontWeight: FontWeight.w700),
                      unselectedLabelStyle: GoogleFonts.poppins(fontSize: 10, fontWeight: FontWeight.w500),
                      items: const [
                        BottomNavigationBarItem(icon: Icon(Icons.dashboard_rounded), label: 'Overview'),
                        BottomNavigationBarItem(icon: Icon(Icons.directions_run_rounded), label: 'Live Out'),
                        BottomNavigationBarItem(icon: Icon(Icons.fact_check_rounded), label: 'Approvals'),
                        BottomNavigationBarItem(icon: Icon(Icons.history_rounded), label: 'All Passes'),
                        BottomNavigationBarItem(icon: Icon(Icons.qr_code_scanner_rounded), label: 'Scan Gate'),
                      ],
                    ),
                  ),
                )
              : (isStudent
                  ? SafeArea(
                      bottom: true,
                      child: Container(
                        decoration: const BoxDecoration(
                          color: Colors.white,
                          border: Border(top: BorderSide(color: Color(0xFFE2E8F0))),
                        ),
                        child: BottomNavigationBar(
                          currentIndex: _currentIndex == 3 ? 1 : 0,
                          onTap: (idx) => _switchTab(idx == 1 ? 3 : 0),
                          type: BottomNavigationBarType.fixed,
                          backgroundColor: Colors.white,
                          elevation: 0,
                          selectedItemColor: const Color(0xFF4F46E5),
                          unselectedItemColor: const Color(0xFF94A3B8),
                          selectedLabelStyle: GoogleFonts.poppins(fontSize: 10.5, fontWeight: FontWeight.w700),
                          unselectedLabelStyle: GoogleFonts.poppins(fontSize: 10.5),
                          items: const [
                            BottomNavigationBarItem(icon: Icon(Icons.dashboard_rounded), label: 'Overview'),
                            BottomNavigationBarItem(icon: Icon(Icons.qr_code_2_rounded), label: 'My Passes'),
                          ],
                        ),
                      ),
                    )
                  : null),
    );
  }
}

// ---------------------------------------------------------
// Tab 1: Light-Theme Executive Dashboard
// ---------------------------------------------------------
class _DashboardTab extends StatefulWidget {
  final bool isStudent;
  final bool isAdmin;
  final bool isSecurity;
  final String? userRole;
  final void Function(int tabIndex) onNavigateTab;
  final VoidCallback onIssuePass;

  const _DashboardTab({
    super.key,
    required this.isStudent,
    required this.isAdmin,
    required this.isSecurity,
    this.userRole,
    required this.onNavigateTab,
    required this.onIssuePass,
  });

  @override
  State<_DashboardTab> createState() => _DashboardTabState();
}

class _DashboardTabState extends State<_DashboardTab> with TickerProviderStateMixin {
  bool _loading = true;
  bool _verifyingCode = false;
  Map<String, dynamic> _studentStats = {'inside': 0, 'out': 0, 'pending': 0, 'overdue': 0};
  Map<String, dynamic> _staffStats = {'inside': 0, 'out': 0, 'pending': 0, 'overdue': 0};
  List<dynamic> _recentPasses = [];
  int _selectedSegment = 0; // 0 = Students, 1 = Staff
  final TextEditingController _quickVerifyCtrl = TextEditingController();
  late AnimationController _pulseController;
  late Animation<double> _pulseAnim;

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1000),
    )..repeat(reverse: true);
    _pulseAnim = Tween<double>(begin: 0.96, end: 1.02).animate(
      CurvedAnimation(parent: _pulseController, curve: Curves.easeInOut),
    );
    _fetchStats();
  }

  @override
  void dispose() {
    _pulseController.dispose();
    _quickVerifyCtrl.dispose();
    super.dispose();
  }

  Future<void> _fetchStats() async {
    setState(() => _loading = true);
    try {
      final results = await Future.wait([
        ApiService.getGatePassStats(),
        ApiService.getGatePasses(limit: 5),
      ]);
      final statsRes = results[0];
      final listRes = results[1];
      if (!mounted) return;
      final data = statsRes['data'] ?? {};
      setState(() {
        _studentStats = data['student'] ??
            {
              'inside': data['inside'] ?? 0,
              'out': data['out'] ?? 0,
              'pending': data['pending'] ?? 0,
              'overdue': data['overdue'] ?? 0,
            };
        _staffStats = data['staff'] ?? {'inside': 0, 'out': 0, 'pending': 0, 'overdue': 0};
        _recentPasses = (listRes['data'] as List<dynamic>?) ?? [];
        _loading = false;
      });
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _quickVerifyNumber() async {
    final code = _quickVerifyCtrl.text.trim();
    if (code.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter a Gate Pass Number (e.g. GP-482910 or 482910)')),
      );
      return;
    }
    setState(() => _verifyingCode = true);
    final res = await ApiService.lookupGatePassByCode(code);
    if (!mounted) return;
    setState(() => _verifyingCode = false);

    if (res['success'] == true && res['data'] is Map) {
      _quickVerifyCtrl.clear();
      await showGatePassVerificationModal(
        context: context,
        pass: Map<String, dynamic>.from(res['data']),
        isAdmin: widget.isAdmin,
        canGateManage: widget.isAdmin || widget.isSecurity,
        userRole: widget.userRole,
        onUpdated: _fetchStats,
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(res['message'] ?? 'Gate Pass not found'),
          backgroundColor: const Color(0xFFE11D48),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF4F46E5)));
    }

    final isStudentTab = widget.isStudent || _selectedSegment == 0;
    final stats = isStudentTab ? _studentStats : _staffStats;
    final int inside = int.tryParse((stats['inside'] ?? 0).toString()) ?? 0;
    final int out = int.tryParse((stats['out'] ?? 0).toString()) ?? 0;
    final int pending = int.tryParse((stats['pending'] ?? 0).toString()) ?? 0;
    final int overdue = int.tryParse((stats['overdue'] ?? 0).toString()) ?? 0;

    return RefreshIndicator(
      onRefresh: _fetchStats,
      color: const Color(0xFF4F46E5),
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Security & Admin Quick Pass Verification Card
            if (widget.isSecurity || widget.isAdmin) ...[
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: const Color(0xFFC7D2FE)),
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFF4F46E5).withOpacity(0.06),
                      blurRadius: 16,
                      offset: const Offset(0, 6),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: const Color(0xFFEEF2FF),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: const Icon(Icons.qr_code_scanner_rounded,
                              color: Color(0xFF4F46E5), size: 20),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Security Gate Verification',
                                style: GoogleFonts.outfit(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 15,
                                  color: const Color(0xFF0F172A),
                                ),
                              ),
                              Text(
                                'Scan QR or type Gate Pass Number to confirm exit/return',
                                style: GoogleFonts.poppins(
                                  fontSize: 11,
                                  color: const Color(0xFF64748B),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _quickVerifyCtrl,
                            textCapitalization: TextCapitalization.characters,
                            onSubmitted: (_) => _quickVerifyNumber(),
                            decoration: InputDecoration(
                              hintText: 'Enter Pass No (e.g. GP-482910)',
                              hintStyle: GoogleFonts.poppins(
                                  color: const Color(0xFF94A3B8), fontSize: 12.5),
                              prefixIcon: const Icon(Icons.confirmation_number_outlined,
                                  color: Color(0xFF4F46E5), size: 19),
                              filled: true,
                              fillColor: const Color(0xFFF8FAFC),
                              contentPadding: const EdgeInsets.symmetric(vertical: 12),
                              enabledBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(12),
                                borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                              ),
                              focusedBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(12),
                                borderSide: const BorderSide(color: Color(0xFF4F46E5)),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        SizedBox(
                          height: 48,
                          child: ElevatedButton(
                            onPressed: _verifyingCode ? null : _quickVerifyNumber,
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF4F46E5),
                              elevation: 0,
                              padding: const EdgeInsets.symmetric(horizontal: 14),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                            child: _verifyingCode
                                ? const SizedBox(
                                    width: 18,
                                    height: 18,
                                    child: CircularProgressIndicator(
                                        color: Colors.white, strokeWidth: 2),
                                  )
                                : Text(
                                    'Verify',
                                    style: GoogleFonts.outfit(
                                        color: Colors.white, fontWeight: FontWeight.w700),
                                  ),
                          ),
                        ),
                        const SizedBox(width: 6),
                        SizedBox(
                          height: 48,
                          width: 48,
                          child: ElevatedButton(
                            onPressed: () => widget.onNavigateTab(4),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF10B981),
                              elevation: 0,
                              padding: EdgeInsets.zero,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                            child: const Icon(Icons.qr_code_scanner_rounded,
                                color: Colors.white, size: 22),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
            ],

            // Student vs Staff Light Pill Toggle
            if (!widget.isStudent) ...[
              Container(
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: GestureDetector(
                        onTap: () => setState(() => _selectedSegment = 0),
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 10),
                          decoration: BoxDecoration(
                            color: _selectedSegment == 0
                                ? const Color(0xFF4F46E5)
                                : Colors.transparent,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          alignment: Alignment.center,
                          child: Text(
                            'Students Overview',
                            style: GoogleFonts.outfit(
                              color: _selectedSegment == 0 ? Colors.white : const Color(0xFF64748B),
                              fontWeight: FontWeight.w700,
                              fontSize: 13,
                            ),
                          ),
                        ),
                      ),
                    ),
                    Expanded(
                      child: GestureDetector(
                        onTap: () => setState(() => _selectedSegment = 1),
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 10),
                          decoration: BoxDecoration(
                            color: _selectedSegment == 1
                                ? const Color(0xFF10B981)
                                : Colors.transparent,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          alignment: Alignment.center,
                          child: Text(
                            'Teachers & Staff',
                            style: GoogleFonts.outfit(
                              color: _selectedSegment == 1 ? Colors.white : const Color(0xFF64748B),
                              fontWeight: FontWeight.w700,
                              fontSize: 13,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
            ],

            // Live Light-Theme Campus Status Card
            Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(22),
                border: Border.all(color: const Color(0xFFE2E8F0)),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.03),
                    blurRadius: 16,
                    offset: const Offset(0, 6),
                  ),
                ],
              ),
              child: Column(
                children: [
                  Container(
                    height: 5,
                    decoration: const BoxDecoration(
                      borderRadius: BorderRadius.vertical(top: Radius.circular(21)),
                      gradient: LinearGradient(
                        colors: [Color(0xFF10B981), Color(0xFF4F46E5)],
                      ),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(18),
                    child: Column(
                      children: [
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                              decoration: BoxDecoration(
                                color: const Color(0xFFECFDF5),
                                borderRadius: BorderRadius.circular(20),
                                border: Border.all(color: const Color(0xFFA7F3D0)),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(Icons.sensors_rounded,
                                      color: Color(0xFF059669), size: 14),
                                  const SizedBox(width: 5),
                                  Text(
                                    'LIVE CAMPUS PULSE',
                                    style: GoogleFonts.poppins(
                                      color: const Color(0xFF047857),
                                      fontSize: 10,
                                      fontWeight: FontWeight.w700,
                                      letterSpacing: 0.8,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const Spacer(),
                            Text(
                              DateFormat('dd MMM, hh:mm a').format(DateTime.now()),
                              style: GoogleFonts.poppins(
                                color: const Color(0xFF64748B),
                                fontSize: 11.5,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 18),
                        Row(
                          children: [
                            _buildLightPulseStat(
                              value: inside,
                              label: 'INSIDE CAMPUS',
                              color: const Color(0xFF059669),
                              bgColor: const Color(0xFFECFDF5),
                            ),
                            const SizedBox(width: 10),
                            _buildLightPulseStat(
                              value: out,
                              label: 'OUTSIDE NOW',
                              color: const Color(0xFFD97706),
                              bgColor: const Color(0xFFFEF3C7),
                            ),
                            const SizedBox(width: 10),
                            _buildLightPulseStat(
                              value: pending,
                              label: 'PENDING',
                              color: const Color(0xFF4F46E5),
                              bgColor: const Color(0xFFEEF2FF),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            // Overdue Light Alert Banner
            if (overdue > 0) ...[
              const SizedBox(height: 14),
              ScaleTransition(
                scale: _pulseAnim,
                child: InkWell(
                  onTap: () => widget.onNavigateTab(1),
                  borderRadius: BorderRadius.circular(18),
                  child: Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFF1F2),
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: const Color(0xFFFECDD3), width: 1.5),
                    ),
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: const Color(0xFFE11D48),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Icon(Icons.warning_amber_rounded,
                              color: Colors.white, size: 22),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Overdue Return Alert ($overdue)',
                                style: GoogleFonts.outfit(
                                  color: const Color(0xFF9F1239),
                                  fontWeight: FontWeight.w800,
                                  fontSize: 14,
                                ),
                              ),
                              Text(
                                'Tap to inspect active passes past expected return time.',
                                style: GoogleFonts.poppins(
                                  color: const Color(0xFFBE123C),
                                  fontSize: 11.5,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const Icon(Icons.chevron_right_rounded, color: Color(0xFFE11D48)),
                      ],
                    ),
                  ),
                ),
              ),
            ],

            const SizedBox(height: 18),
            Text(
              'Quick Modules',
              style: GoogleFonts.outfit(
                color: const Color(0xFF0F172A),
                fontSize: 16,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 10),

            GridView.count(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisCount: 2,
              crossAxisSpacing: 12,
              mainAxisSpacing: 12,
              childAspectRatio: 1.45,
              children: [
                _buildModuleKpiTile(
                  title: 'Live Outside',
                  value: '$out',
                  subtitle: 'Active campus exits',
                  icon: Icons.directions_run_rounded,
                  accent: const Color(0xFFD97706),
                  bgTint: const Color(0xFFFEF3C7),
                  onTap: () => widget.onNavigateTab(widget.isStudent ? 3 : 1),
                ),
                _buildModuleKpiTile(
                  title: 'Pending Queue',
                  value: '$pending',
                  subtitle: 'Awaiting approval',
                  icon: Icons.pending_actions_rounded,
                  accent: const Color(0xFF4F46E5),
                  bgTint: const Color(0xFFEEF2FF),
                  onTap: () => widget.onNavigateTab(widget.isStudent ? 3 : 2),
                ),
                _buildModuleKpiTile(
                  title: widget.isStudent ? 'Request Pass' : 'Issue Pass',
                  value: 'QR',
                  subtitle: 'Generate Pass & QR',
                  icon: Icons.qr_code_2_rounded,
                  accent: const Color(0xFF059669),
                  bgTint: const Color(0xFFECFDF5),
                  onTap: widget.onIssuePass,
                ),
                if (widget.isAdmin || widget.isSecurity)
                  _buildModuleKpiTile(
                    title: 'Security Scan',
                    value: 'SCAN',
                    subtitle: 'QR / Pass No verify',
                    icon: Icons.qr_code_scanner_rounded,
                    accent: const Color(0xFF0284C7),
                    bgTint: const Color(0xFFE0F2FE),
                    onTap: () => widget.onNavigateTab(4),
                  )
                else
                  _buildModuleKpiTile(
                    title: 'Overdue Alerts',
                    value: '$overdue',
                    subtitle: overdue > 0 ? 'Needs attention' : 'All on schedule',
                    icon: Icons.timer_off_rounded,
                    accent: overdue > 0 ? const Color(0xFFE11D48) : const Color(0xFF64748B),
                    bgTint: overdue > 0 ? const Color(0xFFFFF1F2) : const Color(0xFFF1F5F9),
                    onTap: () => widget.onNavigateTab(widget.isStudent ? 3 : 1),
                  ),
              ],
            ),

            if (_recentPasses.isNotEmpty) ...[
              const SizedBox(height: 20),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Recent Gate Passes',
                    style: GoogleFonts.outfit(
                      color: const Color(0xFF0F172A),
                      fontSize: 16,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  TextButton(
                    onPressed: () => widget.onNavigateTab(3),
                    child: Text(
                      'View All',
                      style: GoogleFonts.poppins(
                        color: const Color(0xFF4F46E5),
                        fontWeight: FontWeight.w700,
                        fontSize: 12.5,
                      ),
                    ),
                  ),
                ],
              ),
              ..._recentPasses.take(4).map((pass) {
                final isStu = pass['requestType'] == 'STUDENT';
                final personName = isStu
                    ? ((pass['student'] as Map?)?['user']?['name'] ?? 'Student')
                    : ((pass['requester'] as Map?)?['name'] ?? 'Staff Member');
                final slip = (pass['slipNumber'] ?? '-').toString();
                final status = (pass['status'] ?? 'PENDING').toString().toUpperCase();
                final meta = getGatePassStatusMeta(status);

                return Container(
                  margin: const EdgeInsets.only(bottom: 10),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: ListTile(
                    onTap: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (_) => GatePassViewScreen(
                            pass: pass,
                            isStudentTab: isStu,
                            statusColor: meta.color,
                            userRole: widget.userRole,
                          ),
                        ),
                      ).then((_) => _fetchStats());
                    },
                    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                    leading: Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: meta.bgColor,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Icon(meta.icon, color: meta.color, size: 20),
                    ),
                    title: Text(
                      personName.toString(),
                      style: GoogleFonts.outfit(
                        fontWeight: FontWeight.w700,
                        fontSize: 14.5,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    subtitle: Text(
                      '$slip  •  ${pass['reason'] ?? ''}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.poppins(fontSize: 11.5, color: const Color(0xFF64748B)),
                    ),
                    trailing: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: meta.bgColor,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: meta.borderColor),
                      ),
                      child: Text(
                        status,
                        style: GoogleFonts.poppins(
                          color: meta.color,
                          fontSize: 9.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                );
              }),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildLightPulseStat({
    required int value,
    required String label,
    required Color color,
    required Color bgColor,
  }) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
        decoration: BoxDecoration(
          color: bgColor,
          borderRadius: BorderRadius.circular(14),
        ),
        child: Column(
          children: [
            Text(
              '$value',
              style: GoogleFonts.outfit(
                color: color,
                fontSize: 26,
                fontWeight: FontWeight.w900,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              textAlign: TextAlign.center,
              style: GoogleFonts.poppins(
                color: color.withOpacity(0.85),
                fontSize: 9,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildModuleKpiTile({
    required String title,
    required String value,
    required String subtitle,
    required IconData icon,
    required Color accent,
    required Color bgTint,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: bgTint,
                    borderRadius: BorderRadius.circular(11),
                  ),
                  child: Icon(icon, color: accent, size: 20),
                ),
                Text(
                  value,
                  style: GoogleFonts.outfit(
                    color: accent,
                    fontWeight: FontWeight.w900,
                    fontSize: value.length > 2 ? 15 : 22,
                  ),
                ),
              ],
            ),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: GoogleFonts.outfit(
                    color: const Color(0xFF0F172A),
                    fontWeight: FontWeight.w800,
                    fontSize: 13.5,
                  ),
                ),
                Text(
                  subtitle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.poppins(
                    color: const Color(0xFF64748B),
                    fontSize: 10.5,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

// ---------------------------------------------------------
// Tab 2: Live List (Currently Outside Campus)
// ---------------------------------------------------------
class _LiveListTab extends StatefulWidget {
  final bool isStudent;
  final bool canManage;
  final String? userRole;
  final VoidCallback onDataChanged;

  const _LiveListTab({
    super.key,
    required this.isStudent,
    required this.canManage,
    this.userRole,
    required this.onDataChanged,
  });

  @override
  State<_LiveListTab> createState() => _LiveListTabState();
}

class _LiveListTabState extends State<_LiveListTab> {
  bool _loading = true;
  List<dynamic> _activePasses = [];
  int _filterIdx = 0; // 0 = Students, 1 = Staff

  @override
  void initState() {
    super.initState();
    _fetchLiveList();
  }

  Future<void> _fetchLiveList() async {
    setState(() => _loading = true);
    try {
      final res = await ApiService.getGatePasses(status: 'ACTIVE', limit: 250);
      if (mounted) {
        setState(() {
          _activePasses = res['data'] ?? [];
          _loading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _markReturned(String id) async {
    final res = await ApiService.updateGatePass(id, {'status': 'COMPLETED'});
    if (!mounted) return;
    if (res['success'] == true) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Marked as Safely Returned!'),
          backgroundColor: Color(0xFF059669),
          behavior: SnackBarBehavior.floating,
        ),
      );
      widget.onDataChanged();
      _fetchLiveList();
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(res['message'] ?? 'Update failed'),
          backgroundColor: const Color(0xFFE11D48),
        ),
      );
    }
  }

  String _fmtTime(dynamic raw) {
    if (raw == null || raw.toString().isEmpty) return '--';
    try {
      return DateFormat('hh:mm a').format(DateTime.parse(raw.toString()).toLocal());
    } catch (_) {
      return raw.toString();
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF4F46E5)));
    }

    final isStudentTab = widget.isStudent || _filterIdx == 0;
    final filtered = _activePasses.where((p) => (p['requestType'] == 'STUDENT') == isStudentTab).toList();

    return Column(
      children: [
        if (!widget.isStudent)
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
            child: Row(
              children: [
                Expanded(
                  child: GestureDetector(
                    onTap: () => setState(() => _filterIdx = 0),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      decoration: BoxDecoration(
                        color: _filterIdx == 0 ? const Color(0xFF4F46E5) : const Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: _filterIdx == 0 ? const Color(0xFF4F46E5) : const Color(0xFFE2E8F0),
                        ),
                      ),
                      alignment: Alignment.center,
                      child: Text(
                        'Students (${_activePasses.where((p) => p['requestType'] == 'STUDENT').length})',
                        style: GoogleFonts.outfit(
                          color: _filterIdx == 0 ? Colors.white : const Color(0xFF475569),
                          fontWeight: FontWeight.w700,
                          fontSize: 13,
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: GestureDetector(
                    onTap: () => setState(() => _filterIdx = 1),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      decoration: BoxDecoration(
                        color: _filterIdx == 1 ? const Color(0xFF4F46E5) : const Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: _filterIdx == 1 ? const Color(0xFF4F46E5) : const Color(0xFFE2E8F0),
                        ),
                      ),
                      alignment: Alignment.center,
                      child: Text(
                        'Staff (${_activePasses.where((p) => p['requestType'] != 'STUDENT').length})',
                        style: GoogleFonts.outfit(
                          color: _filterIdx == 1 ? Colors.white : const Color(0xFF475569),
                          fontWeight: FontWeight.w700,
                          fontSize: 13,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          color: const Color(0xFFFEF3C7),
          child: Row(
            children: [
              const Icon(Icons.directions_run_rounded, color: Color(0xFFB45309), size: 17),
              const SizedBox(width: 8),
              Text(
                '${filtered.length} ${isStudentTab ? 'student(s)' : 'staff member(s)'} currently OUTSIDE campus',
                style: GoogleFonts.poppins(
                  color: const Color(0xFF92400E),
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _fetchLiveList,
            color: const Color(0xFF4F46E5),
            child: filtered.isEmpty
                ? ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    children: [
                      const SizedBox(height: 80),
                      Center(
                        child: Column(
                          children: [
                            Container(
                              padding: const EdgeInsets.all(24),
                              decoration: const BoxDecoration(
                                color: Color(0xFFECFDF5),
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(Icons.verified_user_rounded,
                                  size: 54, color: Color(0xFF10B981)),
                            ),
                            const SizedBox(height: 16),
                            Text(
                              'All Clear on Campus',
                              style: GoogleFonts.outfit(
                                color: const Color(0xFF0F172A),
                                fontSize: 20,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              'No active outside passes right now.',
                              style: GoogleFonts.poppins(color: const Color(0xFF64748B), fontSize: 13),
                            ),
                          ],
                        ),
                      ),
                    ],
                  )
                : ListView.builder(
                    padding: const EdgeInsets.fromLTRB(16, 14, 16, 96),
                    itemCount: filtered.length,
                    itemBuilder: (context, index) {
                      final pass = filtered[index];
                      final name = isStudentTab
                          ? ((pass['student'] as Map?)?['user']?['name'] ?? 'Student')
                          : ((pass['requester'] as Map?)?['name'] ?? 'Staff');
                      final dept = isStudentTab
                          ? 'Class ${(pass['student'] as Map?)?['class']?['name'] ?? ''} ${(pass['student'] as Map?)?['class']?['section'] ?? ''}'
                          : 'Staff Member';
                      final slip = (pass['slipNumber'] ?? '-').toString();
                      final exitTime = _fmtTime(pass['actualExitTime'] ?? pass['exitTime']);
                      final expectedStr = pass['expectedReturnTime']?.toString();
                      bool isOverdue = false;
                      if (expectedStr != null && expectedStr.isNotEmpty) {
                        try {
                          isOverdue = DateTime.parse(expectedStr).isBefore(DateTime.now());
                        } catch (_) {}
                      }

                      return Container(
                        margin: const EdgeInsets.only(bottom: 12),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(
                            color: isOverdue ? const Color(0xFFFCA5A5) : const Color(0xFFE2E8F0),
                            width: isOverdue ? 1.5 : 1,
                          ),
                        ),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(18),
                          onTap: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => GatePassViewScreen(
                                  pass: pass,
                                  isStudentTab: isStudentTab,
                                  statusColor: const Color(0xFFD97706),
                                  userRole: widget.userRole,
                                ),
                              ),
                            ).then((_) => _fetchLiveList());
                          },
                          child: Padding(
                            padding: const EdgeInsets.all(14),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFFEEF2FF),
                                        borderRadius: BorderRadius.circular(8),
                                      ),
                                      child: Text(
                                        slip,
                                        style: GoogleFonts.outfit(
                                          color: const Color(0xFF4F46E5),
                                          fontWeight: FontWeight.w800,
                                          fontSize: 11.5,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    if (isOverdue)
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFFFFF1F2),
                                          borderRadius: BorderRadius.circular(8),
                                          border: Border.all(color: const Color(0xFFFECDD3)),
                                        ),
                                        child: Text(
                                          'OVERDUE',
                                          style: GoogleFonts.poppins(
                                            color: const Color(0xFFE11D48),
                                            fontSize: 9.5,
                                            fontWeight: FontWeight.w800,
                                          ),
                                        ),
                                      ),
                                    const Spacer(),
                                    IconButton(
                                      onPressed: () => printGatePassSlip(context, pass),
                                      icon: const Icon(Icons.print_rounded,
                                          color: Color(0xFF64748B), size: 20),
                                      visualDensity: VisualDensity.compact,
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  name.toString(),
                                  style: GoogleFonts.outfit(
                                    fontWeight: FontWeight.w800,
                                    fontSize: 16,
                                    color: const Color(0xFF0F172A),
                                  ),
                                ),
                                Text(
                                  '$dept  •  ${pass['reason'] ?? ''}',
                                  style: GoogleFonts.poppins(
                                    color: const Color(0xFF64748B),
                                    fontSize: 12,
                                  ),
                                ),
                                const SizedBox(height: 10),
                                Row(
                                  children: [
                                    const Icon(Icons.logout_rounded,
                                        size: 14, color: Color(0xFFD97706)),
                                    const SizedBox(width: 4),
                                    Text(
                                      'Out: $exitTime',
                                      style: GoogleFonts.poppins(
                                        fontSize: 11.5,
                                        fontWeight: FontWeight.w600,
                                        color: const Color(0xFFB45309),
                                      ),
                                    ),
                                    const Spacer(),
                                    if (widget.canManage)
                                      ElevatedButton.icon(
                                        onPressed: () => _markReturned(pass['id'].toString()),
                                        icon: const Icon(Icons.login_rounded,
                                            size: 15, color: Colors.white),
                                        label: Text(
                                          'Mark Returned',
                                          style: GoogleFonts.outfit(
                                            color: Colors.white,
                                            fontWeight: FontWeight.w700,
                                            fontSize: 12,
                                          ),
                                        ),
                                        style: ElevatedButton.styleFrom(
                                          backgroundColor: const Color(0xFF059669),
                                          elevation: 0,
                                          padding: const EdgeInsets.symmetric(
                                              horizontal: 12, vertical: 8),
                                          shape: RoundedRectangleBorder(
                                            borderRadius: BorderRadius.circular(10),
                                          ),
                                        ),
                                      ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    },
                  ),
          ),
        ),
      ],
    );
  }
}

// ---------------------------------------------------------
// Tab 3: Pending Approvals
// ---------------------------------------------------------
class _ApprovalsTab extends StatefulWidget {
  final bool isStudent;
  final bool isAdmin;
  final String? userRole;
  final VoidCallback onDataChanged;

  const _ApprovalsTab({
    super.key,
    required this.isStudent,
    this.isAdmin = false,
    this.userRole,
    required this.onDataChanged,
  });

  @override
  State<_ApprovalsTab> createState() => _ApprovalsTabState();
}

class _ApprovalsTabState extends State<_ApprovalsTab> {
  bool _loading = true;
  List<dynamic> _pendingPasses = [];

  @override
  void initState() {
    super.initState();
    _fetchPending();
  }

  Future<void> _fetchPending() async {
    setState(() => _loading = true);
    try {
      final res = await ApiService.getGatePasses(status: 'PENDING', limit: 250);
      if (mounted) {
        setState(() {
          _pendingPasses = res['data'] ?? [];
          _loading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _updateStatus(String id, String status) async {
    final res = await ApiService.updateGatePass(id, {'status': status});
    if (!mounted) return;
    if (res['success'] == true) {
      widget.onDataChanged();
      _fetchPending();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Gate Pass ${status.toLowerCase()} successfully'),
          backgroundColor: status == 'APPROVED' ? const Color(0xFF059669) : const Color(0xFFE11D48),
          behavior: SnackBarBehavior.floating,
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(res['message'] ?? 'Update failed')),
      );
    }
  }

  Future<void> _deletePass(String id) async {
    final res = await ApiService.deleteGatePass(id);
    if (!mounted) return;
    if (res['success'] == true) {
      widget.onDataChanged();
      _fetchPending();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Gate pass deleted'),
          backgroundColor: Color(0xFFE11D48),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF4F46E5)));
    }

    if (_pendingPasses.isEmpty) {
      return RefreshIndicator(
        onRefresh: _fetchPending,
        color: const Color(0xFF4F46E5),
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          children: [
            const SizedBox(height: 90),
            Center(
              child: Column(
                children: [
                  Container(
                    padding: const EdgeInsets.all(24),
                    decoration: const BoxDecoration(
                      color: Color(0xFFEEF2FF),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.task_alt_rounded, size: 54, color: Color(0xFF4F46E5)),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'All Cleared!',
                    style: GoogleFonts.outfit(
                      color: const Color(0xFF0F172A),
                      fontSize: 20,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'No pending gate pass requests awaiting approval.',
                    style: GoogleFonts.poppins(color: const Color(0xFF64748B), fontSize: 13),
                  ),
                ],
              ),
            ),
          ],
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: _fetchPending,
      color: const Color(0xFF4F46E5),
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 96),
        itemCount: _pendingPasses.length,
        itemBuilder: (context, index) {
          final pass = _pendingPasses[index];
          final isStudent = pass['requestType'] == 'STUDENT';
          final name = isStudent
              ? ((pass['student'] as Map?)?['user']?['name'] ?? 'Student')
              : ((pass['requester'] as Map?)?['name'] ?? 'Staff Member');
          final dept = isStudent
              ? 'Class ${(pass['student'] as Map?)?['class']?['name'] ?? ''}'
              : 'Staff Member';
          final slip = (pass['slipNumber'] ?? '-').toString();

          return Container(
            margin: const EdgeInsets.only(bottom: 12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Padding(
              padding: const EdgeInsets.all(15),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: const Color(0xFFEEF2FF),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          slip,
                          style: GoogleFonts.outfit(
                            color: const Color(0xFF4F46E5),
                            fontWeight: FontWeight.w800,
                            fontSize: 11.5,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFFFBEB),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(color: const Color(0xFFFDE68A)),
                        ),
                        child: Text(
                          'PENDING APPROVAL',
                          style: GoogleFonts.poppins(
                            color: const Color(0xFFB45309),
                            fontSize: 9.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      const Spacer(),
                      IconButton(
                        onPressed: () {
                          Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => GatePassViewScreen(
                                pass: pass,
                                isStudentTab: isStudent,
                                statusColor: const Color(0xFFB45309),
                                userRole: widget.userRole,
                              ),
                            ),
                          ).then((_) => _fetchPending());
                        },
                        icon: const Icon(Icons.qr_code_2_rounded, color: Color(0xFF4F46E5)),
                        visualDensity: VisualDensity.compact,
                        tooltip: 'View QR Pass',
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    name.toString(),
                    style: GoogleFonts.outfit(
                      fontWeight: FontWeight.w800,
                      fontSize: 16,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  Text(
                    dept,
                    style: GoogleFonts.poppins(color: const Color(0xFF64748B), fontSize: 12),
                  ),
                  const SizedBox(height: 10),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Reason: ${pass['reason'] ?? 'Not specified'}',
                          style: GoogleFonts.poppins(
                            fontSize: 12.5,
                            color: const Color(0xFF334155),
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        if ((pass['destination'] ?? '').toString().isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Text(
                              'Destination: ${pass['destination']}',
                              style: GoogleFonts.poppins(fontSize: 11.5, color: const Color(0xFF64748B)),
                            ),
                          ),
                      ],
                    ),
                  ),
                  if (widget.isAdmin) ...[
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        IconButton(
                          onPressed: () => _deletePass(pass['id'].toString()),
                          icon: const Icon(Icons.delete_outline_rounded, color: Color(0xFFE11D48)),
                          tooltip: 'Delete',
                        ),
                        const SizedBox(width: 4),
                        Expanded(
                          child: OutlinedButton(
                            onPressed: () => _updateStatus(pass['id'].toString(), 'REJECTED'),
                            style: OutlinedButton.styleFrom(
                              foregroundColor: const Color(0xFFE11D48),
                              side: const BorderSide(color: Color(0xFFFECDD3)),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                              padding: const EdgeInsets.symmetric(vertical: 11),
                            ),
                            child: Text('Reject', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: ElevatedButton.icon(
                            onPressed: () => _updateStatus(pass['id'].toString(), 'APPROVED'),
                            icon: const Icon(Icons.check_rounded, size: 17, color: Colors.white),
                            label: Text('Approve',
                                style: GoogleFonts.outfit(
                                    color: Colors.white, fontWeight: FontWeight.w700)),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF059669),
                              elevation: 0,
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                              padding: const EdgeInsets.symmetric(vertical: 11),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

// ---------------------------------------------------------
// Tab 4: All Passes / Search (Name + Pass Number + Status Chips)
// ---------------------------------------------------------
class _HistorySearchTab extends StatefulWidget {
  final bool isStudent;
  final bool isAdmin;
  final String? userRole;
  final VoidCallback onDataChanged;

  const _HistorySearchTab({
    super.key,
    required this.isStudent,
    this.isAdmin = false,
    this.userRole,
    required this.onDataChanged,
  });

  @override
  State<_HistorySearchTab> createState() => _HistorySearchTabState();
}

class _HistorySearchTabState extends State<_HistorySearchTab> {
  final TextEditingController _searchCtrl = TextEditingController();
  bool _loading = true;
  List<dynamic> _allPasses = [];
  String _statusFilter = 'ALL';

  @override
  void initState() {
    super.initState();
    _fetchHistory();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _fetchHistory() async {
    setState(() => _loading = true);
    try {
      final res = await ApiService.getGatePasses(limit: 250);
      if (mounted) {
        setState(() {
          _allPasses = res['data'] ?? [];
          _loading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _deletePass(String id) async {
    final res = await ApiService.deleteGatePass(id);
    if (!mounted) return;
    if (res['success'] == true) {
      widget.onDataChanged();
      _fetchHistory();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Gate pass deleted'),
          backgroundColor: Color(0xFFE11D48),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF4F46E5)));
    }

    final q = _searchCtrl.text.trim().toLowerCase();
    final filtered = _allPasses.where((pass) {
      final st = (pass['status'] ?? '').toString().toUpperCase();
      if (_statusFilter != 'ALL' && st != _statusFilter) return false;
      if (q.isEmpty) return true;
      final isStudent = pass['requestType'] == 'STUDENT';
      final name = (isStudent
              ? (pass['student']?['user']?['name'] ?? '')
              : (pass['requester']?['name'] ?? ''))
          .toString()
          .toLowerCase();
      final slip = (pass['slipNumber'] ?? '').toString().toLowerCase();
      final reason = (pass['reason'] ?? '').toString().toLowerCase();
      return name.contains(q) || slip.contains(q) || reason.contains(q);
    }).toList();

    final filterChips = [
      {'key': 'ALL', 'label': 'All'},
      {'key': 'APPROVED', 'label': 'Approved'},
      {'key': 'ACTIVE', 'label': 'Outside'},
      {'key': 'PENDING', 'label': 'Pending'},
      {'key': 'COMPLETED', 'label': 'Returned'},
      {'key': 'REJECTED', 'label': 'Rejected'},
    ];

    return Column(
      children: [
        Container(
          color: Colors.white,
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
          child: Column(
            children: [
              TextField(
                controller: _searchCtrl,
                onChanged: (_) => setState(() {}),
                decoration: InputDecoration(
                  hintText: 'Search student, Pass No (GP-...), or reason...',
                  hintStyle: GoogleFonts.poppins(color: const Color(0xFF94A3B8), fontSize: 12.5),
                  prefixIcon: const Icon(Icons.search_rounded, color: Color(0xFF64748B)),
                  suffixIcon: _searchCtrl.text.isNotEmpty
                      ? IconButton(
                          icon: const Icon(Icons.clear_rounded, size: 18),
                          onPressed: () {
                            _searchCtrl.clear();
                            setState(() {});
                          },
                        )
                      : null,
                  filled: true,
                  fillColor: const Color(0xFFF8FAFC),
                  contentPadding: const EdgeInsets.symmetric(vertical: 12),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: const BorderSide(color: Color(0xFF4F46E5)),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              SizedBox(
                height: 34,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: filterChips.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 8),
                  itemBuilder: (context, idx) {
                    final chip = filterChips[idx];
                    final active = _statusFilter == chip['key'];
                    return GestureDetector(
                      onTap: () => setState(() => _statusFilter = chip['key']!),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                        decoration: BoxDecoration(
                          color: active ? const Color(0xFF4F46E5) : const Color(0xFFF8FAFC),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                            color: active ? const Color(0xFF4F46E5) : const Color(0xFFE2E8F0),
                          ),
                        ),
                        child: Text(
                          chip['label']!,
                          style: GoogleFonts.poppins(
                            color: active ? Colors.white : const Color(0xFF475569),
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _fetchHistory,
            color: const Color(0xFF4F46E5),
            child: filtered.isEmpty
                ? ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    children: [
                      const SizedBox(height: 80),
                      Center(
                        child: Text(
                          'No Gate Passes Found',
                          style: GoogleFonts.outfit(
                            color: const Color(0xFF64748B),
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
                  )
                : ListView.builder(
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 96),
                    itemCount: filtered.length,
                    itemBuilder: (context, index) {
                      final pass = filtered[index];
                      final isStudent = pass['requestType'] == 'STUDENT';
                      final name = isStudent
                          ? ((pass['student'] as Map?)?['user']?['name'] ?? 'Student')
                          : ((pass['requester'] as Map?)?['name'] ?? 'Staff Member');
                      final slip = (pass['slipNumber'] ?? '-').toString();
                      final status = (pass['status'] ?? 'PENDING').toString().toUpperCase();
                      final meta = getGatePassStatusMeta(status);
                      final date = pass['createdAt'] != null
                          ? DateFormat('dd MMM, hh:mm a')
                              .format(DateTime.parse(pass['createdAt']).toLocal())
                          : '--';

                      return Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: ListTile(
                          onTap: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => GatePassViewScreen(
                                  pass: pass,
                                  isStudentTab: isStudent,
                                  statusColor: meta.color,
                                  userRole: widget.userRole,
                                ),
                              ),
                            ).then((_) => _fetchHistory());
                          },
                          contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                          leading: Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: meta.bgColor,
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Icon(Icons.qr_code_2_rounded, color: meta.color, size: 22),
                          ),
                          title: Row(
                            children: [
                              Expanded(
                                child: Text(
                                  name.toString(),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: GoogleFonts.outfit(
                                    fontWeight: FontWeight.w800,
                                    fontSize: 14.5,
                                    color: const Color(0xFF0F172A),
                                  ),
                                ),
                              ),
                              const SizedBox(width: 6),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                                decoration: BoxDecoration(
                                  color: meta.bgColor,
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(color: meta.borderColor),
                                ),
                                child: Text(
                                  status,
                                  style: GoogleFonts.poppins(
                                    color: meta.color,
                                    fontSize: 9,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          subtitle: Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Text(
                              '$slip  •  $date',
                              style: GoogleFonts.poppins(
                                fontSize: 11.5,
                                color: const Color(0xFF64748B),
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                          trailing: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              if (status == 'APPROVED' || status == 'ACTIVE' || status == 'COMPLETED')
                                IconButton(
                                  icon: const Icon(Icons.print_rounded,
                                      size: 20, color: Color(0xFF4F46E5)),
                                  onPressed: () => printGatePassSlip(context, pass),
                                  visualDensity: VisualDensity.compact,
                                  tooltip: 'Print Pass',
                                ),
                              if (widget.isAdmin)
                                IconButton(
                                  icon: const Icon(Icons.delete_outline_rounded,
                                      size: 20, color: Color(0xFFE11D48)),
                                  onPressed: () => _deletePass(pass['id'].toString()),
                                  visualDensity: VisualDensity.compact,
                                  tooltip: 'Delete',
                                ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
          ),
        ),
      ],
    );
  }
}

// ---------------------------------------------------------
// Tab 5: Security QR Scanner & Pass Number Verifier
// ---------------------------------------------------------
class _QRScannerTab extends StatefulWidget {
  final String? userRole;
  final bool isAdmin;
  final VoidCallback onStatusChanged;

  const _QRScannerTab({
    this.userRole,
    required this.isAdmin,
    required this.onStatusChanged,
  });

  @override
  State<_QRScannerTab> createState() => _QRScannerTabState();
}

class _QRScannerTabState extends State<_QRScannerTab> with SingleTickerProviderStateMixin {
  bool _isProcessing = false;
  bool _torchOn = false;
  final TextEditingController _manualCodeCtrl = TextEditingController();
  final MobileScannerController _cameraController = MobileScannerController(
    detectionSpeed: DetectionSpeed.noDuplicates,
    facing: CameraFacing.back,
  );
  late AnimationController _scanLineCtrl;

  @override
  void initState() {
    super.initState();
    _scanLineCtrl = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 2),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _cameraController.dispose();
    _scanLineCtrl.dispose();
    _manualCodeCtrl.dispose();
    super.dispose();
  }

  void _onDetect(BarcodeCapture capture) {
    if (_isProcessing) return;
    final barcodes = capture.barcodes;
    if (barcodes.isEmpty) return;
    final raw = barcodes.first.rawValue;
    if (raw != null && raw.trim().isNotEmpty) {
      _verifyAndProcessCode(raw.trim());
    }
  }

  Future<void> _verifyAndProcessCode(String code) async {
    if (_isProcessing || code.trim().isEmpty) return;
    setState(() => _isProcessing = true);

    try {
      final res = await ApiService.lookupGatePassByCode(code);
      if (!mounted) return;

      if (res['success'] == true && res['data'] is Map) {
        _manualCodeCtrl.clear();
        await showGatePassVerificationModal(
          context: context,
          pass: Map<String, dynamic>.from(res['data']),
          isAdmin: widget.isAdmin,
          canGateManage: true,
          userRole: widget.userRole,
          onUpdated: widget.onStatusChanged,
        );
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(res['message'] ?? 'No Gate Pass found for "$code"'),
            backgroundColor: const Color(0xFFE11D48),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Verification error: $e'), backgroundColor: const Color(0xFFE11D48)),
        );
      }
    } finally {
      Future.delayed(const Duration(milliseconds: 900), () {
        if (mounted) setState(() => _isProcessing = false);
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        // Top Camera Viewfinder Section
        Expanded(
          child: Container(
            margin: const EdgeInsets.fromLTRB(16, 14, 16, 10),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: const Color(0xFFE2E8F0)),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.05),
                  blurRadius: 16,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(23),
              child: Stack(
                children: [
                  MobileScanner(
                    controller: _cameraController,
                    onDetect: _onDetect,
                  ),
                  // Top Light Controls Strip inside camera
                  Positioned(
                    top: 14,
                    left: 14,
                    right: 14,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.92),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.qr_code_scanner_rounded,
                              color: Color(0xFF4F46E5), size: 20),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'Align Gate Pass QR inside box',
                              style: GoogleFonts.outfit(
                                color: const Color(0xFF0F172A),
                                fontWeight: FontWeight.w700,
                                fontSize: 13,
                              ),
                            ),
                          ),
                          IconButton(
                            onPressed: () {
                              _cameraController.toggleTorch();
                              setState(() => _torchOn = !_torchOn);
                            },
                            icon: Icon(
                              _torchOn ? Icons.flash_on_rounded : Icons.flash_off_rounded,
                              color: _torchOn ? const Color(0xFFD97706) : const Color(0xFF475569),
                              size: 20,
                            ),
                            visualDensity: VisualDensity.compact,
                            tooltip: 'Toggle Flash',
                          ),
                          IconButton(
                            onPressed: () => _cameraController.switchCamera(),
                            icon: const Icon(Icons.cameraswitch_rounded,
                                color: Color(0xFF475569), size: 20),
                            visualDensity: VisualDensity.compact,
                            tooltip: 'Switch Camera',
                          ),
                        ],
                      ),
                    ),
                  ),

                  // Crisp Viewfinder Frame + Animated Laser
                  Center(
                    child: SizedBox(
                      height: 220,
                      width: 220,
                      child: Stack(
                        children: [
                          Container(
                            decoration: BoxDecoration(
                              border: Border.all(color: const Color(0xFF10B981), width: 3),
                              borderRadius: BorderRadius.circular(22),
                            ),
                          ),
                          AnimatedBuilder(
                            animation: _scanLineCtrl,
                            builder: (context, child) {
                              return Positioned(
                                top: 10 + (_scanLineCtrl.value * 195),
                                left: 12,
                                right: 12,
                                child: Container(
                                  height: 3,
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF10B981),
                                    borderRadius: BorderRadius.circular(2),
                                    boxShadow: [
                                      BoxShadow(
                                        color: const Color(0xFF10B981).withOpacity(0.7),
                                        blurRadius: 10,
                                        spreadRadius: 1,
                                      ),
                                    ],
                                  ),
                                ),
                              );
                            },
                          ),
                        ],
                      ),
                    ),
                  ),

                  if (_isProcessing)
                    Container(
                      color: Colors.white.withOpacity(0.85),
                      child: Center(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const CircularProgressIndicator(color: Color(0xFF4F46E5)),
                            const SizedBox(height: 12),
                            Text(
                              'Verifying Gate Pass...',
                              style: GoogleFonts.outfit(
                                color: const Color(0xFF0F172A),
                                fontWeight: FontWeight.w700,
                                fontSize: 15,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),

        // Bottom Light-Theme Manual Pass Number Verifier
        SafeArea(
          bottom: true,
          top: false,
          child: Container(
            margin: const EdgeInsets.fromLTRB(16, 4, 16, 14),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Or Verify by Gate Pass Number',
                  style: GoogleFonts.outfit(
                    color: const Color(0xFF0F172A),
                    fontWeight: FontWeight.w800,
                    fontSize: 13.5,
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _manualCodeCtrl,
                        textCapitalization: TextCapitalization.characters,
                        onSubmitted: _verifyAndProcessCode,
                        decoration: InputDecoration(
                          hintText: 'e.g. GP-482910 or 482910',
                          hintStyle: GoogleFonts.poppins(
                              color: const Color(0xFF94A3B8), fontSize: 12.5),
                          prefixIcon: const Icon(Icons.confirmation_number_outlined,
                              color: Color(0xFF4F46E5), size: 19),
                          filled: true,
                          fillColor: const Color(0xFFF8FAFC),
                          contentPadding: const EdgeInsets.symmetric(vertical: 12),
                          enabledBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                          ),
                          focusedBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide: const BorderSide(color: Color(0xFF4F46E5)),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    SizedBox(
                      height: 48,
                      child: ElevatedButton.icon(
                        onPressed: _isProcessing
                            ? null
                            : () => _verifyAndProcessCode(_manualCodeCtrl.text),
                        icon: const Icon(Icons.verified_user_rounded,
                            color: Colors.white, size: 18),
                        label: Text(
                          'Verify Pass',
                          style: GoogleFonts.outfit(
                            color: Colors.white,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF4F46E5),
                          elevation: 0,
                          padding: const EdgeInsets.symmetric(horizontal: 14),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

// ---------------------------------------------------------
// Shared Light-Theme Security Verification Sheet
// ---------------------------------------------------------
Future<void> showGatePassVerificationModal({
  required BuildContext context,
  required Map<String, dynamic> pass,
  required bool isAdmin,
  required bool canGateManage,
  String? userRole,
  required VoidCallback onUpdated,
}) async {
  final isStudent = (pass['requestType'] ?? 'STUDENT') == 'STUDENT';
  final name = isStudent
      ? ((pass['student'] as Map?)?['user']?['name'] ?? 'Student')
      : ((pass['requester'] as Map?)?['name'] ?? 'Staff Member');
  final classLabel = isStudent && pass['student']?['class'] != null
      ? 'Class ${pass['student']['class']['name'] ?? ''} ${pass['student']['class']['section'] ?? ''}'
      : 'Staff Member';
  final photoRaw = isStudent
      ? (pass['student'] as Map?)?['user']?['photoUrl']
      : (pass['requester'] as Map?)?['photoUrl'];
  final photoUrl = (photoRaw != null && photoRaw.toString().isNotEmpty)
      ? ApiService.getImageUrl(photoRaw.toString())
      : '';
  final slipNumber = (pass['slipNumber'] ?? '-').toString();
  final status = (pass['status'] ?? 'PENDING').toString().toUpperCase();
  final meta = getGatePassStatusMeta(status);

  await showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) {
      bool busy = false;
      return StatefulBuilder(
        builder: (ctx, setSheetState) {
          Future<void> applyStatus(String nextStatus) async {
            setSheetState(() => busy = true);
            final res = await ApiService.updateGatePass(pass['id'].toString(), {'status': nextStatus});
            if (!ctx.mounted) return;
            Navigator.pop(ctx);
            if (res['success'] == true) {
              onUpdated();
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text('Pass $slipNumber updated to $nextStatus'),
                  backgroundColor: const Color(0xFF059669),
                  behavior: SnackBarBehavior.floating,
                ),
              );
            } else {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text(res['message'] ?? 'Update failed'),
                  backgroundColor: const Color(0xFFE11D48),
                ),
              );
            }
          }

          return SafeArea(
            bottom: true,
            child: Container(
              decoration: const BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
              ),
              padding: const EdgeInsets.fromLTRB(20, 14, 20, 20),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 44,
                    height: 4,
                    decoration: BoxDecoration(
                      color: const Color(0xFFCBD5E1),
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                        decoration: BoxDecoration(
                          color: const Color(0xFFEEF2FF),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: const Color(0xFFC7D2FE)),
                        ),
                        child: Text(
                          slipNumber,
                          style: GoogleFonts.outfit(
                            color: const Color(0xFF4F46E5),
                            fontWeight: FontWeight.w900,
                            fontSize: 13.5,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                          decoration: BoxDecoration(
                            color: meta.bgColor,
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(color: meta.borderColor),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(meta.icon, size: 14, color: meta.color),
                              const SizedBox(width: 5),
                              Flexible(
                                child: Text(
                                  meta.label,
                                  overflow: TextOverflow.ellipsis,
                                  style: GoogleFonts.poppins(
                                    color: meta.color,
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      CircleAvatar(
                        radius: 28,
                        backgroundColor: const Color(0xFFEEF2FF),
                        backgroundImage: photoUrl.isNotEmpty ? NetworkImage(photoUrl) : null,
                        child: photoUrl.isEmpty
                            ? Text(
                                name.toString().isNotEmpty ? name.toString()[0].toUpperCase() : 'G',
                                style: GoogleFonts.outfit(
                                  color: const Color(0xFF4F46E5),
                                  fontWeight: FontWeight.w800,
                                  fontSize: 22,
                                ),
                              )
                            : null,
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              name.toString(),
                              style: GoogleFonts.outfit(
                                fontWeight: FontWeight.w800,
                                fontSize: 18,
                                color: const Color(0xFF0F172A),
                              ),
                            ),
                            Text(
                              classLabel,
                              style: GoogleFonts.poppins(
                                color: const Color(0xFF64748B),
                                fontSize: 12.5,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Reason: ${pass['reason'] ?? 'Not specified'}',
                          style: GoogleFonts.poppins(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w600,
                            color: const Color(0xFF1E293B),
                          ),
                        ),
                        if ((pass['destination'] ?? '').toString().isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Text(
                              'Destination: ${pass['destination']}',
                              style: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF64748B)),
                            ),
                          ),
                        if (pass['approvedBy'] is Map)
                          Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Text(
                              'Approved By: ${pass['approvedBy']['name'] ?? 'Admin'}',
                              style: GoogleFonts.poppins(
                                fontSize: 12,
                                color: const Color(0xFF059669),
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          onPressed: () {
                            Navigator.pop(ctx);
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => GatePassViewScreen(
                                  pass: pass,
                                  isStudentTab: isStudent,
                                  statusColor: meta.color,
                                  userRole: userRole,
                                ),
                              ),
                            );
                          },
                          style: OutlinedButton.styleFrom(
                            foregroundColor: const Color(0xFF4F46E5),
                            side: const BorderSide(color: Color(0xFFC7D2FE)),
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                          ),
                          child: Text('Full Slip', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
                        ),
                      ),
                      if (canGateManage && status == 'APPROVED') ...[
                        const SizedBox(width: 10),
                        Expanded(
                          flex: 2,
                          child: ElevatedButton.icon(
                            onPressed: busy ? null : () => applyStatus('ACTIVE'),
                            icon: const Icon(Icons.logout_rounded, color: Colors.white, size: 18),
                            label: Text(
                              busy ? 'Updating...' : 'CONFIRM GATE EXIT',
                              style: GoogleFonts.outfit(
                                  color: Colors.white, fontWeight: FontWeight.w800),
                            ),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFFD97706),
                              elevation: 0,
                              padding: const EdgeInsets.symmetric(vertical: 14),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                            ),
                          ),
                        ),
                      ] else if (canGateManage && status == 'ACTIVE') ...[
                        const SizedBox(width: 10),
                        Expanded(
                          flex: 2,
                          child: ElevatedButton.icon(
                            onPressed: busy ? null : () => applyStatus('COMPLETED'),
                            icon: const Icon(Icons.login_rounded, color: Colors.white, size: 18),
                            label: Text(
                              busy ? 'Updating...' : 'CONFIRM RETURNED IN',
                              style: GoogleFonts.outfit(
                                  color: Colors.white, fontWeight: FontWeight.w800),
                            ),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF059669),
                              elevation: 0,
                              padding: const EdgeInsets.symmetric(vertical: 14),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                            ),
                          ),
                        ),
                      ] else if (isAdmin && status == 'PENDING') ...[
                        const SizedBox(width: 10),
                        Expanded(
                          flex: 2,
                          child: ElevatedButton.icon(
                            onPressed: busy ? null : () => applyStatus('APPROVED'),
                            icon: const Icon(Icons.check_rounded, color: Colors.white, size: 18),
                            label: Text(
                              busy ? 'Approving...' : 'APPROVE PASS',
                              style: GoogleFonts.outfit(
                                  color: Colors.white, fontWeight: FontWeight.w800),
                            ),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF059669),
                              elevation: 0,
                              padding: const EdgeInsets.symmetric(vertical: 14),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ],
              ),
            ),
          );
        },
      );
    },
  );
}
