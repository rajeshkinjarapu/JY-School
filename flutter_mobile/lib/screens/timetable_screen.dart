import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../services/api_service.dart';
import '../widgets/app_drawer.dart';
import 'package:intl/intl.dart';

class TimetableScreen extends StatefulWidget {
  const TimetableScreen({super.key});

  @override
  State<TimetableScreen> createState() => _TimetableScreenState();
}

class _TimetableScreenState extends State<TimetableScreen> {
  int _currentIndex = 0;
  String? _userRole;

  @override
  void initState() {
    super.initState();
    _loadUserRole();
  }

  Future<void> _loadUserRole() async {
    final prefs = await SharedPreferences.getInstance();
    final userString = prefs.getString('user');
    if (userString != null) {
      final user = jsonDecode(userString);
      setState(() {
        _userRole = user['role'];
      });
    }
  }

  bool _hasFullAccess() {
    return _userRole == 'SUPER_ADMIN' || _userRole == 'ADMIN';
  }

  @override
  Widget build(BuildContext context) {
    if (_userRole == null) return const Scaffold(body: Center(child: CircularProgressIndicator()));

    List<Widget> screens = [
      const TimetableDashboardTab(),
      const TimetableViewTab(),
      if (_hasFullAccess() || _userRole == 'TEACHER') const TimetableRequestsTab(),
      if (_hasFullAccess()) const TimetableManageTab(),
      if (_hasFullAccess()) const TimetableReportsTab(),
    ];

    List<BottomNavigationBarItem> navItems = [
      const BottomNavigationBarItem(icon: Icon(Icons.dashboard), label: 'Dashboard'),
      const BottomNavigationBarItem(icon: Icon(Icons.calendar_month), label: 'Timetable'),
      if (_hasFullAccess() || _userRole == 'TEACHER') const BottomNavigationBarItem(icon: Icon(Icons.approval), label: 'Requests'),
      if (_hasFullAccess()) const BottomNavigationBarItem(icon: Icon(Icons.edit), label: 'Manage'),
      if (_hasFullAccess()) const BottomNavigationBarItem(icon: Icon(Icons.bar_chart), label: 'Reports'),
    ];

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      drawer: const AppDrawer(currentRoute: 'timetable'),
      appBar: AppBar(
        title: Text('Timetable ERP', style: GoogleFonts.outfit(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 20)),
        iconTheme: const IconThemeData(color: Colors.white),
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF00114F), Color(0xFF000A30)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
        ),
        elevation: 0,
      ),
      body: screens[_currentIndex],
      floatingActionButton: FloatingActionButton(
        onPressed: () {
          // Emergency substitute
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Emergency Substitute Routing Triggered')));
        },
        backgroundColor: Colors.redAccent,
        child: const Icon(Icons.warning_amber_rounded, color: Colors.white),
      ),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 20, offset: const Offset(0, -5))],
        ),
        child: BottomNavigationBar(
          currentIndex: _currentIndex,
          onTap: (index) => setState(() => _currentIndex = index),
          type: BottomNavigationBarType.fixed,
          backgroundColor: Colors.white,
          selectedItemColor: const Color(0xFF6366F1),
          unselectedItemColor: const Color(0xFF94A3B8),
          selectedLabelStyle: GoogleFonts.poppins(fontWeight: FontWeight.bold, fontSize: 11),
          unselectedLabelStyle: GoogleFonts.poppins(fontWeight: FontWeight.w500, fontSize: 11),
          items: navItems,
        ),
      ),
    );
  }
}

// ----------------------------------------------------------------------
// 1. DASHBOARD TAB
// ----------------------------------------------------------------------
class TimetableDashboardTab extends StatefulWidget {
  const TimetableDashboardTab({super.key});
  @override
  State<TimetableDashboardTab> createState() => _TimetableDashboardTabState();
}

