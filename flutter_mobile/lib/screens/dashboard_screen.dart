import 'dart:async';
import 'dart:convert';
import '../config/branding.dart';
import '../widgets/custom_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';
import '../services/api_service.dart';
import '../services/app_permissions_service.dart';
import '../services/feature_registry.dart';
import 'login_screen.dart';
import 'attendance_screen.dart';
import 'fees_screen.dart';
import 'finance_screen.dart';
import 'transactions_screen.dart';
import 'exams_screen.dart';
import 'timetable_screen.dart';
import 'student_timetable_screen.dart';
import 'teacher_attendance_screen.dart';
import 'teacher_homework_screen.dart';
import '../screens/marks_upload_screen.dart';
import 'profile_screen.dart';
import 'notifications_screen.dart';
import '../widgets/app_drawer.dart';
import 'students_screen.dart';
import 'teachers_screen.dart';
import 'classes_screen.dart';
import 'subjects_screen.dart';
import 'my_classes_timetable_screen.dart';
import 'homework_screen.dart';
import 'record_fee_payment_screen.dart';
import 'student_fee_search_screen.dart';
import 'progress_card_screen.dart';
import 'results_screen.dart';
import 'answer_keys_screen.dart';
import 'question_papers_screen.dart';
import 'fee_installment_report_screen.dart';
import 'announcements_screen.dart';
import 'admin_payment_settings_screen.dart';
import 'admin_app_installs_screen.dart';
import 'announcement_details_screen.dart';
import 'announcement_detail_screen.dart';
import 'leave_dashboard_screen.dart';
import 'question_bank/question_bank_dashboard_screen.dart';
import 'transport_screen.dart';
import 'id_cards/id_card_templates_screen.dart';
import 'gate_pass_screen.dart';
import 'admissions_list_screen.dart';
import 'create_gate_pass_screen.dart';
import 'leave_screen.dart';
import 'fee_reminder_search_screen.dart';
import 'student_exams_dashboard_screen.dart';
import 'salary_screen.dart';
import 'competitive_exams_list_screen.dart';
import 'teacher_talent_test_screen.dart';
import 'student_app_hub_screens.dart';
import 'student_feedback_screen.dart';
import 'messages_screen.dart';
import 'staff_attendance_dashboard_screen.dart';
import '../services/notification_service.dart';
import '../widgets/birthday_poster_dialog.dart';
class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> with WidgetsBindingObserver {
  final GlobalKey<ScaffoldState> _scaffoldKey = GlobalKey<ScaffoldState>();
  static bool _hasCheckedBirthdayPosterThisLaunch = false;
  Map<String, dynamic>? _user;
  bool _isLoading = true;

  // Student metrics
  double _attendanceRate = 0.0;
  double _feeDues = 0.0;

  // Teacher metrics
  int _teacherTotalStudents = 0;
  int _teacherTodayPresent = 0;
  int _teacherTodayAbsent = 0;
  double _teacherAttendancePercent = 0.0;

  // Admin metrics
  int _adminTotalStudents = 0;
  int _adminTotalTeachers = 0;
  int _adminTotalClasses = 0;
  double _adminFeeCollected = 0.0;
  double _adminFeePending = 0.0;

  List<dynamic> _adminAttendanceTrend = [];
  List<dynamic> _adminMonthlyFeeCollection = [];
  List<dynamic> _recentAnnouncements = [];
  Map<String, dynamic> _adminGenderDistribution = {};
  List<dynamic> _adminEnrollmentByClass = [];
  List<dynamic> _adminRecentPayments = [];
  List<dynamic> _timetableToday = [];
  List<dynamic> _recentHomework = [];
  List<dynamic> _recentMarks = [];
  Map<String, dynamic> _feeStatusData = {};

  // Mobile app home module icons (uploaded from web admin, per role/scope)
  List<dynamic> _appModules = [];
  String _appModulesSignature = '';
  Timer? _appModulesTimer;
  int _pendingHomeworkCount = 0;

  int _unreadNotifications = 0;

