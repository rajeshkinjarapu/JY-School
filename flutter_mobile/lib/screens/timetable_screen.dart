import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../services/api_service.dart';
import '../widgets/app_drawer.dart';
import 'teacher_attendance_screen.dart';
import 'teacher_homework_screen.dart';

const List<String> _kWeekDays = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

class _SubjectStyle {
  final Color bg;
  final Color text;
  final Color border;
  final Color accent;
  const _SubjectStyle(this.bg, this.text, this.border, this.accent);
}

_SubjectStyle _getSubjectStyle(String name) {
  final n = name.toLowerCase().trim();
  if (n.contains('math')) {
    return const _SubjectStyle(Color(0xFFECFDF5), Color(0xFF065F46), Color(0xFFA7F3D0), Color(0xFF10B981));
  }
  if (n.contains('physic')) {
    return const _SubjectStyle(Color(0xFFE0F2FE), Color(0xFF075985), Color(0xFF7DD3FC), Color(0xFF0284C7));
  }
  if (n.contains('chem')) {
    return const _SubjectStyle(Color(0xFFF3E8FF), Color(0xFF6B21A8), Color(0xFFD8B4FE), Color(0xFF9333EA));
  }
  if (n.contains('bio') || n.contains('science') || n.contains('evs')) {
    return const _SubjectStyle(Color(0xFFCCFBF1), Color(0xFF115E59), Color(0xFF5EEAD4), Color(0xFF0D9488));
  }
  if (n.contains('english')) {
    return const _SubjectStyle(Color(0xFFFCE7F3), Color(0xFF9D174D), Color(0xFFF9A8D4), Color(0xFFDB2777));
  }
  if (n.contains('telugu')) {
    return const _SubjectStyle(Color(0xFFFFEDD5), Color(0xFF9A3412), Color(0xFFFDBA74), Color(0xFFEA580C));
  }
  if (n.contains('hindi') || n.contains('sanskrit')) {
    return const _SubjectStyle(Color(0xFFFFE4E6), Color(0xFF9F1239), Color(0xFFFDA4AF), Color(0xFFE11D48));
  }
  if (n.contains('social') || n.contains('history') || n.contains('geo') || n.contains('civic')) {
    return const _SubjectStyle(Color(0xFFE0E7FF), Color(0xFF3730A3), Color(0xFFA5B4FC), Color(0xFF4F46E5));
  }
  if (n.contains('computer') || n.contains('it')) {
    return const _SubjectStyle(Color(0xFFECFEFF), Color(0xFF155E75), Color(0xFF67E8F9), Color(0xFF0891B2));
  }
  if (n.contains('pt') || n.contains('sport') || n.contains('physical ed')) {
    return const _SubjectStyle(Color(0xFFFEF3C7), Color(0xFF92400E), Color(0xFFFCD34D), Color(0xFFD97706));
  }
  if (n.contains('art') || n.contains('draw') || n.contains('music')) {
    return const _SubjectStyle(Color(0xFFF5F3FF), Color(0xFF5B21B6), Color(0xFFC4B5FD), Color(0xFF7C3AED));
  }
  const palette = [
    _SubjectStyle(Color(0xFFEFF6FF), Color(0xFF1E40AF), Color(0xFFBFDBFE), Color(0xFF2563EB)),
    _SubjectStyle(Color(0xFFECFDF5), Color(0xFF065F46), Color(0xFFA7F3D0), Color(0xFF059669)),
    _SubjectStyle(Color(0xFFFFFBEB), Color(0xFF92400E), Color(0xFFFDE68A), Color(0xFFD97706)),
    _SubjectStyle(Color(0xFFF5F3FF), Color(0xFF5B21B6), Color(0xFFDDD6FE), Color(0xFF7C3AED)),
    _SubjectStyle(Color(0xFFFDF2F8), Color(0xFF9D174D), Color(0xFFFBCFE8), Color(0xFFDB2777)),
  ];
  int hash = 0;
  for (int i = 0; i < n.length; i++) {
    hash = n.codeUnitAt(i) + ((hash << 5) - hash);
  }
  return palette[hash.abs() % palette.length];
}

int? _parseTimeToMinutes(String? raw) {
  if (raw == null) return null;
  final s = raw.trim().toUpperCase();
  if (s.isEmpty || !s.contains(':')) return null;

  final isPM = s.contains('PM');
  final isAM = s.contains('AM');
  final cleaned = s.replaceAll('AM', '').replaceAll('PM', '').trim();
  final parts = cleaned.split(':');
  if (parts.length < 2) return null;

  int? hour = int.tryParse(parts[0].trim());
  final int? minute = int.tryParse(parts[1].replaceAll(RegExp(r'[^0-9]'), ''));
  if (hour == null || minute == null) return null;

  if (isPM && hour < 12) hour += 12;
  if (isAM && hour == 12) hour = 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return hour * 60 + minute;
}

String _formatClassLabel(dynamic slot) {
  final cls = slot is Map ? slot['class'] : null;
  if (cls is Map) {
    final name = (cls['name'] ?? '').toString().trim();
    final section = (cls['section'] ?? '').toString().trim();
    if (name.isNotEmpty && section.isNotEmpty) return '$name - $section';
    if (name.isNotEmpty) return name;
  }
  return 'Assigned Class';
}

String _formatCompactClass(dynamic slot) {
  final cls = slot is Map ? slot['class'] : null;
  if (cls is Map) {
    final name = (cls['name'] ?? '').toString().replaceAll(RegExp(r'Grade\s*', caseSensitive: false), '').trim();
    final section = (cls['section'] ?? '').toString().trim();
    if (name.isNotEmpty && section.isNotEmpty) return '$name-$section';
    if (name.isNotEmpty) return name;
  }
  return '';
}

String _abbreviateSubject(String name) {
  final clean = name.trim();
  if (clean.length <= 5) return clean;
  final words = clean.split(RegExp(r'\s+'));
  if (words.length > 1) {
    return words.map((w) => w.isNotEmpty ? w[0] : '').join('').toUpperCase();
  }
  return '${clean.substring(0, 4)}.';
}

String _todayDayName() {
  final wd = DateTime.now().weekday; // 1=Mon .. 7=Sun
  if (wd >= 1 && wd <= 6) return _kWeekDays[wd - 1];
  return 'Sunday';
}

class _TimelineRow {
  final int periodNumber;
  final String startTime;
  final String endTime;
  final String label;
  final bool isBreak;
  final Map<String, dynamic>? slot;

  const _TimelineRow({
    required this.periodNumber,
    required this.startTime,
    required this.endTime,
    required this.label,
    this.isBreak = false,
    this.slot,
  });

  bool get isFree => !isBreak && slot == null;
}

class TimetableScreen extends StatefulWidget {
  const TimetableScreen({super.key});

  @override
  State<TimetableScreen> createState() => _TimetableScreenState();
}

class _TimetableScreenState extends State<TimetableScreen> {
  int _currentIndex = 0;
  String? _userRole;
  String _userName = '';

  @override
  void initState() {
    super.initState();
    _loadUserRole();
  }

  Future<void> _loadUserRole() async {
    final prefs = await SharedPreferences.getInstance();
    final userString = prefs.getString('user');
    if (userString != null && mounted) {
      try {
        final user = jsonDecode(userString);
        setState(() {
          _userRole = (user['role'] ?? '').toString().toUpperCase();
          _userName = (user['name'] ?? '').toString();
          _currentIndex = 0;
        });
      } catch (_) {
        setState(() => _userRole = 'TEACHER');
      }
    } else if (mounted) {
      setState(() => _userRole = 'TEACHER');
    }
  }

  bool get _hasFullAccess => _userRole == 'SUPER_ADMIN' || _userRole == 'ADMIN';
  bool get _isTeacher => _userRole == 'TEACHER';

