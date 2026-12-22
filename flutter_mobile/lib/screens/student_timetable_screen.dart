import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/api_service.dart';

class StudentTimetableScreen extends StatefulWidget {
  const StudentTimetableScreen({super.key});

  @override
  State<StudentTimetableScreen> createState() => _StudentTimetableScreenState();
}

class _StudentTimetableScreenState extends State<StudentTimetableScreen> {
  static const List<String> _days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  static const List<String> _shortDays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  late int _selectedDayIdx;
  bool _isLoading = true;
  List<dynamic> _allSlots = [];
  String _className = '';

  @override
  void initState() {
    super.initState();
    final wd = DateTime.now().weekday; // 1 = Mon ... 7 = Sun
    _selectedDayIdx = (wd >= 1 && wd <= 6) ? wd - 1 : 0;
    _fetchTimetable();
  }

  Future<void> _fetchTimetable() async {
    setState(() => _isLoading = true);
    try {
      String? classId;
      final profileRes = await ApiService.getMyStudentProfile();
      if (profileRes['success'] == true && profileRes['data'] is Map) {
        final data = profileRes['data'] as Map;
        classId = (data['classId'] ?? data['class']?['id'])?.toString();
        final cName = (data['class']?['name'] ?? '').toString();
        final cSec = (data['class']?['section'] ?? '').toString();
        _className = cSec.isEmpty ? cName : '$cName-$cSec';
      }

      List<dynamic> slots = [];
      if (classId != null && classId.isNotEmpty) {
        final res = await ApiService.get('/api/timetable/class/$classId');
        if (res is List) {
          slots = res;
        } else if (res is Map && res['data'] is List) {
          slots = res['data'] as List;
        } else if (res is Map && res['timetable'] is List) {
          slots = res['timetable'] as List;
        }
      }

      if (mounted) {
        setState(() {
          _allSlots = slots;
          _isLoading = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _allSlots = [];
          _isLoading = false;
        });
      }
    }
  }

  List<Map<String, dynamic>> _slotsForDay(String day) {
    final upper = day.toUpperCase();
    final short = upper.substring(0, 3);
    final filtered = _allSlots
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .where((s) {
          final d = (s['day'] ?? s['dayOfWeek'] ?? '').toString().toUpperCase().trim();
          return d == upper || d == short;
        })
        .toList();

    filtered.sort((a, b) {
      final pa = int.tryParse((a['periodNumber'] ?? a['period'] ?? '0').toString()) ?? 0;
      final pb = int.tryParse((b['periodNumber'] ?? b['period'] ?? '0').toString()) ?? 0;
      return pa.compareTo(pb);
    });
    return filtered;
  }