  @override
  void initState() {
    super.initState();
    AppPermissionsService.instance.version.addListener(_onPermissionsChanged);
    WidgetsBinding.instance.addObserver(this);
    _startAppModulesAutoRefresh();
    _loadDashboardData();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _fetchAppModules();
    }
  }

  // Poll for web-admin icon updates so the app reflects changes within seconds.
  void _startAppModulesAutoRefresh() {
    _appModulesTimer?.cancel();
    _appModulesTimer = Timer.periodic(const Duration(seconds: 10), (_) => _fetchAppModules());
  }

  @override
  void dispose() {
    _appModulesTimer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    AppPermissionsService.instance.version.removeListener(_onPermissionsChanged);
    super.dispose();
  }

  void _onPermissionsChanged() {
    if (mounted) setState(() {});
  }

  Future<void> _loadDashboardData() async {
    final prefs = await SharedPreferences.getInstance();
    final userString = prefs.getString('user');

    if (userString != null) {
      final cachedUser = jsonDecode(userString) as Map<String, dynamic>;
      if (mounted) {
        setState(() {
          _user = cachedUser;
          _isLoading = false; // Instantly load UI using cached user
        });
      }
      // Instantly hydrate cached dashboard metrics & notifications (0ms wait)
      final cachedRole = (cachedUser['role'] ?? 'STUDENT').toString();
      await _hydrateCachedStats(cachedRole);

      // Run profile refresh, dashboard stats, and notifications in parallel (no waterfall)
      await Future.wait([
        _refreshUserProfile(prefs),
        _fetchLiveStats(),
        _fetchUnreadNotifications(),
        _fetchAppModules(),
      ]);
    } else {
      final res = await ApiService.getMe();
      if (res['success'] && mounted) {
        setState(() {
          _user = res['data'];
        });
        await prefs.setString('user', jsonEncode(res['data']));
      } else if (mounted) {
        _handleLogout();
        return;
      }
      await Future.wait([
        _fetchLiveStats(),
        _fetchUnreadNotifications(),
        _fetchAppModules(),
      ]);
    }

    NotificationService().syncDeviceToken();
    AppPermissionsService.instance.refresh().then((_) {
      if (mounted) setState(() {});
    });
    _checkAndShowBirthdayPoster();
  }

  Future<void> _refreshUserProfile(SharedPreferences prefs) async {
    try {
      final res = await ApiService.getMe();
      if (res['success'] && mounted) {
        setState(() {
          _user = res['data'];
        });
        await prefs.setString('user', jsonEncode(res['data']));
      }
    } catch (_) {}
  }

  Future<void> _hydrateCachedStats(String userRole) async {
    final String endpoint = userRole == 'STUDENT'
        ? '/api/dashboard/student'
        : userRole == 'TEACHER'
            ? '/api/dashboard/teacher'
            : '/api/dashboard/admin';
    final String moduleScope = _appScopeForRole(userRole);

    final cachedResults = await Future.wait([
      ApiService.getCachedResponse(endpoint),
      ApiService.getCachedResponse('/api/notifications'),
      ApiService.getCachedResponse('/api/settings/app-modules?scope=$moduleScope'),
    ]);

    if (!mounted) return;
    final dashCache = cachedResults[0];
    final notifCache = cachedResults[1];
    final modulesCache = cachedResults[2];

    if (dashCache != null && dashCache['success'] == true) {
      if (userRole == 'STUDENT') {
        _applyStudentStats(dashCache);
      } else if (userRole == 'TEACHER') {
        _applyTeacherStats(dashCache);
      } else {
        _applyAdminStats(dashCache);
      }
    }
    if (notifCache != null && notifCache['success'] == true) {
      _applyNotifications(notifCache);
    }
    if (modulesCache != null && modulesCache['success'] == true) {
      _applyAppModules(modulesCache);
    }
  }

  Future<void> _checkAndShowBirthdayPoster() async {
    if (_hasCheckedBirthdayPosterThisLaunch) return;
    _hasCheckedBirthdayPosterThisLaunch = true;

    try {
      final res = await ApiService.getTodayBirthdayPosters();
      if (!mounted) return;
      if (res['success'] == true) {
        final data = res['data'];
        final List<dynamic> posters = (data is Map && data['posters'] is List)
            ? data['posters']
            : [];

        if (posters.isNotEmpty && mounted) {
          // Delay briefly so Dashboard UI finishes rendering and animation settles
          await Future.delayed(const Duration(milliseconds: 650));
          if (!mounted) return;

          BirthdayPosterDialog.show(context, posters);
        }
      }
    } catch (e) {
      debugPrint('Error checking today birthday posters: $e');
    }
  }

  void _applyStudentStats(Map<String, dynamic> dashboardRes) {
    if (!mounted || dashboardRes['success'] != true) return;
    final sData = dashboardRes['data'] ?? {};
    final double rate = double.tryParse(sData['attendancePercentage']?.toString() ?? '100') ?? 100.0;
    final Map<String, dynamic> feeMap = Map<String, dynamic>.from(sData['feeStatus'] ?? {});
    final double totalDue = double.tryParse(feeMap['totalDue']?.toString() ?? '0') ?? 0.0;
    final double totalPaid = double.tryParse(feeMap['totalPaid']?.toString() ?? '0') ?? 0.0;
    final double dues = (totalDue - totalPaid) > 0 ? (totalDue - totalPaid) : 0.0;

    setState(() {
      _attendanceRate = rate;
      _feeDues = dues;
      _timetableToday = sData['timetableToday'] ?? [];
      _recentMarks = sData['recentMarks'] ?? [];
      _feeStatusData = feeMap;
      _recentAnnouncements = sData['announcements'] ?? [];
      final hw = sData['recentHomework'];
      _pendingHomeworkCount = hw is List
          ? hw.length
          : (int.tryParse(
                  (sData['homeworkCount'] ?? sData['pendingHomework'] ?? sData['assignmentsCount'] ?? '0')
                      .toString()) ??
              0);
      _isLoading = false;
    });
  }

  void _applyTeacherStats(Map<String, dynamic> result) {
    if (!mounted) return;
    if (result['success'] == true) {
      final data = result['data'] ?? {};
      final attendanceSummary = data['todayAttendanceSummary'] ?? {};
      setState(() {
        _teacherTotalStudents = int.tryParse(data['totalStudents']?.toString() ?? '0') ?? 0;
        _teacherTodayPresent = int.tryParse(attendanceSummary['present']?.toString() ?? '0') ?? 0;
        _teacherTodayAbsent = int.tryParse(attendanceSummary['absent']?.toString() ?? '0') ?? 0;
        _teacherAttendancePercent = double.tryParse(attendanceSummary['rate']?.toString() ?? '0.0') ?? 0.0;
        _adminAttendanceTrend = data['attendanceTrend'] ?? [];
        _timetableToday = data['timetableToday'] ?? [];
        _recentHomework = data['recentHomework'] ?? [];
        _recentAnnouncements = data['announcements'] ?? [];
        _isLoading = false;
      });
    } else {
      setState(() => _isLoading = false);
    }
  }

  void _applyAdminStats(Map<String, dynamic> result) {
    if (!mounted) return;
    if (result['success'] == true) {
      final stats = result['data'] ?? {};
      setState(() {
        _adminTotalStudents = int.tryParse(stats['totalStudents']?.toString() ?? '0') ?? 0;
        _adminTotalTeachers = int.tryParse(stats['totalTeachers']?.toString() ?? '0') ?? 0;
        _adminTotalClasses = int.tryParse(stats['totalClasses']?.toString() ?? '24') ?? 24;
        _adminFeeCollected = double.tryParse(stats['totalRevenue']?.toString() ?? '0') ?? 0.0;
        _adminFeePending = 0.0;
        _adminAttendanceTrend = stats['attendanceTrend'] ?? [];
        _adminMonthlyFeeCollection = stats['monthlyFeeCollection'] ?? [];
        _recentAnnouncements = stats['recentAnnouncements'] ?? [];
        _adminGenderDistribution = stats['genderDistribution'] ?? {};
        _adminEnrollmentByClass = stats['enrollmentByClass'] ?? [];
        _adminRecentPayments = stats['recentPayments'] ?? [];
        _isLoading = false;
      });
    } else {
      setState(() => _isLoading = false);
    }
  }

  void _applyNotifications(Map<String, dynamic> notifRes) {
    if (!mounted || notifRes['success'] != true) return;
    final data = notifRes['data'];
    if (data is Map<String, dynamic>) {
      setState(() {
        _unreadNotifications = data['unreadCount'] ?? 0;
      });
    } else if (data is List) {
      final int unread = data.where((n) => n['isRead'] != true).length;
      setState(() {
        _unreadNotifications = unread;
      });
    }
  }

  Future<void> _fetchLiveStats() async {
    final userRole = _user?['role'] ?? 'STUDENT';

    if (userRole == 'STUDENT') {
      // Single consolidated endpoint already computes attendancePercentage & feeStatus
      final dashboardRes = await ApiService.getStudentDashboardStats();
      if (dashboardRes['success'] == true) {
        _applyStudentStats(dashboardRes);
      } else if (mounted) {
        setState(() => _isLoading = false);
      }
    } else if (userRole == 'TEACHER') {
      final result = await ApiService.getAttendanceStats();
      _applyTeacherStats(result);
    } else {
      final result = await ApiService.getAdminDashboardStats();
      _applyAdminStats(result);
    }
  }

  Future<void> _fetchUnreadNotifications() async {
    try {
      final notifRes = await ApiService.getNotifications();
      _applyNotifications(notifRes);
    } catch (_) {
      // Ignore network errors for notifications
    }
  }

  String _appScopeForRole(String role) {
    if (role == 'STUDENT') return 'student';
    if (role == 'TEACHER') return 'teacher';
    if (role == 'SUPER_ADMIN' || role == 'GROUP_CHAIRMAN') return 'super_admin';
    return 'admin';
  }

  void _applyAppModules(Map<String, dynamic> res) {
    if (!mounted || res['success'] != true) return;
    final data = res['data'];
    final list = data is Map ? data['modules'] : null;
    if (list is List && list.isNotEmpty) {
      final signature = jsonEncode(list);
      if (signature != _appModulesSignature) {
        setState(() {
          _appModulesSignature = signature;
          _appModules = list;
        });
      }
    } else if (_appModules.isNotEmpty || _appModulesSignature.isNotEmpty) {
      // Reset Default was triggered in Web Studio — clear custom modules immediately.
      setState(() {
        _appModulesSignature = '';
        _appModules = [];
      });
    }
  }

  // Fetch mobile-app home module icons configured from web admin (per role scope).
  Future<void> _fetchAppModules() async {
    final role = _user?['role']?.toString();
    if (role == null || role.isEmpty) return; // wait until the user profile is loaded
    final scope = _appScopeForRole(role);
    try {
      final res = await ApiService.getAppModules(scope);
      _applyAppModules(res);
    } catch (_) {
      // Silent — fall back to built-in defaults.
    }
  }

  Future<void> _handleLogout() async {
    await ApiService.logout();
    if (mounted) {
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (context) => const LoginScreen()),
      );
    }
  }

  double _uiScale(BuildContext context) {
    final double w = MediaQuery.of(context).size.width;
    return (w / 392.0).clamp(0.78, 1.04);
  }

  @override
  Widget build(BuildContext context) {
    final double s = _uiScale(context);
    final userName = _user?['name'] ?? 'User';
    final userRole = _user?['role'] ?? 'STUDENT';
    
    // Role-based metadata
    String metaLabel = 'N/A';
    String metaValue = 'N/A';
    
    if (userRole == 'STUDENT') {
      metaLabel = 'Class';
      metaValue = _user?['student']?['class'] != null
          ? '${_user?['student']?['class']?['name']}-${_user?['student']?['class']?['section']}'
          : 'N/A';
    } else if (userRole == 'TEACHER') {
      metaLabel = 'Subject';
      metaValue = _user?['teacher']?['specialization'] ?? 'Staff';
    } else {
      metaLabel = 'Access';
      metaValue = 'Administrator';
    }

    return Scaffold(
      key: _scaffoldKey,
      drawer: AppDrawer(currentRoute: 'dashboard'),
      backgroundColor: const Color(0xFFF4F7FE),
      appBar: AppBar(
        systemOverlayStyle: SystemUiOverlayStyle.light,
        toolbarHeight: (62 * s).clamp(52.0, 68.0),
        iconTheme: const IconThemeData(color: Colors.white),
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF00114F), Color(0xFF000A30)],
              begin: Alignment.centerLeft,
              end: Alignment.centerRight,
            ),
          ),
        ),
        elevation: 0,
        leading: IconButton(
          icon: Icon(Icons.menu_rounded, color: Colors.white, size: (28 * s).clamp(22.0, 30.0)),
          onPressed: () => _scaffoldKey.currentState?.openDrawer(),
        ),
        titleSpacing: 0,
        title: Builder(
          builder: (context) {
            final isCustomTenant = Branding.isDemoMode ||
                (Branding.activeSchoolCode != null &&
                    Branding.activeSchoolCode!.isNotEmpty &&
                    Branding.activeSchoolCode!.toUpperCase() != 'SVJY');
            final topLabel = isCustomTenant
                ? (Branding.isDemoMode
                    ? ''
                    : (Branding.activeTagline ?? '').trim().toUpperCase())
                : 'SRI VENKATESWARA';
            final mainTitle = isCustomTenant
                ? Branding.activeSchoolShortName
                : Branding.schoolShortName;
            final bottomCity = isCustomTenant
                ? (Branding.isDemoMode ? '' : (Branding.activeCity ?? '').trim())
                : '';
            final fallbackLogo = Branding.isDemoMode
                ? 'assets/images/demo_logo.jpg'
                : 'assets/images/logo.png';
            final logoUrl = ApiService.getImageUrl(Branding.activeLogoUrl);

            return Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                if (isCustomTenant && logoUrl.isNotEmpty)
                  ClipOval(
                    child: Container(
                      width: (40 * s).clamp(32.0, 44.0),
                      height: (40 * s).clamp(32.0, 44.0),
                      color: Colors.white,
                      padding: const EdgeInsets.all(2),
                      child: ClipOval(
                        child: Image.network(
                          logoUrl,
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) => Image.asset(
                            fallbackLogo,
                            fit: BoxFit.cover,
                          ),
                        ),
                      ),
                    ),
                  )
                else if (Branding.isDemoMode)
                  ClipOval(
                    child: Container(
                      width: (40 * s).clamp(32.0, 44.0),
                      height: (40 * s).clamp(32.0, 44.0),
                      color: Colors.white,
                      padding: const EdgeInsets.all(2),
                      child: ClipOval(
                        child: Image.asset(
                          fallbackLogo,
                          fit: BoxFit.cover,
                        ),
                      ),
                    ),
                  )
                else
                  Image.asset(
                    fallbackLogo,
                    height: (42 * s).clamp(34.0, 46.0),
                    fit: BoxFit.contain,
                  ),
                SizedBox(width: 8 * s),
                Expanded(
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.centerLeft,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (topLabel.isNotEmpty)
                          Text(
                            topLabel,
                            style: GoogleFonts.poppins(
                              color: Colors.white,
                              fontSize: 10,
                              fontWeight: FontWeight.w600,
                              letterSpacing: 0.5,
                            ),
                          ),
                        Text(
                          mainTitle,
                          style: GoogleFonts.outfit(
                            color: const Color(0xFFFFD12A),
                            fontSize: 21,
                            fontWeight: FontWeight.w900,
                            height: 1.1,
                            letterSpacing: 0.5,
                          ),
                        ),
                        if (bottomCity.isNotEmpty)
                          Text(
                            bottomCity,
                            style: GoogleFonts.poppins(
                              color: Colors.white,
                              fontSize: 11,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
              ],
            );
          },
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 8.0),
            child: IconButton(
              icon: Stack(
                clipBehavior: Clip.none,
                children: [
                  const Icon(Icons.notifications_none_rounded, color: Colors.white, size: 28),
                  if (_unreadNotifications > 0)
                    Positioned(
                      right: -2,
                      top: -2,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFF3D5E),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Text(
                          _unreadNotifications > 9 ? '9+' : _unreadNotifications.toString(),
                          style: GoogleFonts.poppins(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold, height: 1.1),
                        ),
                      ),
                    ),
                ],
              ),
              onPressed: () {
                Navigator.push(context, MaterialPageRoute(builder: (context) => const NotificationsScreen()));
              }, 
            ),
          ),
        ],
      ),
      body: _isLoading
          ? const Center(
              child: CircularProgressIndicator(
                color: Color(0xFF6366F1),
              ),
            )
          : RefreshIndicator(
              onRefresh: _loadDashboardData,
              color: const Color(0xFF6366F1),
              child: SafeArea(
                child: userRole == 'STUDENT'
                    ? _buildStudentDashboard(userName, metaLabel, metaValue)
                    : userRole == 'TEACHER'
                        ? _buildTeacherDashboard(userName, metaLabel, metaValue)
                        : LayoutBuilder(
                            builder: (context, constraints) {
                              final double rawH = constraints.maxHeight.isFinite
                                  ? constraints.maxHeight
                                  : MediaQuery.of(context).size.height * 0.78;
                              final double viewportH = rawH < 500 ? 500 : rawH;
                              final double viewportW = constraints.maxWidth;
                              final bool isCompact = viewportH < 680;
                              final double vGap = (viewportH * 0.013).clamp(5.0, 12.0);
                              final double bannerIdealH = (viewportW - 32.0) * (520.0 / 1200.0);
                              final double bannerCapH = (viewportH * 0.235).clamp(108.0, 178.0);
                              final double bannerH = bannerIdealH.clamp(104.0, bannerCapH);

                              return SingleChildScrollView(
                                physics: const AlwaysScrollableScrollPhysics(),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.stretch,
                                  children: [
                                    // First full viewport: Greeting + Banner + ALL 9 Icons fit identically on every screen!
                                    SizedBox(
                                      height: viewportH,
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.stretch,
                                        children: [
                                          _buildProfileCard(
                                            userName,
                                            userRole,
                                            metaLabel,
                                            metaValue,
                                            compact: isCompact,
                                          ),
                                          SizedBox(height: vGap),
                                          SizedBox(
                                            height: bannerH,
                                            width: viewportW,
                                            child: FittedBox(
                                              fit: BoxFit.contain,
                                              alignment: Alignment.center,
                                              child: SizedBox(
                                                width: viewportW,
                                                child: _buildStudentAnnouncement(),
                                              ),
                                            ),
                                          ),
                                          SizedBox(height: vGap),
                                          Expanded(
                                            child: Padding(
                                              padding: EdgeInsets.fromLTRB(
                                                12.0,
                                                0,
                                                12.0,
                                                (viewportH * 0.01).clamp(4.0, 10.0),
                                              ),
                                              child: _buildAdminCombinedGrid(
                                                context,
                                                compact: isCompact,
                                              ),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    // Below the fold: scroll smoothly to view Recent Payments
                                    Padding(
                                      padding: const EdgeInsets.symmetric(horizontal: 12.0),
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          const SizedBox(height: 12),
                                          _buildRecentPayments(),
                                          SizedBox(height: 30 + MediaQuery.of(context).padding.bottom),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                              );
                            },
                          ),
              ),
            ),
    );
  }

  String _getGreeting() {
    final hour = DateTime.now().hour;
    if (hour < 12) return 'GOOD MORNING';
    if (hour < 17) return 'GOOD AFTERNOON';
    return 'GOOD EVENING';
  }

  // =========================================================================
  // STUDENT PREMIUM UI DESIGN
  // =========================================================================
  
  Widget _buildStudentDashboard(String userName, String metaLabel, String metaValue) {
    // Fit the entire student home (hero + stats + banner + 3x3 grid) into a
    // single viewport (Image-2). The grid takes the remaining height and its
    // tiles auto-size, so nothing overflows and no scrolling is required.
    return LayoutBuilder(
      builder: (context, constraints) {
        return SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
          child: SizedBox(
            height: constraints.maxHeight,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildStudentHero(userName, metaLabel, metaValue),
                const SizedBox(height: 12),
                _buildStudentAnnouncement(),
                const SizedBox(height: 14),
                Expanded(child: _buildStudentFavouritesGrid()),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildTeacherDashboard(String userName, String metaLabel, String metaValue) {
    return LayoutBuilder(
      builder: (context, constraints) {
        return SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
          child: SizedBox(
            height: constraints.maxHeight,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildStudentHero(userName, metaLabel, metaValue),
                const SizedBox(height: 12),
                _buildStudentAnnouncement(),
                const SizedBox(height: 14),
                Expanded(child: _buildTeacherFavouritesGrid()),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildTeacherFavouritesGrid() {
    final bool useCustomModules = _appModules.isNotEmpty;
    final List<dynamic> customList = useCustomModules ? _appModules.take(9).toList() : const [];

    final perms = AppPermissionsService.instance;
    final userMap = _user ?? <String, dynamic>{};
    final List<AppFeatureMeta> items = useCustomModules
        ? const []
        : perms
            .keysForZone(
              'DASHBOARD',
              _teacherDefaultZones.keys.toList(),
              _teacherDefaultZones,
            )
            .take(9)
            .map((k) => FeatureRegistry.resolve(k, 'TEACHER', userMap))
            .whereType<AppFeatureMeta>()
            .toList();

    final int count = useCustomModules ? customList.length : items.length;

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Quick Access',
            style: GoogleFonts.poppins(
              color: const Color(0xFF1E293B),
              fontSize: 16,
              fontWeight: FontWeight.bold,
            ),
          ),
          Text(
            'Everything at a glance',
            style: GoogleFonts.poppins(
              color: const Color(0xFF94A3B8),
              fontSize: 11.5,
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: LayoutBuilder(
              builder: (context, c) {
                const int crossAxis = 3;
                const double spacing = 10;
                final int rows = (count / crossAxis).ceil().clamp(1, 3);
                final double tileW = (c.maxWidth - spacing * (crossAxis - 1)) / crossAxis;
                final double tileH = (c.maxHeight - spacing * (rows - 1)) / rows;
                final double ratio = (tileH <= 0) ? 1.0 : (tileW / tileH);

                return GridView.builder(
                  padding: EdgeInsets.zero,
                  physics: const NeverScrollableScrollPhysics(),
                  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: crossAxis,
                    crossAxisSpacing: spacing,
                    mainAxisSpacing: spacing,
                    childAspectRatio: ratio,
                  ),
                  itemCount: count,
                  itemBuilder: (context, index) {
                    if (useCustomModules) {
                      final m = Map<String, dynamic>.from(customList[index] as Map);
                      final slug = (m['slug'] ?? m['link'] ?? '').toString();
                      return _buildFavouriteCard(
                        title: (m['label'] ?? 'Module').toString(),
                        color: _moduleBgColor(m['bg']?.toString()),
                        icon: _moduleIcon(slug),
                        iconColor: _moduleIconColor(slug),
                        imageUrl: _moduleImageUrl(m),
                        onTap: () => _openModule(slug, (m['link'] ?? slug).toString()),
                      );
                    }
                    final meta = items[index];
                    return _buildTeacherQuickTile(
                      meta: meta,
                      onTap: () => Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => meta.pageBuilder('TEACHER', userMap)),
                      ),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTeacherQuickTile({
    required AppFeatureMeta meta,
    required VoidCallback onTap,
  }) {
    final bool hasAsset = meta.assetIcon != null && meta.assetIcon!.isNotEmpty;
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.fromLTRB(6, 6, 6, 5),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: meta.color.withOpacity(0.18)),
          boxShadow: [
            BoxShadow(
              color: const Color(0xFF64748B).withOpacity(0.10),
              blurRadius: 12,
              offset: const Offset(0, 5),
            ),
          ],
        ),
        child: Column(
          children: [
            Expanded(
              child: AspectRatio(
                aspectRatio: 1,
                child: hasAsset
                    ? ClipRRect(
                        borderRadius: BorderRadius.circular(13),
                        child: CustomNetworkImage(
                          ApiService.getAppIconUrl(meta.assetIcon!),
                          fit: BoxFit.cover,
                          errorBuilder: (c, e, s) => Container(
                            decoration: BoxDecoration(
                              color: meta.color.withOpacity(0.12),
                              borderRadius: BorderRadius.circular(13),
                            ),
                            alignment: Alignment.center,
                            child: Icon(meta.icon, color: meta.color, size: 28),
                          ),
                        ),
                      )
                    : Container(
                        decoration: BoxDecoration(
                          color: meta.color.withOpacity(0.12),
                          borderRadius: BorderRadius.circular(13),
                        ),
                        alignment: Alignment.center,
                        child: FractionallySizedBox(
                          widthFactor: 0.56,
                          heightFactor: 0.56,
                          child: FittedBox(
                            fit: BoxFit.contain,
                            child: Icon(meta.icon, color: meta.color),
                          ),
                        ),
                      ),
              ),
            ),
            const SizedBox(height: 4),
            SizedBox(
              height: 15,
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Text(
                  meta.title,
                  textAlign: TextAlign.center,
                  maxLines: 1,
                  style: GoogleFonts.poppins(
                    color: const Color(0xFF1E293B),
                    fontSize: 10.5,
                    fontWeight: FontWeight.w600,
                    height: 1.0,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStudentHero(String userName, String metaLabel, String metaValue) {
    final String rollNo = (_user?['student']?['rollNo'] ??
            _user?['teacher']?['employeeId'] ??
            '')
        .toString();
    final String avatar = (_user?['avatar'] ?? _user?['photoUrl'] ?? _user?['photo'] ?? '').toString();
    final bool hasAvatar = avatar.isNotEmpty && avatar != 'null' && avatar != 'undefined';

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: const Color(0xFFE4E4FB)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF6B4CF0).withOpacity(0.12),
            blurRadius: 16,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        children: [
          // Light base
          Positioned.fill(
            child: DecoratedBox(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [Color(0xFFFFFFFF), Color(0xFFF4F2FF)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
              ),
            ),
          ),
          // Soft purple accent corner (top-left)
          Positioned(
            left: -40,
            top: -50,
            child: Container(
              width: 150,
              height: 150,
              decoration: BoxDecoration(
                color: const Color(0xFF6B4CF0).withOpacity(0.10),
                borderRadius: BorderRadius.circular(71),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                // Rounded-rectangle portrait avatar with gradient border
                Container(
                  width: 62,
                  height: 76,
                  padding: const EdgeInsets.all(2.5),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(16),
                    gradient: const LinearGradient(
                      colors: [Color(0xFF6B4CF0), Color(0xFFF5B301)],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: const Color(0xFF6B4CF0).withOpacity(0.26),
                        blurRadius: 10,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: Container(
                    padding: const EdgeInsets.all(2),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(14),
                      color: Colors.white,
                    ),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: hasAvatar
                          ? CustomNetworkImage(
                              ApiService.getImageUrl(avatar),
                              fit: BoxFit.cover,
                              errorBuilder: (c, e, s) => _avatarFallback(),
                            )
                          : _avatarFallback(),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${_getGreeting()} 👋',
                        style: GoogleFonts.poppins(
                            color: const Color(0xFF6B4CF0),
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                            letterSpacing: 1),
                      ),
                      const SizedBox(height: 4),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          userName,
                          maxLines: 1,
                          style: GoogleFonts.outfit(
                              color: const Color(0xFF132A54), fontSize: 20, fontWeight: FontWeight.bold),
                        ),
                      ),
                      const SizedBox(height: 7),
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: [
                          if (rollNo.isNotEmpty) _heroChip(Icons.badge_rounded, 'ID : $rollNo'),
                          _heroChip(Icons.class_rounded, '$metaLabel : $metaValue'),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _avatarFallback() => Container(
        color: const Color(0xFFEEF2FF),
        child: const Icon(Icons.person, color: Color(0xFF6B4CF0), size: 34),
      );

  Widget _heroChip(IconData icon, String text) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: const Color(0xFFEEF2FF),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFC7D2FE)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: const Color(0xFF4F46E5), size: 12),
          const SizedBox(width: 5),
          Text(
            text,
            style: GoogleFonts.poppins(
                color: const Color(0xFF3730A3), fontSize: 11, fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }

  // Quick stats band: Attendance | Assignments | Last Result | Fee Due
  Widget _buildStudentStatsRow() {
    final String grade = _recentMarks.isNotEmpty
        ? ((_recentMarks[0]['grade'] ?? '-').toString().trim().isEmpty
            ? '-'
            : _recentMarks[0]['grade'].toString())
        : '-';
    final String att = _attendanceRate % 1 == 0
        ? _attendanceRate.toStringAsFixed(0)
        : _attendanceRate.toStringAsFixed(1);
    final String due = _feeDues <= 0 ? 'Clear' : '₹${_formatCompact(_feeDues)}';

    final List<Map<String, dynamic>> items = [
      {'icon': Icons.event_available_rounded, 'value': '$att%', 'label': 'Attendance', 'color': const Color(0xFF10B981)},
      {'icon': Icons.assignment_rounded, 'value': '$_pendingHomeworkCount', 'label': 'Assignments', 'color': const Color(0xFFF59E0B)},
      {'icon': Icons.emoji_events_rounded, 'value': grade, 'label': 'Last Result', 'color': const Color(0xFF6366F1)},
      {'icon': Icons.account_balance_wallet_rounded, 'value': due, 'label': 'Fee Due', 'color': const Color(0xFFF43F5E)},
    ];

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 2),
      child: Row(
        children: [
          for (int i = 0; i < items.length; i++) ...[
            Expanded(child: _statCell(items[i])),
            if (i != items.length - 1)
              Container(width: 1, height: 32, color: const Color(0xFFE2E8F0)),
          ],
        ],
      ),
    );
  }

  Widget _statCell(Map<String, dynamic> it) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(it['icon'] as IconData, color: it['color'] as Color, size: 20),
        const SizedBox(height: 3),
        FittedBox(
          fit: BoxFit.scaleDown,
          child: Text(
            it['value'] as String,
            style: GoogleFonts.outfit(
                color: const Color(0xFF0F172A), fontSize: 17, fontWeight: FontWeight.bold),
          ),
        ),
        const SizedBox(height: 1),
        Text(
          it['label'] as String,
          style: GoogleFonts.poppins(
              color: const Color(0xFF94A3B8), fontSize: 10, fontWeight: FontWeight.w600),
        ),
      ],
    );
  }

  String _formatCompact(double v) {
    if (v >= 10000000) return '${(v / 10000000).toStringAsFixed(1)}Cr';
    if (v >= 100000) return '${(v / 100000).toStringAsFixed(1)}L';
    if (v >= 1000) return '${(v / 1000).toStringAsFixed(1)}K';
    return v.toStringAsFixed(0);
  }

  Widget _buildStudentAnnouncement() {
    final now = DateTime.now();
    final List<Map<String, dynamic>> activeAnnouncements = _recentAnnouncements
        .whereType<Map>()
        .map((a) => Map<String, dynamic>.from(a))
        .where((a) {
          final exp = a['expiresAt'];
          if (exp == null || exp.toString().trim().isEmpty || exp.toString() == 'null') {
            return true;
          }
          try {
            return !DateTime.parse(exp.toString()).isBefore(now);
          } catch (_) {
            return true;
          }
        })
        .toList();

    final bool hasAnnouncements = activeAnnouncements.isNotEmpty;
    final latest = hasAnnouncements ? activeAnnouncements[0] : null;

    final String title = (latest?['title'] ?? 'Latest Announcement').toString();
    final String content = (latest?['content'] ??
            'No new announcements. You are all caught up! Check back later for updates.')
        .toString();

    final List<Map<String, dynamic>> bannerSlides = [];
    for (final ann in activeAnnouncements) {
      final List<String> candidates = [];
      final String primary = (ann['imageUrl'] ??
              ann['image'] ??
              ann['posterUrl'] ??
              ann['attachmentUrl'] ??
              '')
          .toString()
          .trim();
      if (primary.isNotEmpty && primary != 'null' && primary != 'undefined') {
        candidates.add(primary);
      }
      if (ann['attachments'] is List) {
        for (final item in ann['attachments']) {
          final s = (item ?? '').toString().trim();
          if (s.isNotEmpty && s != 'null' && s != 'undefined' && !candidates.contains(s)) {
            candidates.add(s);
          }
        }
      }
      for (final img in candidates) {
        final String? ytId = _extractYouTubeId(img);
        if (ytId != null) {
          bannerSlides.add({
            'image': 'https://img.youtube.com/vi/$ytId/hqdefault.jpg',
            'announcement': ann,
            'isVideo': true,
            'videoUrl': img,
          });
          continue;
        }
        final bool isValidImage =
            img.startsWith('data:image') || !img.toLowerCase().endsWith('.pdf');
        if (isValidImage) {
          bannerSlides.add({
            'image': img,
            'announcement': ann,
            'isVideo': false,
            'videoUrl': '',
          });
        }
      }
    }

    if (bannerSlides.isNotEmpty) {
      return _AutoAnnouncementBannerSlider(
        slides: bannerSlides,
        userRole: _user?['role']?.toString() ?? '',
      );
    }

    return GestureDetector(
      onTap: () {
        if (latest != null) {
          Navigator.push(context, MaterialPageRoute(
            builder: (_) => AnnouncementDetailsScreen(
              announcement: latest,
              userRole: _user?['role']?.toString() ?? '',
            ),
          ));
        }
      },
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 16),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(24),
          gradient: const LinearGradient(
            colors: [Color(0xFF7C3AED), Color(0xFF4F46E5)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
          boxShadow: [
            BoxShadow(color: const Color(0xFF7C3AED).withOpacity(0.3), blurRadius: 18, offset: const Offset(0, 10)),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(6),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.18),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(Icons.campaign_rounded, color: Colors.white, size: 16),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'LATEST ANNOUNCEMENT',
                    style: GoogleFonts.poppins(
                        color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold, letterSpacing: 1),
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.event_rounded, size: 11, color: Color(0xFF7C3AED)),
                      const SizedBox(width: 4),
                      Text(
                        'PTM',
                        style: GoogleFonts.poppins(
                            color: const Color(0xFF7C3AED), fontSize: 10, fontWeight: FontWeight.bold),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 7),
            Text(
              title,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.outfit(color: Colors.white, fontSize: 14, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 4),
            Text(
              content,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.poppins(
                  color: Colors.white.withOpacity(0.9), fontSize: 11.5, height: 1.3, fontWeight: FontWeight.w500),
            ),
            const SizedBox(height: 7),
            Row(
              children: [
                const Icon(Icons.schedule_rounded, color: Colors.white70, size: 13),
                const SizedBox(width: 5),
                Expanded(
                  child: Text(
                    _getFormattedDate(),
                    style: GoogleFonts.poppins(color: Colors.white70, fontSize: 11),
                  ),
                ),
                Text(
                  'View details',
                  style: GoogleFonts.poppins(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
                ),
                const SizedBox(width: 3),
                const Icon(Icons.arrow_forward_rounded, color: Colors.white, size: 13),
              ],
            ),
          ],
        ),
      ),
    );
  }

  // 9-tile quick access grid — driven by uploaded modules (per role scope),
  // falling back to the built-in student defaults (Image-2 exact set).
  Widget _buildStudentFavouritesGrid() {
    final List<dynamic> modules =
        _appModules.isNotEmpty ? _appModules : _studentModuleFallback();

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Quick Access',
            style: GoogleFonts.poppins(color: const Color(0xFF1E293B), fontSize: 16, fontWeight: FontWeight.bold),
          ),
          Text(
            'Everything at a glance',
            style: GoogleFonts.poppins(color: const Color(0xFF94A3B8), fontSize: 11.5, fontWeight: FontWeight.w500),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: LayoutBuilder(
              builder: (context, c) {
                const int crossAxis = 3;
                const double spacing = 10;
                final int rows = (modules.length / crossAxis).ceil();
                final double tileW = (c.maxWidth - spacing * (crossAxis - 1)) / crossAxis;
                final double tileH = (c.maxHeight - spacing * (rows - 1)) / rows;
                final double ratio = (tileH <= 0) ? 1.0 : (tileW / tileH);
                return GridView.builder(
                  padding: EdgeInsets.zero,
                  physics: const NeverScrollableScrollPhysics(),
                  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: crossAxis,
                    crossAxisSpacing: spacing,
                    mainAxisSpacing: spacing,
                    childAspectRatio: ratio,
                  ),
                  itemCount: modules.length,
                  itemBuilder: (context, index) {
                    final m = Map<String, dynamic>.from(modules[index] as Map);
                    final slug = (m['slug'] ?? m['link'] ?? '').toString();
                    return _buildFavouriteCard(
                      title: (m['label'] ?? 'Module').toString(),
                      color: _moduleBgColor(m['bg']?.toString()),
                      icon: _moduleIcon(slug),
                      iconColor: _moduleIconColor(slug),
                      imageUrl: _moduleImageUrl(m),
                      onTap: () => _openModule(slug, (m['link'] ?? slug).toString()),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFavouriteCard({
    required String title,
    required Color color,
    required IconData icon,
    required Color iconColor,
    required VoidCallback onTap,
    String? imageUrl,
  }) {
    final bool hasImage = imageUrl != null && imageUrl.isNotEmpty;
    return GestureDetector(
      onTap: onTap,
      child: Container(
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: hasImage ? Colors.transparent : color.withOpacity(0.55)),
          boxShadow: [
            BoxShadow(
              color: const Color(0xFF64748B).withOpacity(0.10),
              blurRadius: 12,
              offset: const Offset(0, 5),
            ),
          ],
        ),
        // Uploaded image fills the whole tile; the label is hidden.
        child: hasImage
            ? SizedBox.expand(
                child: CustomNetworkImage(
                  ApiService.getImageUrl(imageUrl),
                  fit: BoxFit.cover,
                  errorBuilder: (c, e, s) => _favIconTile(color, icon, iconColor),
                ),
              )
            : Padding(
                padding: const EdgeInsets.fromLTRB(5, 5, 5, 4),
                child: Column(
                  children: [
                    Expanded(
                      child: AspectRatio(
                        aspectRatio: 1,
                        child: Container(
                          decoration: BoxDecoration(
                            color: color,
                            borderRadius: BorderRadius.circular(13),
                            border: Border.all(color: iconColor.withOpacity(0.18)),
                          ),
                          alignment: Alignment.center,
                          child: FractionallySizedBox(
                            widthFactor: 0.56,
                            heightFactor: 0.56,
                            child: FittedBox(
                              fit: BoxFit.contain,
                              child: Icon(icon, color: iconColor),
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 3),
                    SizedBox(
                      height: 15,
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(
                          title,
                          textAlign: TextAlign.center,
                          maxLines: 1,
                          style: GoogleFonts.poppins(
                            color: const Color(0xFF1E293B),
                            fontSize: 10.5,
                            fontWeight: FontWeight.w600,
                            height: 1.0,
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

  Widget _favIconTile(Color color, IconData icon, Color iconColor) {
    return Container(
      color: color,
      child: Center(
        child: Padding(
          padding: const EdgeInsets.all(6),
          child: FittedBox(
            fit: BoxFit.contain,
            child: Icon(icon, color: iconColor, size: 34),
          ),
        ),
      ),
    );
  }

  // Built-in fallback: Image-2 exact 9 tiles.
  List<Map<String, dynamic>> _studentModuleFallback() {
    return const [
      {'slug': 'my-classes', 'label': 'My Classes', 'bg': '#EAF1FF'},
      {'slug': 'attendance', 'label': 'Attendance', 'bg': '#EAFBF0'},
      {'slug': 'homework', 'label': 'Homework', 'bg': '#FFF6E5'},
      {'slug': 'syllabus', 'label': 'Syllabus', 'bg': '#F3EEFF'},
      {'slug': 'exams', 'label': 'Exams & Results', 'bg': '#FFF0F2'},
      {'slug': 'pay-fee', 'label': 'Pay Fee', 'bg': '#E9F6FF'},
      {'slug': 'gallery', 'label': 'Gallery', 'bg': '#FFF6E5'},
      {'slug': 'message-teacher', 'label': 'Message to Teacher', 'bg': '#EEF2FF'},
      {'slug': 'ptm', 'label': 'PTM', 'bg': '#F3EEFF'},
    ].map((e) => Map<String, dynamic>.from(e)).toList();
  }

  // Parse a tailwind-ish `bg-[#RRGGBB] ...` token into a pastel Color.
  Color _moduleBgColor(String? bg) {
    if (bg == null || bg.isEmpty) return const Color(0xFFEEF2FF);
    final m = RegExp(r'#([0-9A-Fa-f]{6})').firstMatch(bg);
    if (m != null) {
      return Color(int.parse('FF${m.group(1)!}', radix: 16));
    }
    return const Color(0xFFEEF2FF);
  }

  String? _moduleImageUrl(Map<String, dynamic> m) {
    final custom = (m['customIconUrl'] ?? '').toString().trim();
    if (custom.isNotEmpty && custom != 'null' && custom != 'undefined') {
      return ApiService.getImageUrl(custom);
    }
    final img = (m['image'] ?? '').toString().trim();
    if (img.isNotEmpty && img != 'null' && img != 'undefined') {
      if (img.startsWith('http') || img.startsWith('data:')) return img;
      if (img.startsWith('/uploads/') || img.startsWith('uploads/')) {
        return ApiService.getImageUrl(img);
      }
      return ApiService.getAppIconUrl(img);
    }
    return null;
  }

  IconData _moduleIcon(String slug) {
    switch (slug) {
      case 'my-classes':
        return Icons.co_present_rounded;
      case 'classes':
        return Icons.school_rounded;
      case 'attendance':
        return Icons.how_to_reg_rounded;
      case 'staff-attendance':
        return Icons.badge_rounded;
      case 'homework':
      case 'assignment':
        return Icons.edit_document;
      case 'syllabus':
        return Icons.menu_book_rounded;
      case 'exams':
        return Icons.quiz_rounded;
      case 'pay-fee':
      case 'fees':
      case 'collect-fee':
        return Icons.payments_rounded;
      case 'transactions':
        return Icons.receipt_long_rounded;
      case 'salary':
        return Icons.account_balance_wallet_rounded;
      case 'admissions':
        return Icons.person_add_alt_1_rounded;
      case 'progress-card':
        return Icons.assignment_ind_rounded;
      case 'gallery':
        return Icons.collections_rounded;
      case 'message-teacher':
      case 'messages':
        return Icons.forum_rounded;
      case 'ptm':
        return Icons.groups_rounded;
      case 'transport':
        return Icons.directions_bus_rounded;
      case 'notices':
      case 'announcements':
        return Icons.campaign_rounded;
      case 'id-card':
        return Icons.badge_rounded;
      case 'gate-pass':
        return Icons.qr_code_scanner_rounded;
      case 'leave':
      case 'leave-apply':
        return Icons.event_busy_rounded;
      case 'hostel':
      case 'my-hostel':
        return Icons.hotel_rounded;
      case 'mark-attendance':
        return Icons.fact_check_rounded;
      case 'my-students':
      case 'students':
        return Icons.groups_2_rounded;
      case 'teachers':
        return Icons.person_pin_rounded;
      case 'timetable':
        return Icons.calendar_month_rounded;
      case 'marks-entry':
        return Icons.upload_file_rounded;
      case 'results':
        return Icons.emoji_events_rounded;
      case 'question-papers':
        return Icons.description_rounded;
      case 'talent-test':
        return Icons.military_tech_rounded;
      case 'payment-settings':
        return Icons.qr_code_2_rounded;
      case 'app-installs':
        return Icons.install_mobile_rounded;
      case 'reports':
        return Icons.insights_rounded;
      default:
        return Icons.apps_rounded;
    }
  }

  Color _moduleIconColor(String slug) {
    switch (slug) {
      case 'my-classes':
      case 'students':
      case 'my-students':
        return const Color(0xFF3B82F6);
      case 'classes':
      case 'attendance':
      case 'leave':
      case 'leave-apply':
        return const Color(0xFF10B981);
      case 'homework':
      case 'assignment':
      case 'gallery':
      case 'notices':
      case 'announcements':
      case 'collect-fee':
      case 'transactions':
      case 'salary':
      case 'payment-settings':
        return const Color(0xFFF59E0B);
      case 'syllabus':
      case 'results':
      case 'question-papers':
      case 'reports':
        return const Color(0xFF8B5CF6);
      case 'exams':
      case 'teachers':
      case 'progress-card':
      case 'marks-entry':
        return const Color(0xFFF43F5E);
      case 'pay-fee':
      case 'fees':
      case 'transport':
      case 'staff-attendance':
      case 'talent-test':
      case 'timetable':
        return const Color(0xFF0EA5E9);
      case 'message-teacher':
      case 'messages':
      case 'id-card':
      case 'admissions':
      case 'gate-pass':
      case 'app-installs':
        return const Color(0xFF6366F1);
      case 'ptm':
        return const Color(0xFF9333EA);
      default:
        return const Color(0xFF6366F1);
    }
  }

  void _openModule(String slug, String link) {
    final String key = slug.isNotEmpty ? slug : link;
    final String role = (_user?['role'] ?? 'STUDENT').toString();
    final bool isStudent = role == 'STUDENT';
    final bool isTeacher = role == 'TEACHER';

    Widget? target;
    switch (key) {
      case 'my-classes':
        target = const MyClassesTimetableScreen();
        break;
      case 'classes':
        target = const ClassesScreen();
        break;
      case 'admissions':
        target = const AdmissionsListScreen();
        break;
      case 'attendance':
        target = const AttendanceScreen();
        break;
      case 'staff-attendance':
        target = const StaffAttendanceDashboardScreen(currentRoute: 'staff_attendance');
        break;
      case 'homework':
      case 'assignment':
        target = isStudent ? const HomeworkScreen() : const TeacherHomeworkScreen();
        break;
      case 'syllabus':
        target = const SyllabusScreen();
        break;
      case 'exams':
        target = isStudent
            ? StudentExamsDashboardScreen(user: _user ?? {})
            : const ExamsScreen();
        break;
      case 'pay-fee':
      case 'fees':
        target = isStudent ? const FeesScreen() : const FinanceScreen();
        break;
      case 'collect-fee':
        target = const StudentFeeSearchScreen();
        break;
      case 'transactions':
        target = const TransactionsScreen();
        break;
      case 'progress-card':
        target = const ProgressCardScreen();
        break;
      case 'salary':
        target = const SalaryScreen();
        break;
      case 'gallery':
        target = const GalleryScreen();
        break;
      case 'message-teacher':
      case 'messages':
        target = const MessagesScreen();
        break;
      case 'ptm':
        target = const PtmScreen();
        break;
      case 'transport':
        target = const TransportScreen();
        break;
      case 'notices':
      case 'announcements':
        target = const AnnouncementsScreen();
        break;
      case 'leave':
      case 'leave-apply':
        target = isTeacher ? const LeaveDashboardScreen() : const LeaveScreen();
        break;
      case 'gate-pass':
        target = const GatePassScreen();
        break;
      case 'id-card':
        target = isStudent ? const ProfileScreen() : const IdCardTemplatesScreen();
        break;
      case 'timetable':
        target = isStudent ? const StudentTimetableScreen() : const TimetableScreen();
        break;
      case 'mark-attendance':
        target = const TeacherAttendanceScreen();
        break;
      case 'my-students':
      case 'students':
        target = const StudentsScreen();
        break;
      case 'teachers':
        target = const TeachersScreen();
        break;
      case 'marks-entry':
        target = const MarksUploadScreen();
        break;
      case 'results':
        target = const ResultsScreen();
        break;
      case 'question-papers':
        target = const QuestionPapersScreen();
        break;
      case 'talent-test':
        target = const TeacherTalentTestScreen(initialTab: 0);
        break;
      case 'payment-settings':
        target = const AdminPaymentSettingsScreen();
        break;
      case 'app-installs':
        target = const AdminAppInstallsScreen();
        break;
      case 'reports':
        target = const FinanceScreen();
        break;
      default:
        break;
    }
    if (target != null) {
      Navigator.push(context, MaterialPageRoute(builder: (_) => target!));
    }
  }

  String _getFormattedDate() {
    final now = DateTime.now();
    final weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    final months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return '${weekdays[now.weekday - 1]}, ${now.day} ${months[now.month - 1]} ${now.year}';
  }

  Widget _buildProfileCard(
    String name,
    String role,
    String metaLabel,
    String metaValue, {
    bool compact = false,
  }) {
    final double s = _uiScale(context);
    final double avatarSize = compact
        ? (54 * s).clamp(46.0, 60.0)
        : (66 * s).clamp(54.0, 74.0);
    return Container(
      margin: EdgeInsets.fromLTRB(
        12 * s,
        (compact ? 6 : 10) * s,
        12 * s,
        (compact ? 2 : 6) * s,
      ),
      padding: EdgeInsets.symmetric(
        horizontal: (compact ? 13 : 16) * s,
        vertical: (compact ? 9 : 13) * s,
      ),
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
            color: const Color(0xFF4F46E5).withOpacity(0.10),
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
                        _getGreeting(),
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
                    name,
                    maxLines: 1,
                    style: GoogleFonts.outfit(
                      color: const Color(0xFF0F172A),
                      fontSize: 21,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                SizedBox(height: 5 * s),
                Wrap(
                  spacing: 8,
                  runSpacing: 4,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: const Color(0xFFECFDF5),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: const Color(0xFFA7F3D0)),
                      ),
                      child: Text(
                        '${role.replaceAll('_', ' ')} • ${Branding.activeSchoolShortName}',
                        style: GoogleFonts.poppins(
                          color: const Color(0xFF047857),
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    if (metaValue.isNotEmpty &&
                        metaValue != 'N/A' &&
                        metaValue != 'Staff' &&
                        metaValue != 'Administrator')
                      Text(
                        metaValue,
                        style: GoogleFonts.poppins(
                          color: const Color(0xFF475569),
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
          SizedBox(width: 12 * s),
          GestureDetector(
            onTap: () {
              Navigator.push(context, MaterialPageRoute(builder: (context) => const ProfileScreen()));
            },
            child: Container(
              width: avatarSize,
              height: (avatarSize * 1.24).clamp(68.0, 92.0),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: const Color(0xFF818CF8), width: 2),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF4F46E5).withOpacity(0.14),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(16),
                child: (() {
                  final avatar = _user?['avatar'] ?? _user?['photo'] ?? _user?['photoUrl'];
                  if (avatar != null &&
                      avatar.toString().isNotEmpty &&
                      avatar.toString() != 'null' &&
                      avatar.toString() != 'undefined') {
                    return CustomNetworkImage(
                      ApiService.getImageUrl(avatar.toString()),
                      fit: BoxFit.cover,
                      headers: const {'ngrok-skip-browser-warning': '69420'},
                      errorBuilder: (c, e, s) => Container(
                        color: const Color(0xFFEEF2FF),
                        child: const Icon(Icons.person_rounded, color: Color(0xFF4F46E5), size: 38),
                      ),
                    );
                  }
                  return Container(
                    color: const Color(0xFFEEF2FF),
                    child: const Icon(Icons.school_rounded, color: Color(0xFF4F46E5), size: 36),
                  );
                })(),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildQuickMetrics(String role) {
    if (role == 'STUDENT') {
      return Row(
        children: [
          Expanded(
            child: Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Icon(Icons.analytics_rounded, color: Color(0xFF34D399), size: 24),
                      Text(
                        '${_attendanceRate.toStringAsFixed(0)}%',
                        style: GoogleFonts.outfit(
                          color: const Color(0xFF34D399),
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'Attendance',
                    style: GoogleFonts.poppins(color: const Color(0xFF64748B), fontSize: 13),
                  ),
                  Text(
                    _attendanceRate >= 75 ? 'Excellent' : 'Needs Care',
                    style: GoogleFonts.poppins(
                      color: _attendanceRate >= 75 ? const Color(0xFF475569) : const Color(0xFFF87171),
                      fontSize: 11,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Icon(Icons.account_balance_wallet_rounded, color: Color(0xFFF87171), size: 24),
                      Text(
                        '₹${_feeDues.toStringAsFixed(0)}',
                        style: GoogleFonts.outfit(
                          color: const Color(0xFFF87171),
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'Fee Dues',
                    style: GoogleFonts.poppins(color: const Color(0xFF64748B), fontSize: 13),
                  ),
                  Text(
                    _feeDues == 0 ? 'No Dues' : 'Pay Pending',
                    style: GoogleFonts.poppins(
                      color: _feeDues == 0 ? const Color(0xFF475569) : const Color(0xFFFBBF24),
                      fontSize: 11,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      );
    } else if (role == 'TEACHER') {
      // Teacher statistics view
      return Row(
        children: [
          Expanded(
            child: Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Icon(Icons.people_alt_rounded, color: Color(0xFF818CF8), size: 24),
                      Text(
                        '$_teacherTotalStudents',
                        style: GoogleFonts.outfit(
                          color: const Color(0xFF818CF8),
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'My Students',
                    style: GoogleFonts.poppins(color: const Color(0xFF64748B), fontSize: 12),
                  ),
                  Text(
                    'Active classes',
                    style: GoogleFonts.poppins(
                      color: const Color(0xFF475569),
                      fontSize: 11,
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Icon(Icons.fact_check_rounded, color: Color(0xFF34D399), size: 24),
                      Text(
                        '${_teacherAttendancePercent.toStringAsFixed(0)}%',
                        style: GoogleFonts.outfit(
                          color: const Color(0xFF34D399),
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'Today Attendance',
                    style: GoogleFonts.poppins(color: const Color(0xFF64748B), fontSize: 12),
                  ),
                  Text(
                    'P: $_teacherTodayPresent / A: $_teacherTodayAbsent',
                    style: GoogleFonts.poppins(
                      color: const Color(0xFF475569),
                      fontSize: 11,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      );
    } else {
      // Fallback if needed, but not used by admin anymore
      return const SizedBox();
    }
  }

  String _formatIndianCurrency(double amount) {
    String amtStr = amount.toStringAsFixed(0);
    if (amtStr.length <= 3) return amtStr;
    String lastThree = amtStr.substring(amtStr.length - 3);
    String otherNumbers = amtStr.substring(0, amtStr.length - 3);
    if (otherNumbers != '') {
      lastThree = ',' + lastThree;
    }
    String res = otherNumbers.replaceAllMapped(RegExp(r".{1,2}(?=(.{2})+(?!.))"), (Match m) => "${m[0]},") + lastThree;
    return res;
  }

  // ===== TEACHER ANNOUNCEMENT BANNER =====
  Widget _buildTeacherAnnouncementBanner() {
    if (_recentAnnouncements.isEmpty) return const SizedBox();
    
    final ann = _recentAnnouncements.first;
    final String title = ann['title'] ?? 'New Announcement';
    final String content = ann['content'] ?? '';
    final String date = ann['createdAt'] != null 
        ? DateTime.parse(ann['createdAt']).toLocal().toString().substring(0, 10)
        : 'Recently';
    final String sender = 'Admin';
    final String? imagePath = ann['image'];
    final bool hasRead = ann['hasRead'] ?? false;
    final String annId = ann['id'] ?? '';

    return GestureDetector(
      onTap: () async {
        final result = await Navigator.push(
          context,
          MaterialPageRoute(
            builder: (context) => AnnouncementDetailScreen(
              id: annId.isNotEmpty ? annId : null,
              title: title,
              message: content,
              date: date,
              sender: sender,
              imagePath: imagePath,
              hasRead: hasRead,
            ),
          ),
        );
        if (result == true) {
          setState(() {
            final idx = _recentAnnouncements.indexWhere((a) => a['id'] == annId);
            if (idx != -1) {
              _recentAnnouncements[idx]['hasRead'] = true;
            }
          });
        }
      },
      child: Container(
        margin: const EdgeInsets.fromLTRB(11, 8, 11, 0),
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            colors: [Color(0xFFFFFBEB), Color(0xFFFEF3C7)], // Soft Light Amber/Gold
            begin: Alignment.centerLeft,
            end: Alignment.centerRight,
          ),
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: const Color(0xFFFDE68A), width: 1.5),
          boxShadow: [
            BoxShadow(color: const Color(0xFFF59E0B).withOpacity(0.15), blurRadius: 16, offset: const Offset(0, 8)),
          ],
        ),
        child: Stack(
          clipBehavior: Clip.hardEdge,
          children: [
            // Decorative circle in background
            Positioned(
              right: -20,
              top: -20,
              child: Container(
                width: 100,
                height: 100,
                decoration: BoxDecoration(
                  color: const Color(0xFFF59E0B).withOpacity(0.06),
                  shape: BoxShape.circle,
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              child: Row(
                children: [
                  // Big Megaphone Icon
                  Container(
                    width: 56,
                    height: 56,
                    decoration: BoxDecoration(
                      color: const Color(0xFFF59E0B).withOpacity(0.12),
                      shape: BoxShape.circle,
                      border: Border.all(color: const Color(0xFFF59E0B).withOpacity(0.25), width: 1.5),
                    ),
                    child: const Icon(
                      Icons.campaign_rounded, // Megaphone icon
                      color: Color(0xFFD97706),
                      size: 32,
                    ),
                  ),
                  const SizedBox(width: 14),
                  // Text content
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title,
                          style: GoogleFonts.outfit(color: const Color(0xFF92400E), fontSize: 14, fontWeight: FontWeight.w800),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 10),
                  // View button
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF59E0B),
                      borderRadius: BorderRadius.circular(10),
                      boxShadow: [
                        BoxShadow(color: const Color(0xFFF59E0B).withOpacity(0.3), blurRadius: 4, offset: const Offset(0, 2))
                      ],
                    ),
                    child: Text(
                      'View',
                      style: GoogleFonts.poppins(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildAdminCombinedGrid(BuildContext context, {bool compact = false}) {
    final double s = _uiScale(context);
    final List<({String? imagePath, String title, Color color, Color bgColor, IconData icon, VoidCallback onTap})> items =
        _appModules.isNotEmpty
            ? _appModules.take(9).map((raw) {
                final m = Map<String, dynamic>.from(raw as Map);
                final slug = (m['slug'] ?? m['link'] ?? '').toString();
                final link = (m['link'] ?? slug).toString();
                return (
                  imagePath: _moduleImageUrl(m),
                  title: (m['label'] ?? 'Module').toString(),
                  color: _moduleIconColor(slug),
                  bgColor: _moduleBgColor(m['bg']?.toString()),
                  icon: _moduleIcon(slug),
                  onTap: () => _openModule(slug, link),
                );
              }).toList()
            : [
                (
                  imagePath: 'app icons/my studens.png',
                  title: 'Students',
                  color: const Color(0xFF4285F4),
                  bgColor: const Color(0xFFEAF1FF),
                  icon: Icons.groups_2_rounded,
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const StudentsScreen())),
                ),
                (
                  imagePath: 'app icons/teachers.png',
                  title: 'Teachers',
                  color: const Color(0xFFEA4335),
                  bgColor: const Color(0xFFFFF0F2),
                  icon: Icons.person_pin_rounded,
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const TeachersScreen())),
                ),
                (
                  imagePath: 'app icons/classes.png',
                  title: 'Classes',
                  color: const Color(0xFF34A853),
                  bgColor: const Color(0xFFEAFBF0),
                  icon: Icons.school_rounded,
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ClassesScreen())),
                ),
                (
                  imagePath: 'app icons/admissions.png',
                  title: 'Admissions',
                  color: const Color(0xFF6366F1),
                  bgColor: const Color(0xFFEEF2FF),
                  icon: Icons.person_add_alt_1_rounded,
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const AdmissionsListScreen())),
                ),
                (
                  imagePath: 'app icons/collect fee.png',
                  title: 'Collect Fee',
                  color: const Color(0xFFFBBC05),
                  bgColor: const Color(0xFFFFF6E5),
                  icon: Icons.payments_rounded,
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const StudentFeeSearchScreen())),
                ),
                (
                  imagePath: 'app icons/results.png',
                  title: 'Results',
                  color: const Color(0xFF8E24AA),
                  bgColor: const Color(0xFFF3EEFF),
                  icon: Icons.emoji_events_rounded,
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ResultsScreen())),
                ),
                (
                  imagePath: 'app icons/progress card.png',
                  title: 'Progress Card',
                  color: const Color(0xFFF06292),
                  bgColor: const Color(0xFFFFF0F2),
                  icon: Icons.assignment_ind_rounded,
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ProgressCardScreen())),
                ),
                (
                  imagePath: 'app icons/transactions.png',
                  title: 'Transactions',
                  color: const Color(0xFFFF7043),
                  bgColor: const Color(0xFFFFF6E5),
                  icon: Icons.receipt_long_rounded,
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const TransactionsScreen())),
                ),
                (
                  imagePath: 'app icons/staff attendance.png',
                  title: 'Staff Attendance',
                  color: const Color(0xFF0EA5E9),
                  bgColor: const Color(0xFFE9F6FF),
                  icon: Icons.badge_rounded,
                  onTap: () => Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => const StaffAttendanceDashboardScreen(
                        currentRoute: 'staff_attendance',
                      ),
                    ),
                  ),
                ),
              ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: EdgeInsets.symmetric(horizontal: 10 * s),
          child: Text(
            'Academic & Management',
            style: GoogleFonts.outfit(
              fontSize: compact ? 16.5 : 18,
              fontWeight: FontWeight.bold,
              color: Colors.black87,
            ),
          ),
        ),
        SizedBox(height: compact ? 5 : 8),
        Expanded(
          child: LayoutBuilder(
            builder: (context, gridConstraints) {
              const double gap = 10.0;
              final int rowCount = (items.length / 3).ceil().clamp(1, 3);
              final double maxByW = (gridConstraints.maxWidth - gap * 2 - 12) / 3;
              final double maxByH = (gridConstraints.maxHeight - gap * (rowCount - 1) - 4) / rowCount;
              final double cardSize = ((maxByW < maxByH ? maxByW : maxByH) * 0.90).clamp(54.0, 94.0);

              Widget buildRow(int startIdx) {
                return Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: List.generate(3, (offset) {
                    final idx = startIdx + offset;
                    if (idx >= items.length) {
                      return SizedBox(width: cardSize, height: cardSize);
                    }
                    final item = items[idx];
                    final img = item.imagePath;
                    if (img != null && img.isNotEmpty) {
                      return _buildImageCard(
                        imagePath: img,
                        title: item.title,
                        borderColor: item.color,
                        onTap: item.onTap,
                        customSize: cardSize,
                      );
                    }
                    return _buildAdminModuleIconCard(
                      icon: item.icon,
                      title: item.title,
                      bgColor: item.bgColor,
                      accentColor: item.color,
                      onTap: item.onTap,
                      customSize: cardSize,
                    );
                  }),
                );
              }

              return Column(
                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                children: List.generate(rowCount, (r) => buildRow(r * 3)),
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _buildMiniStatBox(String title, String value, Color color) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              value,
              maxLines: 1,
              style: GoogleFonts.outfit(color: color, fontSize: 19, fontWeight: FontWeight.bold),
            ),
          ),
          const SizedBox(height: 2),
          Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: GoogleFonts.poppins(color: Colors.black54, fontSize: 11, fontWeight: FontWeight.w500)),
        ],
      ),
    );
  }

  Widget _buildGridItem(BuildContext context, String title, IconData icon, Color color, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.04),
              blurRadius: 8,
              offset: const Offset(0, 4),
            ),
          ],
          border: Border.all(color: Colors.grey.withOpacity(0.1)),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: color.withOpacity(0.12),
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: color, size: 28),
            ),
            const SizedBox(height: 8),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4.0),
              child: Text(
                title,
                textAlign: TextAlign.center,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.poppins(
                  color: Colors.black87,
                  fontSize: 10,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ── Compact stat box for 3-column top row ──
  Widget _buildStatBox({
    required IconData icon,
    required String value,
    required String label,
    required List<Color> gradientColors,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        height: 100,
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: gradientColors,
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
          borderRadius: BorderRadius.circular(18),
          boxShadow: [
            BoxShadow(
              color: gradientColors[0].withOpacity(0.42),
              blurRadius: 16,
              offset: const Offset(0, 8),
            ),
          ],
        ),
        child: Stack(
          clipBehavior: Clip.hardEdge,
          children: [
            // Decorative circle top-right
            Positioned(
              top: -18,
              right: -18,
              child: Container(
                width: 70,
                height: 70,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withOpacity(0.10),
                ),
              ),
            ),
            Positioned(
              top: 16,
              right: 10,
              child: Container(
                width: 30,
                height: 30,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withOpacity(0.07),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 12, 12, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  // Icon badge
                  Container(
                    padding: const EdgeInsets.all(7),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.20),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: Colors.white.withOpacity(0.30), width: 1),
                    ),
                    child: Icon(icon, color: Colors.white, size: 16),
                  ),
                  // Value + Label
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          value,
                          style: GoogleFonts.outfit(
                            color: Colors.white,
                            fontSize: 26,
                            fontWeight: FontWeight.w800,
                            height: 1.0,
                            letterSpacing: -0.5,
                          ),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        label,
                        style: GoogleFonts.poppins(
                          color: Colors.white.withOpacity(0.68),
                          fontSize: 9.5,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ── Full-width Revenue card ──
  Widget _buildRevenueWideCard(BuildContext context) {
    return GestureDetector(
      onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const TransactionsScreen())),
      child: Container(
        height: 92,
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            colors: [Color(0xFFBE185D), Color(0xFF881337)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
          borderRadius: BorderRadius.circular(20),
          boxShadow: [
            BoxShadow(
              color: const Color(0xFFBE185D).withOpacity(0.42),
              blurRadius: 18,
              offset: const Offset(0, 8),
            ),
          ],
        ),
        child: Stack(
          clipBehavior: Clip.hardEdge,
          children: [
            // Decorative circle
            Positioned(
              top: -25,
              right: -25,
              child: Container(
                width: 110,
                height: 110,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withOpacity(0.08),
                ),
              ),
            ),
            Positioned(
              top: 18,
              right: 30,
              child: Container(
                width: 45,
                height: 45,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withOpacity(0.06),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
              child: Row(
                children: [
                  // Icon
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.20),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: Colors.white.withOpacity(0.30), width: 1.5),
                    ),
                    child: const Icon(Icons.account_balance_wallet_rounded, color: Colors.white, size: 22),
                  ),
                  const SizedBox(width: 16),
                  // Label + value
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          'TOTAL REVENUE',
                          style: GoogleFonts.poppins(
                            color: Colors.white.withOpacity(0.68),
                            fontSize: 9.5,
                            fontWeight: FontWeight.w600,
                            letterSpacing: 1.0,
                          ),
                        ),
                        const SizedBox(height: 3),
                        FittedBox(
                          fit: BoxFit.scaleDown,
                          alignment: Alignment.centerLeft,
                          child: Text(
                            '₹${_formatIndianCurrency(_adminFeeCollected)}',
                            style: GoogleFonts.outfit(
                              color: Colors.white,
                              fontSize: 24,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.5,
                              height: 1.0,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  // Arrow
                  Container(
                    padding: const EdgeInsets.all(6),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.15),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.arrow_forward_ios_rounded, color: Colors.white, size: 11),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildMenuPremiumCard({
    required String title,
    required String subtitle,
    required String bottomText,
    required IconData icon,
    required List<Color> gradientColors,
    required Color accentColor,
    required String imagePath,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: gradientColors,
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
          borderRadius: BorderRadius.circular(22),
          boxShadow: [
            BoxShadow(
              color: gradientColors[0].withOpacity(0.45),
              blurRadius: 20,
              offset: const Offset(0, 10),
            ),
          ],
        ),
        child: Stack(
          clipBehavior: Clip.hardEdge,
          children: [
            // Large decorative circle — top right
            Positioned(
              top: -28,
              right: -28,
              child: Container(
                width: 110,
                height: 110,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withOpacity(0.09),
                ),
              ),
            ),
            // Medium decorative circle — overlapping
            Positioned(
              top: 18,
              right: 18,
              child: Container(
                width: 56,
                height: 56,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withOpacity(0.07),
                ),
              ),
            ),
            // Tiny accent dot — bottom left
            Positioned(
              bottom: -16,
              left: -16,
              child: Container(
                width: 60,
                height: 60,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withOpacity(0.06),
                ),
              ),
            ),
            // Subtle bottom shine line
            Positioned(
              bottom: 0,
              left: 0,
              right: 0,
              child: Container(
                height: 1.5,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      Colors.white.withOpacity(0.0),
                      Colors.white.withOpacity(0.25),
                      Colors.white.withOpacity(0.0),
                    ],
                  ),
                ),
              ),
            ),
            // Main content
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 14, 14, 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.max,
                children: [
                  // Top row: Icon badge + arrow
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: Colors.white.withOpacity(0.18),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: Colors.white.withOpacity(0.35),
                            width: 1.5,
                          ),
                        ),
                        child: Icon(icon, color: Colors.white, size: 20),
                      ),
                      Container(
                        padding: const EdgeInsets.all(6),
                        decoration: BoxDecoration(
                          color: Colors.white.withOpacity(0.15),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(
                          Icons.arrow_forward_ios_rounded,
                          color: Colors.white,
                          size: 10,
                        ),
                      ),
                    ],
                  ),
                  const Spacer(),
                  // Main value/title — big bold left-aligned
                  FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.centerLeft,
                    child: Text(
                      title,
                      style: GoogleFonts.outfit(
                        color: Colors.white,
                        fontSize: 18,
                        fontWeight: FontWeight.w700,
                        height: 1.0,
                        letterSpacing: -0.3,
                      ),
                    ),
                  ),
                  const SizedBox(height: 5),
                  // Subtitle — muted, small, letter-spaced
                  Text(
                    subtitle,
                    style: GoogleFonts.poppins(
                      color: Colors.white.withOpacity(0.70),
                      fontSize: 9,
                      fontWeight: FontWeight.w600,
                      letterSpacing: 0.8,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  static const Map<String, String> _teacherDefaultZones = {
    'mark_attendance': 'DASHBOARD',
    'my_students': 'DASHBOARD',
    'timetable': 'DASHBOARD',
    'marks_entry': 'DASHBOARD',
    'results': 'DASHBOARD',
    'progress_cards': 'DASHBOARD',
    'homework': 'DASHBOARD',
    'leave_apply': 'DASHBOARD',
    'fee_reminder': 'DASHBOARD',
    'talent_test': 'MORE',
    'online_exam': 'MORE',
    'teacher_salary': 'MORE',
    'admissions': 'BOTTOM_NAV',
    'question_papers': 'MORE',
    'answer_keys': 'MORE',
    'address_data': 'MORE',
    'student_feedback': 'MORE',
    'gate_pass': 'MORE',
    'school_events': 'MORE',
    'announcements': 'MORE',
    'messages': 'MORE',
  };

  static const Map<String, String> _studentDefaultZones = {
    'my_attendance': 'DASHBOARD',
    'fee_status': 'DASHBOARD',
    'exam_results': 'DASHBOARD',
    'timetable': 'DASHBOARD',
    'gate_pass': 'MORE',
    'leave_apply': 'MORE',
    'messages': 'MORE',
    'online_exam': 'MORE',
    'homework': 'MORE',
    'progress_cards': 'MORE',
    'announcements': 'MORE',
    'school_events': 'MORE',
    'transport': 'MORE',
  };

  static const Map<String, String> _adminDefaultZones = {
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

  Widget _buildMenuGrid(String role) {
    final perms = AppPermissionsService.instance;
    final userMap = _user ?? <String, dynamic>{};

    if (role == 'STUDENT') {
      final keys = perms.keysForZone(
        'DASHBOARD',
        _studentDefaultZones.keys.toList(),
        _studentDefaultZones,
      );
      return GridView.count(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        crossAxisCount: 2,
        crossAxisSpacing: 16,
        mainAxisSpacing: 16,
        childAspectRatio: 1.3,
        children: keys.map((k) {
          final meta = FeatureRegistry.resolve(k, role, userMap);
          if (meta == null) return const SizedBox.shrink();
          return _buildNavigationCard(
            icon: meta.icon,
            color: meta.color,
            title: meta.title,
            subtitle: meta.subtitle ?? 'Open module',
            onTap: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => meta.pageBuilder(role, userMap)),
            ),
          );
        }).toList(),
      );
    } else if (role == 'TEACHER') {
      final keys = perms.keysForZone(
        'DASHBOARD',
        _teacherDefaultZones.keys.toList(),
        _teacherDefaultZones,
      );
      return GridView.count(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        crossAxisCount: 3,
        crossAxisSpacing: 10,
        mainAxisSpacing: 10,
        childAspectRatio: 1.0,
        children: keys.map((k) {
          final meta = FeatureRegistry.resolve(k, role, userMap);
          if (meta == null) return const SizedBox.shrink();
          void openPage() => Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => meta.pageBuilder(role, userMap)),
              );
          if (meta.assetIcon != null && meta.assetIcon!.isNotEmpty) {
            return _buildImageCard(
              imagePath: meta.assetIcon!,
              title: meta.title,
              borderColor: meta.color,
              onTap: openPage,
            );
          }
          return _buildIconWidgetCard(
            icon: meta.icon,
            title: meta.title,
            borderColor: meta.color,
            onTap: openPage,
          );
        }).toList(),
      );
    } else {
      final isSuper = role == 'SUPER_ADMIN' || role == 'GROUP_CHAIRMAN';
      final keys = isSuper
          ? const ['fees_collect', 'exams', 'student_fees', 'progress_cards', 'leave_approvals']
          : perms.keysForZone(
              'DASHBOARD',
              _adminDefaultZones.keys.toList(),
              _adminDefaultZones,
            );
      const gradients = [
        [Color(0xFF9E7AFF), Color(0xFFB193FF)],
        [Color(0xFF2DBDFD), Color(0xFF55CBFF)],
        [Color(0xFFFF56A5), Color(0xFFFF7DBA)],
        [Color(0xFF27B484), Color(0xFF45CA9E)],
        [Color(0xFFFF9E44), Color(0xFFFFC074)],
      ];
      return GridView.count(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        crossAxisCount: 2,
        crossAxisSpacing: 16,
        mainAxisSpacing: 16,
        childAspectRatio: 1.3,
        children: List.generate(keys.length, (idx) {
          final meta = FeatureRegistry.resolve(keys[idx], role, userMap);
          if (meta == null) return const SizedBox.shrink();
          final pair = gradients[idx % gradients.length];
          return _buildAdminActionCard(
            title: meta.title,
            subtitle: (meta.subtitle ?? 'MODULE').toUpperCase(),
            bottomText: 'Open ${meta.title}',
            icon: meta.icon,
            gradientStart: pair[0],
            gradientEnd: pair[1],
            onTap: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => meta.pageBuilder(role, userMap)),
            ),
          );
        }),
      );
    }
  }

  Widget _buildAdminActionCard({
    required String title,
    required String subtitle,
    required String bottomText,
    required IconData icon,
    required Color gradientStart,
    required Color gradientEnd,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [gradientStart, gradientEnd],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
          borderRadius: BorderRadius.circular(24),
          boxShadow: [
            BoxShadow(
              color: gradientStart.withOpacity(0.3),
              blurRadius: 8,
              offset: const Offset(0, 4),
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
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.2),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(icon, color: const Color(0xFF64748B), size: 24),
                ),
                Container(
                  padding: const EdgeInsets.all(4),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.2),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(Icons.arrow_outward, color: const Color(0xFF64748B), size: 16),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              subtitle,
              style: GoogleFonts.outfit(
                color: const Color(0xFF1E293B),
                fontSize: 11,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.5,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              title,
              style: GoogleFonts.outfit(
                color: const Color(0xFF1E293B),
                fontSize: 26,
                fontWeight: FontWeight.bold,
              ),
            ),
            const Spacer(),
            Row(
              children: [
                Container(
                  width: 4,
                  height: 4,
                  decoration: const BoxDecoration(
                    color: Colors.white,
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 6),
                Text(
                  bottomText,
                  style: GoogleFonts.poppins(
                    color: const Color(0xFF1E293B).withOpacity(0.9),
                    fontSize: 10,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
  Widget _buildNavigationCard({
    required IconData icon,
    required Color color,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: color,
          borderRadius: BorderRadius.circular(24),
          boxShadow: [
            BoxShadow(
              color: color.withOpacity(0.4),
              blurRadius: 10,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.25),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(icon, color: const Color(0xFF1E293B).withOpacity(0.5), size: 22),
                ),
                Container(
                  padding: const EdgeInsets.all(6),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.15),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(Icons.arrow_outward_rounded, color: const Color(0xFF1E293B).withOpacity(0.4), size: 16),
                ),
              ],
            ),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  subtitle.toUpperCase(),
                  style: GoogleFonts.outfit(
                    color: const Color(0xFF1E293B).withOpacity(0.75),
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.5,
                  ),
                ),
                const SizedBox(height: 2),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Text(
                    title,
                    style: GoogleFonts.outfit(
                      color: const Color(0xFF1E293B),
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                      height: 1.1,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  // ================= ADMIN WIDGETS =================
  
  Widget _buildAttendanceChart() {
    if (_adminAttendanceTrend.isEmpty) return const SizedBox();
    
    List<FlSpot> presentSpots = [];
    List<FlSpot> absentSpots = [];
    
    for (int i = 0; i < _adminAttendanceTrend.length; i++) {
      final item = _adminAttendanceTrend[i];
      final p = double.tryParse(item['present']?.toString() ?? '0') ?? 0;
      final a = double.tryParse(item['absent']?.toString() ?? '0') ?? 0;
      presentSpots.add(FlSpot(i.toDouble(), p));
      absentSpots.add(FlSpot(i.toDouble(), a));
    }

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.02), blurRadius: 10, offset: const Offset(0, 4)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(color: const Color(0xFF10B981).withOpacity(0.1), borderRadius: BorderRadius.circular(12)),
                child: const Icon(Icons.show_chart, color: Color(0xFF10B981), size: 20),
              ),
              const SizedBox(width: 12),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Attendance Overview', style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
                  Text('Present vs Absent (Last 7 Days)', style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF64748B))),
                ],
              ),
            ],
          ),
          const SizedBox(height: 24),
          SizedBox(
            height: 200,
            child: LineChart(
              LineChartData(
                gridData: const FlGridData(show: false),
                titlesData: const FlTitlesData(
                  topTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)),
                  rightTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)),
                  leftTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)),
                  bottomTitles: AxisTitles(
                    sideTitles: SideTitles(
                      showTitles: true,
                      reservedSize: 22,
                      interval: 1,
                    ),
                  ),
                ),
                borderData: FlBorderData(show: false),
                lineBarsData: [
                  LineChartBarData(
                    spots: presentSpots,
                    isCurved: true,
                    color: const Color(0xFF10B981),
                    barWidth: 3,
                    isStrokeCapRound: true,
                    dotData: const FlDotData(show: true),
                    belowBarData: BarAreaData(
                      show: true,
                      color: const Color(0xFF10B981).withOpacity(0.1),
                    ),
                  ),
                  LineChartBarData(
                    spots: absentSpots,
                    isCurved: true,
                    color: const Color(0xFFEF4444),
                    barWidth: 3,
                    isStrokeCapRound: true,
                    dotData: const FlDotData(show: true),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDemographicsChart() {
    if (_adminGenderDistribution.isEmpty) return const SizedBox();
    
    final male = double.tryParse(_adminGenderDistribution['male']?.toString() ?? '0') ?? 0;
    final female = double.tryParse(_adminGenderDistribution['female']?.toString() ?? '0') ?? 0;
    final other = double.tryParse(_adminGenderDistribution['other']?.toString() ?? '0') ?? 0;

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.02), blurRadius: 10, offset: const Offset(0, 4)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(color: const Color(0xFF6366F1).withOpacity(0.1), borderRadius: BorderRadius.circular(12)),
                child: const Icon(Icons.pie_chart, color: Color(0xFF6366F1), size: 20),
              ),
              const SizedBox(width: 12),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Demographics', style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
                  Text('Student gender distribution', style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF64748B))),
                ],
              ),
            ],
          ),
          const SizedBox(height: 24),
          SizedBox(
            height: 180,
            child: PieChart(
              PieChartData(
                sectionsSpace: 2,
                centerSpaceRadius: 50,
                sections: [
                  if (male > 0) PieChartSectionData(color: const Color(0xFF6366F1), value: male, title: 'M', radius: 40, titleStyle: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.white)),
                  if (female > 0) PieChartSectionData(color: const Color(0xFFEC4899), value: female, title: 'F', radius: 40, titleStyle: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.white)),
                  if (other > 0) PieChartSectionData(color: const Color(0xFFF59E0B), value: other, title: 'O', radius: 40, titleStyle: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.white)),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              _buildLegendItem(const Color(0xFF6366F1), 'Male: ${male.toInt()}'),
              const SizedBox(width: 16),
              _buildLegendItem(const Color(0xFFEC4899), 'Female: ${female.toInt()}'),
            ],
          )
        ],
      ),
    );
  }

  Widget _buildLegendItem(Color color, String text) {
    return Row(
      children: [
        Container(width: 10, height: 10, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
        const SizedBox(width: 6),
        Text(text, style: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF475569), fontWeight: FontWeight.w600)),
      ],
    );
  }

  Widget _buildEnrollmentChart() {
    if (_adminEnrollmentByClass.isEmpty) return const SizedBox();
    
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.02), blurRadius: 10, offset: const Offset(0, 4)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(color: const Color(0xFFF59E0B).withOpacity(0.1), borderRadius: BorderRadius.circular(12)),
                child: const Icon(Icons.bar_chart, color: Color(0xFFF59E0B), size: 20),
              ),
              const SizedBox(width: 12),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Class Enrollment', style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
                  Text('Students per class', style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF64748B))),
                ],
              ),
            ],
          ),
          const SizedBox(height: 24),
          SizedBox(
            height: 220,
            child: BarChart(
              BarChartData(
                alignment: BarChartAlignment.spaceAround,
                maxY: _adminEnrollmentByClass.map((e) => double.tryParse(e['count']?.toString() ?? '0') ?? 0).reduce((a, b) => a > b ? a : b) * 1.2,
                barTouchData: BarTouchData(enabled: false),
                titlesData: FlTitlesData(
                  show: true,
                  bottomTitles: AxisTitles(
                    sideTitles: SideTitles(
                      showTitles: true,
                      getTitlesWidget: (value, meta) {
                        if (value.toInt() < 0 || value.toInt() >= _adminEnrollmentByClass.length) return const SizedBox();
                        return Padding(
                          padding: const EdgeInsets.only(top: 8.0),
                          child: Text(
                            _adminEnrollmentByClass[value.toInt()]['name']?.toString() ?? '',
                            style: GoogleFonts.poppins(fontSize: 10, color: const Color(0xFF64748B)),
                          ),
                        );
                      },
                    ),
                  ),
                  leftTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                  topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                  rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                ),
                gridData: const FlGridData(show: false),
                borderData: FlBorderData(show: false),
                barGroups: List.generate(_adminEnrollmentByClass.length, (i) {
                  final val = double.tryParse(_adminEnrollmentByClass[i]['count']?.toString() ?? '0') ?? 0;
                  return BarChartGroupData(
                    x: i,
                    barRods: [
                      BarChartRodData(
                        toY: val,
                        color: const Color(0xFFF59E0B),
                        width: 12,
                        borderRadius: const BorderRadius.vertical(top: Radius.circular(4)),
                      )
                    ],
                  );
                }),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRecentPayments() {
    if (_adminRecentPayments.isEmpty) return const SizedBox();
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 2),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withOpacity(0.05),
            blurRadius: 18,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Premium Header Row
          Padding(
            padding: const EdgeInsets.fromLTRB(18, 18, 14, 14),
            child: Row(
              children: [
                Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [Color(0xFF00114F), Color(0xFF4F46E5)],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: const Icon(
                    Icons.receipt_long_rounded,
                    color: Colors.white,
                    size: 21,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Recent Payments',
                        style: GoogleFonts.outfit(
                          fontSize: 16.5,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                      Text(
                        'Latest fee transactions',
                        style: GoogleFonts.poppins(
                          fontSize: 11,
                          color: const Color(0xFF64748B),
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ),
                InkWell(
                  onTap: () => Navigator.push(
                    context,
                    MaterialPageRoute(builder: (_) => const TransactionsScreen()),
                  ),
                  borderRadius: BorderRadius.circular(20),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEEF2FF),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: const Color(0xFFC7D2FE)),
                    ),
                    child: Text(
                      'View All',
                      style: GoogleFonts.outfit(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFF4F46E5),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const Divider(height: 1, color: Color(0xFFF1F5F9)),
          ListView.separated(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(14, 10, 14, 14),
            itemCount: _adminRecentPayments.length > 5 ? 5 : _adminRecentPayments.length,
            separatorBuilder: (c, i) => const SizedBox(height: 10),
            itemBuilder: (context, index) {
              final p = _adminRecentPayments[index];
              final student = p['student'] is Map ? p['student'] : null;
              final studentUser = student?['user'] is Map ? student['user'] : null;
              final String studentName =
                  (studentUser?['name'] ?? student?['name'] ?? 'Unknown').toString().trim();
              final String initial = studentName.isNotEmpty ? studentName[0].toUpperCase() : 'S';
              final String rawPhoto = (studentUser?['photoUrl'] ?? student?['photoUrl'] ?? '').toString().trim();
              final String photoUrl = (rawPhoto.isNotEmpty && rawPhoto != 'null')
                  ? ApiService.getImageUrl(rawPhoto)
                  : '';
              final String className = student?['class'] is Map
                  ? '${student['class']['name'] ?? ''}${(student['class']['section'] ?? '').toString().isNotEmpty ? '-${student['class']['section']}' : ''}'
                  : '';
              final String feeName = (p['feeStructure']?['name'] ?? '').toString().trim();
              final String subtitle = [
                if (className.isNotEmpty) className,
                if (feeName.isNotEmpty) feeName,
              ].join(' • ');
              final String method = (p['paymentMethod'] ?? 'PAID').toString().toUpperCase();
              final double amount = double.tryParse(p['amountPaid']?.toString() ?? '0') ?? 0;

              String dateLabel = '';
              final rawDate = p['paymentDate'] ?? p['createdAt'];
              if (rawDate != null) {
                try {
                  final dt = DateTime.parse(rawDate.toString()).toLocal();
                  dateLabel = '${dt.day.toString().padLeft(2, '0')}/${dt.month.toString().padLeft(2, '0')}';
                } catch (_) {}
              }

              final List<Color> avatarColors = [
                const Color(0xFF4F46E5),
                const Color(0xFF0EA5E9),
                const Color(0xFF10B981),
                const Color(0xFF8B5CF6),
                const Color(0xFFF59E0B),
              ];
              final Color accent = avatarColors[index % avatarColors.length];

              return Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFE2E8F0).withOpacity(0.8)),
                ),
                child: Row(
                  children: [
                    // Student Photo with Initials Fallback
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: accent.withOpacity(0.12),
                        borderRadius: BorderRadius.circular(13),
                        border: Border.all(color: accent.withOpacity(0.28), width: 1.2),
                      ),
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(11.8),
                        child: photoUrl.isNotEmpty
                            ? CustomNetworkImage(
                                photoUrl,
                                fit: BoxFit.cover,
                                width: 44,
                                height: 44,
                                errorBuilder: (_, __, ___) => Center(
                                  child: Text(
                                    initial,
                                    style: GoogleFonts.outfit(
                                      color: accent,
                                      fontSize: 18,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                              )
                            : Center(
                                child: Text(
                                  initial,
                                  style: GoogleFonts.outfit(
                                    color: accent,
                                    fontSize: 18,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                              ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            studentName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.outfit(
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                              color: const Color(0xFF0F172A),
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            subtitle.isNotEmpty ? subtitle : 'Fee Payment',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.poppins(
                              fontSize: 11,
                              color: const Color(0xFF64748B),
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(
                          '₹${_formatIndianCurrency(amount)}',
                          style: GoogleFonts.outfit(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: const Color(0xFF059669),
                          ),
                        ),
                        const SizedBox(height: 3),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                          decoration: BoxDecoration(
                            color: const Color(0xFFECFDF5),
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: const Color(0xFFA7F3D0)),
                          ),
                          child: Text(
                            dateLabel.isNotEmpty ? '$method • $dateLabel' : method,
                            style: GoogleFonts.poppins(
                              fontSize: 9,
                              fontWeight: FontWeight.w700,
                              color: const Color(0xFF047857),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              );
            },
          ),
        ],
      ),
    );
  }

  // ================= SHARED / COMMON WIDGETS =================

  Widget _buildAnnouncements() {
    if (_recentAnnouncements.isEmpty) return const SizedBox();
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.02), blurRadius: 10, offset: const Offset(0, 4)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(color: const Color(0xFF8B5CF6).withOpacity(0.1), borderRadius: BorderRadius.circular(12)),
                child: const Icon(Icons.campaign, color: Color(0xFF8B5CF6), size: 20),
              ),
              const SizedBox(width: 12),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Notice Board', style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
                  Text('Latest announcements', style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF64748B))),
                ],
              ),
            ],
          ),
          const SizedBox(height: 16),
          ListView.separated(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: _recentAnnouncements.length > 3 ? 3 : _recentAnnouncements.length,
            separatorBuilder: (c, i) => const SizedBox(height: 12),
            itemBuilder: (context, index) {
              final a = _recentAnnouncements[index];
              return Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFFF1F5F9)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      a['title'] ?? '',
                      style: GoogleFonts.poppins(fontSize: 13, fontWeight: FontWeight.w600, color: const Color(0xFF1E293B)),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      a['content'] ?? '',
                      style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF64748B)),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              );
            },
          ),
        ],
      ),
    );
  }

  // ================= TEACHER / STUDENT WIDGETS =================

  Widget _buildTimetableToday() {
    if (_timetableToday.isEmpty) return const SizedBox();
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.02), blurRadius: 10, offset: const Offset(0, 4)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(color: const Color(0xFF06B6D4).withOpacity(0.1), borderRadius: BorderRadius.circular(12)),
                child: const Icon(Icons.schedule, color: Color(0xFF06B6D4), size: 20),
              ),
              const SizedBox(width: 12),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Today\'s Classes', style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
                  Text('Your schedule for today', style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF64748B))),
                ],
              ),
            ],
          ),
          const SizedBox(height: 16),
          ListView.separated(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: _timetableToday.length,
            separatorBuilder: (c, i) => const SizedBox(height: 12),
            itemBuilder: (context, index) {
              final slot = _timetableToday[index];
              return Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(color: const Color(0xFFF1F5F9), borderRadius: BorderRadius.circular(12)),
                    child: Center(child: Icon(Icons.book, size: 16, color: const Color(0xFF64748B))),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(slot['subject']?['name'] ?? 'Subject', style: GoogleFonts.poppins(fontSize: 13, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
                        Text('${slot['class']?['name'] ?? ''}-${slot['class']?['section'] ?? ''}', style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF64748B))),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(color: const Color(0xFFECFEFF), borderRadius: BorderRadius.circular(20)),
                    child: Text(slot['startTime'] ?? '', style: GoogleFonts.outfit(fontSize: 11, fontWeight: FontWeight.bold, color: const Color(0xFF0891B2))),
                  )
                ],
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildRecentHomework() {
    if (_recentHomework.isEmpty) return const SizedBox();
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(color: const Color(0xFF8B5CF6).withOpacity(0.1), borderRadius: BorderRadius.circular(12)),
                child: const Icon(Icons.assignment, color: Color(0xFF8B5CF6), size: 20),
              ),
              const SizedBox(width: 12),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Recent Homework', style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
                  Text('Latest assignments given', style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF64748B))),
                ],
              ),
            ],
          ),
          const SizedBox(height: 16),
          ..._recentHomework.take(3).map((hw) => Padding(
            padding: const EdgeInsets.only(bottom: 12.0),
            child: Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(12)),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(hw['title'] ?? '', style: GoogleFonts.poppins(fontSize: 13, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
                  const SizedBox(height: 4),
                  Text('${hw['subject']?['name'] ?? ''} | Submit by: ${hw['dueDate']?.toString().substring(0,10) ?? ''}', style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF64748B))),
                ],
              ),
            ),
          )).toList(),
        ],
      ),
    );
  }

  Widget _buildRecentMarks() {
    if (_recentMarks.isEmpty) return const SizedBox();
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(color: const Color(0xFFF59E0B).withOpacity(0.1), borderRadius: BorderRadius.circular(12)),
                child: const Icon(Icons.workspace_premium, color: Color(0xFFF59E0B), size: 20),
              ),
              const SizedBox(width: 12),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Recent Results', style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
                  Text('Latest examination scores', style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF64748B))),
                ],
              ),
            ],
          ),
          const SizedBox(height: 16),
          ..._recentMarks.take(3).map((mark) => Padding(
            padding: const EdgeInsets.only(bottom: 12.0),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(mark['examName'] ?? 'Exam', style: GoogleFonts.poppins(fontSize: 13, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
                      Text(mark['subjectName'] ?? '', style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF64748B))),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  decoration: BoxDecoration(color: const Color(0xFFF59E0B).withOpacity(0.1), borderRadius: BorderRadius.circular(20)),
                  child: Text('${mark['marksObtained']}/${mark['maxMarks']}', style: GoogleFonts.outfit(fontSize: 14, fontWeight: FontWeight.bold, color: const Color(0xFFD97706))),
                ),
              ],
            ),
          )).toList(),
        ],
      ),
    );
  }
  IconData _getIconForTitle(String title) {
    final lower = title.toLowerCase();
    if (lower.contains('student')) return Icons.groups_rounded;
    if (lower.contains('teacher')) return Icons.person_pin_rounded;
    if (lower.contains('class')) return Icons.school_rounded;
    if (lower.contains('admission')) return Icons.person_add_alt_1_rounded;
    if (lower.contains('fee') || lower.contains('collect')) return Icons.credit_card_rounded;
    if (lower.contains('result')) return Icons.workspace_premium_rounded;
    if (lower.contains('progress')) return Icons.badge_rounded;
    if (lower.contains('paper')) return Icons.description_rounded;
    if (lower.contains('key')) return Icons.vpn_key_rounded;
    if (lower.contains('installment')) return Icons.receipt_long_rounded;
    if (lower.contains('transaction')) return Icons.sync_alt_rounded;
    if (lower.contains('home work') || lower.contains('homework')) return Icons.edit_document;
    if (lower.contains('subject')) return Icons.menu_book_rounded;
    if (lower.contains('install')) return Icons.install_mobile_rounded;
    if (lower.contains('setting')) return Icons.settings_rounded;
    if (lower.contains('online exam')) return Icons.quiz_rounded;
    if (lower.contains('talent')) return Icons.emoji_events_rounded;
    if (lower.contains('salary')) return Icons.account_balance_wallet_rounded;
    return Icons.apps_rounded;
  }

  Widget _buildImageCard({
    required String imagePath,
    required String title,
    required Color borderColor,
    required VoidCallback onTap,
    double? customSize,
  }) {
    final double s = _uiScale(context);
    final double cardSize = customSize ?? (88 * s).clamp(68.0, 96.0);
    final double radius = (cardSize * 0.24).clamp(15.0, 22.0);
    final String resolvedUrl = (imagePath.startsWith('http') || imagePath.startsWith('data:'))
        ? imagePath
        : (imagePath.startsWith('/uploads/') || imagePath.startsWith('uploads/'))
            ? ApiService.getImageUrl(imagePath)
            : ApiService.getAppIconUrl(imagePath);
    return GestureDetector(
      onTap: onTap,
      child: Center(
        child: Container(
          width: cardSize,
          height: cardSize,
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(radius),
            border: Border.all(color: borderColor.withOpacity(0.5), width: 2.5),
            boxShadow: [
              BoxShadow(
                color: borderColor.withOpacity(0.22),
                blurRadius: 12,
                offset: const Offset(0, 5),
              ),
            ],
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular((radius - 3).clamp(12.0, 19.0)),
            child: CustomNetworkImage(
              resolvedUrl,
              fit: BoxFit.cover,
              errorBuilder: (c, e, s) => Container(
                color: borderColor.withOpacity(0.08),
                padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(_getIconForTitle(title), color: borderColor, size: 34),
                    const SizedBox(height: 4),
                    FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Text(
                        title,
                        textAlign: TextAlign.center,
                        style: GoogleFonts.poppins(
                          color: const Color(0xFF1E293B),
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildAdminModuleIconCard({
    required IconData icon,
    required String title,
    required Color bgColor,
    required Color accentColor,
    required VoidCallback onTap,
    double? customSize,
  }) {
    final double s = _uiScale(context);
    final double cardSize = customSize ?? (88 * s).clamp(68.0, 96.0);
    final double radius = (cardSize * 0.24).clamp(15.0, 22.0);
    return GestureDetector(
      onTap: onTap,
      child: Center(
        child: Container(
          width: cardSize,
          height: cardSize,
          padding: const EdgeInsets.all(7),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(radius),
            border: Border.all(color: accentColor.withOpacity(0.32), width: 2.0),
            boxShadow: [
              BoxShadow(
                color: accentColor.withOpacity(0.16),
                blurRadius: 12,
                offset: const Offset(0, 5),
              ),
            ],
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Expanded(
                child: Container(
                  width: double.infinity,
                  decoration: BoxDecoration(
                    color: bgColor,
                    borderRadius: BorderRadius.circular((radius - 6).clamp(10.0, 15.0)),
                  ),
                  alignment: Alignment.center,
                  child: Icon(icon, color: accentColor, size: (cardSize * 0.34).clamp(20.0, 30.0)),
                ),
              ),
              const SizedBox(height: 4),
              FittedBox(
                fit: BoxFit.scaleDown,
                child: Text(
                  title,
                  textAlign: TextAlign.center,
                  maxLines: 1,
                  style: GoogleFonts.poppins(
                    color: const Color(0xFF1E293B),
                    fontSize: 9.8,
                    fontWeight: FontWeight.w700,
                    height: 1.0,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildIconWidgetCard({
    required IconData icon,
    required String title,
    required Color borderColor,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 68,
            height: 68,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: borderColor, width: 3),
              boxShadow: [
                BoxShadow(
                  color: borderColor.withOpacity(0.35),
                  blurRadius: 12,
                  offset: const Offset(0, 5),
                ),
              ],
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(13),
              child: Center(
                child: Icon(
                  icon,
                  size: 32,
                  color: borderColor,
                ),
              ),
            ),
          ),
          const SizedBox(height: 8),
          // Title below the circle
          Text(
            title,
            textAlign: TextAlign.center,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: GoogleFonts.outfit(
              color: const Color(0xFF1E293B),
              fontSize: 11,
              fontWeight: FontWeight.w700,
              height: 1.2,
            ),
          ),
        ],
      ),
    );
  }
}

String? _extractYouTubeId(String url) {
  final trimmed = url.trim();
  if (trimmed.isEmpty) return null;
  final uri = Uri.tryParse(trimmed);
  if (uri == null) return null;
  final host = uri.host.toLowerCase();
  if (host.contains('youtu.be')) {
    return uri.pathSegments.isNotEmpty ? uri.pathSegments.first : null;
  }
  if (host.contains('youtube.com')) {
    final v = uri.queryParameters['v'];
    if (v != null && v.isNotEmpty) return v;
    final idx = uri.pathSegments.indexOf('shorts');
    if (idx != -1 && idx + 1 < uri.pathSegments.length) {
      return uri.pathSegments[idx + 1];
    }
    final eIdx = uri.pathSegments.indexOf('embed');
    if (eIdx != -1 && eIdx + 1 < uri.pathSegments.length) {
      return uri.pathSegments[eIdx + 1];
    }
  }
  return null;
}

class _AutoAnnouncementBannerSlider extends StatefulWidget {
  final List<Map<String, dynamic>> slides;
  final String userRole;

  const _AutoAnnouncementBannerSlider({
    required this.slides,
    required this.userRole,
  });

  @override
  State<_AutoAnnouncementBannerSlider> createState() =>
      _AutoAnnouncementBannerSliderState();
}

class _AutoAnnouncementBannerSliderState
    extends State<_AutoAnnouncementBannerSlider> {
  late final PageController _pageController;
  Timer? _autoSlideTimer;
  int _currentIndex = 0;

  @override
  void initState() {
    super.initState();
    _pageController = PageController();
    _startAutoSlide();
  }

  @override
  void didUpdateWidget(covariant _AutoAnnouncementBannerSlider oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.slides.length != widget.slides.length) {
      if (_currentIndex >= widget.slides.length) {
        _currentIndex = 0;
        if (_pageController.hasClients) {
          _pageController.jumpToPage(0);
        }
      }
      _startAutoSlide();
    }
  }

  void _startAutoSlide() {
    _autoSlideTimer?.cancel();
    if (widget.slides.length <= 1) return;
    _autoSlideTimer = Timer.periodic(const Duration(seconds: 4), (_) {
      if (!mounted || !_pageController.hasClients || widget.slides.length <= 1) {
        return;
      }
      final nextIndex = (_currentIndex + 1) % widget.slides.length;
      _pageController.animateToPage(
        nextIndex,
        duration: const Duration(milliseconds: 450),
        curve: Curves.easeInOut,
      );
    });
  }

  @override
  void dispose() {
    _autoSlideTimer?.cancel();
    _pageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF4F46E5).withOpacity(0.22),
            blurRadius: 16,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(24),
        child: AspectRatio(
          aspectRatio: 1200 / 520,
          child: PageView.builder(
            controller: _pageController,
            itemCount: widget.slides.length,
            onPageChanged: (index) {
              _currentIndex = index;
            },
            itemBuilder: (context, index) {
              final slide = widget.slides[index];
              final String rawImg = (slide['image'] ?? '').toString();
              final bool isVideo = slide['isVideo'] == true;
              final String videoUrl = (slide['videoUrl'] ?? '').toString().trim();
              final Map<String, dynamic> ann =
                  Map<String, dynamic>.from(slide['announcement'] as Map);
              final String title = (ann['title'] ?? 'Latest Announcement').toString();
              final String content = (ann['content'] ?? '').toString();

              return GestureDetector(
                onTap: () async {
                  if (isVideo && videoUrl.isNotEmpty) {
                    final uri = Uri.tryParse(videoUrl);
                    if (uri != null) {
                      final launched = await launchUrl(
                        uri,
                        mode: LaunchMode.externalApplication,
                      );
                      if (launched) return;
                    }
                  }
                  if (!context.mounted) return;
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => AnnouncementDetailsScreen(
                        announcement: ann,
                        userRole: widget.userRole,
                      ),
                    ),
                  );
                },
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    CustomNetworkImage(
                      ApiService.getImageUrl(rawImg),
                      fit: BoxFit.cover,
                      width: double.infinity,
                      height: double.infinity,
                      errorBuilder: (_, __, ___) => Container(
                        padding: const EdgeInsets.all(14),
                        decoration: const BoxDecoration(
                          gradient: LinearGradient(
                            colors: [Color(0xFF7C3AED), Color(0xFF4F46E5)],
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                          ),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              title,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.outfit(
                                color: Colors.white,
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              content,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.poppins(
                                color: Colors.white.withOpacity(0.9),
                                fontSize: 12,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    if (isVideo)
                      Center(
                        child: Container(
                          width: 48,
                          height: 48,
                          decoration: BoxDecoration(
                            color: Colors.black.withOpacity(0.55),
                            shape: BoxShape.circle,
                            border: Border.all(color: Colors.white, width: 2),
                          ),
                          child: const Icon(
                            Icons.play_arrow_rounded,
                            color: Colors.white,
                            size: 30,
                          ),
                        ),
                      ),
                  ],
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}