  @override
  Widget build(BuildContext context) {
    if (_userRole == null) {
      return const Scaffold(
        backgroundColor: Color(0xFFF4F7FE),
        body: Center(child: CircularProgressIndicator(color: Color(0xFF00114F))),
      );
    }

    if (_isTeacher) {
      return _TeacherTimetableShell(teacherName: _userName);
    }

    final List<Widget> screens = [
      if (_hasFullAccess) const TimetableDashboardTab(),
      const TimetableViewTab(),
      if (_hasFullAccess) const TimetableRequestsTab(),
      if (_hasFullAccess) const TimetableManageTab(),
      if (_hasFullAccess) const TimetableReportsTab(),
    ];

    final List<BottomNavigationBarItem> navItems = [
      if (_hasFullAccess) const BottomNavigationBarItem(icon: Icon(Icons.dashboard_rounded), label: 'Dashboard'),
      const BottomNavigationBarItem(icon: Icon(Icons.calendar_month_rounded), label: 'Timetable'),
      if (_hasFullAccess) const BottomNavigationBarItem(icon: Icon(Icons.approval_rounded), label: 'Requests'),
      if (_hasFullAccess) const BottomNavigationBarItem(icon: Icon(Icons.edit_calendar_rounded), label: 'Manage'),
      if (_hasFullAccess) const BottomNavigationBarItem(icon: Icon(Icons.bar_chart_rounded), label: 'Reports'),
    ];

    final int safeIndex = _currentIndex.clamp(0, screens.length - 1);

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FE),
      drawer: const AppDrawer(currentRoute: 'timetable'),
      appBar: AppBar(
        title: Text(
          _hasFullAccess ? 'Timetable Management' : 'Class Timetable',
          style: GoogleFonts.outfit(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 20),
        ),
        iconTheme: const IconThemeData(color: Colors.white),
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF00114F), Color(0xFF1E1B4B)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
        ),
        elevation: 0,
      ),
      body: screens[safeIndex],
      bottomNavigationBar: navItems.length > 1
          ? Container(
              decoration: BoxDecoration(
                color: Colors.white,
                boxShadow: [
                  BoxShadow(color: Colors.black.withOpacity(0.06), blurRadius: 20, offset: const Offset(0, -4)),
                ],
              ),
              child: SafeArea(
                top: false,
                bottom: true,
                child: BottomNavigationBar(
                  currentIndex: safeIndex,
                  onTap: (index) => setState(() => _currentIndex = index),
                  type: BottomNavigationBarType.fixed,
                  backgroundColor: Colors.white,
                  elevation: 0,
                  selectedItemColor: const Color(0xFF4F46E5),
                  unselectedItemColor: const Color(0xFF94A3B8),
                  selectedLabelStyle: GoogleFonts.poppins(fontWeight: FontWeight.w600, fontSize: 11),
                  unselectedLabelStyle: GoogleFonts.poppins(fontWeight: FontWeight.w500, fontSize: 11),
                  items: navItems,
                ),
              ),
            )
          : null,
    );
  }
}

// ══════════════════════════════════════════════════════════════════════
// TEACHER-FIRST TIMETABLE SHELL ("My Timetable")
// ══════════════════════════════════════════════════════════════════════
class _TeacherTimetableShell extends StatefulWidget {
  final String teacherName;
  const _TeacherTimetableShell({required this.teacherName});

  @override
  State<_TeacherTimetableShell> createState() => _TeacherTimetableShellState();
}

class _TeacherTimetableShellState extends State<_TeacherTimetableShell> {
  int _tabIndex = 0; // 0 = Today, 1 = Weekly, 2 = Requests
  bool _isLoading = true;
  String? _errorMessage;
  bool _isWeeklyGrid = false;
  String _selectedDay = _kWeekDays.contains(_todayDayName()) ? _todayDayName() : 'Monday';

  Map<String, List<Map<String, dynamic>>> _timetableByDay = {
    for (final d in _kWeekDays) d: [],
  };
  List<Map<String, dynamic>> _periodConfigs = [];
  List<Map<String, dynamic>> _myLeaves = [];
  bool _loadingLeaves = false;

  @override
  void initState() {
    super.initState();
    _loadAllData();
  }

  Future<void> _loadAllData() async {
    if (mounted) {
      setState(() {
        _isLoading = true;
        _errorMessage = null;
      });
    }

    try {
      final results = await Future.wait([
        ApiService.getMyTeacherTimetable(),
        ApiService.getTimetableConfig(),
      ]);

      final ttRes = results[0];
      final cfgRes = results[1];

      if (!mounted) return;

      if (ttRes['success'] != true) {
        setState(() {
          _errorMessage = (ttRes['message'] ?? 'Unable to load your timetable.').toString();
          _isLoading = false;
        });
        return;
      }

      final Map<String, List<Map<String, dynamic>>> normalized = {
        for (final d in _kWeekDays) d: [],
      };
      final rawData = ttRes['data'];
      if (rawData is Map) {
        for (final day in _kWeekDays) {
          final list = rawData[day];
          if (list is List) {
            final parsed = list
                .whereType<Map>()
                .map((e) => Map<String, dynamic>.from(e))
                .toList();
            parsed.sort((a, b) {
              final pa = int.tryParse((a['periodNumber'] ?? 0).toString()) ?? 0;
              final pb = int.tryParse((b['periodNumber'] ?? 0).toString()) ?? 0;
              return pa.compareTo(pb);
            });
            normalized[day] = parsed;
          }
        }
      }

      final List<Map<String, dynamic>> parsedConfigs = [];
      if (cfgRes['success'] == true && cfgRes['data'] is List) {
        for (final item in (cfgRes['data'] as List)) {
          if (item is Map) {
            parsedConfigs.add(Map<String, dynamic>.from(item));
          }
        }
      }

      setState(() {
        _timetableByDay = normalized;
        _periodConfigs = _selectBestConfigs(parsedConfigs, normalized);
        _isLoading = false;
      });

      _loadLeaves();
    } catch (e) {
      if (mounted) {
        setState(() {
          _errorMessage = 'Failed to load timetable. Please try again.';
          _isLoading = false;
        });
      }
    }
  }

