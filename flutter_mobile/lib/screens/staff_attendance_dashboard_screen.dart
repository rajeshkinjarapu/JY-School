import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../services/api_service.dart';
import '../widgets/app_drawer.dart';
import 'mark_staff_attendance_screen.dart';
import 'staff_attendance_report_screen.dart';

class StaffAttendanceDashboardScreen extends StatefulWidget {
  final String currentRoute;
  const StaffAttendanceDashboardScreen({
    super.key,
    this.currentRoute = 'hr_dashboard',
  });

  @override
  State<StaffAttendanceDashboardScreen> createState() =>
      _StaffAttendanceDashboardScreenState();
}

class _StaffAttendanceDashboardScreenState
    extends State<StaffAttendanceDashboardScreen> {
  bool _isLoading = true;
  String? _errorMessage;

  int _totalStaff = 0;
  int _presentToday = 0;
  int _absentToday = 0;
  int _leaveOrHalfToday = 0;
  int _markedToday = 0;

  @override
  void initState() {
    super.initState();
    _fetchStats();
  }

  String _extractYmd(dynamic rawDate) {
    if (rawDate == null) return '';
    final str = rawDate.toString();
    if (str.contains('T00:00:00')) {
      return str.split('T').first;
    }
    final parsed = DateTime.tryParse(str);
    if (parsed != null) {
      return DateFormat('yyyy-MM-dd').format(parsed.toLocal());
    }
    return str.split('T').first;
  }

  Future<void> _fetchStats() async {
    if (mounted) {
      setState(() {
        _isLoading = true;
        _errorMessage = null;
      });
    }

    try {
      final now = DateTime.now();
      final todayYmd = DateFormat('yyyy-MM-dd').format(now);

      final results = await Future.wait([
        ApiService.getTeachers(),
        ApiService.getTeacherAttendance(month: now.month, year: now.year),
      ]);

      final teachersRes = results[0];
      final attRes = results[1];

      final List<dynamic> teachers = teachersRes['success'] == true &&
              teachersRes['data'] is List
          ? List<dynamic>.from(teachersRes['data'])
          : <dynamic>[];

      final List<dynamic> records =
          attRes['success'] == true && attRes['data'] is List
              ? List<dynamic>.from(attRes['data'])
              : <dynamic>[];

      final Map<String, String> todayMap = {};
      for (final r in records) {
        if (r is! Map) continue;
        if (_extractYmd(r['date']) != todayYmd) continue;
        final tId = r['teacherId']?.toString();
        if (tId == null || tId.isEmpty) continue;
        todayMap[tId] = (r['status'] ?? '').toString().toUpperCase();
      }

      int present = 0;
      int absent = 0;
      int leaveOrHalf = 0;
      for (final status in todayMap.values) {
        if (status == 'PRESENT') {
          present++;
        } else if (status == 'ABSENT') {
          absent++;
        } else if (status == 'LEAVE' ||
            status == 'LATE' ||
            status == 'HALF_DAY') {
          leaveOrHalf++;
        }
      }

      if (mounted) {
        setState(() {
          _totalStaff = teachers.length;
          _presentToday = present;
          _absentToday = absent;
          _leaveOrHalfToday = leaveOrHalf;
          _markedToday = todayMap.length;
          _errorMessage = teachersRes['success'] == true
              ? null
              : (teachersRes['message']?.toString() ??
                  'Failed to load staff stats');
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _errorMessage = 'Failed to load staff stats: $e';
          _isLoading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final unmarked =
        (_totalStaff - _markedToday) > 0 ? (_totalStaff - _markedToday) : 0;
    final attendancePct = _totalStaff > 0
        ? ((_presentToday / _totalStaff) * 100).round().clamp(0, 100)
        : 0;

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FE),
      drawer: AppDrawer(currentRoute: widget.currentRoute),
      appBar: AppBar(
        title: Text(
          'Staff Attendance Manager',
          style: GoogleFonts.outfit(fontWeight: FontWeight.bold, fontSize: 20),
        ),
        backgroundColor: Colors.transparent,
        foregroundColor: Colors.white,
        elevation: 0,
        actions: [
          IconButton(
            onPressed: _fetchStats,
            icon: const Icon(Icons.refresh_rounded),
            tooltip: 'Refresh',
          ),
        ],
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF0E2666), Color(0xFF0B1F54), Color(0xFF081742)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
        ),
      ),
      body: SafeArea(
        bottom: true,
        child: _isLoading
            ? const Center(
                child: CircularProgressIndicator(color: Color(0xFF0E2666)),
              )
            : RefreshIndicator(
                onRefresh: _fetchStats,
                color: const Color(0xFF0E2666),
                child: Stack(
                  children: [
                    Container(
                      height: 112,
                      decoration: const BoxDecoration(
                        gradient: LinearGradient(
                          colors: [
                            Color(0xFF0E2666),
                            Color(0xFF0B1F54),
                            Color(0xFF081742)
                          ],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        borderRadius: BorderRadius.only(
                          bottomLeft: Radius.circular(28),
                          bottomRight: Radius.circular(28),
                        ),
                      ),
                    ),
                    SingleChildScrollView(
                      physics: const AlwaysScrollableScrollPhysics(),
                      padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 6),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  DateFormat('EEEE, d MMM yyyy')
                                      .format(DateTime.now()),
                                  style: GoogleFonts.poppins(
                                    color: Colors.white.withOpacity(0.92),
                                    fontSize: 13,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 4,
                                  ),
                                  decoration: BoxDecoration(
                                    color: _markedToday > 0
                                        ? const Color(0xFF10B981)
                                            .withOpacity(0.22)
                                        : Colors.amber.withOpacity(0.22),
                                    borderRadius: BorderRadius.circular(20),
                                    border: Border.all(
                                      color: Colors.white.withOpacity(0.25),
                                    ),
                                  ),
                                  child: Text(
                                    _markedToday > 0
                                        ? 'Marked $_markedToday / $_totalStaff'
                                        : 'Pending Today',
                                    style: GoogleFonts.poppins(
                                      color: Colors.white,
                                      fontSize: 11,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 16),
                          if (_errorMessage != null)
                            Container(
                              margin: const EdgeInsets.only(bottom: 14),
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: const Color(0xFFFFF1F2),
                                borderRadius: BorderRadius.circular(14),
                                border: Border.all(
                                  color: const Color(0xFFFDA4AF),
                                ),
                              ),
                              child: Row(
                                children: [
                                  const Icon(
                                    Icons.error_outline_rounded,
                                    color: Color(0xFFE11D48),
                                    size: 20,
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(
                                      _errorMessage!,
                                      style: GoogleFonts.poppins(
                                        fontSize: 12,
                                        color: const Color(0xFF9F1239),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          _buildStatsGrid(),
                          const SizedBox(height: 16),
                          // Attendance Progress Summary Bar
                          Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: const Color(0xFFE2E8F0),
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text(
                                      'Today\'s Presence Rate',
                                      style: GoogleFonts.outfit(
                                        fontSize: 14,
                                        fontWeight: FontWeight.bold,
                                        color: const Color(0xFF1E293B),
                                      ),
                                    ),
                                    Text(
                                      '$attendancePct% ($unmarked Unmarked)',
                                      style: GoogleFonts.poppins(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w600,
                                        color: const Color(0xFF0E2666),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(8),
                                  child: LinearProgressIndicator(
                                    value: _totalStaff > 0
                                        ? (_presentToday / _totalStaff)
                                            .clamp(0.0, 1.0)
                                        : 0.0,
                                    minHeight: 8,
                                    backgroundColor: const Color(0xFFE2E8F0),
                                    valueColor:
                                        const AlwaysStoppedAnimation<Color>(
                                      Color(0xFF10B981),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 24),
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 6),
                            child: Text(
                              'Quick Actions',
                              style: GoogleFonts.outfit(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                                color: const Color(0xFF1E293B),
                              ),
                            ),
                          ),
                          const SizedBox(height: 12),
                          _buildActionCards(context),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
      ),
    );
  }

  Widget _buildStatsGrid() {
    return GridView.count(
      crossAxisCount: 2,
      crossAxisSpacing: 14,
      mainAxisSpacing: 14,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      childAspectRatio: 2.1,
      children: [
        _buildStatCard(
          'Total Staff',
          _totalStaff.toString(),
          Icons.groups_rounded,
          const Color(0xFF3B82F6),
          const Color(0xFFEFF6FF),
        ),
        _buildStatCard(
          'Present Today',
          _presentToday.toString(),
          Icons.how_to_reg_rounded,
          const Color(0xFF10B981),
          const Color(0xFFF0FDF4),
        ),
        _buildStatCard(
          'Absent Today',
          _absentToday.toString(),
          Icons.person_off_rounded,
          const Color(0xFFF43F5E),
          const Color(0xFFFFF1F2),
        ),
        _buildStatCard(
          'Leave / Half Day',
          _leaveOrHalfToday.toString(),
          Icons.schedule_rounded,
          const Color(0xFFF59E0B),
          const Color(0xFFFFFBEB),
        ),
      ],
    );
  }

  Widget _buildStatCard(String title, String value, IconData icon, Color primaryColor, Color bgColor) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: primaryColor.withOpacity(0.3), width: 1.5), // Subtle colored border
        boxShadow: [
          BoxShadow(color: primaryColor.withOpacity(0.12), blurRadius: 12, offset: const Offset(0, 6)), // Colored glow shadow
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: bgColor,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, color: primaryColor, size: 22),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(value, style: GoogleFonts.outfit(fontSize: 22, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
                  const SizedBox(height: 2),
                  Text(title, style: GoogleFonts.poppins(fontSize: 11, fontWeight: FontWeight.w600, color: const Color(0xFF64748B))),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildActionCards(BuildContext context) {
    return Column(
      children: [
        _buildActionTile(
          context,
          title: 'Mark Today\'s Attendance',
          subtitle: 'Record present, absent, leave, or half day for staff.',
          icon: Icons.fact_check_rounded,
          color: const Color(0xFF4F46E5),
          onTap: () async {
            await Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => const MarkStaffAttendanceScreen(),
              ),
            );
            _fetchStats();
          },
        ),
        const SizedBox(height: 14),
        _buildActionTile(
          context,
          title: 'View Attendance Reports',
          subtitle: 'Monthly register & summary for payroll processing.',
          icon: Icons.bar_chart_rounded,
          color: const Color(0xFF0D9488),
          onTap: () => Navigator.push(
            context,
            MaterialPageRoute(
              builder: (_) => const StaffAttendanceReportScreen(),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildActionTile(BuildContext context, {required String title, required String subtitle, required IconData icon, required Color color, required VoidCallback onTap}) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 10, offset: const Offset(0, 4)),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(20),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(20),
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [color.withOpacity(0.8), color],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: [BoxShadow(color: color.withOpacity(0.3), blurRadius: 8, offset: const Offset(0, 4))],
                  ),
                  child: Icon(icon, color: Colors.white, size: 28),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(title, style: GoogleFonts.outfit(fontSize: 17, fontWeight: FontWeight.w700, color: const Color(0xFF1E293B))),
                      const SizedBox(height: 4),
                      Text(subtitle, style: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF64748B))),
                    ],
                  ),
                ),
                Icon(Icons.arrow_forward_ios_rounded, color: Colors.grey.shade400, size: 16),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
