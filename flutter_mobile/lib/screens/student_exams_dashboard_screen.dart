import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import 'student_admit_card_screen.dart';
import 'student_question_papers_screen.dart';
import 'student_results_screen.dart';
import 'student_progress_card_screen.dart';
import 'quizzes_screen.dart';
import 'competitive_exams_list_screen.dart';

class StudentExamsDashboardScreen extends StatelessWidget {
  final Map<String, dynamic> user;

  const StudentExamsDashboardScreen({super.key, required this.user});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FE),
      appBar: AppBar(
        toolbarHeight: 62,
        title: Text('Exams & Results', style: GoogleFonts.outfit(color: Colors.white, fontSize: 19, fontWeight: FontWeight.bold)),
        foregroundColor: Colors.white,
        iconTheme: const IconThemeData(color: Colors.white),
        elevation: 0,
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF00114F), Color(0xFF000A30)],
              begin: Alignment.centerLeft,
              end: Alignment.centerRight,
            ),
          ),
        ),
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(14, 16, 14, 24 + MediaQuery.of(context).padding.bottom),
        child: GridView.count(
          crossAxisCount: 3,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisSpacing: 11,
          mainAxisSpacing: 12,
          childAspectRatio: 0.90,
          children: [
                _buildModuleCard(
                  context: context,
                  title: 'Admit Card',
                  subtitle: 'Hall Tickets',
                  icon: Icons.confirmation_number_rounded,
                  colors: [const Color(0xFF4F46E5), const Color(0xFF6366F1)],
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => StudentAdmitCardScreen(user: user))),
                ),
                _buildModuleCard(
                  context: context,
                  title: 'Question Papers',
                  subtitle: 'Study Material',
                  icon: Icons.assignment_rounded,
                  colors: [const Color(0xFF059669), const Color(0xFF10B981)],
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => StudentQuestionPapersScreen(user: user))),
                ),
                _buildModuleCard(
                  context: context,
                  title: 'Results',
                  subtitle: 'Notice Board',
                  icon: Icons.emoji_events_rounded,
                  colors: [const Color(0xFFD97706), const Color(0xFFF59E0B)],
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => StudentResultsScreen(user: user))),
                ),
                _buildModuleCard(
                  context: context,
                  title: 'Progress Card',
                  subtitle: 'Report Cards',
                  icon: Icons.insert_chart_rounded,
                  colors: [const Color(0xFFDB2777), const Color(0xFFEC4899)],
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => StudentProgressCardScreen(user: user))),
                ),
                _buildModuleCard(
                  context: context,
                  title: 'Exam Schedule',
                  subtitle: 'Timetable',
                  icon: Icons.event_note_rounded,
                  colors: [const Color(0xFF0284C7), const Color(0xFF38BDF8)],
                  onTap: () {},
                ),
                _buildModuleCard(
                  context: context,
                  title: 'Academic Calendar',
                  subtitle: 'Yearly Plan',
                  icon: Icons.calendar_month_rounded,
                  colors: [const Color(0xFF06B6D4), const Color(0xFF22D3EE)],
                  onTap: () {},
                ),
                _buildModuleCard(
                  context: context,
                  title: 'Quiz',
                  subtitle: 'Daily Tests',
                  icon: Icons.quiz_rounded,
                  colors: [const Color(0xFF0EA5E9), const Color(0xFF38BDF8)],
                  onTap: () {},
                ),
                _buildModuleCard(
                  context: context,
                  title: 'Online CBT Exams',
                  subtitle: 'JEE / NEET / Mock Tests',
                  icon: Icons.computer_rounded,
                  colors: [const Color(0xFF5B3DF5), const Color(0xFF7B3DF5)],
                  onTap: () => Navigator.push(
                    context,
                    MaterialPageRoute(builder: (_) => const CompetitiveExamsListScreen(isStaff: false)),
                  ),
                ),
                _buildModuleCard(
                  context: context,
                  title: 'Online Quizzes',
                  subtitle: 'Class Mock Quizzes',
                  icon: Icons.laptop_chromebook_rounded,
                  colors: [const Color(0xFF8B5CF6), const Color(0xFFA78BFA)],
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => QuizzesScreen())),
                ),
              ],
            ),
          ),
        );
      }

  Widget _buildModuleCard({
    required BuildContext context,
    required String title,
    required String subtitle,
    required IconData icon,
    required List<Color> colors,
    required VoidCallback onTap,
  }) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: Ink(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: colors,
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(18),
            boxShadow: [
              BoxShadow(
                color: colors.first.withOpacity(0.28),
                blurRadius: 10,
                offset: const Offset(0, 5),
              ),
            ],
          ),
          child: Stack(
            children: [
              Positioned(
                right: -12,
                bottom: -12,
                child: Icon(icon, size: 54, color: Colors.white.withOpacity(0.14)),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Container(
                      width: 42,
                      height: 42,
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.22),
                        borderRadius: BorderRadius.circular(13),
                        border: Border.all(color: Colors.white.withOpacity(0.32)),
                      ),
                      alignment: Alignment.center,
                      child: Icon(icon, color: Colors.white, size: 22),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      title,
                      textAlign: TextAlign.center,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.outfit(
                        color: Colors.white,
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                        height: 1.15,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