class _TimetableDashboardTabState extends State<TimetableDashboardTab> {
  Map<String, dynamic> _stats = {};
  List<dynamic> _clashes = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _fetchData();
  }

  Future<void> _fetchData() async {
    try {
      final statsRes = await ApiService.getTimetableStats();
      final clashesRes = await ApiService.getTimetableClashes();
      
      if (mounted) {
        setState(() {
          _stats = statsRes['success'] ? (statsRes['data'] ?? {}) : {};
          _clashes = clashesRes['success'] ? (clashesRes['data'] ?? []) : [];
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) return const Center(child: CircularProgressIndicator());

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: _buildStatCard('Classes', _stats['classes']?.toString() ?? '0', Icons.menu_book, const Color(0xFFECFDF5), const Color(0xFF10B981))),
              const SizedBox(width: 12),
              Expanded(child: _buildStatCard('Teachers', _stats['teachers']?.toString() ?? '0', Icons.people, const Color(0xFFEFF6FF), const Color(0xFF3B82F6))),
              const SizedBox(width: 12),
              Expanded(child: _buildStatCard('Subjects', _stats['subjects']?.toString() ?? '0', Icons.library_books, const Color(0xFFFEF2F2), const Color(0xFFEF4444))),
            ],
          ),
          const SizedBox(height: 24),
          
          Row(
            children: [
              const Icon(Icons.error_outline, color: Colors.redAccent),
              const SizedBox(width: 8),
              Text('Clash Detection Alerts', style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(color: Colors.redAccent.withOpacity(0.1), borderRadius: BorderRadius.circular(20)),
                child: Text('${_clashes.length} Issues', style: GoogleFonts.poppins(color: Colors.redAccent, fontWeight: FontWeight.bold, fontSize: 12)),
              ),
            ],
          ),
          const SizedBox(height: 16),
          
          if (_clashes.isEmpty)
            Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFE2E8F0))),
              child: Center(
                child: Column(
                  children: [
                    const Icon(Icons.check_circle_outline, color: Colors.green, size: 48),
                    const SizedBox(height: 8),
                    Text('No Clashes Detected', style: GoogleFonts.poppins(fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
                    Text('Timetable is perfectly synced.', style: GoogleFonts.poppins(color: const Color(0xFF64748B), fontSize: 12)),
                  ],
                ),
              ),
            )
          else
            ..._clashes.map((clash) => Container(
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFFFEF2F2),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFFECACA)),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: const BoxDecoration(color: Colors.redAccent, shape: BoxShape.circle),
                    child: const Icon(Icons.warning_amber_rounded, color: Colors.white, size: 20),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Conflict for ${clash['teacher']}', style: GoogleFonts.poppins(fontWeight: FontWeight.bold, color: const Color(0xFF991B1B))),
                        Text('${clash['day']} - Period ${clash['periodNumber']}', style: GoogleFonts.poppins(fontSize: 13, color: const Color(0xFFB91C1C))),
                      ],
                    ),
                  ),
                ],
              ),
            )).toList(),
        ],
      ),
    );
  }

  Widget _buildStatCard(String title, String value, IconData icon, Color bgColor, Color iconColor) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: const Color(0xFFE2E8F0)), boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.02), blurRadius: 10, offset: const Offset(0, 4))]),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(padding: const EdgeInsets.all(8), decoration: BoxDecoration(color: bgColor, borderRadius: BorderRadius.circular(12)), child: Icon(icon, color: iconColor, size: 20)),
          const SizedBox(height: 12),
          Text(value, style: GoogleFonts.outfit(fontSize: 24, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
          Text(title, style: GoogleFonts.poppins(fontSize: 12, fontWeight: FontWeight.w500, color: const Color(0xFF64748B))),
        ],
      ),
    );
  }
}

// ----------------------------------------------------------------------
// 2. TIMETABLE VIEW TAB
// ----------------------------------------------------------------------
class TimetableViewTab extends StatefulWidget {
  const TimetableViewTab({super.key});
  @override
  State<TimetableViewTab> createState() => _TimetableViewTabState();
}

class _TimetableViewTabState extends State<TimetableViewTab> with SingleTickerProviderStateMixin {
  late TabController _dayTabController;
  Map<String, dynamic> _timetable = {};
  List<dynamic> _classes = [];
  String? _selectedClassId;
  String? _userRole;
  bool _isLoading = true;
  final List<String> _days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  @override
  void initState() {
    super.initState();
    _dayTabController = TabController(length: _days.length, vsync: this);
    _fetchTimetable();
  }

  Future<void> _fetchTimetable() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final userString = prefs.getString('user');
      final user = jsonDecode(userString!);
      _userRole = user['role'];

