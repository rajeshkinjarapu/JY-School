import 'dart:async';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_service.dart';
import '../widgets/exam_math_text.dart';
import 'competitive_cbt_exam_screen.dart';
import 'competitive_exam_result_screen.dart';
import 'competitive_exam_leaderboard_screen.dart';
import 'competitive_live_monitor_screen.dart';

class CompetitiveExamsListScreen extends StatefulWidget {
  final bool isStaff;

  const CompetitiveExamsListScreen({
    super.key,
    this.isStaff = false,
  });

  @override
  State<CompetitiveExamsListScreen> createState() =>
      _CompetitiveExamsListScreenState();
}

class _CompetitiveExamsListScreenState
    extends State<CompetitiveExamsListScreen> {
  bool _isLoading = true;
  String? _error;
  List<dynamic> _exams = [];
  String _filter = 'ALL'; // ALL | AVAILABLE | COMPLETED
  DateTime _now = DateTime.now();
  Timer? _clockTimer;

  @override
  void initState() {
    super.initState();
    _fetchExams();
    _clockTimer = Timer.periodic(const Duration(seconds: 30), (_) {
      if (mounted) setState(() => _now = DateTime.now());
    });
  }

  @override
  void dispose() {
    _clockTimer?.cancel();
    super.dispose();
  }

  Future<void> _fetchExams() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    final res = widget.isStaff
        ? await ApiService.getAdminCompetitiveExams()
        : await ApiService.getStudentCompetitiveExams();
    if (!mounted) return;
    if (res['success'] == true) {
      final raw = res['data'];
      List<dynamic> list = [];
      if (raw is List) {
        list = List<dynamic>.from(raw);
      } else if (raw is Map && raw['exams'] is List) {
        list = List<dynamic>.from(raw['exams'] as List);
      }
      setState(() {
        _exams = list;
        _isLoading = false;
      });
    } else {
      setState(() {
        _error = res['message']?.toString() ?? 'Failed to load online exams';
        _isLoading = false;
      });
    }
  }

  Map<String, String> _getScheduleWindow(Map<String, dynamic> exam) {
    final startStr = exam['startTime']?.toString();
    final endStr = exam['endTime']?.toString();
    final start = startStr != null ? DateTime.tryParse(startStr)?.toLocal() : null;
    final end = endStr != null ? DateTime.tryParse(endStr)?.toLocal() : null;

    String fmt(Duration d) {
      final mins = d.inMinutes.clamp(1, 999999);
      final days = mins ~/ (60 * 24);
      final hrs = (mins % (60 * 24)) ~/ 60;
      final remM = mins % 60;
      if (days > 0) return '${days}d ${hrs}h';
      if (hrs > 0) return '${hrs}h ${remM}m';
      return '${remM}m';
    }

    if (start != null && _now.isBefore(start)) {
      return {'status': 'UPCOMING', 'label': 'Opens in ${fmt(start.difference(_now))}'};
    }
    if (end != null && _now.isAfter(end)) {
      return {'status': 'ENDED', 'label': 'Window Ended'};
    }
    if (end != null && end.difference(_now).inHours < 48) {
      return {'status': 'LIVE', 'label': 'Closes in ${fmt(end.difference(_now))}'};
    }
    return {'status': 'LIVE', 'label': 'Available Now'};
  }

  void _openItemAnalysisSheet(String examId, String title) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        bottom: true,
        child: FutureBuilder<Map<String, dynamic>>(
          future: ApiService.getCompetitiveExamItemAnalysis(examId),
          builder: (ctx, snap) {
            if (snap.connectionState == ConnectionState.waiting) {
              return const SizedBox(
                height: 240,
                child: Center(child: CircularProgressIndicator(color: Color(0xFF5B3DF5))),
              );
            }
            final data = snap.data?['data'];
            final items = (data is Map && data['items'] is List)
                ? List<dynamic>.from(data['items'] as List)
                : <dynamic>[];
            final examSummary = (data is Map && data['exam'] is Map)
                ? Map<String, dynamic>.from(data['exam'] as Map)
                : <String, dynamic>{};

            return DraggableScrollableSheet(
              initialChildSize: 0.72,
              minChildSize: 0.45,
              maxChildSize: 0.92,
              expand: false,
              builder: (_, scrollCtrl) => Column(
                children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(20, 16, 16, 10),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Question-Wise Item Analysis', style: GoogleFonts.outfit(fontSize: 17, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
                              Text(
                                '$title • Avg Acc: ${examSummary['avgAccuracyPct'] ?? 0}% (${examSummary['totalSubmissions'] ?? 0} attempts)',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: const Color(0xFF64748B)),
                              ),
                            ],
                          ),
                        ),
                        IconButton(onPressed: () => Navigator.pop(ctx), icon: const Icon(Icons.close_rounded)),
                      ],
                    ),
                  ),
                  const Divider(height: 1, color: Color(0xFFE2E8F0)),
                  Expanded(
                    child: items.isEmpty
                        ? Center(
                            child: Text('No item statistics available yet.', style: GoogleFonts.inter(fontSize: 12, color: const Color(0xFF64748B))),
                          )
                        : ListView.builder(
                            controller: scrollCtrl,
                            padding: const EdgeInsets.all(16),
                            itemCount: items.length,
                            itemBuilder: (_, idx) {
                              final it = items[idx] as Map<String, dynamic>;
                              final acc = (it['accuracyPct'] as num?)?.toInt() ?? 0;
                              return Container(
                                margin: const EdgeInsets.only(bottom: 10),
                                padding: const EdgeInsets.all(12),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFF8FAFC),
                                  borderRadius: BorderRadius.circular(14),
                                  border: Border.all(color: const Color(0xFFE2E8F0)),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        Text('Q${it['questionNumber']} (${it['questionType'] ?? 'MCQ'})', style: GoogleFonts.outfit(fontWeight: FontWeight.w900, fontSize: 13, color: const Color(0xFF5B3DF5))),
                                        Container(
                                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                          decoration: BoxDecoration(
                                            color: acc >= 70 ? const Color(0xFFEAFAEE) : acc >= 40 ? const Color(0xFFFFF4E5) : const Color(0xFFFEECEF),
                                            borderRadius: BorderRadius.circular(8),
                                          ),
                                          child: Text(
                                            'Accuracy: $acc% • Err: ${it['errorRatePct'] ?? 0}%',
                                            style: GoogleFonts.inter(
                                              fontSize: 10,
                                              fontWeight: FontWeight.w800,
                                              color: acc >= 70 ? const Color(0xFF16A34A) : acc >= 40 ? const Color(0xFFD97706) : const Color(0xFFE11D48),
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 6),
                                    ExamMathText(
                                      text: (it['questionText'] ?? '').toString(),
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w600, color: const Color(0xFF1E293B)),
                                    ),
                                    const SizedBox(height: 6),
                                    Text(
                                      'Correct: ${it['correctCount'] ?? 0} • Wrong: ${it['incorrectCount'] ?? 0} • Skip: ${it['skippedCount'] ?? 0} • Avg: ${it['avgTimeSeconds'] ?? 0}s',
                                      style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w700, color: const Color(0xFF64748B)),
                                    ),
                                  ],
                                ),
                              );
                            },
                          ),
                  ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final completedCount = _exams.where((e) => e['submission'] != null).length;
    final availableCount = _exams.length - completedCount;

    final visibleExams = widget.isStaff
        ? _exams
        : _exams.where((e) {
            if (_filter == 'AVAILABLE') return e['submission'] == null;
            if (_filter == 'COMPLETED') return e['submission'] != null;
            return true;
          }).toList();

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FC),
      appBar: AppBar(
        elevation: 0,
        foregroundColor: Colors.white,
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF5B3DF5), Color(0xFF7B3DF5)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              widget.isStaff ? 'Online Exam Control' : 'Online Exams',
              style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.w800, color: Colors.white),
            ),
            Text(
              widget.isStaff ? 'Live Monitor, Ranks & Analytics' : 'JEE / NEET / Practice Tests',
              style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: Colors.white.withOpacity(0.85)),
            ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: _fetchExams,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: Color(0xFF5B3DF5)))
          : _error != null
              ? Center(
                  child: Container(
                    margin: const EdgeInsets.all(24),
                    padding: const EdgeInsets.all(22),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.cloud_off_rounded, size: 40, color: Color(0xFFE11D48)),
                        const SizedBox(height: 10),
                        Text(_error!, textAlign: TextAlign.center, style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600, color: const Color(0xFF334155))),
                        const SizedBox(height: 12),
                        ElevatedButton(
                          onPressed: _fetchExams,
                          style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF5B3DF5), foregroundColor: Colors.white),
                          child: const Text('Retry'),
                        ),
                      ],
                    ),
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _fetchExams,
                  color: const Color(0xFF5B3DF5),
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
                    children: [
                      if (!widget.isStaff) ...[
                        Row(
                          children: [
                            _miniStat('Assigned', '${_exams.length}', const Color(0xFFEFEAFE), const Color(0xFF5B3DF5)),
                            const SizedBox(width: 8),
                            _miniStat('Available', '$availableCount', const Color(0xFFEAF3FF), const Color(0xFF2563EB)),
                            const SizedBox(width: 8),
                            _miniStat('Done', '$completedCount', const Color(0xFFEAFAEE), const Color(0xFF16A34A)),
                          ],
                        ),
                        const SizedBox(height: 12),
                        SingleChildScrollView(
                          scrollDirection: Axis.horizontal,
                          child: Row(
                            children: [
                              _filterChip('ALL', 'All (${_exams.length})'),
                              const SizedBox(width: 8),
                              _filterChip('AVAILABLE', 'Available ($availableCount)'),
                              const SizedBox(width: 8),
                              _filterChip('COMPLETED', 'Completed ($completedCount)'),
                            ],
                          ),
                        ),
                        const SizedBox(height: 14),
                      ],
                      if (visibleExams.isEmpty)
                        Container(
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
                                  color: const Color(0xFFEFEAFE),
                                  borderRadius: BorderRadius.circular(16),
                                ),
                                child: const Icon(Icons.assignment_turned_in_rounded, size: 32, color: Color(0xFF5B3DF5)),
                              ),
                              const SizedBox(height: 12),
                              Text('No Online Exams Found', style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A))),
                              const SizedBox(height: 4),
                              Text(
                                widget.isStaff
                                    ? 'Create and publish competitive exams from the Admin web portal to monitor them here.'
                                    : 'Published CBT online tests assigned to your class will appear here automatically.',
                                textAlign: TextAlign.center,
                                style: GoogleFonts.inter(fontSize: 12, color: const Color(0xFF64748B)),
                              ),
                            ],
                          ),
                        )
                      else
                        ...visibleExams.map((raw) {
                          final exam = Map<String, dynamic>.from(raw as Map);
                          return widget.isStaff
                              ? _buildStaffExamCard(exam)
                              : _buildStudentExamCard(exam);
                        }),
                    ],
                  ),
                ),
    );
  }

  Widget _miniStat(String label, String val, Color bg, Color fg) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 11, horizontal: 10),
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

  Widget _filterChip(String key, String label) {
    final active = _filter == key;
    return ChoiceChip(
      label: Text(
        label,
        style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w800, color: active ? Colors.white : const Color(0xFF334155)),
      ),
      selected: active,
      selectedColor: const Color(0xFF5B3DF5),
      backgroundColor: Colors.white,
      onSelected: (_) => setState(() => _filter = key),
    );
  }

  Widget _buildStudentExamCard(Map<String, dynamic> exam) {
    final examId = exam['id'].toString();
    final sub = exam['submission'] as Map<String, dynamic>?;
    final hasSubmitted = sub != null;
    final isResumable = exam['hasActiveSession'] == true && !hasSubmitted;
    final canRetake = exam['allowRetake'] != false;
    final win = _getScheduleWindow(exam);
    final blocked = !isResumable && (win['status'] == 'UPCOMING' || win['status'] == 'ENDED');
    final subjectName = (exam['subject'] is Map ? exam['subject']['name'] : null)?.toString() ?? 'Online CBT';
    final qCount = exam['questionsCount'] ?? (exam['_count']?['questions']) ?? (exam['questions'] is List ? (exam['questions'] as List).length : 0);
    final neg = num.tryParse('${exam['negativeMarks'] ?? 0}') ?? 0;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: const [BoxShadow(color: Color(0x080F172A), blurRadius: 8, offset: Offset(0, 2))],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: const Color(0xFFEFEAFE),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(subjectName, style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w900, color: const Color(0xFF5B3DF5))),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: hasSubmitted
                      ? const Color(0xFFEAFAEE)
                      : isResumable
                          ? const Color(0xFFFFF4E5)
                          : win['status'] == 'UPCOMING'
                              ? const Color(0xFFFFF4E5)
                              : win['status'] == 'ENDED'
                                  ? const Color(0xFFF1F5F9)
                                  : const Color(0xFFEAF3FF),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  hasSubmitted
                      ? 'Scored: ${sub['marksObtained'] ?? 0}/${exam['totalMarks'] ?? 100}'
                      : isResumable
                          ? 'In Progress (Resume)'
                          : win['label']!,
                  style: GoogleFonts.inter(
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    color: hasSubmitted
                        ? const Color(0xFF16A34A)
                        : isResumable || win['status'] == 'UPCOMING'
                            ? const Color(0xFFD97706)
                            : win['status'] == 'ENDED'
                                ? const Color(0xFF64748B)
                                : const Color(0xFF2563EB),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            (exam['title'] ?? 'Online Exam').toString(),
            style: GoogleFonts.outfit(fontSize: 17, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
          ),
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 12),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: [
                _metricCol('Qs', '$qCount'),
                _metricCol('Time', '${exam['duration'] ?? 60}m'),
                _metricCol('Marks', '${exam['totalMarks'] ?? 100}'),
                _metricCol('Neg', neg > 0 ? '-$neg' : '0'),
              ],
            ),
          ),
          const SizedBox(height: 12),
          if (hasSubmitted)
            Row(
              children: [
                if (exam['showResultImmediately'] != false)
                  Expanded(
                    flex: 2,
                    child: ElevatedButton.icon(
                      onPressed: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) => CompetitiveExamResultScreen(
                              examId: examId,
                              submissionId: sub['id']?.toString(),
                            ),
                          ),
                        ).then((_) => _fetchExams());
                      },
                      icon: const Icon(Icons.analytics_rounded, size: 16),
                      label: const Text('Scorecard'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF5B3DF5),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                    ),
                  ),
                const SizedBox(width: 8),
                OutlinedButton(
                  onPressed: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => CompetitiveExamLeaderboardScreen(
                          examId: examId,
                          examTitle: exam['title']?.toString(),
                        ),
                      ),
                    );
                  },
                  style: OutlinedButton.styleFrom(
                    foregroundColor: const Color(0xFFD97706),
                    side: const BorderSide(color: Color(0xFFFDE2BA)),
                    backgroundColor: const Color(0xFFFFF4E5),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: const Text('Ranks'),
                ),
                if (canRetake && !blocked) ...[
                  const SizedBox(width: 8),
                  OutlinedButton(
                    onPressed: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (_) => CompetitiveCbtExamScreen(examId: examId),
                        ),
                      ).then((_) => _fetchExams());
                    },
                    style: OutlinedButton.styleFrom(
                      foregroundColor: const Color(0xFF2563EB),
                      side: const BorderSide(color: Color(0xFFD4E6FF)),
                      backgroundColor: const Color(0xFFEAF3FF),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    child: const Text('Retake'),
                  ),
                ],
              ],
            )
          else if (blocked)
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: null,
                style: ElevatedButton.styleFrom(
                  disabledBackgroundColor: const Color(0xFFF1F5F9),
                  disabledForegroundColor: const Color(0xFF64748B),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                child: Text(win['status'] == 'UPCOMING' ? 'Scheduled: ${win['label']}' : 'Submission Window Closed'),
              ),
            )
          else
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => CompetitiveCbtExamScreen(examId: examId),
                    ),
                  ).then((_) => _fetchExams());
                },
                icon: const Icon(Icons.play_arrow_rounded, size: 19),
                label: Text(isResumable ? 'Resume Active CBT Exam' : 'Start CBT Online Exam'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF5B3DF5),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  textStyle: GoogleFonts.outfit(fontWeight: FontWeight.w900, fontSize: 13),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildStaffExamCard(Map<String, dynamic> exam) {
    final examId = exam['id'].toString();
    final title = (exam['title'] ?? 'Online Exam').toString();
    final clsName = (exam['class'] is Map ? exam['class']['name'] : null)?.toString() ?? 'All Classes';
    final qCount = exam['_count']?['questions'] ?? (exam['questions'] is List ? (exam['questions'] as List).length : 0);
    final subCount = exam['_count']?['submissions'] ?? (exam['submissions'] is List ? (exam['submissions'] as List).length : 0);
    final win = _getScheduleWindow(exam);

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: const Color(0xFFEFEAFE),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(clsName, style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w900, color: const Color(0xFF5B3DF5))),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  color: exam['isPublished'] != false ? const Color(0xFFEAFAEE) : const Color(0xFFFFF4E5),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  '${exam['isPublished'] != false ? 'Published' : 'Draft'} • ${win['label']}',
                  style: GoogleFonts.inter(
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    color: exam['isPublished'] != false ? const Color(0xFF16A34A) : const Color(0xFFD97706),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(title, style: GoogleFonts.outfit(fontSize: 17, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A))),
          const SizedBox(height: 6),
          Text(
            '$qCount Questions • $subCount Submissions • ${exam['duration'] ?? 60} mins • ${exam['totalMarks'] ?? 100} marks',
            style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w600, color: const Color(0xFF64748B)),
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: _staffActionButton(
                  label: 'Live Monitor',
                  icon: Icons.visibility_rounded,
                  bgColor: const Color(0xFFE11D48),
                  fgColor: Colors.white,
                  borderColor: const Color(0xFFE11D48),
                  onTap: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => CompetitiveLiveMonitorScreen(examId: examId, examTitle: title),
                      ),
                    );
                  },
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _staffActionButton(
                  label: 'Ranks',
                  icon: Icons.emoji_events_rounded,
                  bgColor: const Color(0xFFFFF4E5),
                  fgColor: const Color(0xFFD97706),
                  borderColor: const Color(0xFFFDE2BA),
                  onTap: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => CompetitiveExamLeaderboardScreen(examId: examId, examTitle: title),
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: _staffActionButton(
                  label: 'Item Analysis',
                  icon: Icons.bar_chart_rounded,
                  bgColor: const Color(0xFFEAF3FF),
                  fgColor: const Color(0xFF2563EB),
                  borderColor: const Color(0xFFD4E6FF),
                  onTap: () => _openItemAnalysisSheet(examId, title),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _staffActionButton(
                  label: 'Preview Exam',
                  icon: Icons.play_circle_fill_rounded,
                  bgColor: const Color(0xFFF5F3FF),
                  fgColor: const Color(0xFF5B3DF5),
                  borderColor: const Color(0xFFDDD4FE),
                  onTap: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => CompetitiveCbtExamScreen(examId: examId, isStaffPreview: true),
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _staffActionButton({
    required String label,
    required IconData icon,
    required Color bgColor,
    required Color fgColor,
    required Color borderColor,
    required VoidCallback onTap,
  }) {
    return Material(
      color: bgColor,
      borderRadius: BorderRadius.circular(12),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 11),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: borderColor),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 16, color: fgColor),
              const SizedBox(width: 6),
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.inter(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: fgColor,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _metricCol(String label, String val) {
    return Column(
      children: [
        Text(label, style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w700, color: const Color(0xFF94A3B8))),
        const SizedBox(height: 2),
        Text(val, style: GoogleFonts.outfit(fontSize: 13, fontWeight: FontWeight.w900, color: const Color(0xFF0F172A))),
      ],
    );
  }
}
