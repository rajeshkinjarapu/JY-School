import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_service.dart';
import '../widgets/app_drawer.dart';
import 'competitive_exams_list_screen.dart';

class TeacherQuizHubScreen extends StatefulWidget {
  const TeacherQuizHubScreen({super.key});

  @override
  State<TeacherQuizHubScreen> createState() => _TeacherQuizHubScreenState();
}

class _TeacherQuizHubScreenState extends State<TeacherQuizHubScreen> {
  bool _isLoading = true;
  List<dynamic> _exams = [];

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() => _isLoading = true);
    final examsRes = await ApiService.getAdminCompetitiveExams();
    if (!mounted) return;

    List<dynamic> examList = [];
    if (examsRes['success'] == true) {
      final raw = examsRes['data'];
      if (raw is List) {
        examList = raw;
      } else if (raw is Map && raw['exams'] is List) {
        examList = raw['exams'];
      }
    }

    setState(() {
      _exams = examList;
      _isLoading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FE),
      drawer: const AppDrawer(currentRoute: 'quiz'),
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        elevation: 0,
        iconTheme: const IconThemeData(color: Color(0xFF1E293B)),
        title: Text(
          'Online Exams & Quizzes',
          style: GoogleFonts.outfit(
            color: const Color(0xFF0F172A),
            fontSize: 18,
            fontWeight: FontWeight.w800,
          ),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded, color: Color(0xFF4F46E5)),
            onPressed: _loadData,
          ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(height: 1, color: const Color(0xFFE2E8F0)),
        ),
      ),
      body: RefreshIndicator(
        onRefresh: _loadData,
        color: const Color(0xFF4F46E5),
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: EdgeInsets.fromLTRB(16, 16, 16, 20 + MediaQuery.of(context).padding.bottom),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Online Exam / Quiz Section
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Online Exams & Quizzes',
                    style: GoogleFonts.outfit(
                      color: const Color(0xFF0F172A),
                      fontSize: 16,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  TextButton(
                    onPressed: () => Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const CompetitiveExamsListScreen(isStaff: true)),
                    ),
                    child: Text(
                      'Open Console →',
                      style: GoogleFonts.poppins(
                        color: const Color(0xFF4F46E5),
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),

              if (_isLoading)
                const Center(
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: CircularProgressIndicator(color: Color(0xFF4F46E5)),
                  ),
                )
              else if (_exams.isEmpty)
                Container(
                  padding: const EdgeInsets.all(24),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Column(
                    children: [
                      const Icon(Icons.quiz_outlined, size: 42, color: Color(0xFFCBD5E1)),
                      const SizedBox(height: 8),
                      Text(
                        'No online quizzes scheduled yet.',
                        style: GoogleFonts.poppins(color: const Color(0xFF64748B), fontSize: 13),
                      ),
                    ],
                  ),
                )
              else
                ..._exams.take(8).map((exam) {
                  final title = (exam['title'] ?? 'Online Quiz').toString();
                  final rawSubj = exam['subject'];
                  final subject = (rawSubj is Map
                          ? (rawSubj['name'] ?? 'General')
                          : (rawSubj ?? exam['examType'] ?? 'General'))
                      .toString();
                  final duration = (exam['durationMinutes'] ?? exam['duration'] ?? 60).toString();
                  final qCount = (exam['_count']?['questions'] ?? exam['totalQuestions'] ?? '-').toString();
                  final status = (exam['status'] ?? 'DRAFT').toString();

                  return GestureDetector(
                    onTap: () => Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const CompetitiveExamsListScreen(isStaff: true)),
                    ),
                    child: Container(
                      margin: const EdgeInsets.only(bottom: 10),
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Row(
                        children: [
                          Container(
                            width: 44,
                            height: 44,
                            decoration: BoxDecoration(
                              color: const Color(0xFFECFDF5),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: const Icon(Icons.quiz_rounded, color: Color(0xFF059669), size: 22),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  title,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: GoogleFonts.outfit(
                                    color: const Color(0xFF0F172A),
                                    fontSize: 14.5,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                Text(
                                  '$subject • $qCount Questions • $duration mins',
                                  style: GoogleFonts.poppins(
                                    color: const Color(0xFF64748B),
                                    fontSize: 11,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: status == 'PUBLISHED' || status == 'LIVE'
                                  ? const Color(0xFFDCFCE7)
                                  : const Color(0xFFF1F5F9),
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Text(
                              status,
                              style: GoogleFonts.poppins(
                                color: status == 'PUBLISHED' || status == 'LIVE'
                                    ? const Color(0xFF15803D)
                                    : const Color(0xFF475569),
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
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