      if (_userRole == 'SUPER_ADMIN' || _userRole == 'ADMIN') {
        final classesRes = await ApiService.getClasses();
        if (mounted) {
          setState(() {
            _classes = classesRes['success'] ? (classesRes['data'] ?? []) : [];
            if (_classes.isNotEmpty) _selectedClassId = _classes[0]['id'].toString();
          });
          if (_selectedClassId != null) await _fetchClassTimetable(_selectedClassId!);
        }
      } else if (_userRole == 'TEACHER') {
        final res = await ApiService.getTeacherTimetable(user['teacherId']);
        if (mounted) setState(() { _timetable = res['success'] ? res['data'] : {}; _isLoading = false; });
      } else {
        final res = await ApiService.getTimetable(user['student']['classId']);
        if (mounted) setState(() { _timetable = res['success'] ? res['data'] : {}; _isLoading = false; });
      }
    } catch (e) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _fetchClassTimetable(String classId) async {
    setState(() => _isLoading = true);
    final res = await ApiService.getTimetable(classId);
    if (mounted) setState(() { _timetable = res['success'] ? res['data'] : {}; _isLoading = false; });
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) return const Center(child: CircularProgressIndicator());
    return Column(
      children: [
        if (_userRole == 'SUPER_ADMIN' || _userRole == 'ADMIN')
          Container(
            margin: const EdgeInsets.all(16),
            padding: const EdgeInsets.symmetric(horizontal: 16),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFE2E8F0))),
            child: DropdownButtonHideUnderline(
              child: DropdownButton<String>(
                isExpanded: true,
                value: _selectedClassId,
                items: _classes.map((cls) => DropdownMenuItem(value: cls['id'].toString(), child: Text('${cls['name'] ?? ''} ${cls['section'] ?? ''}'.trim()))).toList(),
                onChanged: (v) { setState(() => _selectedClassId = v); if(v!=null) _fetchClassTimetable(v); },
              ),
            ),
          ),
        Container(
          color: Colors.white,
          child: TabBar(
            controller: _dayTabController,
            isScrollable: true,
            labelColor: const Color(0xFF6366F1),
            unselectedLabelColor: const Color(0xFF94A3B8),
            indicatorColor: const Color(0xFF6366F1),
            tabs: _days.map((d) => Tab(text: d.substring(0,3))).toList(),
          ),
        ),
        Expanded(
          child: TabBarView(
            controller: _dayTabController,
            children: _days.map((day) => _buildDayView(day)).toList(),
          ),
        )
      ],
    );
  }

  Widget _buildDayView(String day) {
    final List<dynamic> periods = _timetable[day] ?? [];
    if (periods.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.event_busy, size: 64, color: Colors.grey[300]),
            const SizedBox(height: 16),
            Text('No classes scheduled', style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.grey[600])),
            const SizedBox(height: 8),
            Text('Original timetable slots will appear here once assigned.', style: GoogleFonts.poppins(fontSize: 12, color: Colors.grey[400])),
          ],
        ),
      );
    }
    
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: periods.length,
      itemBuilder: (context, index) {
        final period = periods[index];
        return Container(
          margin: const EdgeInsets.only(bottom: 16),
          decoration: BoxDecoration(
            color: Colors.white, 
            borderRadius: BorderRadius.circular(20), 
            border: Border.all(color: const Color(0xFFE2E8F0)), 
            boxShadow: [
              BoxShadow(color: const Color(0xFF6366F1).withOpacity(0.08), blurRadius: 24, offset: const Offset(0, 10))
            ]
          ),
          child: Row(
            children: [
              Container(
                width: 85,
                padding: const EdgeInsets.symmetric(vertical: 24, horizontal: 8),
                decoration: const BoxDecoration(
                  gradient: LinearGradient(colors: [Color(0xFF6366F1), Color(0xFF4F46E5)], begin: Alignment.topLeft, end: Alignment.bottomRight), 
                  borderRadius: BorderRadius.only(topLeft: Radius.circular(20), bottomLeft: Radius.circular(20))
                ),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(period['startTime'] ?? '--:--', style: GoogleFonts.outfit(fontWeight: FontWeight.bold, fontSize: 14, color: Colors.white)),
                    const SizedBox(height: 4),
                    Text('to', style: GoogleFonts.poppins(fontSize: 10, color: Colors.white70)),
                    const SizedBox(height: 4),
                    Text(period['endTime'] ?? '--:--', style: GoogleFonts.outfit(fontWeight: FontWeight.bold, fontSize: 14, color: Colors.white)),
                  ],
                ),
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(16.0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(period['subject']?['name'] ?? 'Free Period', style: GoogleFonts.outfit(fontWeight: FontWeight.bold, fontSize: 18, color: const Color(0xFF1E293B))),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(10), border: Border.all(color: const Color(0xFFE2E8F0))),
                            child: Text('P - ${period['periodNumber']}', style: GoogleFonts.poppins(fontSize: 11, fontWeight: FontWeight.bold, color: const Color(0xFF475569))),
                          )
                        ],
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(6),
                            decoration: BoxDecoration(color: const Color(0xFFEFF6FF), borderRadius: BorderRadius.circular(8)),
                            child: const Icon(Icons.person, size: 14, color: Color(0xFF3B82F6)),
                          ),
                          const SizedBox(width: 10),
                          Expanded(child: Text(period['teacher'] != null ? period['teacher']['user']['name'] : 'No Teacher Assigned', style: GoogleFonts.poppins(fontSize: 13, color: const Color(0xFF475569), fontWeight: FontWeight.w500))),
                        ],
                      ),
                      if (period['room'] != null && period['room'].toString().isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 10.0),
                          child: Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(6),
                                decoration: BoxDecoration(color: const Color(0xFFFDF4FF), borderRadius: BorderRadius.circular(8)),
                                child: const Icon(Icons.meeting_room, size: 14, color: Color(0xFFD946EF)),
                              ),
                              const SizedBox(width: 10),
                              Text(period['room'], style: GoogleFonts.poppins(fontSize: 13, color: const Color(0xFF475569), fontWeight: FontWeight.w500)),
                            ],
                          ),
                        ),
                    ],
                  ),
                ),
              )
            ],
          ),
        );
      },
    );
  }
}

