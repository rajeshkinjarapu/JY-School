import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'dart:convert';

import 'dashboard_screen.dart';
import 'examination_dashboard_screen.dart';
import 'student_exams_dashboard_screen.dart';
import 'finance_screen.dart';
import 'student_finance_dashboard_screen.dart';
import 'transport_screen.dart';
import 'modules_screen.dart';
import 'accountant_dashboard_screen.dart';
import 'security_dashboard_screen.dart';
import 'front_office_dashboard_screen.dart';
import 'teacher_finance_hub_screen.dart';
import '../services/app_permissions_service.dart';
import '../services/feature_registry.dart';

class MainLayout extends StatefulWidget {
  final int initialIndex;
  const MainLayout({super.key, this.initialIndex = 0});

  @override
  State<MainLayout> createState() => _MainLayoutState();
}

class _MainLayoutState extends State<MainLayout> with WidgetsBindingObserver {
  late int _currentIndex;
  String _userRole = '';
  Map<String, dynamic> _userData = {};
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    AppPermissionsService.instance.version.addListener(_onPermissionsChanged);
    AppPermissionsService.instance.startAutoSync();
    _currentIndex = widget.initialIndex;
    _initRole();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    AppPermissionsService.instance.version.removeListener(_onPermissionsChanged);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      AppPermissionsService.instance.refresh();
    }
  }

  void _onPermissionsChanged() {
    if (mounted) setState(() {});
  }

  Future<void> _initRole() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      final userStr = prefs.getString('user');
      if (userStr != null) {
        try {
          final decoded = jsonDecode(userStr);
          if (decoded is Map<String, dynamic>) {
            _userData = decoded;
            _userRole = _userData['role'] ?? '';
          }
        } catch (e) {
          debugPrint('Error parsing user data in MainLayout: $e');
        }
      }
      _isLoading = false;
    });
    AppPermissionsService.instance.refresh().then((_) {
      if (mounted) setState(() {});
    });
  }

  List<_DynamicNavTab> _buildDynamicTabs() {
    final isTeacher = _userRole == 'TEACHER';
    final isStudent = _userRole == 'STUDENT';
    final isAccountant = _userRole == 'ACCOUNTANT';
    final isSecurity = _userRole == 'SECURITY';
    final isFrontOffice = _userRole == 'FRONT_OFFICE';
    final isSuper = _userRole == 'SUPER_ADMIN' || _userRole == 'GROUP_CHAIRMAN';

    if (isSuper) {
      return [
        const _DynamicNavTab(key: 'tab_home', label: 'Home', icon: Icons.home_rounded, color: Color(0xFF6366F1), screen: DashboardScreen()),
        _DynamicNavTab(key: 'tab_exam', label: 'Exam', icon: Icons.assignment_rounded, color: const Color(0xFF10B981), screen: const ExaminationDashboardScreen()),
        _DynamicNavTab(key: 'tab_finance', label: 'Finance', icon: Icons.account_balance_wallet_rounded, color: const Color(0xFFF59E0B), screen: const FinanceScreen()),
        const _DynamicNavTab(key: 'tab_transport', label: 'Transport', icon: Icons.directions_bus_rounded, color: Color(0xFFEC4899), screen: TransportScreen()),
        const _DynamicNavTab(key: 'tab_more', label: 'More', icon: Icons.grid_view_rounded, color: Color(0xFF64748B), screen: ModulesScreen()),
      ];
    }

    final Map<String, String> defaultZones = isTeacher
        ? const {
            'tab_home': 'BOTTOM_NAV',
            'tab_finance': 'BOTTOM_NAV',
            'tab_exam': 'BOTTOM_NAV',
            'admissions': 'BOTTOM_NAV',
            'tab_more': 'BOTTOM_NAV',
            'mark_attendance': 'DASHBOARD',
            'my_students': 'DASHBOARD',
            'timetable': 'DASHBOARD',
            'marks_entry': 'DASHBOARD',
            'results': 'DASHBOARD',
            'progress_cards': 'DASHBOARD',
            'fee_reminder': 'DASHBOARD',
            'homework': 'DASHBOARD',
            'leave_apply': 'DASHBOARD',
            'talent_test': 'DASHBOARD',
            'online_exam': 'DASHBOARD',
            'teacher_salary': 'DASHBOARD',
            'question_papers': 'MORE',
            'answer_keys': 'MORE',
            'address_data': 'MORE',
            'student_feedback': 'MORE',
            'gate_pass': 'MORE',
            'school_events': 'MORE',
            'announcements': 'MORE',
            'messages': 'MORE',
          }
        : isStudent
            ? const {
                'tab_home': 'BOTTOM_NAV',
                'tab_exam': 'BOTTOM_NAV',
                'fee_status': 'DASHBOARD',
                'tab_transport': 'BOTTOM_NAV',
                'tab_more': 'BOTTOM_NAV',
                'my_attendance': 'DASHBOARD',
                'exam_results': 'DASHBOARD',
                'timetable': 'DASHBOARD',
                'gate_pass': 'MORE',
                'leave_apply': 'MORE',
                'messages': 'MORE',
                'online_exam': 'MORE',
                'homework': 'MORE',
                'progress_cards': 'MORE',
                'competitive_quiz': 'MORE',
                'announcements': 'MORE',
                'school_events': 'MORE',
                'transport': 'MORE',
              }
            : isAccountant
                ? const {
                    'tab_home': 'BOTTOM_NAV',
                    'tab_finance': 'BOTTOM_NAV',
                    'tab_more': 'BOTTOM_NAV',
                    'fees_collect': 'DASHBOARD',
                    'student_fees': 'DASHBOARD',
                    'fee_installments': 'DASHBOARD',
                    'transactions': 'DASHBOARD',
                    'fee_reminder': 'DASHBOARD',
                    'salary': 'MORE',
                  }
                : _userRole == 'TRANSPORT_MANAGER'
                    ? const {
                        'tab_home': 'BOTTOM_NAV',
                        'tab_transport': 'BOTTOM_NAV',
                        'tab_more': 'BOTTOM_NAV',
                        'transport': 'DASHBOARD',
                        'fee_reminder': 'DASHBOARD',
                        'leave_approvals': 'DASHBOARD',
                        'announcements': 'MORE',
                        'messages': 'MORE',
                        'leave_apply': 'MORE',
                      }
                    : _userRole == 'SECURITY'
                        ? const {
                            'tab_home': 'BOTTOM_NAV',
                            'tab_directory': 'BOTTOM_NAV',
                            'tab_scan': 'BOTTOM_NAV',
                            'tab_more': 'BOTTOM_NAV',
                            'tab_profile': 'BOTTOM_NAV',
                            'gate_pass': 'MORE',
                            'students': 'MORE',
                            'announcements': 'MORE',
                            'leave_apply': 'MORE',
                          }
                        : isFrontOffice
                            ? const {
                                'tab_home': 'BOTTOM_NAV',
                                'tab_more': 'BOTTOM_NAV',
                                'front_office_dashboard': 'MORE',
                                'admission_enquiry': 'MORE',
                                'visitor_book': 'MORE',
                                'phone_call_log': 'MORE',
                                'postal_receive': 'MORE',
                                'postal_dispatch': 'MORE',
                                'complaint_register': 'MORE',
                                'front_office_setup': 'MORE',
                              }
                            : const {
                            'tab_home': 'BOTTOM_NAV',
                            'tab_exam': 'BOTTOM_NAV',
                            'tab_finance': 'BOTTOM_NAV',
                            'tab_transport': 'BOTTOM_NAV',
                            'tab_more': 'BOTTOM_NAV',
                            'fees_collect': 'DASHBOARD',
                            'exams': 'DASHBOARD',
                            'student_fees': 'DASHBOARD',
                            'progress_cards': 'DASHBOARD',
                            'leave_approvals': 'DASHBOARD',
                            'students': 'MORE',
                            'teachers': 'MORE',
                            'classes': 'MORE',
                            'admissions': 'MORE',
                            'fee_installments': 'MORE',
                            'transactions': 'MORE',
                            'fee_reminder': 'MORE',
                            'results': 'MORE',
                            'question_papers': 'MORE',
                            'answer_keys': 'MORE',
                            'marks_entry': 'MORE',
                            'online_exam': 'MORE',
                            'talent_test': 'MORE',
                            'attendance': 'MORE',
                            'homework': 'MORE',
                            'subjects': 'MORE',
                            'address_data': 'MORE',
                            'student_feedback': 'MORE',
                            'gate_pass': 'MORE',
                            'timetable': 'MORE',
                            'app_installs': 'MORE',
                            'school_events': 'MORE',
                            'transport': 'MORE',
                            'salary': 'MORE',
                          };

    // Get all bottom-nav keys, but ALWAYS keep the "More" tab.
    // The More tab is a critical navigation container — it must never be
    // dropped by the `.take(5)` cap or by a stale per-user feature flag.
    final allNavKeys = AppPermissionsService.instance
        .keysForZone('BOTTOM_NAV', defaultZones.keys.toList(), defaultZones);

    // Determine if "More" should appear: if it's enabled & placed in BOTTOM_NAV,
    // or if the role defaults expect it there.
    final moreFallback = defaultZones['tab_more'] ?? 'MORE';
    final moreEnabled = AppPermissionsService.instance.isEnabled('tab_more') ||
        moreFallback == 'BOTTOM_NAV';
    final moreInList = allNavKeys.contains('tab_more');

    // Take up to 4 non-More tabs, then always append More (if it should show).
    // The Security app uses a fixed, curated order (More sits before Profile).
    const securityOrder = [
      'tab_home',
      'tab_directory',
      'tab_scan',
      'tab_more',
      'tab_profile',
    ];

    final List<String> navKeys;
    if (isSecurity) {
      navKeys = securityOrder.where(allNavKeys.contains).toList();
    } else if (isTeacher) {
      const blockedTeacherTabs = {'tab_quiz', 'competitive_quiz', 'tab_transport'};
      final otherKeys = allNavKeys
          .where((k) => k != 'tab_more' && !blockedTeacherTabs.contains(k))
          .toList();
      if (!otherKeys.contains('admissions')) {
        otherKeys.add('admissions');
      }
      navKeys = [
        ...otherKeys.take(4),
        if (moreEnabled || moreInList) 'tab_more',
      ];
    } else {
      final otherKeys = allNavKeys.where((k) => k != 'tab_more').take(4).toList();
      navKeys = [
        ...otherKeys,
        if (moreEnabled || moreInList) 'tab_more',
      ];
    }

    final tabs = <_DynamicNavTab>[];
    for (final k in navKeys) {
      if (k == 'tab_home') {
        tabs.add(_DynamicNavTab(
          key: k,
          label: 'Home',
          icon: Icons.home_rounded,
          color: const Color(0xFF4F46E5),
          screen: isAccountant
              ? const AccountantDashboardScreen()
              : (isSecurity
                  ? const SecurityDashboardScreen()
                  : (isFrontOffice ? const FrontOfficeDashboardScreen() : const DashboardScreen())),
        ));
      } else if (k == 'tab_more') {
        tabs.add(const _DynamicNavTab(
          key: 'tab_more',
          label: 'More',
          icon: Icons.grid_view_rounded,
          color: Color(0xFF64748B),
          screen: ModulesScreen(),
        ));
      } else {
        final meta = FeatureRegistry.resolve(k, _userRole, _userData);
        if (meta != null) {
          tabs.add(_DynamicNavTab(
            key: k,
            label: meta.title,
            icon: meta.icon,
            color: meta.color,
            screen: meta.pageBuilder(_userRole, _userData),
          ));
        }
      }
    }

    if (tabs.isEmpty) {
      tabs.add(_DynamicNavTab(
        key: 'tab_home',
        label: 'Home',
        icon: Icons.home_rounded,
        color: const Color(0xFF4F46E5),
        screen: isAccountant
            ? const AccountantDashboardScreen()
            : (isSecurity
                ? const SecurityDashboardScreen()
                : (isFrontOffice ? const FrontOfficeDashboardScreen() : const DashboardScreen())),
      ));
      tabs.add(const _DynamicNavTab(
        key: 'tab_more',
        label: 'More',
        icon: Icons.grid_view_rounded,
        color: Color(0xFF64748B),
        screen: ModulesScreen(),
      ));
    }

    return tabs;
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    final tabs = _buildDynamicTabs();
    final safeIndex = _currentIndex.clamp(0, tabs.length - 1);
    final double s = (MediaQuery.of(context).size.width / 392.0).clamp(0.80, 1.04);

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: IndexedStack(
        index: safeIndex,
        children: tabs.map((t) => t.screen).toList(),
      ),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.08),
              blurRadius: 20,
              offset: const Offset(0, -5),
            ),
          ],
        ),
        child: SafeArea(
          bottom: true,
          child: Padding(
            padding: EdgeInsets.symmetric(horizontal: 6 * s, vertical: 6 * s),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: List.generate(tabs.length, (idx) {
                final t = tabs[idx];
                return Expanded(
                  child: _buildNavItem(idx, t.icon, t.label, t.color, t.color, s),
                );
              }),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildNavItem(int index, IconData icon, String label, Color color1, Color color2, double s) {
    final isSelected = _currentIndex == index;
    return GestureDetector(
      onTap: () {
        setState(() {
          _currentIndex = index;
        });
      },
      behavior: HitTestBehavior.opaque,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 350),
        curve: Curves.easeOutQuint,
        padding: EdgeInsets.symmetric(horizontal: 4.0 * s, vertical: 3.0 * s),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            AnimatedContainer(
              duration: const Duration(milliseconds: 300),
              padding: EdgeInsets.symmetric(horizontal: 10 * s, vertical: 5 * s),
              decoration: BoxDecoration(
                gradient: isSelected
                    ? LinearGradient(
                        colors: [color1, color2],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      )
                    : null,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Icon(
                icon,
                color: isSelected ? Colors.white : const Color(0xFF64748B),
                size: (21 * s).clamp(18.0, 23.0),
              ),
            ),
            const SizedBox(height: 3),
            Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.outfit(
                color: isSelected ? color1 : const Color(0xFF64748B),
                fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                fontSize: 11,
              ),
            ),
          ],
        ),
      ),
    );
  }
}


class _DynamicNavTab {
  final String key;
  final String label;
  final IconData icon;
  final Color color;
  final Widget screen;

  const _DynamicNavTab({
    required this.key,
    required this.label,
    required this.icon,
    required this.color,
    required this.screen,
  });
}