  Future<void> _loadLeaves() async {
    if (mounted) setState(() => _loadingLeaves = true);
    try {
      final res = await ApiService.getMyLeaveRequests();
      if (mounted) {
        final raw = res['success'] == true ? res['data'] : null;
        final List<Map<String, dynamic>> list = [];
        if (raw is List) {
          for (final item in raw) {
            if (item is Map) list.add(Map<String, dynamic>.from(item));
          }
        }
        setState(() {
          _myLeaves = list;
          _loadingLeaves = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _loadingLeaves = false);
    }
  }

  /// Picks period definitions matching the teacher's dominant class category (PRIMARY vs HIGHER).
  List<Map<String, dynamic>> _selectBestConfigs(
    List<Map<String, dynamic>> allConfigs,
    Map<String, List<Map<String, dynamic>>> ttByDay,
  ) {
    if (allConfigs.isEmpty) return [];

    int primaryCount = 0;
    int higherCount = 0;
    for (final slots in ttByDay.values) {
      for (final slot in slots) {
        final clsName = (slot['class'] is Map ? (slot['class']['name'] ?? '') : '').toString().toLowerCase();
        if (clsName.contains('nur') ||
            clsName.contains('lkg') ||
            clsName.contains('ukg') ||
            clsName.contains('pp') ||
            clsName.contains('kg')) {
          primaryCount++;
        } else {
          final numMatch = RegExp(r'\d+').firstMatch(clsName);
          final n = numMatch != null ? int.tryParse(numMatch.group(0)!) : null;
          if (n != null && n <= 5) {
            primaryCount++;
          } else {
            higherCount++;
          }
        }
      }
    }

    final preferredCategory = higherCount >= primaryCount ? 'HIGHER' : 'PRIMARY';
    var filtered = allConfigs
        .where((c) => (c['category'] ?? '').toString().toUpperCase() == preferredCategory)
        .toList();
    if (filtered.isEmpty) {
      final firstCat = (allConfigs.first['category'] ?? '').toString().toUpperCase();
      filtered = allConfigs
          .where((c) => (c['category'] ?? '').toString().toUpperCase() == firstCat)
          .toList();
    }

    // Deduplicate by (periodNumber, isBreak)
    final seen = <String>{};
    final deduped = <Map<String, dynamic>>[];
    for (final c in filtered) {
      final key = '${c['periodNumber']}_${c['isBreak'] == true}';
      if (seen.add(key)) deduped.add(c);
    }

    deduped.sort((a, b) {
      final sa = _parseTimeToMinutes(a['startTime']?.toString()) ?? ((int.tryParse('${a['periodNumber']}') ?? 0) * 60);
      final sb = _parseTimeToMinutes(b['startTime']?.toString()) ?? ((int.tryParse('${b['periodNumber']}') ?? 0) * 60);
      if (sa != sb) return sa.compareTo(sb);
      return (int.tryParse('${a['periodNumber']}') ?? 0).compareTo(int.tryParse('${b['periodNumber']}') ?? 0);
    });

    return deduped;
  }

  List<_TimelineRow> _buildTimelineForDay(String day) {
    final slots = _timetableByDay[day] ?? [];
    final slotByPeriod = <int, Map<String, dynamic>>{};
    for (final s in slots) {
      final p = int.tryParse((s['periodNumber'] ?? 0).toString()) ?? 0;
      if (p > 0) slotByPeriod[p] = s;
    }

    if (_periodConfigs.isEmpty) {
      return slots.map((s) {
        final p = int.tryParse((s['periodNumber'] ?? 0).toString()) ?? 0;
        return _TimelineRow(
          periodNumber: p,
          startTime: (s['startTime'] ?? '').toString(),
          endTime: (s['endTime'] ?? '').toString(),
          label: 'Period $p',
          slot: s,
        );
      }).toList();
    }

    final rows = <_TimelineRow>[];
    final usedPeriods = <int>{};

    for (final cfg in _periodConfigs) {
      final p = int.tryParse((cfg['periodNumber'] ?? 0).toString()) ?? 0;
      final isBreak = cfg['isBreak'] == true;
      final slot = isBreak ? null : slotByPeriod[p];
      if (!isBreak && p > 0) usedPeriods.add(p);

      rows.add(_TimelineRow(
        periodNumber: p,
        startTime: (slot?['startTime']?.toString().isNotEmpty == true ? slot!['startTime'] : cfg['startTime'] ?? '').toString(),
        endTime: (slot?['endTime']?.toString().isNotEmpty == true ? slot!['endTime'] : cfg['endTime'] ?? '').toString(),
        label: (cfg['label'] ?? (isBreak ? 'Break' : 'Period $p')).toString(),
        isBreak: isBreak,
        slot: slot,
      ));
    }

    // Append any assigned slot whose period number isn't in config
    for (final s in slots) {
      final p = int.tryParse((s['periodNumber'] ?? 0).toString()) ?? 0;
      if (!usedPeriods.contains(p)) {
        rows.add(_TimelineRow(
          periodNumber: p,
          startTime: (s['startTime'] ?? '').toString(),
          endTime: (s['endTime'] ?? '').toString(),
          label: 'Period $p',
          slot: s,
        ));
      }
    }

    return rows;
  }

  int get _weeklyTotalPeriods {
    int total = 0;
    for (final slots in _timetableByDay.values) {
      total += slots.length;
    }
    return total;
  }

  List<Map<String, dynamic>> get _substituteSlots {
    final subs = <Map<String, dynamic>>[];
    for (final day in _kWeekDays) {
      for (final slot in (_timetableByDay[day] ?? [])) {
        if (slot['isSubstitute'] == true) {
          subs.add({...slot, 'dayName': day});
        }
      }
    }
    return subs;
  }

  bool _isSlotLiveNow(String day, String startTime, String endTime) {
    if (day != _todayDayName()) return false;
    final start = _parseTimeToMinutes(startTime);
    final end = _parseTimeToMinutes(endTime);
    if (start == null || end == null) return false;
    final now = TimeOfDay.now();
    final nowMin = now.hour * 60 + now.minute;
    return nowMin >= start && nowMin < end;
  }

  int? _minutesRemaining(String endTime) {
    final end = _parseTimeToMinutes(endTime);
    if (end == null) return null;
    final now = TimeOfDay.now();
    final diff = end - (now.hour * 60 + now.minute);
    return diff > 0 ? diff : null;
  }

  _TimelineRow? _findCurrentOrNextRow(List<_TimelineRow> rows) {
    final now = TimeOfDay.now();
    final nowMin = now.hour * 60 + now.minute;

    // 1. Live teaching period
    for (final r in rows) {
      if (r.isBreak || r.slot == null) continue;
      final start = _parseTimeToMinutes(r.startTime);
      final end = _parseTimeToMinutes(r.endTime);
      if (start != null && end != null && nowMin >= start && nowMin < end) {
        return r;
      }
    }
    // 2. Next upcoming teaching period today
    for (final r in rows) {
      if (r.isBreak || r.slot == null) continue;
      final start = _parseTimeToMinutes(r.startTime);
      if (start != null && start > nowMin) {
        return r;
      }
    }
    return null;
  }

  void _showPeriodActionsSheet(String day, _TimelineRow row) {
    final slot = row.slot;
    if (slot == null) return;

    final subjectName = (slot['subject'] is Map ? (slot['subject']['name'] ?? 'Subject') : 'Subject').toString();
    final classLabel = _formatClassLabel(slot);
    final room = (slot['room'] ?? '').toString().trim();
    final isSub = slot['isSubstitute'] == true;
    final style = _getSubjectStyle(subjectName);

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (sheetCtx) {
        return Container(
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
          ),
          child: SafeArea(
            top: false,
            bottom: true,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: const Color(0xFFCBD5E1),
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                  ),
                  const SizedBox(height: 18),
                  Row(
                    children: [
                      Container(
                        width: 48,
                        height: 48,
                        decoration: BoxDecoration(
                          color: style.bg,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: style.border),
                        ),
                        child: Center(
                          child: Text(
                            'P${row.periodNumber}',
                            style: GoogleFonts.outfit(
                              color: style.text,
                              fontWeight: FontWeight.bold,
                              fontSize: 16,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Flexible(
                                  child: Text(
                                    subjectName,
                                    style: GoogleFonts.outfit(
                                      fontSize: 19,
                                      fontWeight: FontWeight.bold,
                                      color: const Color(0xFF0F172A),
                                    ),
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                                if (isSub) ...[
                                  const SizedBox(width: 8),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFFFEF3C7),
                                      borderRadius: BorderRadius.circular(8),
                                      border: Border.all(color: const Color(0xFFFCD34D)),
                                    ),
                                    child: Text(
                                      'SUB',
                                      style: GoogleFonts.poppins(
                                        fontSize: 10,
                                        fontWeight: FontWeight.w700,
                                        color: const Color(0xFFB45309),
                                      ),
                                    ),
                                  ),
                                ],
                              ],
                            ),
                            const SizedBox(height: 2),
                            Text(
                              '$classLabel • $day',
                              style: GoogleFonts.poppins(fontSize: 13, color: const Color(0xFF475569), fontWeight: FontWeight.w500),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Wrap(
                    spacing: 10,
                    runSpacing: 8,
                    children: [
                      _infoChip(Icons.schedule_rounded, '${row.startTime} - ${row.endTime}'),
                      if (room.isNotEmpty) _infoChip(Icons.meeting_room_rounded, room),
                    ],
                  ),
                  const SizedBox(height: 20),
                  Text(
                    'Quick Actions',
                    style: GoogleFonts.poppins(fontSize: 12, fontWeight: FontWeight.w600, color: const Color(0xFF64748B)),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF00114F),
                            foregroundColor: Colors.white,
                            elevation: 0,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                          ),
                          onPressed: () {
                            Navigator.pop(sheetCtx);
                            Navigator.of(context).push(
                              MaterialPageRoute(builder: (_) => const TeacherAttendanceScreen()),
                            );
                          },
                          icon: const Icon(Icons.fact_check_rounded, size: 18),
                          label: Text('Attendance', style: GoogleFonts.poppins(fontWeight: FontWeight.w600, fontSize: 13)),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: ElevatedButton.icon(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF4F46E5),
                            foregroundColor: Colors.white,
                            elevation: 0,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                          ),
                          onPressed: () {
                            Navigator.pop(sheetCtx);
                            Navigator.of(context).push(
                              MaterialPageRoute(builder: (_) => const TeacherHomeworkScreen()),
                            );
                          },
                          icon: const Icon(Icons.menu_book_rounded, size: 18),
                          label: Text('Homework', style: GoogleFonts.poppins(fontWeight: FontWeight.w600, fontSize: 13)),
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
    );
  }

  Widget _infoChip(IconData icon, String text) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: const Color(0xFFF1F5F9),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 15, color: const Color(0xFF475569)),
          const SizedBox(width: 6),
          Text(
            text,
            style: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF334155), fontWeight: FontWeight.w500),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final dateSubtitle = DateFormat('EEE, d MMM yyyy').format(DateTime.now());
    final subCount = _substituteSlots.length;

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FE),
      drawer: const AppDrawer(currentRoute: 'timetable'),
      appBar: AppBar(
        iconTheme: const IconThemeData(color: Colors.white),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'My Timetable',
              style: GoogleFonts.outfit(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 20),
            ),
            Text(
              dateSubtitle,
              style: GoogleFonts.poppins(color: Colors.white70, fontSize: 11, fontWeight: FontWeight.w400),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            onPressed: _isLoading ? null : _loadAllData,
            icon: const Icon(Icons.refresh_rounded, color: Colors.white),
          ),
        ],
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF00114F), Color(0xFF1E1B4B)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
        ),
        elevation: 0,
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: Color(0xFF00114F)))
          : _errorMessage != null
              ? _buildErrorState()
              : IndexedStack(
                  index: _tabIndex,
                  children: [
                    _buildTodayTab(),
                    _buildWeeklyTab(),
                    _buildRequestsTab(),
                  ],
                ),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          boxShadow: [
            BoxShadow(color: Colors.black.withOpacity(0.06), blurRadius: 18, offset: const Offset(0, -4)),
          ],
        ),
        child: SafeArea(
          top: false,
          bottom: true,
          child: BottomNavigationBar(
            currentIndex: _tabIndex,
            onTap: (index) => setState(() => _tabIndex = index),
            type: BottomNavigationBarType.fixed,
            backgroundColor: Colors.white,
            elevation: 0,
            selectedItemColor: const Color(0xFF00114F),
            unselectedItemColor: const Color(0xFF94A3B8),
            selectedLabelStyle: GoogleFonts.poppins(fontWeight: FontWeight.w600, fontSize: 11.5),
            unselectedLabelStyle: GoogleFonts.poppins(fontWeight: FontWeight.w500, fontSize: 11.5),
            items: [
              const BottomNavigationBarItem(
                icon: Icon(Icons.today_rounded),
                label: 'Today',
              ),
              const BottomNavigationBarItem(
                icon: Icon(Icons.calendar_view_week_rounded),
                label: 'Weekly',
              ),
              BottomNavigationBarItem(
                icon: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    const Icon(Icons.swap_horiz_rounded),
                    if (subCount > 0)
                      Positioned(
                        right: -6,
                        top: -4,
                        child: Container(
                          padding: const EdgeInsets.all(3.5),
                          decoration: const BoxDecoration(color: Color(0xFFF59E0B), shape: BoxShape.circle),
                          child: Text(
                            '$subCount',
                            style: GoogleFonts.poppins(color: Colors.white, fontSize: 9, fontWeight: FontWeight.bold),
                          ),
                        ),
                      ),
                  ],
                ),
                label: 'Substitutes',
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildErrorState() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: const Color(0xFFFEF2F2),
                shape: BoxShape.circle,
                border: Border.all(color: const Color(0xFFFECACA)),
              ),
              child: const Icon(Icons.cloud_off_rounded, size: 40, color: Color(0xFFEF4444)),
            ),
            const SizedBox(height: 18),
            Text(
              'Could Not Load Timetable',
              style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.bold, color: const Color(0xFF0F172A)),
            ),
            const SizedBox(height: 8),
            Text(
              _errorMessage ?? 'Please check your connection and try again.',
              textAlign: TextAlign.center,
              style: GoogleFonts.poppins(fontSize: 13, color: const Color(0xFF64748B)),
            ),
            const SizedBox(height: 20),
            ElevatedButton.icon(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF00114F),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              onPressed: _loadAllData,
              icon: const Icon(Icons.refresh_rounded, size: 18),
              label: Text('Retry', style: GoogleFonts.poppins(fontWeight: FontWeight.w600)),
            ),
          ],
        ),
      ),
    );
  }

  // ── TAB 1: TODAY'S SCHEDULE ──
  Widget _buildTodayTab() {
    final today = _todayDayName();
    final isSunday = today == 'Sunday';
    final rows = isSunday ? <_TimelineRow>[] : _buildTimelineForDay(today);
    final todayClassesCount = isSunday ? 0 : (_timetableByDay[today]?.length ?? 0);
    final freePeriodsCount = rows.where((r) => r.isFree).length;
    final spotlightRow = isSunday ? null : _findCurrentOrNextRow(rows);
    final isSpotlightLive = spotlightRow != null &&
        _isSlotLiveNow(today, spotlightRow.startTime, spotlightRow.endTime);

    return RefreshIndicator(
      onRefresh: _loadAllData,
      color: const Color(0xFF00114F),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: [
          // Hero Summary Card
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF00114F), Color(0xFF312E81)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(22),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF00114F).withOpacity(0.22),
                  blurRadius: 18,
                  offset: const Offset(0, 8),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            widget.teacherName.isNotEmpty ? 'Hello, ${widget.teacherName}' : 'Your Teaching Day',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.poppins(color: Colors.white70, fontSize: 12.5, fontWeight: FontWeight.w500),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            isSunday ? 'Sunday • Weekend' : today,
                            style: GoogleFonts.outfit(color: Colors.white, fontSize: 23, fontWeight: FontWeight.bold),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 5),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.15),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: Colors.white24),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            width: 7,
                            height: 7,
                            decoration: BoxDecoration(
                              color: isSpotlightLive ? const Color(0xFF34D399) : const Color(0xFFFBBF24),
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: 6),
                          Text(
                            isSunday
                                ? 'Holiday'
                                : (isSpotlightLive ? 'In Class' : (spotlightRow != null ? 'Upcoming' : 'Done')),
                            style: GoogleFonts.poppins(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w600),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 18),
                Row(
                  children: [
                    Expanded(child: _heroMetric('$todayClassesCount', 'Today')),
                    Container(width: 1, height: 32, color: Colors.white24),
                    Expanded(child: _heroMetric('$freePeriodsCount', 'Free')),
                    Container(width: 1, height: 32, color: Colors.white24),
                    Expanded(child: _heroMetric('$_weeklyTotalPeriods', 'Weekly')),
                  ],
                ),
              ],
            ),
          ),

          if (spotlightRow != null && spotlightRow.slot != null) ...[
            const SizedBox(height: 16),
            _buildSpotlightCard(today, spotlightRow, isSpotlightLive),
          ],

          const SizedBox(height: 22),
          Row(
            children: [
              Text(
                isSunday ? 'Weekend Schedule' : "Today's Periods",
                style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.bold, color: const Color(0xFF0F172A)),
              ),
              const Spacer(),
              if (!isSunday && rows.isNotEmpty)
                Text(
                  'Tap a class for actions',
                  style: GoogleFonts.poppins(fontSize: 11.5, color: const Color(0xFF64748B)),
                ),
            ],
          ),
          const SizedBox(height: 12),

          if (isSunday)
            _buildEmptyDayCard(
              icon: Icons.weekend_rounded,
              title: 'Happy Sunday!',
              subtitle: 'No regular classes scheduled today. Check your Weekly tab for Monday schedule.',
              actionLabel: 'View Weekly Schedule',
              onAction: () => setState(() => _tabIndex = 1),
            )
          else if (rows.isEmpty)
            _buildEmptyDayCard(
              icon: Icons.event_available_rounded,
              title: 'No Classes Scheduled Today',
              subtitle: 'Once the school admin assigns your periods, they will appear here automatically.',
              actionLabel: 'View Weekly Schedule',
              onAction: () => setState(() => _tabIndex = 1),
            )
          else
            ...rows.map((r) => _buildTimelineItem(today, r)),
        ],
      ),
    );
  }

  Widget _heroMetric(String value, String label) {
    return Column(
      children: [
        Text(
          value,
          style: GoogleFonts.outfit(color: Colors.white, fontSize: 22, fontWeight: FontWeight.bold),
        ),
        Text(
          label,
          style: GoogleFonts.poppins(color: Colors.white70, fontSize: 11.5, fontWeight: FontWeight.w500),
        ),
      ],
    );
  }

  Widget _buildSpotlightCard(String day, _TimelineRow row, bool isLive) {
    final slot = row.slot!;
    final subjectName = (slot['subject'] is Map ? (slot['subject']['name'] ?? 'Class') : 'Class').toString();
    final classLabel = _formatClassLabel(slot);
    final room = (slot['room'] ?? '').toString().trim();
    final minsLeft = isLive ? _minutesRemaining(row.endTime) : null;

    final Color bg = isLive ? const Color(0xFFECFDF5) : const Color(0xFFEEF2FF);
    final Color border = isLive ? const Color(0xFF6EE7B7) : const Color(0xFFC7D2FE);
    final Color accent = isLive ? const Color(0xFF059669) : const Color(0xFF4F46E5);

    return InkWell(
      onTap: () => _showPeriodActionsSheet(day, row),
      borderRadius: BorderRadius.circular(18),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: border, width: 1.5),
        ),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(11),
              decoration: BoxDecoration(
                color: accent,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Icon(
                isLive ? Icons.play_circle_fill_rounded : Icons.upcoming_rounded,
                color: Colors.white,
                size: 24,
              ),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Text(
                        isLive
                            ? (minsLeft != null ? 'NOW • $minsLeft min left' : 'NOW • IN PROGRESS')
                            : 'NEXT CLASS • ${row.startTime}',
                        style: GoogleFonts.poppins(
                          color: accent,
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 0.4,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 3),
                  Text(
                    '$subjectName  •  $classLabel',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                      color: const Color(0xFF0F172A),
                      fontSize: 16.5,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  if (room.isNotEmpty)
                    Text(
                      '$room  •  Period ${row.periodNumber}',
                      style: GoogleFonts.poppins(color: const Color(0xFF475569), fontSize: 12),
                    ),
                ],
              ),
            ),
            Icon(Icons.chevron_right_rounded, color: accent),
          ],
        ),
      ),
    );
  }

  Widget _buildTimelineItem(String day, _TimelineRow row) {
    if (row.isBreak) {
      return Container(
        margin: const EdgeInsets.only(bottom: 10),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: const Color(0xFFFFFBEB),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: const Color(0xFFFDE68A)),
        ),
        child: Row(
          children: [
            const Icon(Icons.coffee_rounded, size: 17, color: Color(0xFFD97706)),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                row.label,
                style: GoogleFonts.poppins(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFF92400E),
                ),
              ),
            ),
            Text(
              '${row.startTime} - ${row.endTime}',
              style: GoogleFonts.poppins(
                fontSize: 11.5,
                fontWeight: FontWeight.w500,
                color: const Color(0xFFB45309),
              ),
            ),
          ],
        ),
      );
    }

    if (row.isFree) {
      return Container(
        margin: const EdgeInsets.only(bottom: 10),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: const Color(0xFFF8FAFC),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Row(
          children: [
            SizedBox(
              width: 72,
              child: Text(
                row.startTime.isNotEmpty ? row.startTime : 'P${row.periodNumber}',
                style: GoogleFonts.poppins(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFF94A3B8),
                ),
              ),
            ),
            const Icon(Icons.event_seat_rounded, size: 16, color: Color(0xFF94A3B8)),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                'Period ${row.periodNumber} • Free Period',
                style: GoogleFonts.poppins(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w500,
                  color: const Color(0xFF64748B),
                ),
              ),
            ),
          ],
        ),
      );
    }

    final slot = row.slot!;
    final subjectName = (slot['subject'] is Map ? (slot['subject']['name'] ?? 'Class') : 'Class').toString();
    final classLabel = _formatClassLabel(slot);
    final room = (slot['room'] ?? '').toString().trim();
    final isSub = slot['isSubstitute'] == true;
    final isLive = _isSlotLiveNow(day, row.startTime, row.endTime);
    final style = _getSubjectStyle(subjectName);

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      child: Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        elevation: 0,
        child: InkWell(
          onTap: () => _showPeriodActionsSheet(day, row),
          borderRadius: BorderRadius.circular(18),
          child: Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: isLive ? const Color(0xFF10B981) : const Color(0xFFE2E8F0),
                width: isLive ? 1.8 : 1,
              ),
              boxShadow: [
                BoxShadow(
                  color: (isLive ? const Color(0xFF10B981) : const Color(0xFF0F172A)).withOpacity(0.05),
                  blurRadius: 12,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Row(
              children: [
                // Time rail
                SizedBox(
                  width: 66,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        row.startTime.isNotEmpty ? row.startTime : '--:--',
                        style: GoogleFonts.outfit(
                          fontSize: 13.5,
                          fontWeight: FontWeight.bold,
                          color: isLive ? const Color(0xFF059669) : const Color(0xFF0F172A),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        row.endTime.isNotEmpty ? row.endTime : '--:--',
                        style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF94A3B8)),
                      ),
                    ],
                  ),
                ),
                // Colored vertical bar
                Container(
                  width: 4,
                  height: 52,
                  decoration: BoxDecoration(
                    color: isLive ? const Color(0xFF10B981) : style.accent,
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
                const SizedBox(width: 14),
                // Details
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              subjectName,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.outfit(
                                fontSize: 16.5,
                                fontWeight: FontWeight.bold,
                                color: const Color(0xFF0F172A),
                              ),
                            ),
                          ),
                          const SizedBox(width: 6),
                          if (isLive)
                            _statusPill('LIVE', const Color(0xFFECFDF5), const Color(0xFF059669), const Color(0xFF6EE7B7))
                          else if (isSub)
                            _statusPill('SUB', const Color(0xFFFEF3C7), const Color(0xFFB45309), const Color(0xFFFCD34D))
                          else
                            _statusPill('P${row.periodNumber}', style.bg, style.text, style.border),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          Icon(Icons.groups_rounded, size: 15, color: style.accent),
                          const SizedBox(width: 5),
                          Text(
                            classLabel,
                            style: GoogleFonts.poppins(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              color: const Color(0xFF334155),
                            ),
                          ),
                          if (room.isNotEmpty) ...[
                            const SizedBox(width: 10),
                            const Icon(Icons.meeting_room_outlined, size: 14, color: Color(0xFF64748B)),
                            const SizedBox(width: 3),
                            Flexible(
                              child: Text(
                                room,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF64748B)),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _statusPill(String label, Color bg, Color text, Color border) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: border),
      ),
      child: Text(
        label,
        style: GoogleFonts.poppins(fontSize: 10.5, fontWeight: FontWeight.w700, color: text),
      ),
    );
  }

  Widget _buildEmptyDayCard({
    required IconData icon,
    required String title,
    required String subtitle,
    String? actionLabel,
    VoidCallback? onAction,
  }) {
    return Container(
      padding: const EdgeInsets.all(28),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: const Color(0xFFEEF2FF),
              shape: BoxShape.circle,
            ),
            child: Icon(icon, size: 32, color: const Color(0xFF4F46E5)),
          ),
          const SizedBox(height: 14),
          Text(
            title,
            style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.bold, color: const Color(0xFF0F172A)),
          ),
          const SizedBox(height: 6),
          Text(
            subtitle,
            textAlign: TextAlign.center,
            style: GoogleFonts.poppins(fontSize: 12.5, color: const Color(0xFF64748B)),
          ),
          if (actionLabel != null && onAction != null) ...[
            const SizedBox(height: 16),
            TextButton.icon(
              onPressed: onAction,
              icon: const Icon(Icons.calendar_view_week_rounded, size: 18),
              label: Text(actionLabel, style: GoogleFonts.poppins(fontWeight: FontWeight.w600)),
            ),
          ],
        ],
      ),
    );
  }

  // ── TAB 2: WEEKLY VIEW (Day Chips + Grid Toggle) ──
  Widget _buildWeeklyTab() {
    final rows = _buildTimelineForDay(_selectedDay);
    final dayClassCount = _timetableByDay[_selectedDay]?.length ?? 0;

    return Column(
      children: [
        Container(
          color: Colors.white,
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
          child: Column(
            children: [
              // Toggle: Day List / Week Grid
              Container(
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: const Color(0xFFF1F5F9),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  children: [
                    Expanded(child: _viewModePill('Day List', Icons.view_agenda_rounded, !_isWeeklyGrid, () => setState(() => _isWeeklyGrid = false))),
                    Expanded(child: _viewModePill('Week Grid', Icons.grid_view_rounded, _isWeeklyGrid, () => setState(() => _isWeeklyGrid = true))),
                  ],
                ),
              ),
              if (!_isWeeklyGrid) ...[
                const SizedBox(height: 12),
                SizedBox(
                  height: 40,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: _kWeekDays.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 8),
                    itemBuilder: (_, i) {
                      final day = _kWeekDays[i];
                      final isSelected = day == _selectedDay;
                      final isToday = day == _todayDayName();
                      final count = _timetableByDay[day]?.length ?? 0;

                      return GestureDetector(
                        onTap: () => setState(() => _selectedDay = day),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 14),
                          decoration: BoxDecoration(
                            color: isSelected ? const Color(0xFF00114F) : const Color(0xFFF8FAFC),
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(
                              color: isSelected
                                  ? const Color(0xFF00114F)
                                  : (isToday ? const Color(0xFF4F46E5) : const Color(0xFFE2E8F0)),
                            ),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                day.substring(0, 3),
                                style: GoogleFonts.poppins(
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w600,
                                  color: isSelected ? Colors.white : const Color(0xFF334155),
                                ),
                              ),
                              const SizedBox(width: 5),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                                decoration: BoxDecoration(
                                  color: isSelected ? Colors.white24 : const Color(0xFFE2E8F0),
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                child: Text(
                                  '$count',
                                  style: GoogleFonts.poppins(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w700,
                                    color: isSelected ? Colors.white : const Color(0xFF475569),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ],
            ],
          ),
        ),
        const Divider(height: 1, color: Color(0xFFE2E8F0)),
        Expanded(
          child: _isWeeklyGrid
              ? _buildWeeklyMatrixGrid()
              : RefreshIndicator(
                  onRefresh: _loadAllData,
                  color: const Color(0xFF00114F),
                  child: ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
                    children: [
                      Row(
                        children: [
                          Text(
                            _selectedDay,
                            style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.bold, color: const Color(0xFF0F172A)),
                          ),
                          const Spacer(),
                          _statusPill(
                            '$dayClassCount ${dayClassCount == 1 ? 'Class' : 'Classes'}',
                            const Color(0xFFEEF2FF),
                            const Color(0xFF4F46E5),
                            const Color(0xFFC7D2FE),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      if (rows.isEmpty)
                        _buildEmptyDayCard(
                          icon: Icons.event_busy_rounded,
                          title: 'No Classes on $_selectedDay',
                          subtitle: 'Enjoy your free day or review other days in the week.',
                        )
                      else
                        ...rows.map((r) => _buildTimelineItem(_selectedDay, r)),
                    ],
                  ),
                ),
        ),
      ],
    );
  }

  Widget _viewModePill(String label, IconData icon, bool active, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 9),
        decoration: BoxDecoration(
          color: active ? Colors.white : Colors.transparent,
          borderRadius: BorderRadius.circular(10),
          boxShadow: active
              ? [BoxShadow(color: Colors.black.withOpacity(0.06), blurRadius: 6, offset: const Offset(0, 2))]
              : null,
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 16, color: active ? const Color(0xFF00114F) : const Color(0xFF64748B)),
            const SizedBox(width: 6),
            Text(
              label,
              style: GoogleFonts.poppins(
                fontSize: 12.5,
                fontWeight: active ? FontWeight.w600 : FontWeight.w500,
                color: active ? const Color(0xFF00114F) : const Color(0xFF64748B),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildWeeklyMatrixGrid() {
    // Collect distinct non-break period numbers
    final periodSet = <int>{};
    for (final c in _periodConfigs) {
      if (c['isBreak'] != true) {
        final p = int.tryParse('${c['periodNumber']}') ?? 0;
        if (p > 0) periodSet.add(p);
      }
    }
    for (final slots in _timetableByDay.values) {
      for (final s in slots) {
        final p = int.tryParse('${s['periodNumber']}') ?? 0;
        if (p > 0) periodSet.add(p);
      }
    }
    final periods = periodSet.toList()..sort();

    if (periods.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: _buildEmptyDayCard(
            icon: Icons.grid_off_rounded,
            title: 'No Weekly Schedule Yet',
            subtitle: 'Assigned classes will populate the weekly matrix automatically.',
          ),
        ),
      );
    }

    final today = _todayDayName();

    return RefreshIndicator(
      onRefresh: _loadAllData,
      color: const Color(0xFF00114F),
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(14),
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Container(
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: DataTable(
              headingRowHeight: 46,
              dataRowMinHeight: 58,
              dataRowMaxHeight: 68,
              columnSpacing: 12,
              horizontalMargin: 12,
              headingRowColor: MaterialStateProperty.all(const Color(0xFF00114F)),
              columns: [
                DataColumn(
                  label: Text(
                    'Period',
                    style: GoogleFonts.poppins(color: Colors.white, fontWeight: FontWeight.w600, fontSize: 12),
                  ),
                ),
                ..._kWeekDays.map(
                  (d) => DataColumn(
                    label: Text(
                      d == today ? '${d.substring(0, 3)} ★' : d.substring(0, 3),
                      style: GoogleFonts.poppins(
                        color: d == today ? const Color(0xFFFDE68A) : Colors.white,
                        fontWeight: FontWeight.w600,
                        fontSize: 12,
                      ),
                    ),
                  ),
                ),
              ],
              rows: periods.map((p) {
                return DataRow(
                  cells: [
                    DataCell(
                      Text(
                        'P$p',
                        style: GoogleFonts.outfit(fontWeight: FontWeight.bold, fontSize: 13.5, color: const Color(0xFF0F172A)),
                      ),
                    ),
                    ..._kWeekDays.map((day) {
                      final daySlots = _timetableByDay[day] ?? [];
                      Map<String, dynamic>? match;
                      for (final s in daySlots) {
                        if ((int.tryParse('${s['periodNumber']}') ?? 0) == p) {
                          match = s;
                          break;
                        }
                      }
                      if (match == null) {
                        return DataCell(
                          SizedBox(
                            width: 78,
                            child: Center(
                              child: Text('—', style: GoogleFonts.poppins(color: const Color(0xFFCBD5E1), fontSize: 13)),
                            ),
                          ),
                        );
                      }
                      final subName = (match['subject'] is Map ? (match['subject']['name'] ?? '') : '').toString();
                      final compactClass = _formatCompactClass(match);
                      final style = _getSubjectStyle(subName);
                      final rowObj = _TimelineRow(
                        periodNumber: p,
                        startTime: (match['startTime'] ?? '').toString(),
                        endTime: (match['endTime'] ?? '').toString(),
                        label: 'Period $p',
                        slot: match,
                      );

                      return DataCell(
                        InkWell(
                          onTap: () => _showPeriodActionsSheet(day, rowObj),
                          borderRadius: BorderRadius.circular(10),
                          child: Container(
                            width: 78,
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6),
                            decoration: BoxDecoration(
                              color: style.bg,
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                color: match['isSubstitute'] == true ? const Color(0xFFF59E0B) : style.border,
                              ),
                            ),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Text(
                                  _abbreviateSubject(subName),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: GoogleFonts.outfit(fontSize: 12, fontWeight: FontWeight.bold, color: style.text),
                                ),
                                if (compactClass.isNotEmpty)
                                  Text(
                                    compactClass,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: GoogleFonts.poppins(fontSize: 10, color: const Color(0xFF475569), fontWeight: FontWeight.w500),
                                  ),
                              ],
                            ),
                          ),
                        ),
                      );
                    }),
                  ],
                );
              }).toList(),
            ),
          ),
        ),
      ),
    );
  }

  // ── TAB 3: SUBSTITUTIONS & LEAVE REQUESTS ──
  Widget _buildRequestsTab() {
    final subs = _substituteSlots;

    return RefreshIndicator(
      onRefresh: () async {
        await Future.wait([_loadAllData(), _loadLeaves()]);
      },
      color: const Color(0xFF00114F),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: [
          Text(
            'Assigned Substitute Periods',
            style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.bold, color: const Color(0xFF0F172A)),
          ),
          const SizedBox(height: 10),
          if (subs.isEmpty)
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Row(
                children: [
                  const Icon(Icons.check_circle_outline_rounded, color: Color(0xFF10B981), size: 28),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      'No extra substitute classes assigned right now.',
                      style: GoogleFonts.poppins(fontSize: 13, color: const Color(0xFF475569)),
                    ),
                  ),
                ],
              ),
            )
          else
            ...subs.map((s) {
              final day = (s['dayName'] ?? s['day'] ?? '').toString();
              final p = int.tryParse('${s['periodNumber']}') ?? 0;
              final subName = (s['subject'] is Map ? (s['subject']['name'] ?? 'Class') : 'Class').toString();
              final clsLabel = _formatClassLabel(s);
              return Container(
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFFBEB),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFFCD34D)),
                ),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF59E0B),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Icon(Icons.swap_horiz_rounded, color: Colors.white, size: 20),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '$subName • $clsLabel',
                            style: GoogleFonts.outfit(fontSize: 15.5, fontWeight: FontWeight.bold, color: const Color(0xFF78350F)),
                          ),
                          Text(
                            '$day • Period $p • ${s['startTime'] ?? ''} - ${s['endTime'] ?? ''}',
                            style: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF92400E)),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              );
            }),

          const SizedBox(height: 24),
          Text(
            'My Leave Requests',
            style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.bold, color: const Color(0xFF0F172A)),
          ),
          const SizedBox(height: 10),
          if (_loadingLeaves)
            const Padding(
              padding: EdgeInsets.all(24),
              child: Center(child: CircularProgressIndicator(color: Color(0xFF00114F))),
            )
          else if (_myLeaves.isEmpty)
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Text(
                'You have no leave requests submitted.',
                style: GoogleFonts.poppins(fontSize: 13, color: const Color(0xFF64748B)),
              ),
            )
          else
            ..._myLeaves.map((req) {
              final status = (req['status'] ?? 'PENDING').toString().toUpperCase();
              final isApproved = status == 'APPROVED';
              final isPending = status == 'PENDING';
              final Color bg = isApproved
                  ? const Color(0xFFECFDF5)
                  : (isPending ? const Color(0xFFFFFBEB) : const Color(0xFFFEF2F2));
              final Color text = isApproved
                  ? const Color(0xFF059669)
                  : (isPending ? const Color(0xFFD97706) : const Color(0xFFDC2626));
              final Color border = isApproved
                  ? const Color(0xFFA7F3D0)
                  : (isPending ? const Color(0xFFFDE68A) : const Color(0xFFFECACA));

              final start = (req['startDate'] ?? '').toString().split('T').first;
              final end = (req['endDate'] ?? '').toString().split('T').first;

              return Container(
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            (req['type'] ?? 'Leave Request').toString(),
                            style: GoogleFonts.poppins(fontWeight: FontWeight.w600, fontSize: 14, color: const Color(0xFF0F172A)),
                          ),
                        ),
                        _statusPill(status, bg, text, border),
                      ],
                    ),
                    if (start.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Text(
                        end.isNotEmpty && end != start ? '$start to $end' : start,
                        style: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF64748B)),
                      ),
                    ],
                    if ((req['reason'] ?? '').toString().trim().isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Text(
                        req['reason'].toString(),
                        style: GoogleFonts.poppins(fontSize: 12.5, color: const Color(0xFF334155)),
                      ),
                    ],
                  ],
                ),
              );
            }),
        ],
      ),
    );
  }
}

