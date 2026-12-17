import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../services/api_service.dart';
import '../messages_screen.dart';
import 'hr_ui_helpers.dart';

class HrCommunicationScreen extends StatefulWidget {
  final int initialTab;
  const HrCommunicationScreen({super.key, this.initialTab = 0});

  @override
  State<HrCommunicationScreen> createState() => _HrCommunicationScreenState();
}

class _HrCommunicationScreenState extends State<HrCommunicationScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;
  bool _isLoading = true;

  List<dynamic> _notices = [];
  List<dynamic> _complaints = [];
  List<dynamic> _staff = [];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this, initialIndex: widget.initialTab.clamp(0, 1));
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
      ApiService.getHrNotices(),
      ApiService.getHrComplaints(),
      ApiService.getHrStaff(),
    ]);
    if (!mounted) return;
    setState(() {
      _notices = results[0]['success'] == true && results[0]['data'] is List
          ? List<dynamic>.from(results[0]['data'])
          : [];
      _complaints = results[1]['success'] == true && results[1]['data'] is List
          ? List<dynamic>.from(results[1]['data'])
          : [];
      _staff = results[2]['success'] == true && results[2]['data'] is List
          ? List<dynamic>.from(results[2]['data'])
          : [];
      _isLoading = false;
    });
  }

  Future<void> _openNoticeModal() async {
    final titleCtrl = TextEditingController();
    final contentCtrl = TextEditingController();
    String category = 'CIRCULAR';
    String targetCategory = 'ALL';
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
                  Text('Publish Staff Notice', style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w700, color: HrColors.navy)),
                  const SizedBox(height: 12),
                  TextField(controller: titleCtrl, decoration: hrInputDecoration('Notice Title *')),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: category,
                          decoration: hrInputDecoration('Category'),
                          items: const [
                            DropdownMenuItem(value: 'CIRCULAR', child: Text('Circular')),
                            DropdownMenuItem(value: 'MEETING', child: Text('Meeting')),
                            DropdownMenuItem(value: 'POLICY', child: Text('Policy')),
                            DropdownMenuItem(value: 'URGENT', child: Text('Urgent')),
                          ],
                          onChanged: (v) => setModalState(() => category = v ?? 'CIRCULAR'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: targetCategory,
                          decoration: hrInputDecoration('Audience'),
                          items: const [
                            DropdownMenuItem(value: 'ALL', child: Text('All Staff')),
                            DropdownMenuItem(value: 'TEACHING', child: Text('Teaching')),
                            DropdownMenuItem(value: 'NON_TEACHING', child: Text('Non-Teaching')),
                          ],
                          onChanged: (v) => setModalState(() => targetCategory = v ?? 'ALL'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextField(controller: contentCtrl, maxLines: 3, decoration: hrInputDecoration('Notice Message')),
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
                            if (titleCtrl.text.trim().isEmpty) {
                              hrShowSnack(context, 'Notice title is required', isError: true);
                              return;
                            }
                            setModalState(() => saving = true);
                            final res = await ApiService.createHrNotice({
                              'title': titleCtrl.text.trim(),
                              'category': category,
                              'priority': category == 'URGENT' ? 'HIGH' : 'NORMAL',
                              'targetCategory': targetCategory,
                              'content': contentCtrl.text.trim(),
                            });
                            if (!ctx.mounted) return;
                            setModalState(() => saving = false);
                            if (res['success'] == true) {
                              Navigator.of(ctx).pop();
                              hrShowSnack(context, 'Notice published');
                              _loadAll();
                            } else {
                              hrShowSnack(context, res['message']?.toString() ?? 'Failed', isError: true);
                            }
                          },
                    icon: const Icon(Icons.campaign_rounded, size: 18),
                    label: Text(saving ? 'Publishing...' : 'Publish Notice', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    titleCtrl.dispose();
    contentCtrl.dispose();
  }

  Future<void> _openComplaintModal() async {
    Map<String, dynamic>? selectedStaff;
    final subjectCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    String category = 'WORKPLACE';
    String priority = 'MEDIUM';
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
                  Text('Log Staff Grievance', style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w700, color: HrColors.navy)),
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
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: category,
                          decoration: hrInputDecoration('Category'),
                          items: const [
                            DropdownMenuItem(value: 'WORKPLACE', child: Text('Workplace')),
                            DropdownMenuItem(value: 'PAYROLL', child: Text('Payroll')),
                            DropdownMenuItem(value: 'TIMETABLE', child: Text('Timetable')),
                            DropdownMenuItem(value: 'FACILITIES', child: Text('Facilities')),
                          ],
                          onChanged: (v) => setModalState(() => category = v ?? 'WORKPLACE'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: priority,
                          decoration: hrInputDecoration('Priority'),
                          items: const [
                            DropdownMenuItem(value: 'LOW', child: Text('Low')),
                            DropdownMenuItem(value: 'MEDIUM', child: Text('Medium')),
                            DropdownMenuItem(value: 'HIGH', child: Text('High')),
                          ],
                          onChanged: (v) => setModalState(() => priority = v ?? 'MEDIUM'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextField(controller: subjectCtrl, decoration: hrInputDecoration('Subject *')),
                  const SizedBox(height: 12),
                  TextField(controller: descCtrl, maxLines: 3, decoration: hrInputDecoration('Description')),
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
                            if (selectedStaff == null || subjectCtrl.text.trim().isEmpty) {
                              hrShowSnack(context, 'Staff and subject are required', isError: true);
                              return;
                            }
                            setModalState(() => saving = true);
                            final res = await ApiService.createHrComplaint({
                              'staffType': selectedStaff!['staffType'] ?? 'TEACHER',
                              'staffId': selectedStaff!['id'].toString(),
                              'staffName': selectedStaff!['fullName'].toString(),
                              'category': category,
                              'priority': priority,
                              'subject': subjectCtrl.text.trim(),
                              'description': descCtrl.text.trim(),
                            });
                            if (!ctx.mounted) return;
                            setModalState(() => saving = false);
                            if (res['success'] == true) {
                              Navigator.of(ctx).pop();
                              hrShowSnack(context, 'Grievance logged to HR desk');
                              _loadAll();
                            } else {
                              hrShowSnack(context, res['message']?.toString() ?? 'Failed', isError: true);
                            }
                          },
                    icon: const Icon(Icons.support_agent_rounded, size: 18),
                    label: Text(saving ? 'Saving...' : 'Submit Grievance', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    subjectCtrl.dispose();
    descCtrl.dispose();
  }

  Future<void> _resolveComplaint(Map<String, dynamic> c) async {
    final ctrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        title: Text('Resolve Grievance', style: GoogleFonts.outfit(fontWeight: FontWeight.bold)),
        content: TextField(controller: ctrl, maxLines: 2, decoration: hrInputDecoration('Resolution Note')),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: HrColors.emerald, foregroundColor: Colors.white),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Mark Resolved'),
          ),
        ],
      ),
    );
    final note = ctrl.text.trim();
    ctrl.dispose();
    if (ok != true) return;
    final res = await ApiService.updateHrComplaint(c['id'].toString(), {
      'status': 'RESOLVED',
      'resolutionNote': note.isEmpty ? 'Addressed by HR' : note,
    });
    if (!mounted) return;
    if (res['success'] == true) {
      hrShowSnack(context, 'Grievance resolved');
      _loadAll();
    }
  }

  @override
  Widget build(BuildContext context) {
    final openCount = _complaints.where((c) => c is Map && c['status'] != 'RESOLVED').length;
    return Scaffold(
      backgroundColor: HrColors.bg,
      appBar: HrAppBar(
        title: 'Notices & Grievances',
        subtitle: 'HR Circulars & Staff Helpdesk',
        actions: [
          IconButton(
            tooltip: 'Direct Messages',
            icon: const Icon(Icons.chat_outlined),
            onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const MessagesScreen())),
          ),
          IconButton(icon: const Icon(Icons.refresh_rounded), onPressed: _loadAll),
        ],
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: Colors.white,
          indicatorWeight: 3,
          labelColor: Colors.white,
          unselectedLabelColor: Colors.white70,
          labelStyle: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 13),
          tabs: [
            Tab(text: 'Notices (${_notices.length})'),
            Tab(text: 'Grievances (${_complaints.length}${openCount > 0 ? " • $openCount Open" : ""})'),
          ],
        ),
      ),
      floatingActionButton: SafeArea(
        bottom: true,
        child: FloatingActionButton.extended(
          backgroundColor: HrColors.indigo,
          foregroundColor: Colors.white,
          onPressed: () => _tabController.index == 0 ? _openNoticeModal() : _openComplaintModal(),
          icon: Icon(_tabController.index == 0 ? Icons.campaign_rounded : Icons.add_comment_outlined),
          label: Text(
            _tabController.index == 0 ? 'Publish Notice' : 'Log Grievance',
            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700),
          ),
        ),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: HrColors.indigo))
          : TabBarView(
              controller: _tabController,
              children: [_buildNoticesTab(), _buildComplaintsTab()],
            ),
    );
  }

  Widget _buildNoticesTab() {
    if (_notices.isEmpty) {
      return const HrEmptyState(icon: Icons.campaign_outlined, title: 'No staff notices published', subtitle: 'Tap "Publish Notice" to send circulars or meeting alerts.');
    }
    return RefreshIndicator(
      onRefresh: _loadAll,
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
        itemCount: _notices.length,
        itemBuilder: (_, i) {
          final n = Map<String, dynamic>.from(_notices[i] as Map);
          return Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: HrColors.border)),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(child: Text((n['title'] ?? '').toString(), style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 15.5, color: HrColors.navy))),
                    IconButton(
                      icon: const Icon(Icons.delete_outline_rounded, color: HrColors.rose, size: 20),
                      onPressed: () async {
                        final ok = await hrConfirmDelete(context, title: 'Delete Notice?', message: 'Remove "${n['title']}"?');
                        if (!ok) return;
                        final res = await ApiService.deleteHrNotice(n['id'].toString());
                        if (!mounted) return;
                        if (res['success'] == true) {
                          hrShowSnack(context, 'Notice deleted');
                          _loadAll();
                        }
                      },
                    ),
                  ],
                ),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: [
                    HrStatusBadge((n['category'] ?? 'CIRCULAR').toString()),
                    HrStatusBadge((n['targetCategory'] ?? 'ALL').toString(), color: HrColors.indigo),
                    Text(hrShortDate(n['createdAt']), style: GoogleFonts.plusJakartaSans(fontSize: 11.5, color: HrColors.slate)),
                  ],
                ),
                if ((n['content'] ?? '').toString().isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(n['content'].toString(), style: GoogleFonts.plusJakartaSans(fontSize: 13, color: HrColors.navy)),
                ],
                if ((n['postedBy'] ?? '').toString().isNotEmpty) ...[
                  const SizedBox(height: 6),
                  Text('Posted by ${n['postedBy']}', style: GoogleFonts.plusJakartaSans(fontSize: 11, color: HrColors.slate)),
                ],
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildComplaintsTab() {
    if (_complaints.isEmpty) {
      return const HrEmptyState(icon: Icons.support_agent_rounded, title: 'No grievances logged', subtitle: 'Staff workplace or payroll queries appear here.');
    }
    return RefreshIndicator(
      onRefresh: _loadAll,
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
        itemCount: _complaints.length,
        itemBuilder: (_, i) {
          final c = Map<String, dynamic>.from(_complaints[i] as Map);
          final resolved = c['status'] == 'RESOLVED';
          return Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: HrColors.border)),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(child: Text((c['subject'] ?? '').toString(), style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 15.5, color: HrColors.navy))),
                    HrStatusBadge((c['status'] ?? 'OPEN').toString()),
                  ],
                ),
                const SizedBox(height: 4),
                Text('${c['staffName'] ?? 'Staff'} • ${c['category'] ?? ''} • Priority: ${c['priority'] ?? 'MEDIUM'}', style: GoogleFonts.plusJakartaSans(fontSize: 12, color: HrColors.slate)),
                if ((c['description'] ?? '').toString().isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(c['description'].toString(), style: GoogleFonts.plusJakartaSans(fontSize: 12.5, color: HrColors.navy)),
                ],
                if (resolved && (c['resolutionNote'] ?? '').toString().isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(color: HrColors.emerald.withOpacity(0.08), borderRadius: BorderRadius.circular(10)),
                    child: Text('Resolution: ${c['resolutionNote']}', style: GoogleFonts.plusJakartaSans(fontSize: 12, fontWeight: FontWeight.w600, color: HrColors.emerald)),
                  ),
                ],
                const SizedBox(height: 8),
                Row(
                  children: [
                    if (!resolved)
                      ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(backgroundColor: HrColors.emerald, foregroundColor: Colors.white),
                        onPressed: () => _resolveComplaint(c),
                        icon: const Icon(Icons.check_circle_outline_rounded, size: 16),
                        label: const Text('Resolve'),
                      ),
                    const Spacer(),
                    IconButton(
                      icon: const Icon(Icons.delete_outline_rounded, color: HrColors.rose),
                      onPressed: () async {
                        final ok = await hrConfirmDelete(context, title: 'Delete Grievance?', message: 'Remove "${c['subject']}"?');
                        if (!ok) return;
                        final res = await ApiService.deleteHrComplaint(c['id'].toString());
                        if (!mounted) return;
                        if (res['success'] == true) {
                          hrShowSnack(context, 'Grievance deleted');
                          _loadAll();
                        }
                      },
                    ),
                  ],
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
