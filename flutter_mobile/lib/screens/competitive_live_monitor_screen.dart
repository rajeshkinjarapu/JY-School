import 'dart:async';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_service.dart';
import 'competitive_exam_result_screen.dart';
import 'competitive_exam_leaderboard_screen.dart';

class CompetitiveLiveMonitorScreen extends StatefulWidget {
  final String examId;
  final String? examTitle;

  const CompetitiveLiveMonitorScreen({
    super.key,
    required this.examId,
    this.examTitle,
  });

  @override
  State<CompetitiveLiveMonitorScreen> createState() =>
      _CompetitiveLiveMonitorScreenState();
}

class _CompetitiveLiveMonitorScreenState
    extends State<CompetitiveLiveMonitorScreen> {
  bool _isLoading = true;
  Map<String, dynamic>? _monitorData;
  String _statusFilter = 'ALL'; // ALL | Active | Submitted | Not Started
  String _search = '';
  String? _forcingStudentId;
  Timer? _pollTimer;

  @override
  void initState() {
    super.initState();
    _fetchMonitor(silent: false);
    _pollTimer = Timer.periodic(const Duration(seconds: 10), (_) {
      _fetchMonitor(silent: true);
    });
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    super.dispose();
  }

  Future<void> _fetchMonitor({bool silent = false}) async {
    if (!silent) setState(() => _isLoading = true);
    final res = await ApiService.getCompetitiveExamLiveMonitor(widget.examId);
    if (!mounted) return;
    if (res['success'] == true && res['data'] is Map) {
      setState(() {
        _monitorData = Map<String, dynamic>.from(res['data'] as Map);
        _isLoading = false;
      });
    } else if (!silent) {
      setState(() => _isLoading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(res['message']?.toString() ?? 'Failed to load live monitor')),
      );
    }
  }

  Future<void> _forceSubmit(String studentId, String name) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: const Text('Force Submit Exam?'),
        content: Text('Force-submit active session for $name? Their saved responses will be graded immediately.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFE11D48), foregroundColor: Colors.white),
            child: const Text('Force Submit'),
          ),
        ],
      ),
    );
    if (confirm != true) return;
    setState(() => _forcingStudentId = studentId);
    final res = await ApiService.forceSubmitCompetitiveExamSession(widget.examId, studentId);
    if (!mounted) return;
    setState(() => _forcingStudentId = null);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(res['success'] == true ? 'Force-submitted $name' : (res['message']?.toString() ?? 'Action failed')),
      ),
    );
    _fetchMonitor(silent: true);
  }

  void _showProctorLogsSheet(Map<String, dynamic> student) {
    final logs = (student['proctorLogs'] as List<dynamic>?) ?? [];
    final warnings = (student['warnings'] as num?)?.toInt() ?? 0;

    const Map<String, String> labels = {
      'TAB_SWITCH': 'Tab Switch / App Minimized',
      'FULLSCREEN_EXIT': 'Exited Fullscreen Mode',
      'WINDOW_BLUR': 'Window Focus Lost',
      'COPY_ATTEMPT': 'Copy Attempt Blocked',
    };

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        bottom: true,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Proctoring Audit Log', style: GoogleFonts.outfit(fontSize: 17, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
                      Text(
                        '${student['name'] ?? student['studentName'] ?? 'Student'} • Warnings: $warnings/3',
                        style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w600, color: const Color(0xFF64748B)),
                      ),
                    ],
                  ),
                  IconButton(onPressed: () => Navigator.pop(ctx), icon: const Icon(Icons.close_rounded)),
                ],
              ),
              const SizedBox(height: 12),
              if (logs.isEmpty)
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Text(
                    '$warnings violation(s) recorded.',
                    style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w600, color: const Color(0xFF475569)),
                  ),
                )
              else
                ConstrainedBox(
                  constraints: BoxConstraints(maxHeight: MediaQuery.of(ctx).size.height * 0.45),
                  child: ListView.builder(
                    shrinkWrap: true,
                    itemCount: logs.length,
                    itemBuilder: (_, idx) {
                      final ev = logs[idx] as Map<String, dynamic>;
                      final type = (ev['type'] ?? '').toString().toUpperCase();
                      final qNum = ((ev['questionIndex'] as num?)?.toInt() ?? 0) + 1;
                      final atStr = (ev['at'] ?? '').toString();
                      String timeDisplay = 'Recorded';
                      if (atStr.isNotEmpty) {
                        final dt = DateTime.tryParse(atStr)?.toLocal();
                        if (dt != null) {
                          timeDisplay = '${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}:${dt.second.toString().padLeft(2, '0')}';
                        }
                      }
                      return Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFFF7F8),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: const Color(0xFFFBD0D8)),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    labels[type] ?? type,
                                    style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                                  ),
                                  Text(
                                    'On Question $qNum',
                                    style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: const Color(0xFF64748B)),
                                  ),
                                ],
                              ),
                            ),
                            Text(
                              timeDisplay,
                              style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w700, color: const Color(0xFFE11D48)),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final exam = (_monitorData?['exam'] as Map<String, dynamic>?) ?? {};
    final summary = ((_monitorData?['counts'] ?? _monitorData?['summary']) as Map<String, dynamic>?) ?? {};
    final List<dynamic> allStudents = (_monitorData?['students'] as List<dynamic>?) ?? [];
    final int totalQuestions = (exam['_count'] is Map
            ? (exam['_count']['questions'] as num?)?.toInt()
            : null) ??
        (exam['totalQuestions'] as num?)?.toInt() ??
        0;

    final filtered = allStudents.where((item) {
      final s = item as Map<String, dynamic>;
      if (_statusFilter != 'ALL' && s['status'] != _statusFilter) return false;
      if (_search.trim().isNotEmpty) {
        final q = _search.trim().toLowerCase();
        final name = (s['name'] ?? s['studentName'] ?? '').toString().toLowerCase();
        final roll = (s['rollNo'] ?? '').toString().toLowerCase();
        if (!name.contains(q) && !roll.contains(q)) return false;
      }
      return true;
    }).toList();

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FC),
      appBar: AppBar(
        elevation: 0,
        foregroundColor: Colors.white,
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(colors: [Color(0xFF5B3DF5), Color(0xFF7B3DF5)]),
          ),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Live Exam Monitor', style: GoogleFonts.outfit(fontSize: 17, fontWeight: FontWeight.w800, color: Colors.white)),
            Text(
              exam['title']?.toString() ?? widget.examTitle ?? 'Real-Time Session Status',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.inter(fontSize: 11, color: Colors.white.withOpacity(0.85)),
            ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => CompetitiveExamLeaderboardScreen(
                    examId: widget.examId,
                    examTitle: exam['title']?.toString(),
                  ),
                ),
              );
            },
            icon: const Icon(Icons.emoji_events_rounded),
            tooltip: 'Leaderboard',
          ),
          IconButton(
            onPressed: () => _fetchMonitor(silent: false),
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: Color(0xFF5B3DF5)))
          : RefreshIndicator(
              onRefresh: () => _fetchMonitor(silent: false),
              color: const Color(0xFF5B3DF5),
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  Row(
                    children: [
                      _statPill('Total', '${summary['totalStudents'] ?? allStudents.length}', const Color(0xFFEAF3FF), const Color(0xFF2563EB)),
                      const SizedBox(width: 8),
                      _statPill('Active', '${summary['currentlyWriting'] ?? summary['activeCount'] ?? 0}', const Color(0xFFFFF4E5), const Color(0xFFD97706)),
                      const SizedBox(width: 8),
                      _statPill('Submitted', '${summary['submitted'] ?? summary['submittedCount'] ?? 0}', const Color(0xFFEAFAEE), const Color(0xFF16A34A)),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    onChanged: (v) => setState(() => _search = v),
                    decoration: InputDecoration(
                      hintText: 'Search student name or roll no...',
                      hintStyle: GoogleFonts.inter(fontSize: 13, color: const Color(0xFF94A3B8)),
                      prefixIcon: const Icon(Icons.search_rounded, size: 18, color: Color(0xFF64748B)),
                      filled: true,
                      fillColor: Colors.white,
                      contentPadding: const EdgeInsets.symmetric(vertical: 10),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: ['ALL', 'Active', 'Submitted', 'Not Started'].map((f) {
                        final selected = _statusFilter == f;
                        return Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ChoiceChip(
                            label: Text(f, style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w800, color: selected ? Colors.white : const Color(0xFF334155))),
                            selected: selected,
                            selectedColor: const Color(0xFF5B3DF5),
                            backgroundColor: Colors.white,
                            onSelected: (_) => setState(() => _statusFilter = f),
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  if (filtered.isEmpty)
                    Container(
                      padding: const EdgeInsets.all(24),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(18),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Center(
                        child: Text('No matching students found.', style: GoogleFonts.inter(fontSize: 12, color: const Color(0xFF64748B))),
                      ),
                    )
                  else
                    ...filtered.map((item) {
                      final s = item as Map<String, dynamic>;
                      final status = (s['status'] ?? 'Not Started').toString();
                      final warnings = (s['warnings'] as num?)?.toInt() ?? 0;
                      final logs = (s['proctorLogs'] as List<dynamic>?) ?? [];
                      final answered = (s['answeredCount'] as num?)?.toInt() ?? 0;

                      Color stBg = const Color(0xFFF1F5F9);
                      Color stFg = const Color(0xFF475569);
                      if (status == 'Active') {
                        stBg = const Color(0xFFFFF4E5);
                        stFg = const Color(0xFFD97706);
                      } else if (status == 'Submitted') {
                        stBg = const Color(0xFFEAFAEE);
                        stFg = const Color(0xFF16A34A);
                      }

                      return Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        (s['name'] ?? s['studentName'] ?? 'Student').toString(),
                                        style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                                      ),
                                      Text(
                                        'Roll: ${s['rollNo'] ?? '-'} • ${s['className'] ?? ''}',
                                        style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: const Color(0xFF64748B)),
                                      ),
                                    ],
                                  ),
                                ),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                  decoration: BoxDecoration(color: stBg, borderRadius: BorderRadius.circular(10)),
                                  child: Text(status, style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w800, color: stFg)),
                                ),
                              ],
                            ),
                            const SizedBox(height: 10),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  'Progress: $answered / $totalQuestions Qs',
                                  style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w700, color: const Color(0xFF334155)),
                                ),
                                if (warnings > 0 || logs.isNotEmpty)
                                  GestureDetector(
                                    onTap: () => _showProctorLogsSheet(s),
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFFFEECEF),
                                        borderRadius: BorderRadius.circular(8),
                                        border: Border.all(color: const Color(0xFFFBD0D8)),
                                      ),
                                      child: Text(
                                        'Warnings: $warnings/3 (${logs.length} logs)',
                                        style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w800, color: const Color(0xFFE11D48)),
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                            if (status == 'Active' || status == 'Submitted') ...[
                              const SizedBox(height: 10),
                              Row(
                                mainAxisAlignment: MainAxisAlignment.end,
                                children: [
                                  if (status == 'Active')
                                    ElevatedButton(
                                      onPressed: _forcingStudentId == s['studentId']
                                          ? null
                                          : () => _forceSubmit(s['studentId'].toString(), (s['name'] ?? s['studentName'] ?? 'Student').toString()),
                                      style: ElevatedButton.styleFrom(
                                        backgroundColor: const Color(0xFFE11D48),
                                        foregroundColor: Colors.white,
                                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                      ),
                                      child: Text(_forcingStudentId == s['studentId'] ? '...' : 'Force Submit', style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w800)),
                                    ),
                                  if (status == 'Submitted' && s['submissionId'] != null)
                                    OutlinedButton(
                                      onPressed: () {
                                        Navigator.push(
                                          context,
                                          MaterialPageRoute(
                                            builder: (_) => CompetitiveExamResultScreen(
                                              examId: widget.examId,
                                              submissionId: s['submissionId'].toString(),
                                              isStaff: true,
                                            ),
                                          ),
                                        );
                                      },
                                      style: OutlinedButton.styleFrom(
                                        foregroundColor: const Color(0xFF5B3DF5),
                                        side: const BorderSide(color: Color(0xFFDDD4FE)),
                                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                      ),
                                      child: Text('Scorecard (${s['marksObtained'] ?? 0})', style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w800)),
                                    ),
                                ],
                              ),
                            ],
                          ],
                        ),
                      );
                    }),
                ],
              ),
            ),
    );
  }

  Widget _statPill(String label, String val, Color bg, Color fg) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 10),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: fg.withOpacity(0.2)),
        ),
        child: Column(
          children: [
            Text(val, style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
            Text(label, style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w800, color: fg)),
          ],
        ),
      ),
    );
  }
}