  @override
  Widget build(BuildContext context) {
    final selectedDay = _days[_selectedDayIdx];
    final periods = _slotsForDay(selectedDay);

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FE),
      appBar: AppBar(
        toolbarHeight: 62,
        backgroundColor: Colors.transparent,
        surfaceTintColor: Colors.transparent,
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
        foregroundColor: Colors.white,
        iconTheme: const IconThemeData(color: Colors.white),
        title: Text(
          'My Timetable',
          style: GoogleFonts.outfit(
            fontWeight: FontWeight.bold,
            fontSize: 19,
            color: Colors.white,
          ),
        ),
        actions: [
          IconButton(
            onPressed: _fetchTimetable,
            icon: const Icon(Icons.refresh_rounded, color: Colors.white),
            tooltip: 'Refresh',
          ),
        ],
      ),
      body: SafeArea(
        bottom: true,
        child: Column(
          children: [
            // Day Selector Pills
            Container(
              color: Colors.white,
              padding: const EdgeInsets.fromLTRB(12, 12, 12, 12),
              child: Row(
                children: List.generate(_shortDays.length, (i) {
                  final active = i == _selectedDayIdx;
                  return Expanded(
                    child: GestureDetector(
                      onTap: () => setState(() => _selectedDayIdx = i),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 200),
                        margin: EdgeInsets.only(right: i == _shortDays.length - 1 ? 0 : 6),
                        padding: const EdgeInsets.symmetric(vertical: 10),
                        decoration: BoxDecoration(
                          color: active ? const Color(0xFF00114F) : const Color(0xFFF1F5F9),
                          borderRadius: BorderRadius.circular(12),
                          boxShadow: active
                              ? [
                                  BoxShadow(
                                    color: const Color(0xFF00114F).withOpacity(0.24),
                                    blurRadius: 8,
                                    offset: const Offset(0, 3),
                                  ),
                                ]
                              : null,
                        ),
                        child: Text(
                          _shortDays[i],
                          textAlign: TextAlign.center,
                          style: GoogleFonts.outfit(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: active ? Colors.white : const Color(0xFF475569),
                          ),
                        ),
                      ),
                    ),
                  );
                }),
              ),
            ),
            const Divider(height: 1, color: Color(0xFFE2E8F0)),
            if (_className.isNotEmpty)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 2),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '$selectedDay • $_className',
                      style: GoogleFonts.poppins(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFF475569),
                      ),
                    ),
                    Text(
                      '${periods.length} Periods',
                      style: GoogleFonts.poppins(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: const Color(0xFF4F46E5),
                      ),
                    ),
                  ],
                ),
              ),
            Expanded(
              child: _isLoading
                  ? const Center(child: CircularProgressIndicator(color: Color(0xFF00114F)))
                  : periods.isEmpty
                      ? Center(
                          child: Padding(
                            padding: const EdgeInsets.all(28),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Container(
                                  padding: const EdgeInsets.all(18),
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    shape: BoxShape.circle,
                                    boxShadow: [
                                      BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 16),
                                    ],
                                  ),
                                  child: const Icon(Icons.event_busy_rounded, size: 50, color: Color(0xFF94A3B8)),
                                ),
                                const SizedBox(height: 14),
                                Text(
                                  'No Classes Scheduled',
                                  style: GoogleFonts.outfit(
                                    fontSize: 18,
                                    fontWeight: FontWeight.w700,
                                    color: const Color(0xFF1E293B),
                                  ),
                                ),
                                const SizedBox(height: 5),
                                Text(
                                  'Your class timetable for $selectedDay will appear here once assigned.',
                                  textAlign: TextAlign.center,
                                  style: GoogleFonts.poppins(fontSize: 12.5, color: const Color(0xFF64748B)),
                                ),
                              ],
                            ),
                          ),
                        )
                      : RefreshIndicator(
                          onRefresh: _fetchTimetable,
                          color: const Color(0xFF00114F),
                          child: ListView.builder(
                            padding: EdgeInsets.fromLTRB(
                              16,
                              12,
                              16,
                              24 + MediaQuery.of(context).padding.bottom,
                            ),
                            itemCount: periods.length,
                            itemBuilder: (_, idx) => _buildPeriodCard(periods[idx]),
                          ),
                        ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPeriodCard(Map<String, dynamic> period) {
    final subject = (period['subject']?['name'] ?? 'Free Period').toString();
    final teacher = (period['teacher']?['user']?['name'] ?? 'Not Assigned').toString();
    final room = (period['room'] ?? '').toString().trim();
    final start = (period['startTime'] ?? '--:--').toString();
    final end = (period['endTime'] ?? '--:--').toString();
    final pNum = (period['periodNumber'] ?? period['period'] ?? '').toString();

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withOpacity(0.04),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: IntrinsicHeight(
        child: Row(
          children: [
            Container(
              width: 82,
              padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 6),
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [Color(0xFF00114F), Color(0xFF1E3A8A)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.only(
                  topLeft: Radius.circular(17),
                  bottomLeft: Radius.circular(17),
                ),
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(
                    start,
                    style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 13, color: Colors.white),
                  ),
                  Text(
                    'to',
                    style: GoogleFonts.poppins(fontSize: 9.5, color: Colors.white70),
                  ),
                  Text(
                    end,
                    style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 13, color: Colors.white),
                  ),
                ],
              ),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            subject,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.outfit(
                              fontWeight: FontWeight.w700,
                              fontSize: 16.5,
                              color: const Color(0xFF0F172A),
                            ),
                          ),
                        ),
                        if (pNum.isNotEmpty)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(
                              color: const Color(0xFFEEF2FF),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              'P$pNum',
                              style: GoogleFonts.poppins(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w700,
                                color: const Color(0xFF3730A3),
                              ),
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        const Icon(Icons.person_rounded, size: 14, color: Color(0xFF3B82F6)),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            teacher,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.poppins(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w500,
                              color: const Color(0xFF475569),
                            ),
                          ),
                        ),
                      ],
                    ),
                    if (room.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Row(
                        children: [
                          const Icon(Icons.meeting_room_rounded, size: 14, color: Color(0xFF9333EA)),
                          const SizedBox(width: 6),
                          Text(
                            'Room $room',
                            style: GoogleFonts.poppins(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w500,
                              color: const Color(0xFF64748B),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
