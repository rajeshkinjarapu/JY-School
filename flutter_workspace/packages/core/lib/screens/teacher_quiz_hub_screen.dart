import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../widgets/app_drawer.dart';
import 'exams_screen.dart';
import 'mcq_paper_generator_screen.dart';
import 'omr_scanner_screen.dart';
import 'slip_test_screen.dart';
import 'question_bank_screen.dart';
import 'saved_papers_screen.dart';

class TeacherQuizHubScreen extends StatelessWidget {
  const TeacherQuizHubScreen({super.key});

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
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(height: 1, color: const Color(0xFFE2E8F0)),
        ),
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(16, 16, 16, 20 + MediaQuery.of(context).padding.bottom),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Quiz & Exam Tools',
              style: GoogleFonts.outfit(
                color: const Color(0xFF0F172A),
                fontSize: 16,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 12),
            _buildGrid(context),
          ],
        ),
      ),
    );
  }

  Widget _buildGrid(BuildContext context) {
    final items = [
      {
        'title': 'Exams',
        'subtitle': 'Manage & conduct exams',
        'icon': Icons.assignment_rounded,
        'color': const Color(0xFF10B981),
        'bg': const Color(0xFFECFDF5),
        'border': const Color(0xFFA7F3D0),
        'screen': const ExamsScreen(),
      },
      {
        'title': 'MCQ Generator',
        'subtitle': 'Create MCQ papers',
        'icon': Icons.quiz_rounded,
        'color': const Color(0xFF4F46E5),
        'bg': const Color(0xFFEEF2FF),
        'border': const Color(0xFFC7D2FE),
        'screen': const McqPaperGeneratorScreen(),
      },
      {
        'title': 'OMR Scanner',
        'subtitle': 'Scan answer sheets',
        'icon': Icons.document_scanner_rounded,
        'color': const Color(0xFF0284C7),
        'bg': const Color(0xFFE0F2FE),
        'border': const Color(0xFF7DD3FC),
        'screen': const OMRScannerScreen(examId: ''),
      },
      {
        'title': 'Slip Test',
        'subtitle': 'Conduct slip tests',
        'icon': Icons.note_alt_rounded,
        'color': const Color(0xFFF59E0B),
        'bg': const Color(0xFFFFFBEB),
        'border': const Color(0xFFFDE68A),
        'screen': const SlipTestScreen(),
      },
      {
        'title': 'Question Bank',
        'subtitle': 'Browse questions',
        'icon': Icons.library_books_rounded,
        'color': const Color(0xFF8B5CF6),
        'bg': const Color(0xFFF5F3FF),
        'border': const Color(0xFFDDD6FE),
        'screen': const QuestionBankScreen(),
      },
      {
        'title': 'Saved Papers',
        'subtitle': 'View saved papers',
        'icon': Icons.save_rounded,
        'color': const Color(0xFFEC4899),
        'bg': const Color(0xFFFDF2F8),
        'border': const Color(0xFFFBCFE8),
        'screen': const SavedPapersScreen(),
      },
    ];

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
        childAspectRatio: 0.95,
      ),
      itemCount: items.length,
      itemBuilder: (context, index) {
        final item = items[index];
        return GestureDetector(
          onTap: () => Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => item['screen'] as Widget),
          ),
          child: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: item['bg'] as Color,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: item['border'] as Color),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(item['icon'] as IconData, color: item['color'] as Color, size: 24),
                ),
                const SizedBox(height: 10),
                Text(
                  item['title'] as String,
                  style: GoogleFonts.outfit(
                    color: const Color(0xFF0F172A),
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  item['subtitle'] as String,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.poppins(
                    color: const Color(0xFF475569),
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
