import 'package:flutter/material.dart';
import 'package:font_awesome_flutter/font_awesome_flutter.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../services/api_service.dart';
import '../../widgets/app_drawer.dart';
import '../add_teacher_screen.dart';
import '../hr_salary_screen.dart';
import '../leave_screen.dart';
import '../staff_attendance_dashboard_screen.dart';
import '../teacher_profile_screen.dart';
import '../teachers_screen.dart';
import 'hr_biometric_screen.dart';
import 'hr_communication_screen.dart';
import 'hr_exit_cert_screen.dart';
import 'hr_performance_screen.dart';
import 'hr_pf_esi_screen.dart';
import 'hr_reports_screen.dart';
import 'hr_setup_screen.dart';
import 'hr_staff_directory_screen.dart';
import 'hr_ui_helpers.dart';

class _HrDockItem {
  final String label;
  final IconData icon;
  final Color color;
  final Widget Function() builder;

  const _HrDockItem({
    required this.label,
    required this.icon,
    required this.color,
    required this.builder,
  });
}

class HrHubScreen extends StatefulWidget {
  const HrHubScreen({super.key});

  @override
  State<HrHubScreen> createState() => _HrHubScreenState();
}

class _HrHubScreenState extends State<HrHubScreen> {
  bool _isLoading = true;
  String? _error;
  Map<String, dynamic> _overview = {};
  List<dynamic> _teachers = [];
  String _search = '';

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    if (mounted) {
      setState(() {
        _isLoading = true;
        _error = null;
      });
    }
    final results = await Future.wait([
      ApiService.getHrOverview(),
      ApiService.getTeachers(),
    ]);
    if (!mounted) return;
    final overRes = results[0];
    final teachRes = results[1];

