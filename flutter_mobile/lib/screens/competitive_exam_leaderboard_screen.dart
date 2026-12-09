import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_service.dart';

class CompetitiveExamLeaderboardScreen extends StatefulWidget {
  final String examId;
  final String? examTitle;

  const CompetitiveExamLeaderboardScreen({
    super.key,
    required this.examId,
    this.examTitle,
  });

  @override
  State<CompetitiveExamLeaderboardScreen> createState() =>
      _CompetitiveExamLeaderboardScreenState();
}

class _CompetitiveExamLeaderboardScreenState
    extends State<CompetitiveExamLeaderboardScreen> {
  bool _isLoading = true;
  String? _error;
  Map<String, dynamic>? _exam;
  List<dynamic> _entries = [];

  @override
  void initState() {
    super.initState();
    _fetchLeaderboard();
  }

  Future<void> _fetchLeaderboard() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    final res = await ApiService.getCompetitiveExamLeaderboard(widget.examId);
    if (!mounted) return;
    if (res['success'] == true) {
      final raw = res['data'];
      Map<String, dynamic>? examMap = res['exam'] is Map
          ? Map<String, dynamic>.from(res['exam'] as Map)
          : null;
      List<dynamic> list = [];

      if (raw is Map<String, dynamic>) {
        examMap ??= raw['exam'] is Map
            ? Map<String, dynamic>.from(raw['exam'] as Map)
            : null;
        list = raw['leaderboard'] is List
            ? List<dynamic>.from(raw['leaderboard'])
            : (raw['data'] is List ? List<dynamic>.from(raw['data']) : []);
      } else if (raw is List) {
        list = List<dynamic>.from(raw);
      }

      if (examMap == null && list.isNotEmpty && list.first is Map && (list.first as Map)['competitiveExam'] is Map) {
        examMap = Map<String, dynamic>.from((list.first as Map)['competitiveExam'] as Map);
      }

      setState(() {
        _exam = examMap;
        _entries = list;
        _isLoading = false;
      });
    } else {
      setState(() {
        _error = res['message']?.toString() ?? 'Failed to load leaderboard';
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
    final title = _exam?['title']?.toString() ?? widget.examTitle ?? 'Merit Leaderboard';
    final totalMarks = _exam?['totalMarks'] ?? 100;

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
              'Merit Leaderboard',
              style: GoogleFonts.outfit(
                fontSize: 18,
                fontWeight: FontWeight.w800,
                color: Colors.white,
              ),
            ),
            Text(
              title,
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
            onPressed: _fetchLeaderboard,
            icon: const Icon(Icons.refresh_rounded),
            tooltip: 'Refresh',
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: Color(0xFF5B3DF5)))
          : _error != null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Container(
                      padding: const EdgeInsets.all(20),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.error_outline_rounded, size: 42, color: Color(0xFFE11D48)),
                          const SizedBox(height: 12),
                          Text(
                            _error!,
                            textAlign: TextAlign.center,
                            style: GoogleFonts.inter(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              color: const Color(0xFF334155),
                            ),
                          ),
                          const SizedBox(height: 14),
                          ElevatedButton(
                            onPressed: _fetchLeaderboard,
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
                  ),
                )
              : _entries.isEmpty
                  ? Center(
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
                                borderRadius: BorderRadius.circular(18),
                              ),
                              child: const Icon(Icons.emoji_events_rounded, size: 36, color: Color(0xFFD97706)),
                            ),
                            const SizedBox(height: 14),
                            Text(
                              'No Submissions Yet',
                              style: GoogleFonts.outfit(
                                fontSize: 18,
                                fontWeight: FontWeight.w800,
                                color: const Color(0xFF0F172A),
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              'Rankings will appear automatically as soon as students submit this test.',
                              textAlign: TextAlign.center,
                              style: GoogleFonts.inter(
                                fontSize: 12,
                                color: const Color(0xFF64748B),
                              ),
                            ),
                          ],
                        ),
                      ),
                    )
                  : RefreshIndicator(
                      onRefresh: _fetchLeaderboard,
                      color: const Color(0xFF5B3DF5),
                      child: ListView(
                        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
                        children: [
                          if (_entries.isNotEmpty) ...[
                            _buildTopPerformersCard(_entries.take(3).toList(), totalMarks),
                            const SizedBox(height: 16),
                          ],
                          Text(
                            'ALL PARTICIPANTS (${_entries.length})',
                            style: GoogleFonts.inter(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.8,
                              color: const Color(0xFF64748B),
                            ),
                          ),
                          const SizedBox(height: 10),
                          ...List.generate(_entries.length, (i) {
                            final item = _entries[i] as Map<String, dynamic>;
                            final rank = item['rank'] ?? (i + 1);
                            final student = item['student'] as Map<String, dynamic>? ?? {};
                            final user = student['user'] as Map<String, dynamic>? ?? {};
                            final cls = student['class'] as Map<String, dynamic>? ?? {};
                            final name = (user['name'] ?? item['studentName'] ?? 'Student').toString();
                            final classLabel = cls['name'] != null
                                ? '${cls['name']}${cls['section'] != null ? ' (${cls['section']})' : ''}'
                                : '';
                            final marks = item['marksObtained'] ?? 0;
                            final timeTaken = item['totalTimeTaken'] ?? 0;
                            final isTopThree = rank is num && rank <= 3;

                            Color badgeBg = const Color(0xFFF1F5F9);
                            Color badgeFg = const Color(0xFF475569);
                            if (rank == 1) {
                              badgeBg = const Color(0xFFFEF3C7);
                              badgeFg = const Color(0xFFB45309);
                            } else if (rank == 2) {
                              badgeBg = const Color(0xFFE2E8F0);
                              badgeFg = const Color(0xFF334155);
                            } else if (rank == 3) {
                              badgeBg = const Color(0xFFFFEDD5);
                              badgeFg = const Color(0xFFC2410C);
                            }

                            return Container(
                              margin: const EdgeInsets.only(bottom: 10),
                              padding: const EdgeInsets.all(14),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(18),
                                border: Border.all(
                                  color: isTopThree ? const Color(0xFFDDD4FE) : const Color(0xFFE2E8F0),
                                ),
                                boxShadow: const [
                                  BoxShadow(
                                    color: Color(0x080F172A),
                                    blurRadius: 8,
                                    offset: Offset(0, 2),
                                  ),
                                ],
                              ),
                              child: Row(
                                children: [
                                  Container(
                                    width: 38,
                                    height: 38,
                                    alignment: Alignment.center,
                                    decoration: BoxDecoration(
                                      color: badgeBg,
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                    child: Text(
                                      '#$rank',
                                      style: GoogleFonts.outfit(
                                        fontWeight: FontWeight.w900,
                                        fontSize: 13,
                                        color: badgeFg,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          name,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: GoogleFonts.outfit(
                                            fontWeight: FontWeight.w800,
                                            fontSize: 14,
                                            color: const Color(0xFF0F172A),
                                          ),
                                        ),
                                        const SizedBox(height: 2),
                                        Row(
                                          children: [
                                            if (classLabel.isNotEmpty) ...[
                                              Text(
                                                classLabel,
                                                style: GoogleFonts.inter(
                                                  fontSize: 11,
                                                  fontWeight: FontWeight.w600,
                                                  color: const Color(0xFF64748B),
                                                ),
                                              ),
                                              const Text(' • ', style: TextStyle(color: Color(0xFF94A3B8), fontSize: 11)),
                                            ],
                                            Icon(Icons.timer_outlined, size: 12, color: Colors.grey[600]),
                                            const SizedBox(width: 3),
                                            Text(
                                              _formatDuration(timeTaken),
                                              style: GoogleFonts.inter(
                                                fontSize: 11,
                                                fontWeight: FontWeight.w600,
                                                color: const Color(0xFF64748B),
                                              ),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFFEFEAFE),
                                      borderRadius: BorderRadius.circular(12),
                                      border: Border.all(color: const Color(0xFFDDD4FE)),
                                    ),
                                    child: Text(
                                      '$marks / $totalMarks',
                                      style: GoogleFonts.outfit(
                                        fontWeight: FontWeight.w900,
                                        fontSize: 13,
                                        color: const Color(0xFF5B3DF5),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            );
                          }),
                        ],
                      ),
                    ),
    );
  }

  Widget _buildTopPerformersCard(List<dynamic> top3, dynamic totalMarks) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0A0F172A),
            blurRadius: 12,
            offset: Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFF4E5),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(Icons.workspace_premium_rounded, color: Color(0xFFD97706), size: 18),
              ),
              const SizedBox(width: 10),
              Text(
                'Top Rank Holders',
                style: GoogleFonts.outfit(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Row(
            children: List.generate(top3.length, (i) {
              final item = top3[i] as Map<String, dynamic>;
              final rank = item['rank'] ?? (i + 1);
              final student = item['student'] as Map<String, dynamic>? ?? {};
              final user = student['user'] as Map<String, dynamic>? ?? {};
              final name = (user['name'] ?? item['studentName'] ?? 'Topper').toString();
              final marks = item['marksObtained'] ?? 0;

              final Color bgColor = rank == 1
                  ? const Color(0xFFFFFBEB)
                  : rank == 2
                      ? const Color(0xFFF8FAFC)
                      : const Color(0xFFFFF7ED);
              final Color borderColor = rank == 1
                  ? const Color(0xFFFCD34D)
                  : rank == 2
                      ? const Color(0xFFCBD5E1)
                      : const Color(0xFFFDBA74);
              final Color accentColor = rank == 1
                  ? const Color(0xFFB45309)
                  : rank == 2
                      ? const Color(0xFF475569)
                      : const Color(0xFFC2410C);

              return Expanded(
                child: Container(
                  margin: EdgeInsets.only(right: i < top3.length - 1 ? 8 : 0),
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: bgColor,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: borderColor),
                  ),
                  child: Column(
                    children: [
                      Text(
                        'RANK #$rank',
                        style: GoogleFonts.inter(
                          fontSize: 10,
                          fontWeight: FontWeight.w900,
                          color: accentColor,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        textAlign: TextAlign.center,
                        style: GoogleFonts.outfit(
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '$marks/$totalMarks',
                        style: GoogleFonts.outfit(
                          fontSize: 13,
                          fontWeight: FontWeight.w900,
                          color: const Color(0xFF5B3DF5),
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }),
          ),
        ],
      ),
    );
  }
}