// ----------------------------------------------------------------------
// 3. REQUESTS TAB (Substitutes)
// ----------------------------------------------------------------------
class TimetableRequestsTab extends StatefulWidget {
  const TimetableRequestsTab({super.key});
  @override
  State<TimetableRequestsTab> createState() => _TimetableRequestsTabState();
}

class _TimetableRequestsTabState extends State<TimetableRequestsTab> {
  List<dynamic> _requests = [];
  bool _isLoading = true;
  String? _busyId;

  @override
  void initState() {
    super.initState();
    _fetchRequests();
  }

  Future<void> _fetchRequests() async {
    setState(() => _isLoading = true);
    try {
      final res = await ApiService.getLeaveRequests();
      if (mounted) {
        setState(() {
          _requests = res['success'] == true && res['data'] is List ? res['data'] : [];
          _isLoading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _updateStatus(String id, String status) async {
    if (_busyId != null) return;
    setState(() => _busyId = id);
    try {
      final res = await ApiService.put('/api/leave/$id/status', {'status': status});
      if (!mounted) return;
      if (res != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              status == 'APPROVED' ? 'Request approved!' : 'Request rejected.',
              style: GoogleFonts.poppins(fontWeight: FontWeight.w500),
            ),
            backgroundColor: status == 'APPROVED' ? const Color(0xFF059669) : const Color(0xFFE11D48),
            behavior: SnackBarBehavior.floating,
          ),
        );
        await _fetchRequests();
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to update request status.', style: GoogleFonts.poppins()),
            backgroundColor: const Color(0xFFE11D48),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Error updating request status.', style: GoogleFonts.poppins()),
            backgroundColor: const Color(0xFFE11D48),
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _busyId = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF00114F)));
    }
    if (_requests.isEmpty) {
      return Center(
        child: Text(
          'No substitute requests found.',
          style: GoogleFonts.poppins(color: const Color(0xFF64748B), fontSize: 14),
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: _fetchRequests,
      color: const Color(0xFF00114F),
      child: ListView.builder(
        padding: EdgeInsets.fromLTRB(
          16,
          16,
          16,
          96 + MediaQuery.of(context).padding.bottom,
        ),
        itemCount: _requests.length,
        itemBuilder: (context, index) {
          final req = Map<String, dynamic>.from(_requests[index] as Map);
          final id = (req['id'] ?? '').toString();
          final status = (req['status'] ?? 'PENDING').toString().toUpperCase();
          final isPending = status == 'PENDING';
          final isApproved = status == 'APPROVED';

          final Color badgeBg = isApproved
              ? const Color(0xFFECFDF5)
              : (isPending ? const Color(0xFFFFFBEB) : const Color(0xFFFEF2F2));
          final Color badgeText = isApproved
              ? const Color(0xFF059669)
              : (isPending ? const Color(0xFFD97706) : const Color(0xFFDC2626));
          final Color badgeBorder = isApproved
              ? const Color(0xFFA7F3D0)
              : (isPending ? const Color(0xFFFDE68A) : const Color(0xFFFECACA));

          final isBusy = _busyId == id;

          return Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFFE2E8F0)),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF0F172A).withOpacity(0.04),
                  blurRadius: 10,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        (req['requester']?['name'] ?? 'Teacher').toString(),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.poppins(
                          fontWeight: FontWeight.w700,
                          fontSize: 15.5,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: badgeBg,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: badgeBorder),
                      ),
                      child: Text(
                        status,
                        style: GoogleFonts.poppins(
                          color: badgeText,
                          fontSize: 10.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
                if ((req['reason'] ?? '').toString().trim().isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(
                    req['reason'].toString(),
                    style: GoogleFonts.poppins(
                      color: const Color(0xFF475569),
                      fontSize: 13,
                    ),
                  ),
                ],
                if (isPending) ...[
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF059669),
                            foregroundColor: Colors.white,
                            elevation: 0,
                            padding: const EdgeInsets.symmetric(vertical: 11),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                          onPressed: isBusy ? null : () => _updateStatus(id, 'APPROVED'),
                          icon: isBusy
                              ? const SizedBox(
                                  width: 15,
                                  height: 15,
                                  child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                                )
                              : const Icon(Icons.check_rounded, size: 17, color: Colors.white),
                          label: Text(
                            'Approve Sub',
                            style: GoogleFonts.poppins(fontWeight: FontWeight.w600, fontSize: 12.5, color: Colors.white),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(
                            foregroundColor: const Color(0xFFDC2626),
                            side: const BorderSide(color: Color(0xFFFCA5A5)),
                            padding: const EdgeInsets.symmetric(vertical: 11),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                          onPressed: isBusy ? null : () => _updateStatus(id, 'REJECTED'),
                          icon: const Icon(Icons.close_rounded, size: 17, color: Color(0xFFDC2626)),
                          label: Text(
                            'Reject',
                            style: GoogleFonts.poppins(fontWeight: FontWeight.w600, fontSize: 12.5, color: Color(0xFFDC2626)),
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          );
        },
      ),
    );
  }
}

// ----------------------------------------------------------------------
// 4. MANAGE TAB (Admin Edit)
// ----------------------------------------------------------------------
class TimetableManageTab extends StatelessWidget {
  const TimetableManageTab({super.key});
  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.desktop_windows, size: 64, color: Color(0xFFCBD5E1)),
            const SizedBox(height: 24),
            Text('Timetable Management', style: GoogleFonts.outfit(fontSize: 24, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
            const SizedBox(height: 8),
            Text('To edit timetable slots and assign teachers, please use the web dashboard for a better drag-and-drop experience.', textAlign: TextAlign.center, style: GoogleFonts.poppins(color: const Color(0xFF64748B))),
          ],
        ),
      ),
    );
  }
}

// ----------------------------------------------------------------------
// 5. REPORTS TAB
// ----------------------------------------------------------------------
class TimetableReportsTab extends StatelessWidget {
  const TimetableReportsTab({super.key});
  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.insert_chart_outlined, size: 64, color: Color(0xFFCBD5E1)),
            const SizedBox(height: 24),
            Text('Teacher Workload Reports', style: GoogleFonts.outfit(fontSize: 24, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
            const SizedBox(height: 8),
            Text('Comprehensive analytics on teacher free periods, active classes, and subject distributions are available on the web admin panel.', textAlign: TextAlign.center, style: GoogleFonts.poppins(color: const Color(0xFF64748B))),
          ],
        ),
      ),
    );
  }
}