// ══════════════════════════════════════════════════════════════════════
// ADMIN / SUPER ADMIN TABS (Preserved Real Functionality)
// ══════════════════════════════════════════════════════════════════════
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
      final results = await Future.wait([
        ApiService.getTimetableStats(),
        ApiService.getTimetableClashes(),
      ]);

      if (mounted) {
        setState(() {
          _stats = results[0]['success'] == true ? (results[0]['data'] ?? {}) : {};
          _clashes = results[1]['success'] == true ? (results[1]['data'] ?? []) : [];
          _isLoading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) return const Center(child: CircularProgressIndicator(color: Color(0xFF00114F)));

    return RefreshIndicator(
      onRefresh: _fetchData,
      color: const Color(0xFF00114F),
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(child: _buildStatCard('Classes', _stats['classes']?.toString() ?? '0', Icons.menu_book_rounded, const Color(0xFFECFDF5), const Color(0xFF10B981))),
                const SizedBox(width: 12),
                Expanded(child: _buildStatCard('Teachers', _stats['teachers']?.toString() ?? '0', Icons.people_rounded, const Color(0xFFEFF6FF), const Color(0xFF3B82F6))),
                const SizedBox(width: 12),
                Expanded(child: _buildStatCard('Subjects', _stats['subjects']?.toString() ?? '0', Icons.library_books_rounded, const Color(0xFFFEF2F2), const Color(0xFFEF4444))),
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
                  )),
          ],
        ),
      ),
    );
  }

  Widget _buildStatCard(String title, String value, IconData icon, Color bgColor, Color iconColor) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.02), blurRadius: 10, offset: const Offset(0, 4))],
      ),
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

  @override
  void initState() {
    super.initState();
    final todayIdx = _kWeekDays.indexOf(_todayDayName());
    _dayTabController = TabController(
      length: _kWeekDays.length,
      vsync: this,
      initialIndex: todayIdx >= 0 ? todayIdx : 0,
    );
    _fetchTimetable();
  }

  @override
  void dispose() {
    _dayTabController.dispose();
    super.dispose();
  }

  Future<void> _fetchTimetable() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final userString = prefs.getString('user');
      final user = jsonDecode(userString!);
      _userRole = (user['role'] ?? '').toString().toUpperCase();

      if (_userRole == 'SUPER_ADMIN' || _userRole == 'ADMIN') {
        final classesRes = await ApiService.getClasses();
        if (mounted) {
          setState(() {
            _classes = classesRes['success'] == true ? (classesRes['data'] ?? []) : [];
            if (_classes.isNotEmpty) _selectedClassId = _classes[0]['id'].toString();
          });
          if (_selectedClassId != null) {
            await _fetchClassTimetable(_selectedClassId!);
          } else {
            setState(() => _isLoading = false);
          }
        }
      } else {
        final classId = user['student']?['classId']?.toString();
        if (classId != null && classId.isNotEmpty) {
          final res = await ApiService.getTimetable(classId);
          if (mounted) {
            setState(() {
              _timetable = res['success'] == true && res['data'] is Map ? res['data'] : {};
              _isLoading = false;
            });
          }
        } else {
          if (mounted) setState(() => _isLoading = false);
        }
      }
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _fetchClassTimetable(String classId) async {
    setState(() => _isLoading = true);
    final res = await ApiService.getTimetable(classId);
    if (mounted) {
      setState(() {
        _timetable = res['success'] == true && res['data'] is Map ? res['data'] : {};
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) return const Center(child: CircularProgressIndicator(color: Color(0xFF00114F)));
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
                items: _classes
                    .map((cls) => DropdownMenuItem(
                          value: cls['id'].toString(),
                          child: Text('${cls['name'] ?? ''} ${cls['section'] ?? ''}'.trim()),
                        ))
                    .toList(),
                onChanged: (v) {
                  setState(() => _selectedClassId = v);
                  if (v != null) _fetchClassTimetable(v);
                },
              ),
            ),
          ),
        Container(
          color: Colors.white,
          child: TabBar(
            controller: _dayTabController,
            isScrollable: true,
            labelColor: const Color(0xFF4F46E5),
            unselectedLabelColor: const Color(0xFF94A3B8),
            indicatorColor: const Color(0xFF4F46E5),
            tabs: _kWeekDays.map((d) => Tab(text: d.substring(0, 3))).toList(),
          ),
        ),
        Expanded(
          child: TabBarView(
            controller: _dayTabController,
            children: _kWeekDays.map((day) => _buildDayView(day)).toList(),
          ),
        ),
      ],
    );
  }

  Widget _buildDayView(String day) {
    final List<dynamic> periods = _timetable[day] is List ? _timetable[day] : [];
    if (periods.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.event_busy, size: 64, color: Colors.grey[300]),
            const SizedBox(height: 16),
            Text('No classes scheduled', style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.grey[600])),
            const SizedBox(height: 8),
            Text('Timetable slots will appear here once assigned.', style: GoogleFonts.poppins(fontSize: 12, color: Colors.grey[400])),
          ],
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: periods.length,
      itemBuilder: (context, index) {
        final period = periods[index];
        final subjectName = (period['subject']?['name'] ?? 'Free Period').toString();
        final style = _getSubjectStyle(subjectName);
        return Container(
          margin: const EdgeInsets.only(bottom: 14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: const Color(0xFFE2E8F0)),
            boxShadow: [BoxShadow(color: style.accent.withOpacity(0.08), blurRadius: 16, offset: const Offset(0, 6))],
          ),
          child: Row(
            children: [
              Container(
                width: 82,
                padding: const EdgeInsets.symmetric(vertical: 22, horizontal: 8),
                decoration: BoxDecoration(
                  color: style.accent,
                  borderRadius: const BorderRadius.only(topLeft: Radius.circular(18), bottomLeft: Radius.circular(18)),
                ),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(period['startTime'] ?? '--:--', style: GoogleFonts.outfit(fontWeight: FontWeight.bold, fontSize: 13.5, color: Colors.white)),
                    const SizedBox(height: 3),
                    Text('to', style: GoogleFonts.poppins(fontSize: 10, color: Colors.white70)),
                    const SizedBox(height: 3),
                    Text(period['endTime'] ?? '--:--', style: GoogleFonts.outfit(fontWeight: FontWeight.bold, fontSize: 13.5, color: Colors.white)),
                  ],
                ),
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(subjectName, style: GoogleFonts.outfit(fontWeight: FontWeight.bold, fontSize: 17, color: const Color(0xFF1E293B))),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(color: style.bg, borderRadius: BorderRadius.circular(10), border: Border.all(color: style.border)),
                            child: Text('P${period['periodNumber']}', style: GoogleFonts.poppins(fontSize: 11, fontWeight: FontWeight.bold, color: style.text)),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          const Icon(Icons.person_rounded, size: 15, color: Color(0xFF3B82F6)),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              period['teacher'] != null ? (period['teacher']['user']?['name'] ?? 'Teacher') : 'No Teacher Assigned',
                              style: GoogleFonts.poppins(fontSize: 13, color: const Color(0xFF475569), fontWeight: FontWeight.w500),
                            ),
                          ),
                        ],
                      ),
                      if (period['room'] != null && period['room'].toString().isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 6),
                          child: Row(
                            children: [
                              const Icon(Icons.meeting_room_rounded, size: 15, color: Color(0xFF9333EA)),
                              const SizedBox(width: 8),
                              Text(period['room'].toString(), style: GoogleFonts.poppins(fontSize: 12.5, color: const Color(0xFF475569))),
                            ],
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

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
      final res = await ApiService.updateLeaveStatus(id, status);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            res['success'] == true
                ? (status == 'APPROVED' ? 'Request approved!' : 'Request rejected.')
                : (res['message'] ?? 'Failed to update request status.').toString(),
            style: GoogleFonts.poppins(fontWeight: FontWeight.w500),
          ),
          backgroundColor: res['success'] == true
              ? (status == 'APPROVED' ? const Color(0xFF059669) : const Color(0xFFE11D48))
              : const Color(0xFFE11D48),
          behavior: SnackBarBehavior.floating,
        ),
      );
      if (res['success'] == true) await _fetchRequests();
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
    if (_isLoading) return const Center(child: CircularProgressIndicator(color: Color(0xFF00114F)));
    if (_requests.isEmpty) {
      return Center(
        child: Text('No substitute requests found.', style: GoogleFonts.poppins(color: const Color(0xFF64748B), fontSize: 14)),
      );
    }

    return RefreshIndicator(
      onRefresh: _fetchRequests,
      color: const Color(0xFF00114F),
      child: ListView.builder(
        padding: EdgeInsets.fromLTRB(16, 16, 16, 24 + MediaQuery.of(context).padding.bottom),
        itemCount: _requests.length,
        itemBuilder: (context, index) {
          final req = Map<String, dynamic>.from(_requests[index] as Map);
          final id = (req['id'] ?? '').toString();
          final status = (req['status'] ?? 'PENDING').toString().toUpperCase();
          final isPending = status == 'PENDING';
          final isApproved = status == 'APPROVED';

          final Color badgeBg = isApproved ? const Color(0xFFECFDF5) : (isPending ? const Color(0xFFFFFBEB) : const Color(0xFFFEF2F2));
          final Color badgeText = isApproved ? const Color(0xFF059669) : (isPending ? const Color(0xFFD97706) : const Color(0xFFDC2626));
          final Color badgeBorder = isApproved ? const Color(0xFFA7F3D0) : (isPending ? const Color(0xFFFDE68A) : const Color(0xFFFECACA));
          final isBusy = _busyId == id;

          return Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFFE2E8F0)),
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
                        style: GoogleFonts.poppins(fontWeight: FontWeight.w700, fontSize: 15, color: const Color(0xFF0F172A)),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(color: badgeBg, borderRadius: BorderRadius.circular(20), border: Border.all(color: badgeBorder)),
                      child: Text(status, style: GoogleFonts.poppins(color: badgeText, fontSize: 10.5, fontWeight: FontWeight.w700)),
                    ),
                  ],
                ),
                if ((req['reason'] ?? '').toString().trim().isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(req['reason'].toString(), style: GoogleFonts.poppins(color: const Color(0xFF475569), fontSize: 13)),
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
                              ? const SizedBox(width: 15, height: 15, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                              : const Icon(Icons.check_rounded, size: 17, color: Colors.white),
                          label: Text('Approve Sub', style: GoogleFonts.poppins(fontWeight: FontWeight.w600, fontSize: 12.5, color: Colors.white)),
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
                          label: Text('Reject', style: GoogleFonts.poppins(fontWeight: FontWeight.w600, fontSize: 12.5, color: Color(0xFFDC2626))),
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

class TimetableManageTab extends StatelessWidget {
  const TimetableManageTab({super.key});
  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.desktop_windows, size: 64, color: Color(0xFFCBD5E1)),
            const SizedBox(height: 24),
            Text('Timetable Management', style: GoogleFonts.outfit(fontSize: 24, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
            const SizedBox(height: 8),
            Text(
              'To edit timetable slots and assign teachers, please use the web dashboard for a better drag-and-drop experience.',
              textAlign: TextAlign.center,
              style: GoogleFonts.poppins(color: const Color(0xFF64748B)),
            ),
          ],
        ),
      ),
    );
  }
}

class TimetableReportsTab extends StatelessWidget {
  const TimetableReportsTab({super.key});
  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.insert_chart_outlined, size: 64, color: Color(0xFFCBD5E1)),
            const SizedBox(height: 24),
            Text('Teacher Workload Reports', style: GoogleFonts.outfit(fontSize: 24, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
            const SizedBox(height: 8),
            Text(
              'Comprehensive analytics on teacher free periods, active classes, and subject distributions are available on the web admin panel.',
              textAlign: TextAlign.center,
              style: GoogleFonts.poppins(color: const Color(0xFF64748B)),
            ),
          ],
        ),
      ),
    );
  }
}
