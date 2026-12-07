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
import 'teacher_finance_hub_screen.dart';
import 'teacher_quiz_hub_screen.dart';
import '../services/app_permissions_service.dart';

class MainLayout extends StatefulWidget {
  final int initialIndex;
  const MainLayout({super.key, this.initialIndex = 0});

  @override
  State<MainLayout> createState() => _MainLayoutState();
}

class _MainLayoutState extends State<MainLayout> {
  late int _currentIndex;
  String _userRole = '';
  Map<String, dynamic> _userData = {};
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _currentIndex = widget.initialIndex;
    _initRole();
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

  List<Widget> get _screens {
    final isTeacher = _userRole == 'TEACHER';
    final isStudent = _userRole == 'STUDENT';
    final isAccountant = _userRole == 'ACCOUNTANT';
    if (isTeacher) {
      return const [
        DashboardScreen(),
        TeacherFinanceHubScreen(),
        ExaminationDashboardScreen(),
        TeacherQuizHubScreen(),
        ModulesScreen(),
      ];
    }
    return [
      isAccountant ? const AccountantDashboardScreen() : const DashboardScreen(),
      if (!isAccountant)
        isStudent ? StudentExamsDashboardScreen(user: _userData) : const ExaminationDashboardScreen(),
      isStudent ? StudentFinanceDashboardScreen(user: _userData) : const FinanceScreen(),
      if (!isAccountant) const TransportScreen(),
      const ModulesScreen(),
    ];
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    
    final bool isTeacher = _userRole == 'TEACHER';
    final double s = (MediaQuery.of(context).size.width / 392.0).clamp(0.80, 1.04);
    
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: IndexedStack(
        index: _currentIndex,
        children: _screens,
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
              children: isTeacher
                  ? [
                      if (AppPermissionsService.instance.isEnabled('tab_home'))
                        Expanded(child: _buildNavItem(0, Icons.home_rounded, 'Home', const Color(0xFF4F46E5), const Color(0xFF6366F1), s)),
                      if (AppPermissionsService.instance.isEnabled('tab_finance'))
                        Expanded(child: _buildNavItem(1, Icons.account_balance_wallet_rounded, 'Finance', const Color(0xFFF59E0B), const Color(0xFFD97706), s)),
                      if (AppPermissionsService.instance.isEnabled('tab_exam'))
                        Expanded(child: _buildNavItem(2, Icons.assignment_rounded, 'Exam', const Color(0xFF10B981), const Color(0xFF059669), s)),
                      if (AppPermissionsService.instance.isEnabled('tab_quiz'))
                        Expanded(child: _buildNavItem(3, Icons.quiz_rounded, 'Quiz', const Color(0xFF0EA5E9), const Color(0xFF2563EB), s)),
                      if (AppPermissionsService.instance.isEnabled('tab_more'))
                        Expanded(child: _buildNavItem(4, Icons.grid_view_rounded, 'More', const Color(0xFF64748B), const Color(0xFF475569), s)),
                    ]
                  : [
                      if (_userRole == 'SUPER_ADMIN' || _userRole == 'GROUP_CHAIRMAN' || AppPermissionsService.instance.isEnabled('tab_home'))
                        Expanded(child: _buildNavItem(0, Icons.home_rounded, 'Home', const Color(0xFF6366F1), const Color(0xFF4F46E5), s)),
                      if (_userRole != 'ACCOUNTANT' && (_userRole == 'SUPER_ADMIN' || _userRole == 'GROUP_CHAIRMAN' || AppPermissionsService.instance.isEnabled('tab_exam')))
                        Expanded(child: _buildNavItem(1, Icons.assignment_rounded, 'Exam', const Color(0xFF10B981), const Color(0xFF059669), s)),
                      if (_userRole == 'SUPER_ADMIN' || _userRole == 'GROUP_CHAIRMAN' || (_userRole == 'STUDENT' ? AppPermissionsService.instance.isEnabled('fee_status') : AppPermissionsService.instance.isEnabled('tab_finance')))
                        Expanded(child: _buildNavItem(_userRole == 'ACCOUNTANT' ? 1 : 2, Icons.account_balance_wallet_rounded, 'Finance', const Color(0xFFF59E0B), const Color(0xFFD97706), s)),
                      if (_userRole != 'ACCOUNTANT' && (_userRole == 'SUPER_ADMIN' || _userRole == 'GROUP_CHAIRMAN' || _userRole == 'STUDENT' || AppPermissionsService.instance.isEnabled('tab_transport')))
                        Expanded(child: _buildNavItem(3, Icons.directions_bus_rounded, 'Transport', const Color(0xFFEC4899), const Color(0xFFDB2777), s)),
                      if (_userRole == 'SUPER_ADMIN' || _userRole == 'GROUP_CHAIRMAN' || AppPermissionsService.instance.isEnabled('tab_more'))
                        Expanded(child: _buildNavItem(_userRole == 'ACCOUNTANT' ? 2 : 4, Icons.grid_view_rounded, 'More', const Color(0xFF64748B), const Color(0xFF475569), s)),
                    ],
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


