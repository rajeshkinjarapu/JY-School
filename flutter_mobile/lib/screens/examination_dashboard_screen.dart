import 'package:flutter/material.dart';
import '../widgets/custom_network_image.dart';
import 'package:google_fonts/google_fonts.dart';
import 'exams_screen.dart';
import 'marks_upload_screen.dart';
import 'question_papers_screen.dart';
import 'admit_card_screen.dart';
import 'results_screen.dart';
import 'progress_card_screen.dart';
import 'exam_status_screen.dart';
import 'slip_test_screen.dart';
import 'exam_settings_screen.dart';
import 'dart:convert';
import 'answer_keys_screen.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../services/api_service.dart';
import '../widgets/app_drawer.dart';
import 'competitive_exams_list_screen.dart';

class ExaminationDashboardScreen extends StatefulWidget {
  const ExaminationDashboardScreen({super.key});

  @override
  State<ExaminationDashboardScreen> createState() => _ExaminationDashboardScreenState();
}

class _ExaminationDashboardScreenState extends State<ExaminationDashboardScreen> {
  String _userRole = '';
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _initRole();
  }

  Future<void> _initRole() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      final userStr = prefs.getString('user');
      if (userStr != null) {
        _userRole = jsonDecode(userStr)['role'] ?? '';
      }
      _isLoading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    final isTeacher = _userRole == 'TEACHER';

    final List<Widget> cards = [
      if (!isTeacher)
        _buildDashboardCard(
          context,
          title: 'Examination',
          iconData: Icons.edit_calendar_rounded,
          color: const Color(0xFF4F46E5),
          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (context) => const ExamsScreen())),
        ),
      if (!isTeacher)
        _buildDashboardCard(
          context,
          title: 'Admit Cards',
          iconData: Icons.badge_rounded,
          color: const Color(0xFF0EA5E9),
          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (context) => const AdmitCardScreen())),
        ),
      _buildDashboardCard(
        context,
        title: 'Question Papers',
        assetPath: 'question papers.png',
        iconData: Icons.description_rounded,
        color: const Color(0xFFF59E0B),
        onTap: () => Navigator.push(context, MaterialPageRoute(builder: (context) => const QuestionPapersScreen())),
      ),
      _buildDashboardCard(
        context,
        title: 'Marks Entry',
        assetPath: 'marks entry.png',
        iconData: Icons.grading_rounded,
        color: const Color(0xFF10B981),
        onTap: () => Navigator.push(context, MaterialPageRoute(builder: (context) => const MarksUploadScreen())),
      ),
      _buildDashboardCard(
        context,
        title: 'Results',
        assetPath: 'results.png',
        iconData: Icons.emoji_events_rounded,
        color: const Color(0xFF8B5CF6),
        onTap: () => Navigator.push(context, MaterialPageRoute(builder: (context) => const ResultsScreen())),
      ),
      _buildDashboardCard(
        context,
        title: 'Progress Cards',
        assetPath: 'progress card.png',
        iconData: Icons.workspace_premium_rounded,
        color: const Color(0xFFF43F5E),
        onTap: () => Navigator.push(context, MaterialPageRoute(builder: (context) => const ProgressCardScreen())),
      ),
      _buildDashboardCard(
        context,
        title: 'Answer Key',
        assetPath: 'answer key.png',
        iconData: Icons.vpn_key_rounded,
        color: const Color(0xFFF59E0B),
        onTap: () => Navigator.push(context, MaterialPageRoute(builder: (context) => const AnswerKeysScreen())),
      ),
      if (!isTeacher)
        _buildDashboardCard(
          context,
          title: 'Slip Tests',
          iconData: Icons.fact_check_rounded,
          color: const Color(0xFF06B6D4),
          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (context) => const SlipTestScreen())),
        ),
      if (!isTeacher)
        _buildDashboardCard(
          context,
          title: 'Send Marks SMS',
          iconData: Icons.sms_rounded,
          color: const Color(0xFFEC4899),
          onTap: () => _showSendSmsBottomSheet(context),
        ),
      _buildDashboardCard(
        context,
        title: 'Overview',
        assetPath: 'overview.png',
        iconData: Icons.analytics_rounded,
        color: const Color(0xFFF97316),
        onTap: () => Navigator.push(context, MaterialPageRoute(builder: (context) => const ExamStatusScreen())),
      ),
      if (!isTeacher)
        _buildDashboardCard(
          context,
          title: 'Settings',
          assetPath: 'settings.png',
          iconData: Icons.settings_rounded,
          color: const Color(0xFF64748B),
          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (context) => const ExamSettingsScreen())),
        ),
      _buildDashboardCard(
        context,
        title: 'Online Exam',
        assetPath: 'online exam.png',
        iconData: Icons.quiz_rounded,
        color: const Color(0xFF4F46E5),
        onTap: () => Navigator.push(
          context,
          MaterialPageRoute(builder: (context) => const CompetitiveExamsListScreen(isStaff: true)),
        ),
      ),
    ];

    final bottomPad = MediaQuery.of(context).padding.bottom;

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FC),
      drawer: const AppDrawer(currentRoute: 'exams'),
      appBar: AppBar(
        toolbarHeight: 62,
        title: Text(
          'Examination Dashboard',
          style: GoogleFonts.outfit(fontWeight: FontWeight.bold, color: Colors.white, fontSize: 19),
        ),
        backgroundColor: Colors.transparent,
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF00114F), Color(0xFF000A30)],
              begin: Alignment.centerLeft,
              end: Alignment.centerRight,
            ),
          ),
        ),
        foregroundColor: Colors.white,
        elevation: 0,
        centerTitle: false,
      ),
      body: Stack(
        children: [
          Positioned(
            top: -50,
            right: -50,
            child: Container(
              width: 200,
              height: 200,
              decoration: BoxDecoration(
                color: const Color(0xFF4C4296).withOpacity(0.03),
                shape: BoxShape.circle,
              ),
            ),
          ),
          GridView.count(
            physics: const BouncingScrollPhysics(),
            padding: EdgeInsets.fromLTRB(26, 20, 26, 26 + bottomPad),
            crossAxisCount: 3,
            crossAxisSpacing: 16,
            mainAxisSpacing: 16,
            childAspectRatio: 0.94,
            children: cards,
          ),
        ],
      ),
    );
  }

  Widget _buildDashboardCard(
    BuildContext context, {
    String? title,
    String? imageUrl,
    String? assetPath,
    IconData? iconData,
    required Color color,
    required VoidCallback onTap,
  }) {
    final iconUrl = (assetPath != null && assetPath.isNotEmpty)
        ? ApiService.getAppIconUrl(assetPath)
        : (imageUrl ?? '');

    Widget buildVectorTile() {
      return Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [color.withOpacity(0.10), Colors.white],
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
          ),
        ),
        child: Column(
          children: [
            Expanded(
              child: Center(
                child: Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: color.withOpacity(0.14),
                    borderRadius: BorderRadius.circular(13),
                    border: Border.all(color: color.withOpacity(0.18)),
                  ),
                  child: Icon(iconData ?? Icons.quiz_rounded, color: color, size: 22),
                ),
              ),
            ),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 5.5),
              decoration: BoxDecoration(
                color: color,
                borderRadius: const BorderRadius.only(
                  bottomLeft: Radius.circular(15),
                  bottomRight: Radius.circular(15),
                ),
              ),
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Text(
                  title ?? '',
                  maxLines: 1,
                  textAlign: TextAlign.center,
                  style: GoogleFonts.outfit(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
                    letterSpacing: 0.15,
                  ),
                ),
              ),
            ),
          ],
        ),
      );
    }

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      splashColor: color.withOpacity(0.12),
      highlightColor: color.withOpacity(0.06),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: color.withOpacity(0.16), width: 1.1),
          boxShadow: [
            BoxShadow(
              color: color.withOpacity(0.14),
              blurRadius: 12,
              offset: const Offset(0, 5),
            ),
          ],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(17),
          child: iconUrl.isNotEmpty
              ? CustomNetworkImage(
                  iconUrl,
                  fit: BoxFit.cover,
                  width: double.infinity,
                  height: double.infinity,
                  errorBuilder: (context, error, stackTrace) => buildVectorTile(),
                )
              : buildVectorTile(),
        ),
      ),
    );
  }

  void _showSendSmsBottomSheet(BuildContext context) async {
    // Show a beautifully designed bottom sheet to send SMS
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (BuildContext context) {
        return const _SendSmsBottomSheet();
      },
    );
  }
}

