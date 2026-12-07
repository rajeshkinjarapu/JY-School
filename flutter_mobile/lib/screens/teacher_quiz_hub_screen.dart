import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_service.dart';
import '../widgets/app_drawer.dart';
import 'competitive_exams_list_screen.dart';
import 'teacher_talent_test_screen.dart';

class TeacherQuizHubScreen extends StatefulWidget {
  const TeacherQuizHubScreen({super.key});

  @override
  State<TeacherQuizHubScreen> createState() => _TeacherQuizHubScreenState();
}

class _TeacherQuizHubScreenState extends State<TeacherQuizHubScreen> {
  bool _isLoading = true;
  List<dynamic> _exams = [];
  Map<String, dynamic> _primaryEvent = {};

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() => _isLoading = true);
    final results = await Future.wait([
      ApiService.getAdminCompetitiveExams(),
      ApiService.getTalentTestEvents(),
    ]);
    if (!mounted) return;

    final examsRes = results[0];
    final eventsRes = results[1];

    List<dynamic> examList = [];
    if (examsRes['success'] == true) {
      final raw = examsRes['data'];
      if (raw is List) {
        examList = raw;
      } else if (raw is Map && raw['exams'] is List) {
        examList = raw['exams'];
      }
    }

    Map<String, dynamic> primaryEv = {};
    if (eventsRes['success'] == true) {
      final rawEv = eventsRes['data'];
      List<dynamic> list = [];
      if (rawEv is List) {
        list = rawEv;
      } else if (rawEv is Map && rawEv['events'] is List) {
        list = rawEv['events'];
      }
      if (list.isNotEmpty) {
        primaryEv = Map<String, dynamic>.from(
          list.firstWhere(
            (e) => (e['slug'] ?? '').toString().contains('ramanujan'),
            orElse: () => list.first,
          ),
        );
      }
    }

    setState(() {
      _exams = examList;
      _primaryEvent = primaryEv;
      _isLoading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final evTitle = (_primaryEvent['title'] ?? 'Srinivasa Ramanujan Talent Test').toString();
    final evDate = (_primaryEvent['examDate'] ?? 'Upcoming').toString();
    final regCount = (_primaryEvent['registrationCount'] ?? 0).toString();

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FE),
      drawer: const AppDrawer(currentRoute: 'quiz'),
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        elevation: 0,
        iconTheme: const IconThemeData(color: Color(0xFF1E293B)),
        title: Text(
          'Quiz & Talent Test Hub',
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
              // Featured Srinivasa Ramanujan Talent Test Registration Card
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFFEEF2FF), Color(0xFFFFFBEB)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: const Color(0xFFC7D2FE)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: const Icon(Icons.emoji_events_rounded, color: Color(0xFFD97706), size: 26),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                evTitle,
                                style: GoogleFonts.outfit(
                                  color: const Color(0xFF0F172A),
                                  fontSize: 15.5,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              Text(
                                '$evDate • $regCount Registered',
                                style: GoogleFonts.poppins(
                                  color: const Color(0xFF475569),
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        Expanded(
                          child: ElevatedButton.icon(
                            onPressed: () => Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => const TeacherTalentTestScreen(initialTab: 0),
                              ),
                            ),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF4F46E5),
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(vertical: 11),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                              elevation: 0,
                            ),
                            icon: const Icon(Icons.person_add_alt_1_rounded, size: 17),
                            label: Text(
                              'Register Student',
                              style: GoogleFonts.outfit(fontSize: 13, fontWeight: FontWeight.w800),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        OutlinedButton(
                          onPressed: () => Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => const TeacherTalentTestScreen(initialTab: 1),
                            ),
                          ),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: const Color(0xFF3730A3),
                            side: const BorderSide(color: Color(0xFFA5B4FC)),
                            backgroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                          child: Text(
                            'View List',
                            style: GoogleFonts.outfit(fontSize: 13, fontWeight: FontWeight.w800),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),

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
                  final subject = (exam['subject'] ?? exam['examType'] ?? 'General').toString();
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
