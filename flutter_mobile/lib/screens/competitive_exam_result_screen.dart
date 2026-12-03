import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_service.dart';
import '../widgets/exam_math_text.dart';
import 'competitive_exam_leaderboard_screen.dart';
import 'competitive_cbt_exam_screen.dart';

class CompetitiveExamResultScreen extends StatefulWidget {
  final String examId;
  final String? submissionId;
  final bool isStaff;

  const CompetitiveExamResultScreen({
    super.key,
    required this.examId,
    this.submissionId,
    this.isStaff = false,
  });

  @override
  State<CompetitiveExamResultScreen> createState() =>
      _CompetitiveExamResultScreenState();
}

class _CompetitiveExamResultScreenState
    extends State<CompetitiveExamResultScreen> {
  bool _isLoading = true;
  String? _error;
  Map<String, dynamic>? _result;

  @override
  void initState() {
    super.initState();
    _fetchResult();
  }

  Future<void> _fetchResult() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    final res = await ApiService.getCompetitiveExamResult(
      widget.examId,
      submissionId: widget.submissionId,
    );
    if (!mounted) return;
    if (res['success'] == true && res['data'] is Map) {
      setState(() {
        _result = Map<String, dynamic>.from(res['data'] as Map);
        _isLoading = false;
      });
    } else {
      setState(() {
        _error = res['message']?.toString() ?? 'Unable to load exam result';
        _isLoading = false;
      });
    }
  }

  String _formatDuration(dynamic secsRaw) {
    final s = (secsRaw is num) ? secsRaw.toInt() : int.tryParse('$secsRaw') ?? 0;
    final mins = s ~/ 60;
    final rem = s % 60;
    return '${mins}m ${rem}s';
  }

  @override
  Widget build(BuildContext context) {
    final exam = (_result?['exam'] as Map<String, dynamic>?) ?? {};
    final examTitle = (exam['title'] ?? 'Exam Scorecard').toString();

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
              'Official CBT Scorecard',
              style: GoogleFonts.outfit(
                fontSize: 17,
                fontWeight: FontWeight.w800,
                color: Colors.white,
              ),
            ),
            Text(
              examTitle,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.inter(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: Colors.white.withOpacity(0.85),
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: _fetchResult,
            icon: const Icon(Icons.refresh_rounded),
            tooltip: 'Refresh',
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: Color(0xFF5B3DF5)))
          : _error != null
              ? _buildErrorCard()
              : _result?['resultPending'] == true
                  ? _buildResultPendingCard(exam)
                  : _buildScorecardContent(exam),
      bottomNavigationBar: (!_isLoading && _error == null && _result != null)
          ? SafeArea(
              bottom: true,
              child: Container(
                padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
                decoration: const BoxDecoration(
                  color: Colors.white,
                  border: Border(top: BorderSide(color: Color(0xFFE2E8F0))),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () {
                          Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => CompetitiveExamLeaderboardScreen(
                                examId: widget.examId,
                                examTitle: examTitle,
                              ),
                            ),
                          );
                        },
                        icon: const Icon(Icons.emoji_events_rounded, size: 17),
                        label: const Text('Ranks'),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: const Color(0xFFD97706),
                          side: const BorderSide(color: Color(0xFFFDE2BA)),
                          backgroundColor: const Color(0xFFFFF4E5),
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                          textStyle: GoogleFonts.outfit(fontWeight: FontWeight.w800, fontSize: 13),
                        ),
                      ),
                    ),
                    if (!widget.isStaff && exam['allowRetake'] != false) ...[
                      const SizedBox(width: 10),
                      Expanded(
                        flex: 2,
                        child: ElevatedButton.icon(
                          onPressed: () {
                            Navigator.pushReplacement(
                              context,
                              MaterialPageRoute(
                                builder: (_) => CompetitiveCbtExamScreen(examId: widget.examId),
                              ),
                            );
                          },
                          icon: const Icon(Icons.play_arrow_rounded, size: 19),
                          label: const Text('Retake Test'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF5B3DF5),
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                            textStyle: GoogleFonts.outfit(fontWeight: FontWeight.w800, fontSize: 13),
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            )
          : null,
    );
  }

  Widget _buildErrorCard() {
    return Center(
      child: Container(
        margin: const EdgeInsets.all(24),
        padding: const EdgeInsets.all(24),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(22),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.assignment_late_rounded, size: 42, color: Color(0xFFD97706)),
            const SizedBox(height: 12),
            Text(
              _error ?? 'Result unavailable',
              textAlign: TextAlign.center,
              style: GoogleFonts.inter(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: const Color(0xFF334155),
              ),
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: _fetchResult,
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF5B3DF5),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              child: const Text('Retry'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildResultPendingCard(Map<String, dynamic> exam) {
    return Center(
      child: Container(
        margin: const EdgeInsets.all(24),
        padding: const EdgeInsets.all(28),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(24),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFFFFF4E5),
                borderRadius: BorderRadius.circular(20),
              ),
              child: const Icon(Icons.hourglass_top_rounded, size: 38, color: Color(0xFFD97706)),
            ),
            const SizedBox(height: 16),
            Text(
              'Exam Submitted Successfully!',
              textAlign: TextAlign.center,
              style: GoogleFonts.outfit(
                fontSize: 19,
                fontWeight: FontWeight.w900,
                color: const Color(0xFF0F172A),
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'Detailed scorecard & official answer key for ${exam['title'] ?? 'this test'} will be published by the school administrator soon.',
              textAlign: TextAlign.center,
              style: GoogleFonts.inter(
                fontSize: 13,
                height: 1.5,
                color: const Color(0xFF64748B),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildScorecardContent(Map<String, dynamic> exam) {
    final List<dynamic> responses = (_result?['responses'] as List<dynamic>?) ?? [];
    final bool answerKeyHidden = _result?['answerKeyHidden'] == true;
    final topperComp = _result?['topperComparison'] as Map<String, dynamic>?;
    final List<dynamic> subjectBreakdown = (_result?['subjectBreakdown'] as List<dynamic>?) ?? [];

    final totalQuestions = (exam['questions'] is List && (exam['questions'] as List).isNotEmpty)
        ? (exam['questions'] as List).length
        : responses.length;
    final correctCount = responses.where((r) => r['isCorrect'] == true).length;
    final partialCount = responses.where((r) => r['isCorrect'] != true && r['isPartial'] == true).length;
    final incorrectCount = responses.where((r) {
      final sel = (r['selectedOption'] ?? '').toString().trim();
      return r['isCorrect'] != true && r['isPartial'] != true && sel.isNotEmpty;
    }).length;
    final attempted = correctCount + partialCount + incorrectCount;
    final unattempted = (totalQuestions - attempted).clamp(0, totalQuestions);
    final accuracy = attempted > 0
        ? (((correctCount + partialCount * 0.5) / attempted) * 100).round()
        : 0;
    final totalMarks = exam['totalMarks'] ?? 100;
    final marksObtained = _result?['marksObtained'] ?? 0;

    return RefreshIndicator(
      onRefresh: _fetchResult,
      color: const Color(0xFF5B3DF5),
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
        children: [
          // Top Score Hero Card
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF5B3DF5), Color(0xFF7B3DF5)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(22),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF5B3DF5).withOpacity(0.22),
                  blurRadius: 16,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'TOTAL SCORE OBTAINED',
                      style: GoogleFonts.inter(
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.9,
                        color: Colors.white.withOpacity(0.85),
                      ),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.baseline,
                      textBaseline: TextBaseline.alphabetic,
                      children: [
                        Text(
                          '$marksObtained',
                          style: GoogleFonts.outfit(
                            fontSize: 34,
                            fontWeight: FontWeight.w900,
                            color: Colors.white,
                          ),
                        ),
                        const SizedBox(width: 6),
                        Text(
                          '/ $totalMarks',
                          style: GoogleFonts.outfit(
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                            color: Colors.white.withOpacity(0.85),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Time Spent: ${_formatDuration(_result?['totalTimeTaken'])}',
                      style: GoogleFonts.inter(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: Colors.white.withOpacity(0.9),
                      ),
                    ),
                  ],
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.18),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Column(
                    children: [
                      Text(
                        '$accuracy%',
                        style: GoogleFonts.outfit(
                          fontSize: 22,
                          fontWeight: FontWeight.w900,
                          color: Colors.white,
                        ),
                      ),
                      Text(
                        'Accuracy',
                        style: GoogleFonts.inter(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          color: Colors.white.withOpacity(0.9),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 14),

          // 4 Pastel KPI Tiles
          GridView.count(
            crossAxisCount: 4,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            crossAxisSpacing: 8,
            mainAxisSpacing: 8,
            childAspectRatio: 1.05,
            children: [
              _kpiBox('Correct', '$correctCount', const Color(0xFFEAFAEE), const Color(0xFF16A34A)),
              _kpiBox('Wrong', '$incorrectCount', const Color(0xFFFEECEF), const Color(0xFFE11D48)),
              _kpiBox('Skipped', '$unattempted', const Color(0xFFF1F5F9), const Color(0xFF475569)),
              _kpiBox(
                partialCount > 0 ? 'Partial' : 'Qs',
                partialCount > 0 ? '$partialCount' : '$totalQuestions',
                const Color(0xFFFFF4E5),
                const Color(0xFFD97706),
              ),
            ],
          ),

          // Topper & Cohort Benchmark Card
          if (topperComp != null) ...[
            const SizedBox(height: 16),
            _buildTopperBenchmarkCard(topperComp, totalMarks),
          ],

          // Subject Breakdown
          if (subjectBreakdown.isNotEmpty) ...[
            const SizedBox(height: 16),
            _buildSubjectBreakdownCard(subjectBreakdown),
          ],

          // Detailed Question Analysis
          const SizedBox(height: 18),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'QUESTION ANALYSIS (${responses.length})',
                style: GoogleFonts.inter(
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 0.8,
                  color: const Color(0xFF64748B),
                ),
              ),
              if (answerKeyHidden)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFF4E5),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: const Color(0xFFFDE2BA)),
                  ),
                  child: Text(
                    'Answer Key Hidden',
                    style: GoogleFonts.inter(
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFFD97706),
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 10),

          ...List.generate(responses.length, (idx) {
            final r = responses[idx] as Map<String, dynamic>;
            final q = (r['question'] as Map<String, dynamic>?) ?? {};
            final bool isCorrect = r['isCorrect'] == true;
            final bool isPartial = r['isPartial'] == true;
            final String chosen = (r['selectedOption'] ?? '').toString().trim();
            final bool notAttempted = chosen.isEmpty;
            final num awarded = r['marksAwarded'] is num
                ? r['marksAwarded'] as num
                : (isCorrect ? (q['marks'] ?? 4) : 0);

            Color cardBg = Colors.white;
            Color cardBorder = const Color(0xFFE2E8F0);
            Color pillBg = const Color(0xFFF1F5F9);
            Color pillFg = const Color(0xFF475569);
            String pillLabel = 'Skipped (0)';

            if (isCorrect) {
              cardBg = const Color(0xFFF2FCF5);
              cardBorder = const Color(0xFF86EFAC);
              pillBg = const Color(0xFFDCFCE7);
              pillFg = const Color(0xFF15803D);
              pillLabel = 'Correct (+$awarded)';
            } else if (isPartial) {
              cardBg = const Color(0xFFFFFBEB);
              cardBorder = const Color(0xFFFCD34D);
              pillBg = const Color(0xFFFEF3C7);
              pillFg = const Color(0xFFB45309);
              pillLabel = 'Partial (+$awarded)';
            } else if (!notAttempted) {
              cardBg = const Color(0xFFFFF5F7);
              cardBorder = const Color(0xFFFDA4AF);
              pillBg = const Color(0xFFFFE4E6);
              pillFg = const Color(0xFFBE123C);
              pillLabel = 'Incorrect ($awarded)';
            }

            return Container(
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: cardBg,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: cardBorder),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                            decoration: BoxDecoration(
                              color: const Color(0xFF5B3DF5),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              'Q${idx + 1}',
                              style: GoogleFonts.outfit(
                                fontSize: 11,
                                fontWeight: FontWeight.w900,
                                color: Colors.white,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            _formatDuration(r['timeTakenSeconds']),
                            style: GoogleFonts.inter(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: const Color(0xFF64748B),
                            ),
                          ),
                        ],
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                        decoration: BoxDecoration(
                          color: pillBg,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Text(
                          pillLabel,
                          style: GoogleFonts.inter(
                            fontSize: 10,
                            fontWeight: FontWeight.w800,
                            color: pillFg,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  ExamMathText(
                    text: (q['questionText'] ?? 'Question unavailable').toString(),
                    style: GoogleFonts.inter(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: const Color(0xFF0F172A),
                      height: 1.45,
                    ),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: const Color(0xFFE2E8F0)),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'YOUR ANSWER',
                                style: GoogleFonts.inter(
                                  fontSize: 9,
                                  fontWeight: FontWeight.w800,
                                  color: const Color(0xFF94A3B8),
                                ),
                              ),
                              const SizedBox(height: 3),
                              ExamMathText(
                                text: notAttempted ? '— Not Attempted —' : chosen,
                                style: GoogleFonts.inter(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w800,
                                  color: isCorrect
                                      ? const Color(0xFF15803D)
                                      : notAttempted
                                          ? const Color(0xFF64748B)
                                          : const Color(0xFFBE123C),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: const Color(0xFFCBEFD6)),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'CORRECT KEY',
                                style: GoogleFonts.inter(
                                  fontSize: 9,
                                  fontWeight: FontWeight.w800,
                                  color: const Color(0xFF16A34A),
                                ),
                              ),
                              const SizedBox(height: 3),
                              ExamMathText(
                                text: answerKeyHidden
                                    ? 'Hidden'
                                    : (q['correctAnswer'] ?? 'A').toString(),
                                style: GoogleFonts.inter(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w800,
                                  color: answerKeyHidden
                                      ? const Color(0xFF94A3B8)
                                      : const Color(0xFF15803D),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (!answerKeyHidden && (q['explanation'] ?? '').toString().trim().isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: const Color(0xFFEAF3FF),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: const Color(0xFFD4E6FF)),
                      ),
                      child: ExamMathText(
                        text: 'Solution: ${q['explanation']}',
                        style: GoogleFonts.inter(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: const Color(0xFF1E3A8A),
                        ),
                      ),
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

  Widget _kpiBox(String label, String value, Color bg, Color fg) {
    return Container(
      padding: const EdgeInsets.all(8),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: fg.withOpacity(0.2)),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(
            value,
            style: GoogleFonts.outfit(
              fontSize: 18,
              fontWeight: FontWeight.w900,
              color: const Color(0xFF0F172A),
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: GoogleFonts.inter(
              fontSize: 10,
              fontWeight: FontWeight.w800,
              color: fg,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTopperBenchmarkCard(Map<String, dynamic> comp, dynamic totalMarks) {
    final maxScale = [
      (totalMarks is num ? totalMarks.toDouble() : double.tryParse('$totalMarks') ?? 100.0),
      (comp['topperScore'] is num ? (comp['topperScore'] as num).toDouble() : 1.0),
      1.0,
    ].reduce((a, b) => a > b ? a : b);

    Widget barRow(String label, num val, Color barColor) {
      final frac = (val.toDouble() / maxScale).clamp(0.0, 1.0);
      return Padding(
        padding: const EdgeInsets.only(bottom: 10),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(label, style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w700, color: const Color(0xFF475569))),
                Text('$val / $totalMarks', style: GoogleFonts.outfit(fontSize: 12, fontWeight: FontWeight.w900, color: barColor)),
              ],
            ),
            const SizedBox(height: 5),
            ClipRRect(
              borderRadius: BorderRadius.circular(6),
              child: LinearProgressIndicator(
                value: frac,
                minHeight: 7,
                backgroundColor: const Color(0xFFF1F5F9),
                valueColor: AlwaysStoppedAnimation<Color>(barColor),
              ),
            ),
          ],
        ),
      );
    }

    return Container(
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
              Text(
                'Rank & Topper Benchmark',
                style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: const Color(0xFFEFEAFE),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  'Rank #${comp['rank'] ?? '-'} (${comp['percentile'] ?? 0}%ile)',
                  style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w800, color: const Color(0xFF5B3DF5)),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          barRow('Your Score', (comp['studentScore'] as num?) ?? 0, const Color(0xFF5B3DF5)),
          barRow('Class Average', (comp['averageScore'] as num?) ?? 0, const Color(0xFF0284C7)),
          barRow('Topper Score', (comp['topperScore'] as num?) ?? 0, const Color(0xFF16A34A)),
          const Divider(height: 16, color: Color(0xFFE2E8F0)),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Your Speed: ${_formatDuration(comp['studentTime'])}', style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w700, color: const Color(0xFF334155))),
              Text('Topper Speed: ${_formatDuration(comp['topperTime'])}', style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w800, color: const Color(0xFF16A34A))),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildSubjectBreakdownCard(List<dynamic> sections) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Subject & Section Breakdown',
            style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
          ),
          const SizedBox(height: 12),
          ...sections.map((s) {
            final sec = s as Map<String, dynamic>;
            final acc = (sec['accuracyPct'] as num?)?.toInt() ?? 0;
            return Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          (sec['subject'] ?? 'General').toString(),
                          style: GoogleFonts.outfit(fontSize: 13, fontWeight: FontWeight.w800, color: const Color(0xFF0F172A)),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          'C: ${sec['correct']} • W: ${sec['incorrect']} • Skip: ${sec['unattempted']} • ${_formatDuration(sec['timeSpentSeconds'])}',
                          style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: const Color(0xFF64748B)),
                        ),
                      ],
                    ),
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        '${sec['marksEarned'] ?? 0} pts',
                        style: GoogleFonts.outfit(fontSize: 13, fontWeight: FontWeight.w900, color: const Color(0xFF5B3DF5)),
                      ),
                      Text(
                        '$acc% acc',
                        style: GoogleFonts.inter(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: acc >= 70 ? const Color(0xFF16A34A) : acc >= 40 ? const Color(0xFFD97706) : const Color(0xFFE11D48),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            );
          }),
        ],
      ),
    );
  }
}