class _SendSmsBottomSheet extends StatefulWidget {
  const _SendSmsBottomSheet();

  @override
  State<_SendSmsBottomSheet> createState() => _SendSmsBottomSheetState();
}

class _SendSmsBottomSheetState extends State<_SendSmsBottomSheet> {
  bool _isLoading = false;
  List<dynamic> _exams = [];
  List<dynamic> _classes = [];
  String? _selectedExam;
  String? _selectedClass;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    final eRes = await ApiService.getExams();
    final cRes = await ApiService.getClasses();
    if (mounted) {
      setState(() {
        _exams = eRes['success'] ? (eRes['data'] ?? []) : [];
        _classes = cRes['success'] ? (cRes['data'] ?? []) : [];
      });
    }
  }

  Future<void> _sendSms() async {
    if (_selectedExam == null || _selectedClass == null) return;
    setState(() => _isLoading = true);
    final res = await ApiService.sendMarksSMS(_selectedExam!, _selectedClass!, {});
    if (mounted) {
      setState(() => _isLoading = false);
      Navigator.pop(context);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(res['success'] ? 'SMS Sent Successfully' : res['message'] ?? 'Failed to send SMS'),
        backgroundColor: res['success'] ? const Color(0xFF10B981) : const Color(0xFFEF4444),
      ));
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    final bottomNavPadding = MediaQuery.of(context).padding.bottom;
    return Container(
      padding: EdgeInsets.only(bottom: bottomInset + bottomNavPadding),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.only(topLeft: Radius.circular(24), topRight: Radius.circular(24)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('Send Marks SMS', style: GoogleFonts.outfit(fontSize: 20, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
                IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(context)),
              ],
            ),
            const SizedBox(height: 16),
            Text('Select Exam', style: GoogleFonts.poppins(fontSize: 13, color: const Color(0xFF64748B))),
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(12), border: Border.all(color: const Color(0xFFE2E8F0))),
              child: DropdownButtonHideUnderline(
                child: DropdownButton<String>(
                  isExpanded: true,
                  value: _selectedExam,
                  hint: const Text('Select Exam'),
                  items: _exams.map((e) => DropdownMenuItem<String>(value: e['id'].toString(), child: Text(e['name'] ?? 'Unknown'))).toList(),
                  onChanged: (val) => setState(() => _selectedExam = val),
                ),
              ),
            ),
            const SizedBox(height: 16),
            Text('Select Class', style: GoogleFonts.poppins(fontSize: 13, color: const Color(0xFF64748B))),
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              decoration: BoxDecoration(color: const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(12), border: Border.all(color: const Color(0xFFE2E8F0))),
              child: DropdownButtonHideUnderline(
                child: DropdownButton<String>(
                  isExpanded: true,
                  value: _selectedClass,
                  hint: const Text('Select Class'),
                  items: _classes.map((c) => DropdownMenuItem<String>(value: c['id'].toString(), child: Text('${c['name']} - ${c['section']}'))).toList(),
                  onChanged: (val) => setState(() => _selectedClass = val),
                ),
              ),
            ),
            const SizedBox(height: 32),
            SizedBox(
              width: double.infinity,
              height: 50,
              child: ElevatedButton(
                onPressed: _isLoading || _selectedExam == null || _selectedClass == null ? null : _sendSms,
                style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF6366F1), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
                child: _isLoading ? const CircularProgressIndicator(color: Colors.white) : Text('Send SMS', style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.white)),
              ),
            ),
          ],
        ),
      ),
      ),
    );
  }
}
