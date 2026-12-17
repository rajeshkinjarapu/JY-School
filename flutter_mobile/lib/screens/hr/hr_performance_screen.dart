import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../../services/api_service.dart';
import 'hr_ui_helpers.dart';

class HrPerformanceScreen extends StatefulWidget {
  const HrPerformanceScreen({super.key});

  @override
  State<HrPerformanceScreen> createState() => _HrPerformanceScreenState();
}

class _HrPerformanceScreenState extends State<HrPerformanceScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;
  bool _isLoading = true;

  List<dynamic> _teacherMetrics = [];
  List<dynamic> _reviews = [];
  List<dynamic> _workReports = [];
  List<dynamic> _trainings = [];
  List<dynamic> _staff = [];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 4, vsync: this);
    _tabController.addListener(() {
      if (mounted) setState(() {});
    });
    _loadAll();
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _loadAll() async {
    if (mounted) setState(() => _isLoading = true);
    final results = await Future.wait([
      ApiService.getHrPerformance(),
      ApiService.getHrStaff(),
    ]);
    if (!mounted) return;
    final perfRes = results[0];
    final staffRes = results[1];
    setState(() {
      if (perfRes['success'] == true && perfRes['data'] is Map) {
        final d = Map<String, dynamic>.from(perfRes['data'] as Map);
        _teacherMetrics = d['teacherMetrics'] is List ? List<dynamic>.from(d['teacherMetrics']) : [];
        _reviews = d['reviews'] is List ? List<dynamic>.from(d['reviews']) : [];
        _workReports = d['workReports'] is List ? List<dynamic>.from(d['workReports']) : [];
        _trainings = d['trainings'] is List ? List<dynamic>.from(d['trainings']) : [];
      }
      _staff = staffRes['success'] == true && staffRes['data'] is List
          ? List<dynamic>.from(staffRes['data'])
          : [];
      _isLoading = false;
    });
  }

  Future<void> _openEvaluationModal() async {
    Map<String, dynamic>? selectedStaff;
    final periodCtrl = TextEditingController(text: 'Term 1 ${DateTime.now().year}');
    final punctualityCtrl = TextEditingController(text: '85');
    final qualityCtrl = TextEditingController(text: '85');
    final teamworkCtrl = TextEditingController(text: '85');
    final appraisalCtrl = TextEditingController(text: '0');
    final remarksCtrl = TextEditingController();
    bool saving = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => SafeArea(
          bottom: true,
          child: Container(
            padding: EdgeInsets.fromLTRB(18, 16, 18, MediaQuery.of(ctx).viewInsets.bottom + 18),
            decoration: const BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text('New Performance Evaluation', style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w700, color: HrColors.navy)),
                  const SizedBox(height: 12),
                  InkWell(
                    onTap: () async {
                      final p = await showHrStaffPickerSheet(ctx, staffList: _staff);
                      if (p != null) setModalState(() => selectedStaff = p);
                    },
                    child: Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(color: HrColors.bg, borderRadius: BorderRadius.circular(14), border: Border.all(color: HrColors.border)),
                      child: Row(
                        children: [
                          const Icon(Icons.person_search_rounded, color: HrColors.indigo),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              selectedStaff == null ? 'Select Staff Member *' : '${selectedStaff!['fullName']}',
                              style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600),
                            ),
                          ),
                          const Icon(Icons.keyboard_arrow_down_rounded),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(controller: periodCtrl, decoration: hrInputDecoration('Review Period *')),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(child: TextField(controller: punctualityCtrl, keyboardType: TextInputType.number, decoration: hrInputDecoration('Punctuality %'))),
                      const SizedBox(width: 8),
                      Expanded(child: TextField(controller: qualityCtrl, keyboardType: TextInputType.number, decoration: hrInputDecoration('Quality %'))),
                      const SizedBox(width: 8),
                      Expanded(child: TextField(controller: teamworkCtrl, keyboardType: TextInputType.number, decoration: hrInputDecoration('Teamwork %'))),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextField(controller: appraisalCtrl, keyboardType: TextInputType.number, decoration: hrInputDecoration('Appraisal Hike %')),
                  const SizedBox(height: 12),
                  TextField(controller: remarksCtrl, maxLines: 2, decoration: hrInputDecoration('Remarks')),
                  const SizedBox(height: 14),
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: HrColors.indigo,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    onPressed: saving
                        ? null
                        : () async {
                            if (selectedStaff == null || periodCtrl.text.trim().isEmpty) {
                              hrShowSnack(context, 'Staff and review period are required', isError: true);
                              return;
                            }
                            setModalState(() => saving = true);
                            final res = await ApiService.createHrReview({
                              'staffType': selectedStaff!['staffType'] ?? 'TEACHER',
                              'staffId': selectedStaff!['id'].toString(),
                              'employeeCode': (selectedStaff!['employeeCode'] ?? '').toString(),
                              'staffName': selectedStaff!['fullName'].toString(),
                              'reviewPeriod': periodCtrl.text.trim(),
                              'punctualityScore': double.tryParse(punctualityCtrl.text) ?? 80,
                              'qualityScore': double.tryParse(qualityCtrl.text) ?? 80,
                              'teamworkScore': double.tryParse(teamworkCtrl.text) ?? 80,
                              'appraisalPercent': double.tryParse(appraisalCtrl.text) ?? 0,
                              'remarks': remarksCtrl.text.trim(),
                            });
                            if (!ctx.mounted) return;
                            setModalState(() => saving = false);
                            if (res['success'] == true) {
                              Navigator.of(ctx).pop();
                              hrShowSnack(context, 'Evaluation saved');
                              _loadAll();
                            } else {
                              hrShowSnack(context, res['message']?.toString() ?? 'Failed', isError: true);
                            }
                          },
                    icon: const Icon(Icons.star_outline_rounded, size: 18),
                    label: Text(saving ? 'Saving...' : 'Save Evaluation', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    periodCtrl.dispose();
    punctualityCtrl.dispose();
    qualityCtrl.dispose();
    teamworkCtrl.dispose();
    appraisalCtrl.dispose();
    remarksCtrl.dispose();
  }

  Future<void> _openWorkReportModal() async {
    Map<String, dynamic>? selectedStaff;
    final dateCtrl = TextEditingController(text: DateFormat('yyyy-MM-dd').format(DateTime.now()));
    final hoursCtrl = TextEditingController(text: '2');
    final titleCtrl = TextEditingController();
    final summaryCtrl = TextEditingController();
    bool saving = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => SafeArea(
          bottom: true,
          child: Container(
            padding: EdgeInsets.fromLTRB(18, 16, 18, MediaQuery.of(ctx).viewInsets.bottom + 18),
            decoration: const BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text('Log Staff Work Report', style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w700, color: HrColors.navy)),
                  const SizedBox(height: 12),
                  InkWell(
                    onTap: () async {
                      final p = await showHrStaffPickerSheet(ctx, staffList: _staff);
                      if (p != null) setModalState(() => selectedStaff = p);
                    },
                    child: Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(color: HrColors.bg, borderRadius: BorderRadius.circular(14), border: Border.all(color: HrColors.border)),
                      child: Row(
                        children: [
                          const Icon(Icons.person_search_rounded, color: HrColors.indigo),
                          const SizedBox(width: 10),
                          Expanded(child: Text(selectedStaff == null ? 'Select Staff Member *' : '${selectedStaff!['fullName']}')),
                          const Icon(Icons.keyboard_arrow_down_rounded),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(child: TextField(controller: dateCtrl, decoration: hrInputDecoration('Report Date'))),
                      const SizedBox(width: 10),
                      Expanded(child: TextField(controller: hoursCtrl, keyboardType: TextInputType.number, decoration: hrInputDecoration('Hours Spent'))),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextField(controller: titleCtrl, decoration: hrInputDecoration('Task Title *')),
                  const SizedBox(height: 12),
                  TextField(controller: summaryCtrl, maxLines: 2, decoration: hrInputDecoration('Work Summary')),
                  const SizedBox(height: 14),
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: HrColors.indigo,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    onPressed: saving
                        ? null
                        : () async {
                            if (selectedStaff == null || titleCtrl.text.trim().isEmpty) {
                              hrShowSnack(context, 'Staff and task title are required', isError: true);
                              return;
                            }
                            setModalState(() => saving = true);
                            final res = await ApiService.createHrWorkReport({
                              'staffType': selectedStaff!['staffType'] ?? 'TEACHER',
                              'staffId': selectedStaff!['id'].toString(),
                              'employeeCode': (selectedStaff!['employeeCode'] ?? '').toString(),
                              'staffName': selectedStaff!['fullName'].toString(),
                              'reportDate': dateCtrl.text.trim(),
                              'hoursSpent': double.tryParse(hoursCtrl.text) ?? 1,
                              'taskTitle': titleCtrl.text.trim(),
                              'summary': summaryCtrl.text.trim(),
                            });
                            if (!ctx.mounted) return;
                            setModalState(() => saving = false);
                            if (res['success'] == true) {
                              Navigator.of(ctx).pop();
                              hrShowSnack(context, 'Work report logged');
                              _loadAll();
                            } else {
                              hrShowSnack(context, res['message']?.toString() ?? 'Failed', isError: true);
                            }
                          },
                    icon: const Icon(Icons.assignment_turned_in_outlined, size: 18),
                    label: Text(saving ? 'Saving...' : 'Save Work Report', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    dateCtrl.dispose();
    hoursCtrl.dispose();
    titleCtrl.dispose();
    summaryCtrl.dispose();
  }

  Future<void> _openTrainingModal() async {
    Map<String, dynamic>? selectedStaff;
    final titleCtrl = TextEditingController();
    final orgCtrl = TextEditingController();
    final dateCtrl = TextEditingController(text: DateFormat('yyyy-MM-dd').format(DateTime.now()));
    final hoursCtrl = TextEditingController(text: '4');
    bool saving = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => SafeArea(
          bottom: true,
          child: Container(
            padding: EdgeInsets.fromLTRB(18, 16, 18, MediaQuery.of(ctx).viewInsets.bottom + 18),
            decoration: const BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text('Log Training / FDP Record', style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w700, color: HrColors.navy)),
                  const SizedBox(height: 12),
                  InkWell(
                    onTap: () async {
                      final p = await showHrStaffPickerSheet(ctx, staffList: _staff);
                      if (p != null) setModalState(() => selectedStaff = p);
                    },
                    child: Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(color: HrColors.bg, borderRadius: BorderRadius.circular(14), border: Border.all(color: HrColors.border)),
                      child: Row(
                        children: [
                          const Icon(Icons.person_search_rounded, color: HrColors.indigo),
                          const SizedBox(width: 10),
                          Expanded(child: Text(selectedStaff == null ? 'Select Staff Member *' : '${selectedStaff!['fullName']}')),
                          const Icon(Icons.keyboard_arrow_down_rounded),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(controller: titleCtrl, decoration: hrInputDecoration('Program / Workshop Title *')),
                  const SizedBox(height: 12),
                  TextField(controller: orgCtrl, decoration: hrInputDecoration('Organizer / Institute')),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(child: TextField(controller: dateCtrl, decoration: hrInputDecoration('Date'))),
                      const SizedBox(width: 10),
                      Expanded(child: TextField(controller: hoursCtrl, keyboardType: TextInputType.number, decoration: hrInputDecoration('Hours'))),
                    ],
                  ),
                  const SizedBox(height: 14),
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: HrColors.indigo,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    onPressed: saving
                        ? null
                        : () async {
                            if (selectedStaff == null || titleCtrl.text.trim().isEmpty) {
                              hrShowSnack(context, 'Staff and program title are required', isError: true);
                              return;
                            }
                            setModalState(() => saving = true);
                            final res = await ApiService.createHrTraining({
                              'staffType': selectedStaff!['staffType'] ?? 'TEACHER',
                              'staffId': selectedStaff!['id'].toString(),
                              'employeeCode': (selectedStaff!['employeeCode'] ?? '').toString(),
                              'staffName': selectedStaff!['fullName'].toString(),
                              'programTitle': titleCtrl.text.trim(),
                              'organizer': orgCtrl.text.trim(),
                              'trainingDate': dateCtrl.text.trim(),
                              'hours': double.tryParse(hoursCtrl.text) ?? 4,
                              'certificateStatus': 'COMPLETED',
                            });
                            if (!ctx.mounted) return;
                            setModalState(() => saving = false);
                            if (res['success'] == true) {
                              Navigator.of(ctx).pop();
                              hrShowSnack(context, 'Training record saved');
                              _loadAll();
                            } else {
                              hrShowSnack(context, res['message']?.toString() ?? 'Failed', isError: true);
                            }
                          },
                    icon: const Icon(Icons.school_outlined, size: 18),
                    label: Text(saving ? 'Saving...' : 'Save Training Record', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    titleCtrl.dispose();
    orgCtrl.dispose();
    dateCtrl.dispose();
    hoursCtrl.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final canAdd = _tabController.index > 0;
    return Scaffold(
      backgroundColor: HrColors.bg,
      appBar: HrAppBar(
        title: 'Performance & Training',
        subtitle: 'KPIs, Appraisals, Work Reports & FDP',
        actions: [IconButton(icon: const Icon(Icons.refresh_rounded), onPressed: _loadAll)],
        bottom: TabBar(
          controller: _tabController,
          isScrollable: true,
          indicatorColor: Colors.white,
          indicatorWeight: 3,
          labelColor: Colors.white,
          unselectedLabelColor: Colors.white70,
          labelStyle: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 12.5),
          tabs: [
            Tab(text: 'Metrics (${_teacherMetrics.length})'),
            Tab(text: 'Evaluations (${_reviews.length})'),
            Tab(text: 'Work Reports (${_workReports.length})'),
            Tab(text: 'Training (${_trainings.length})'),
          ],
        ),
      ),
      floatingActionButton: canAdd
          ? SafeArea(
              bottom: true,
              child: FloatingActionButton.extended(
                backgroundColor: HrColors.indigo,
                foregroundColor: Colors.white,
                onPressed: () {
                  if (_tabController.index == 1) _openEvaluationModal();
                  if (_tabController.index == 2) _openWorkReportModal();
                  if (_tabController.index == 3) _openTrainingModal();
                },
                icon: const Icon(Icons.add_rounded),
                label: Text(
                  _tabController.index == 1
                      ? 'Add Evaluation'
                      : _tabController.index == 2
                          ? 'Log Work Report'
                          : 'Add Training',
                  style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700),
                ),
              ),
            )
          : null,
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: HrColors.indigo))
          : TabBarView(
              controller: _tabController,
              children: [
                _buildMetricsTab(),
                _buildReviewsTab(),
                _buildWorkReportsTab(),
                _buildTrainingsTab(),
              ],
            ),
    );
  }

  Widget _buildMetricsTab() {
    if (_teacherMetrics.isEmpty) {
      return const HrEmptyState(icon: Icons.insights_rounded, title: 'No teacher metrics found', subtitle: 'Faculty attendance and academic analytics appear here.');
    }
    return RefreshIndicator(
      onRefresh: _loadAll,
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
        itemCount: _teacherMetrics.length,
        itemBuilder: (_, i) {
          final m = Map<String, dynamic>.from(_teacherMetrics[i] as Map);
          return Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: HrColors.border)),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(child: Text((m['name'] ?? 'Teacher').toString(), style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 15.5, color: HrColors.navy))),
                    HrStatusBadge('${m['attendanceRate'] ?? 0}% Att.', color: HrColors.emerald),
                  ],
                ),
                const SizedBox(height: 4),
                Text('${m['employeeCode'] ?? ''} • ${m['specialization'] ?? 'Faculty'}', style: GoogleFonts.plusJakartaSans(fontSize: 12, color: HrColors.slate)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: [
                    HrStatusBadge('Subjects: ${m['subjectsAssigned'] ?? 0}', color: HrColors.indigo),
                    HrStatusBadge('Review: ${m['avgReviewScore'] != null ? "${m['avgReviewScore']}%" : "Pending"}', color: HrColors.violet),
                    HrStatusBadge('FDP: ${m['trainingsCompleted'] ?? 0}', color: HrColors.sky),
                  ],
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildReviewsTab() {
    if (_reviews.isEmpty) {
      return const HrEmptyState(icon: Icons.star_outline_rounded, title: 'No evaluations yet', subtitle: 'Tap "Add Evaluation" to score staff performance & appraisals.');
    }
    return RefreshIndicator(
      onRefresh: _loadAll,
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
        itemCount: _reviews.length,
        itemBuilder: (_, i) {
          final r = Map<String, dynamic>.from(_reviews[i] as Map);
          return Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: HrColors.border)),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(child: Text((r['staffName'] ?? 'Staff').toString(), style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 15.5, color: HrColors.navy))),
                    HrStatusBadge('${r['overallScore'] ?? 0}% • ${r['rating'] ?? ''}'),
                  ],
                ),
                const SizedBox(height: 4),
                Text('${r['reviewPeriod'] ?? ''} • P:${r['punctualityScore']}% Q:${r['qualityScore']}% T:${r['teamworkScore']}%', style: GoogleFonts.plusJakartaSans(fontSize: 12, color: HrColors.slate)),
                if ((r['appraisalPercent'] ?? 0) != 0) ...[
                  const SizedBox(height: 6),
                  HrStatusBadge('+${r['appraisalPercent']}% Appraisal', color: HrColors.emerald),
                ],
                if ((r['remarks'] ?? '').toString().isNotEmpty) ...[
                  const SizedBox(height: 6),
                  Text(r['remarks'].toString(), style: GoogleFonts.plusJakartaSans(fontSize: 12, color: HrColors.navy)),
                ],
                Align(
                  alignment: Alignment.centerRight,
                  child: IconButton(
                    icon: const Icon(Icons.delete_outline_rounded, color: HrColors.rose),
                    onPressed: () async {
                      final ok = await hrConfirmDelete(context, title: 'Delete Evaluation?', message: 'Remove review for ${r['staffName']}?');
                      if (!ok) return;
                      final res = await ApiService.deleteHrReview(r['id'].toString());
                      if (!mounted) return;
                      if (res['success'] == true) {
                        hrShowSnack(context, 'Evaluation deleted');
                        _loadAll();
                      }
                    },
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildWorkReportsTab() {
    if (_workReports.isEmpty) {
      return const HrEmptyState(icon: Icons.assignment_outlined, title: 'No work reports logged', subtitle: 'Tap "Log Work Report" to track daily or weekly staff tasks.');
    }
    return RefreshIndicator(
      onRefresh: _loadAll,
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
        itemCount: _workReports.length,
        itemBuilder: (_, i) {
          final w = Map<String, dynamic>.from(_workReports[i] as Map);
          final status = (w['status'] ?? 'SUBMITTED').toString();
          final reviewed = status == 'REVIEWED';
          return Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: HrColors.border)),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(child: Text((w['taskTitle'] ?? 'Task').toString(), style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 15, color: HrColors.navy))),
                    InkWell(
                      onTap: reviewed
                          ? null
                          : () async {
                              final res = await ApiService.updateHrWorkReport(w['id'].toString(), {'status': 'REVIEWED'});
                              if (!mounted) return;
                              if (res['success'] == true) {
                                hrShowSnack(context, 'Marked as Reviewed');
                                _loadAll();
                              }
                            },
                      child: HrStatusBadge(reviewed ? 'REVIEWED ✓' : 'MARK REVIEWED', color: reviewed ? HrColors.emerald : HrColors.amber),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text('${w['staffName'] ?? ''} • ${hrShortDate(w['reportDate'])} • ${w['hoursSpent'] ?? 0} hrs', style: GoogleFonts.plusJakartaSans(fontSize: 12, color: HrColors.slate)),
                if ((w['summary'] ?? '').toString().isNotEmpty) ...[
                  const SizedBox(height: 6),
                  Text(w['summary'].toString(), style: GoogleFonts.plusJakartaSans(fontSize: 12.5, color: HrColors.navy)),
                ],
                Align(
                  alignment: Alignment.centerRight,
                  child: IconButton(
                    icon: const Icon(Icons.delete_outline_rounded, color: HrColors.rose),
                    onPressed: () async {
                      final ok = await hrConfirmDelete(context, title: 'Delete Work Report?', message: 'Delete "${w['taskTitle']}"?');
                      if (!ok) return;
                      final res = await ApiService.deleteHrWorkReport(w['id'].toString());
                      if (!mounted) return;
                      if (res['success'] == true) {
                        hrShowSnack(context, 'Work report deleted');
                        _loadAll();
                      }
                    },
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildTrainingsTab() {
    if (_trainings.isEmpty) {
      return const HrEmptyState(icon: Icons.school_outlined, title: 'No training records', subtitle: 'Tap "Add Training" to track Faculty Development Programs.');
    }
    return RefreshIndicator(
      onRefresh: _loadAll,
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
        itemCount: _trainings.length,
        itemBuilder: (_, i) {
          final t = Map<String, dynamic>.from(_trainings[i] as Map);
          return Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: HrColors.border)),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text((t['programTitle'] ?? 'Training').toString(), style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 15, color: HrColors.navy)),
                      const SizedBox(height: 3),
                      Text('${t['staffName'] ?? ''} • ${t['organizer'] ?? ''} • ${hrShortDate(t['trainingDate'])} (${t['hours'] ?? 0}h)', style: GoogleFonts.plusJakartaSans(fontSize: 12, color: HrColors.slate)),
                      const SizedBox(height: 6),
                      HrStatusBadge((t['certificateStatus'] ?? 'COMPLETED').toString(), color: HrColors.emerald),
                    ],
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.delete_outline_rounded, color: HrColors.rose),
                  onPressed: () async {
                    final ok = await hrConfirmDelete(context, title: 'Delete Training?', message: 'Delete "${t['programTitle']}"?');
                    if (!ok) return;
                    final res = await ApiService.deleteHrTraining(t['id'].toString());
                    if (!mounted) return;
                    if (res['success'] == true) {
                      hrShowSnack(context, 'Training record deleted');
                      _loadAll();
                    }
                  },
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