    setState(() {
      if (overRes['success'] == true && overRes['data'] is Map) {
        _overview = Map<String, dynamic>.from(overRes['data'] as Map);
      }
      if (teachRes['success'] == true && teachRes['data'] is List) {
        _teachers = List<dynamic>.from(teachRes['data']);
      }
      if (overRes['success'] != true && teachRes['success'] != true) {
        _error = overRes['message']?.toString() ?? 'Failed to load HR hub';
      }
      _isLoading = false;
    });
  }

  void _push(Widget page) {
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => page)).then((_) {
      if (mounted) _loadData();
    });
  }

  Future<void> _openAddStaffMenu() async {
    await showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => SafeArea(
        bottom: true,
        child: Container(
          padding: const EdgeInsets.fromLTRB(18, 16, 18, 20),
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('Onboard Staff Member', style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w700, color: HrColors.navy)),
              const SizedBox(height: 12),
              ListTile(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                tileColor: HrColors.bg,
                leading: const CircleAvatar(backgroundColor: HrColors.indigo, foregroundColor: Colors.white, child: Icon(Icons.school_rounded)),
                title: Text('Add Teaching Faculty', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
                subtitle: Text('Creates Teacher profile & app login', style: GoogleFonts.plusJakartaSans(fontSize: 12)),
                onTap: () {
                  Navigator.of(ctx).pop();
                  _push(const AddTeacherScreen());
                },
              ),
              const SizedBox(height: 10),
              ListTile(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                tileColor: HrColors.bg,
                leading: const CircleAvatar(backgroundColor: HrColors.violet, foregroundColor: Colors.white, child: Icon(Icons.badge_rounded)),
                title: Text('Add Non-Teaching / Support', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
                subtitle: Text('Office, Driver, Peon, Security & Support staff', style: GoogleFonts.plusJakartaSans(fontSize: 12)),
                onTap: () {
                  Navigator.of(ctx).pop();
                  _push(const HrStaffDirectoryScreen(openAddModalOnStart: true));
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  List<dynamic> get _filteredTeachers {
    final q = _search.trim().toLowerCase();
    final filtered = _teachers.where((raw) {
      if (raw is! Map) return false;
      if (q.isEmpty) return true;
      final user = raw['user'] is Map ? raw['user'] as Map : const {};
      final name = (user['name'] ?? '').toString().toLowerCase();
      final phone = (user['phone'] ?? '').toString().toLowerCase();
      final code = (raw['employeeId'] ?? raw['teacherId'] ?? '').toString().toLowerCase();
      final spec = (raw['specialization'] ?? raw['designation'] ?? '').toString().toLowerCase();
      return name.contains(q) || phone.contains(q) || code.contains(q) || spec.contains(q);
    }).toList();
    return filtered.take(50).toList();
  }

  @override
  Widget build(BuildContext context) {
    final totalStaff = _overview['totalStaff'] ?? _teachers.length;
    final teachingCount = _overview['teachingCount'] ?? _teachers.length;
    final nonTeachingCount = _overview['nonTeachingCount'] ?? 0;
    final presentToday = _overview['presentToday'] ?? 0;
    final markedToday = _overview['attendanceMarkedToday'] ?? 0;
    final pendingLeaves = _overview['pendingLeaves'] ?? 0;
    final curMonth = _overview['currentMonth'] is int ? _overview['currentMonth'] as int : DateTime.now().month;
    final curYear = _overview['currentYear'] is int ? _overview['currentYear'] as int : DateTime.now().year;
    final totalPayroll = _overview['totalPayroll'] ?? 0;
    final paidSlips = _overview['paidSlips'] ?? 0;
    final totalSlips = _overview['totalSlips'] ?? 0;
    final deptsCount = _overview['departmentsCount'] ?? 0;
    final desigsCount = _overview['designationsCount'] ?? 0;
    final docsCount = _overview['documentsCount'] ?? 0;

    final List<_HrDockItem> modules = [
      _HrDockItem(label: 'Staff Roster', icon: Icons.groups_rounded, color: HrColors.indigo, builder: () => const HrStaffDirectoryScreen()),
      _HrDockItem(label: 'Teachers', icon: Icons.school_rounded, color: HrColors.sky, builder: () => const TeachersScreen()),
      _HrDockItem(label: 'Attendance', icon: Icons.co_present_rounded, color: HrColors.emerald, builder: () => const StaffAttendanceDashboardScreen(currentRoute: 'staff_attendance')),
      _HrDockItem(label: 'Leaves', icon: Icons.time_to_leave_rounded, color: HrColors.amber, builder: () => const LeaveScreen()),
      _HrDockItem(label: 'Payroll', icon: Icons.payments_rounded, color: HrColors.teal, builder: () => const HrSalaryScreen()),
      _HrDockItem(label: 'Depts & Docs', icon: Icons.apartment_rounded, color: HrColors.violet, builder: () => const HrSetupScreen()),
      _HrDockItem(label: 'Biometric', icon: Icons.fingerprint_rounded, color: const Color(0xFF0284C7), builder: () => const HrBiometricScreen()),
      _HrDockItem(label: 'PF & ESI', icon: Icons.account_balance_rounded, color: const Color(0xFF059669), builder: () => const HrPfEsiScreen()),
      _HrDockItem(label: 'Exits & Certs', icon: Icons.workspace_premium_outlined, color: HrColors.rose, builder: () => const HrExitCertScreen()),
      _HrDockItem(label: 'Performance', icon: Icons.insights_rounded, color: const Color(0xFF9333EA), builder: () => const HrPerformanceScreen()),
      _HrDockItem(label: 'Notices & Desk', icon: Icons.campaign_rounded, color: const Color(0xFFEA580C), builder: () => const HrCommunicationScreen()),
      _HrDockItem(label: 'HR Reports', icon: Icons.bar_chart_rounded, color: const Color(0xFF334155), builder: () => const HrReportsScreen()),
    ];

    final roster = _filteredTeachers;

    return Scaffold(
      backgroundColor: HrColors.bg,
      drawer: const AppDrawer(currentRoute: 'hr_dashboard'),
      appBar: HrAppBar(
        title: 'HR & Staff Hub',
        subtitle: 'Enterprise Workforce Management',
        actions: [
          IconButton(tooltip: 'Add Staff', icon: const Icon(Icons.person_add_alt_1_rounded), onPressed: _openAddStaffMenu),
          IconButton(tooltip: 'Refresh', icon: const Icon(Icons.refresh_rounded), onPressed: _loadData),
        ],
      ),
      body: SafeArea(
        top: false,
        bottom: true,
        child: RefreshIndicator(
          onRefresh: _loadData,
          color: HrColors.indigo,
          child: _isLoading
              ? const Center(child: CircularProgressIndicator(color: HrColors.indigo))
              : _error != null
                  ? ListView(
                      children: [
                        const SizedBox(height: 60),
                        HrEmptyState(icon: Icons.error_outline, title: 'Unable to load HR Hub', subtitle: _error!),
                      ],
                    )
                  : ListView(
                      padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
                      children: [
                        GridView.count(
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          crossAxisCount: 2,
                          mainAxisSpacing: 10,
                          crossAxisSpacing: 10,
                          childAspectRatio: 1.38,
                          children: [
                            HrKpiTile(
                              label: 'Active Staff',
                              value: '$totalStaff',
                              subtitle: '$teachingCount Teach • $nonTeachingCount Ops',
                              icon: Icons.groups_rounded,
                              color: HrColors.indigo,
                              onTap: () => _push(const HrStaffDirectoryScreen()),
                            ),
                            HrKpiTile(
                              label: 'Present Today',
                              value: '$presentToday',
                              subtitle: '$markedToday marked today',
                              icon: Icons.how_to_reg_rounded,
                              color: HrColors.emerald,
                              onTap: () => _push(const StaffAttendanceDashboardScreen(currentRoute: 'staff_attendance')),
                            ),
                            HrKpiTile(
                              label: 'Pending Leaves',
                              value: '$pendingLeaves',
                              subtitle: 'Leave requests',
                              icon: Icons.event_busy_rounded,
                              color: HrColors.amber,
                              onTap: () => _push(const LeaveScreen()),
                            ),
                            HrKpiTile(
                              label: 'Payroll (${hrMonthName(curMonth)} $curYear)',
                              value: hrFormatCurrency(totalPayroll),
                              subtitle: '$paidSlips/$totalSlips slips paid',
                              icon: Icons.account_balance_wallet_rounded,
                              color: HrColors.violet,
                              onTap: () => _push(const HrSalaryScreen()),
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),
                        InkWell(
                          onTap: () => _push(const HrSetupScreen()),
                          borderRadius: BorderRadius.circular(14),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                colors: [HrColors.indigo.withOpacity(0.08), HrColors.violet.withOpacity(0.08)],
                              ),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(color: HrColors.indigo.withOpacity(0.22)),
                            ),
                            child: Row(
                              children: [
                                const Icon(Icons.account_tree_outlined, color: HrColors.indigo, size: 19),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Text(
                                    '$deptsCount Depts • $desigsCount Roles • $docsCount Docs Vault',
                                    style: GoogleFonts.plusJakartaSans(fontSize: 12.5, fontWeight: FontWeight.w700, color: HrColors.navy),
                                  ),
                                ),
                                const Icon(Icons.arrow_forward_ios_rounded, size: 13, color: HrColors.indigo),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(height: 18),
                        Text('HR Suite Modules', style: GoogleFonts.outfit(fontSize: 17, fontWeight: FontWeight.w700, color: HrColors.navy)),
                        const SizedBox(height: 10),
                        GridView.builder(
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          itemCount: modules.length,
                          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 3,
                            mainAxisSpacing: 10,
                            crossAxisSpacing: 10,
                            childAspectRatio: 1.05,
                          ),
                          itemBuilder: (_, idx) {
                            final m = modules[idx];
                            return InkWell(
                              onTap: () => _push(m.builder()),
                              borderRadius: BorderRadius.circular(16),
                              child: Container(
                                padding: const EdgeInsets.all(10),
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(color: HrColors.border),
                                  boxShadow: [
                                    BoxShadow(color: m.color.withOpacity(0.06), blurRadius: 8, offset: const Offset(0, 3)),
                                  ],
                                ),
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    Container(
                                      width: 40,
                                      height: 40,
                                      decoration: BoxDecoration(
                                        color: m.color.withOpacity(0.12),
                                        borderRadius: BorderRadius.circular(12),
                                      ),
                                      child: Icon(m.icon, color: m.color, size: 21),
                                    ),
                                    const SizedBox(height: 8),
                                    Text(
                                      m.label,
                                      textAlign: TextAlign.center,
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 11.5,
                                        fontWeight: FontWeight.w700,
                                        color: HrColors.navy,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            );
                          },
                        ),
                        const SizedBox(height: 20),
                        Row(
                          children: [
                            Expanded(
                              child: Text('Active Faculty Roster', style: GoogleFonts.outfit(fontSize: 17, fontWeight: FontWeight.w700, color: HrColors.navy)),
                            ),
                            TextButton(
                              onPressed: () => _push(const HrStaffDirectoryScreen()),
                              child: Text('Full Directory →', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        TextField(
                          onChanged: (v) => setState(() => _search = v),
                          decoration: InputDecoration(
                            hintText: 'Search faculty by name, ID, phone, subject...',
                            prefixIcon: const Icon(Icons.search_rounded, color: HrColors.indigo),
                            filled: true,
                            fillColor: Colors.white,
                            contentPadding: const EdgeInsets.symmetric(vertical: 11, horizontal: 14),
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: HrColors.border)),
                            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: HrColors.border)),
                          ),
                        ),
                        const SizedBox(height: 12),
                        if (roster.isEmpty)
                          const HrEmptyState(
                            icon: Icons.person_search_rounded,
                            title: 'No matching faculty',
                            subtitle: 'Try searching by another name, code, or open Full Directory.',
                          )
                        else
                          ...roster.whereType<Map>().map((raw) {
                            final t = Map<String, dynamic>.from(raw);
                            final user = t['user'] is Map ? t['user'] as Map : const {};
                            final name = (user['name'] ?? 'Teacher').toString();
                            final phone = (user['phone'] ?? '').toString();
                            final code = (t['employeeId'] ?? t['teacherId'] ?? '').toString();
                            final roleDesc = (t['specialization'] ?? t['designation'] ?? 'Faculty').toString();
                            return InkWell(
                              onTap: () => _push(TeacherProfileScreen(teacher: t)),
                              borderRadius: BorderRadius.circular(16),
                              child: Container(
                                margin: const EdgeInsets.only(bottom: 10),
                                padding: const EdgeInsets.all(12),
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(color: HrColors.border),
                                ),
                                child: Row(
                                  children: [
                                    HrStaffAvatar(name: name, photoUrl: t['photoUrl']?.toString(), size: 46),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            name,
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 15, color: HrColors.navy),
                                          ),
                                          const SizedBox(height: 2),
                                          Text(
                                            [code, roleDesc].where((e) => e.isNotEmpty).join(' • '),
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: GoogleFonts.plusJakartaSans(fontSize: 12, color: HrColors.slate),
                                          ),
                                        ],
                                      ),
                                    ),
                                    if (phone.isNotEmpty) ...[
                                      IconButton(
                                        tooltip: 'Call',
                                        visualDensity: VisualDensity.compact,
                                        icon: const Icon(Icons.call_rounded, color: HrColors.indigo, size: 19),
                                        onPressed: () => hrLaunchCall(context, phone),
                                      ),
                                      IconButton(
                                        tooltip: 'WhatsApp',
                                        visualDensity: VisualDensity.compact,
                                        icon: const FaIcon(FontAwesomeIcons.whatsapp, color: HrColors.emerald, size: 19),
                                        onPressed: () => hrLaunchWhatsApp(context, phone),
                                      ),
                                    ],
                                    const Icon(Icons.chevron_right_rounded, color: HrColors.slate),
                                  ],
                                ),
                              ),
                            );
                          }),
                      ],
                    ),
        ),
      ),
    );
  }
}
