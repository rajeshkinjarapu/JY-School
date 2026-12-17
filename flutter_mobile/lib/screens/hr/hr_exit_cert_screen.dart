import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import '../../config/branding.dart';
import '../../services/api_service.dart';
import 'hr_ui_helpers.dart';

class HrExitCertScreen extends StatefulWidget {
  const HrExitCertScreen({super.key});

  @override
  State<HrExitCertScreen> createState() => _HrExitCertScreenState();
}

class _HrExitCertScreenState extends State<HrExitCertScreen> {
  bool _isLoading = true;
  List<dynamic> _resignations = [];
  List<dynamic> _staff = [];
  Map<String, dynamic> _schoolInfo = {};

  @override
  void initState() {
    super.initState();
    _loadAll();
  }

  Future<void> _loadAll() async {
    if (mounted) setState(() => _isLoading = true);
    final results = await Future.wait([
      ApiService.getHrResignations(),
      ApiService.getHrStaff(),
      ApiService.getHrSchoolSettings(),
    ]);
    if (!mounted) return;
    setState(() {
      _resignations = results[0]['success'] == true && results[0]['data'] is List
          ? List<dynamic>.from(results[0]['data'])
          : [];
      _staff = results[1]['success'] == true && results[1]['data'] is List
          ? List<dynamic>.from(results[1]['data'])
          : [];
      if (results[2]['success'] == true && results[2]['data'] is Map) {
        _schoolInfo = Map<String, dynamic>.from(results[2]['data'] as Map);
      }
      _isLoading = false;
    });
  }

  Future<void> _openCreateModal() async {
    Map<String, dynamic>? selectedStaff;
    final today = DateFormat('yyyy-MM-dd').format(DateTime.now());
    final resDateCtrl = TextEditingController(text: today);
    final lwdCtrl = TextEditingController(
      text: DateFormat('yyyy-MM-dd').format(DateTime.now().add(const Duration(days: 30))),
    );
    final noticeDaysCtrl = TextEditingController(text: '30');
    final reasonCtrl = TextEditingController();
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
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
            ),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text('New Resignation Request', style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w700, color: HrColors.navy)),
                  const SizedBox(height: 14),
                  InkWell(
                    onTap: () async {
                      final picked = await showHrStaffPickerSheet(ctx, staffList: _staff);
                      if (picked != null) setModalState(() => selectedStaff = picked);
                    },
                    borderRadius: BorderRadius.circular(14),
                    child: Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: HrColors.bg,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: HrColors.border),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.person_search_rounded, color: HrColors.indigo),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              selectedStaff == null
                                  ? 'Select Staff Member *'
                                  : '${selectedStaff!['fullName']} (${selectedStaff!['employeeCode'] ?? ''})',
                              style: GoogleFonts.plusJakartaSans(
                                fontWeight: FontWeight.w600,
                                color: selectedStaff == null ? HrColors.slate : HrColors.navy,
                              ),
                            ),
                          ),
                          const Icon(Icons.keyboard_arrow_down_rounded),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: resDateCtrl,
                          readOnly: true,
                          decoration: hrInputDecoration('Resignation Date *'),
                          onTap: () async {
                            final d = await showDatePicker(
                              context: ctx,
                              initialDate: DateTime.tryParse(resDateCtrl.text) ?? DateTime.now(),
                              firstDate: DateTime(2015),
                              lastDate: DateTime(2035),
                            );
                            if (d != null) resDateCtrl.text = DateFormat('yyyy-MM-dd').format(d);
                          },
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: TextField(
                          controller: lwdCtrl,
                          readOnly: true,
                          decoration: hrInputDecoration('Last Working Day *'),
                          onTap: () async {
                            final d = await showDatePicker(
                              context: ctx,
                              initialDate: DateTime.tryParse(lwdCtrl.text) ?? DateTime.now(),
                              firstDate: DateTime(2015),
                              lastDate: DateTime(2035),
                            );
                            if (d != null) lwdCtrl.text = DateFormat('yyyy-MM-dd').format(d);
                          },
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: noticeDaysCtrl,
                    keyboardType: TextInputType.number,
                    decoration: hrInputDecoration('Notice Period (Days)'),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: reasonCtrl,
                    maxLines: 2,
                    decoration: hrInputDecoration('Reason for Exit'),
                  ),
                  const SizedBox(height: 16),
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
                            if (selectedStaff == null) {
                              hrShowSnack(context, 'Please select a staff member', isError: true);
                              return;
                            }
                            setModalState(() => saving = true);
                            final res = await ApiService.createHrResignation({
                              'staffType': selectedStaff!['staffType'] ?? 'TEACHER',
                              'staffId': selectedStaff!['id'].toString(),
                              'employeeCode': (selectedStaff!['employeeCode'] ?? '').toString(),
                              'staffName': selectedStaff!['fullName'].toString(),
                              'designation': (selectedStaff!['designationName'] ?? '').toString(),
                              'department': (selectedStaff!['departmentName'] ?? '').toString(),
                              'joiningDate': (selectedStaff!['joiningDate'] ?? '').toString(),
                              'resignationDate': resDateCtrl.text.trim(),
                              'lastWorkingDay': lwdCtrl.text.trim(),
                              'noticePeriodDays': int.tryParse(noticeDaysCtrl.text.trim()) ?? 30,
                              'reason': reasonCtrl.text.trim(),
                            });
                            if (!ctx.mounted) return;
                            setModalState(() => saving = false);
                            if (res['success'] == true) {
                              Navigator.of(ctx).pop();
                              hrShowSnack(context, 'Resignation request recorded');
                              _loadAll();
                            } else {
                              hrShowSnack(context, res['message']?.toString() ?? 'Failed to record', isError: true);
                            }
                          },
                    icon: const Icon(Icons.save_rounded, size: 18),
                    label: Text(saving ? 'Submitting...' : 'Submit Resignation', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    resDateCtrl.dispose();
    lwdCtrl.dispose();
    noticeDaysCtrl.dispose();
    reasonCtrl.dispose();
  }

  Future<void> _updateStatus(Map<String, dynamic> item, String nextStatus) async {
    String? clearanceNote;
    if (nextStatus == 'COMPLETED') {
      final ctrl = TextEditingController(text: 'All handover & dues cleared');
      final confirmed = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
          title: Text('Complete Exit Clearance', style: GoogleFonts.outfit(fontWeight: FontWeight.bold)),
          content: TextField(
            controller: ctrl,
            maxLines: 2,
            decoration: hrInputDecoration('Exit Clearance Note'),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('Cancel')),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: HrColors.emerald, foregroundColor: Colors.white),
              onPressed: () => Navigator.of(ctx).pop(true),
              child: const Text('Mark Completed'),
            ),
          ],
        ),
      );
      clearanceNote = ctrl.text.trim();
      ctrl.dispose();
      if (confirmed != true) return;
    }

    final payload = <String, dynamic>{'status': nextStatus};
    if (clearanceNote != null && clearanceNote.isNotEmpty) {
      payload['exitClearanceNote'] = clearanceNote;
    }
    final res = await ApiService.updateHrResignation(item['id'].toString(), payload);
    if (!mounted) return;
    if (res['success'] == true) {
      hrShowSnack(context, 'Resignation marked as $nextStatus');
      _loadAll();
    } else {
      hrShowSnack(context, res['message']?.toString() ?? 'Failed to update', isError: true);
    }
  }

  Future<void> _generateExperienceCertificatePdf(Map<String, dynamic> item) async {
    final schoolName = (_schoolInfo['schoolName'] ?? Branding.schoolName).toString();
    final schoolAddress = (_schoolInfo['address'] ?? '').toString();
    final schoolPhone = (_schoolInfo['phone'] ?? '').toString();

    final certNo = (item['certificateNo'] ?? 'EXP-${DateTime.now().year}').toString();
    final issuedAt = hrShortDate(item['issuedAt'] ?? DateTime.now().toIso8601String());
    final staffName = (item['staffName'] ?? 'Staff Member').toString();
    final empCode = (item['employeeCode'] ?? '-').toString();
    final desig = (item['designation'] ?? 'Faculty / Staff').toString();
    final dept = (item['department'] ?? '').toString();
    final joined = hrShortDate(item['joiningDate']).replaceAll('—', '-');
    final lwd = hrShortDate(item['lastWorkingDay']).replaceAll('—', '-');
    final note = (item['exitClearanceNote'] ?? '').toString();

    final doc = pw.Document();
    doc.addPage(
      pw.Page(
        pageFormat: PdfPageFormat.a4,
        margin: const pw.EdgeInsets.all(36),
        build: (_) => pw.Container(
          padding: const pw.EdgeInsets.all(28),
          decoration: pw.BoxDecoration(
            border: pw.Border.all(color: PdfColors.indigo900, width: 2.5),
          ),
          child: pw.Column(
            crossAxisAlignment: pw.CrossAxisAlignment.start,
            children: [
              pw.Center(
                child: pw.Column(
                  children: [
                    pw.Text(
                      schoolName.toUpperCase(),
                      textAlign: pw.TextAlign.center,
                      style: pw.TextStyle(fontSize: 20, fontWeight: pw.FontWeight.bold, color: PdfColors.indigo900),
                    ),
                    if (schoolAddress.isNotEmpty)
                      pw.Padding(
                        padding: const pw.EdgeInsets.only(top: 4),
                        child: pw.Text(schoolAddress, textAlign: pw.TextAlign.center, style: const pw.TextStyle(fontSize: 10, color: PdfColors.grey700)),
                      ),
                    if (schoolPhone.isNotEmpty)
                      pw.Text('Contact: $schoolPhone', style: const pw.TextStyle(fontSize: 10, color: PdfColors.grey700)),
                    pw.SizedBox(height: 16),
                    pw.Container(
                      padding: const pw.EdgeInsets.symmetric(horizontal: 18, vertical: 8),
                      decoration: pw.BoxDecoration(
                        color: PdfColors.indigo50,
                        borderRadius: pw.BorderRadius.circular(4),
                        border: pw.Border.all(color: PdfColors.indigo300),
                      ),
                      child: pw.Text(
                        'EXPERIENCE & RELIEVING CERTIFICATE',
                        style: pw.TextStyle(fontSize: 14, fontWeight: pw.FontWeight.bold, color: PdfColors.indigo900),
                      ),
                    ),
                  ],
                ),
              ),
              pw.SizedBox(height: 22),
              pw.Row(
                mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                children: [
                  pw.Text('Ref No: $certNo', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 11)),
                  pw.Text('Date: $issuedAt', style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 11)),
                ],
              ),
              pw.Divider(height: 24, color: PdfColors.grey400),
              pw.Text(
                'TO WHOMSOEVER IT MAY CONCERN',
                style: pw.TextStyle(fontSize: 12, fontWeight: pw.FontWeight.bold, decoration: pw.TextDecoration.underline),
              ),
              pw.SizedBox(height: 16),
              pw.Paragraph(
                text:
                    'This is to certify that Mr./Ms. $staffName (Employee ID: $empCode) was employed with $schoolName as $desig${dept.isNotEmpty ? " in the $dept department" : ""} from $joined to $lwd.',
                style: const pw.TextStyle(fontSize: 12, lineSpacing: 5),
              ),
              pw.SizedBox(height: 10),
              pw.Paragraph(
                text:
                    'During their tenure with our institution, they performed their duties sincerely and diligently to the satisfaction of the management. They are relieved from their duties after completing all handover and clearance formalities.',
                style: const pw.TextStyle(fontSize: 12, lineSpacing: 5),
              ),
              if (note.isNotEmpty) ...[
                pw.SizedBox(height: 8),
                pw.Text('Clearance Remarks: $note', style: pw.TextStyle(fontSize: 11, font: pw.Font.helveticaOblique(), color: PdfColors.grey800)),
              ],
              pw.SizedBox(height: 12),
              pw.Text('We wish them all the very best in their future endeavors.', style: const pw.TextStyle(fontSize: 12)),
              pw.Spacer(),
              pw.Row(
                mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                children: [
                  pw.Column(
                    crossAxisAlignment: pw.CrossAxisAlignment.start,
                    children: [
                      pw.Container(width: 140, height: 1, color: PdfColors.grey600),
                      pw.SizedBox(height: 4),
                      pw.Text('HR Manager', style: pw.TextStyle(fontSize: 10.5, fontWeight: pw.FontWeight.bold)),
                    ],
                  ),
                  pw.Column(
                    crossAxisAlignment: pw.CrossAxisAlignment.end,
                    children: [
                      pw.Container(width: 140, height: 1, color: PdfColors.grey600),
                      pw.SizedBox(height: 4),
                      pw.Text('Principal / Director', style: pw.TextStyle(fontSize: 10.5, fontWeight: pw.FontWeight.bold)),
                    ],
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
    await Printing.layoutPdf(onLayout: (_) async => doc.save(), name: 'Experience_Certificate_$empCode.pdf');
  }

  @override
  Widget build(BuildContext context) {
    final total = _resignations.length;
    final pending = _resignations.where((r) => r is Map && r['status'] == 'PENDING').length;
    final approved = _resignations.where((r) => r is Map && r['status'] == 'APPROVED').length;
    final completed = _resignations.where((r) => r is Map && r['status'] == 'COMPLETED').length;

    return Scaffold(
      backgroundColor: HrColors.bg,
      appBar: HrAppBar(
        title: 'Resignations & Certs',
        subtitle: 'Exit Register & Experience PDF',
        actions: [
          IconButton(icon: const Icon(Icons.refresh_rounded), onPressed: _loadAll),
        ],
      ),
      floatingActionButton: SafeArea(
        bottom: true,
        child: FloatingActionButton.extended(
          backgroundColor: HrColors.indigo,
          foregroundColor: Colors.white,
          onPressed: _openCreateModal,
          icon: const Icon(Icons.assignment_return_outlined),
          label: Text('New Resignation', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        ),
      ),
      body: RefreshIndicator(
        onRefresh: _loadAll,
        color: HrColors.indigo,
        child: _isLoading
            ? const Center(child: CircularProgressIndicator(color: HrColors.indigo))
            : ListView(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
                children: [
                  GridView.count(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    crossAxisCount: 2,
                    mainAxisSpacing: 10,
                    crossAxisSpacing: 10,
                    childAspectRatio: 1.55,
                    children: [
                      HrKpiTile(label: 'Total Requests', value: '$total', icon: Icons.exit_to_app_rounded, color: HrColors.indigo),
                      HrKpiTile(label: 'Pending Review', value: '$pending', icon: Icons.hourglass_bottom_rounded, color: HrColors.amber),
                      HrKpiTile(label: 'Approved (Notice)', value: '$approved', icon: Icons.verified_outlined, color: HrColors.sky),
                      HrKpiTile(label: 'Relieved & Certified', value: '$completed', icon: Icons.workspace_premium_outlined, color: HrColors.emerald),
                    ],
                  ),
                  const SizedBox(height: 16),
                  if (_resignations.isEmpty)
                    const HrEmptyState(
                      icon: Icons.workspace_premium_outlined,
                      title: 'No resignation records',
                      subtitle: 'Tap "New Resignation" to log an exit request and issue experience certificates.',
                    )
                  else
                    ..._resignations.whereType<Map>().map((raw) {
                      final r = Map<String, dynamic>.from(raw);
                      final status = (r['status'] ?? 'PENDING').toString();
                      final canPrintCert = status == 'APPROVED' || status == 'COMPLETED';

                      return Container(
                        margin: const EdgeInsets.only(bottom: 12),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(color: HrColors.border),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    (r['staffName'] ?? 'Staff').toString(),
                                    style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 16, color: HrColors.navy),
                                  ),
                                ),
                                HrStatusBadge(status),
                              ],
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${r['employeeCode'] ?? ''} • ${r['designation'] ?? ''} ${r['department'] != null && r['department'].toString().isNotEmpty ? "(${r['department']})" : ""}',
                              style: GoogleFonts.plusJakartaSans(fontSize: 12, color: HrColors.slate),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              'Applied: ${hrShortDate(r['resignationDate'])} • LWD: ${hrShortDate(r['lastWorkingDay'])}',
                              style: GoogleFonts.plusJakartaSans(fontSize: 12, fontWeight: FontWeight.w600, color: HrColors.indigo),
                            ),
                            if ((r['reason'] ?? '').toString().isNotEmpty) ...[
                              const SizedBox(height: 6),
                              Text('Reason: ${r['reason']}', style: GoogleFonts.plusJakartaSans(fontSize: 12.5, color: HrColors.navy)),
                            ],
                            if ((r['certificateNo'] ?? '').toString().isNotEmpty) ...[
                              const SizedBox(height: 6),
                              HrStatusBadge('Cert: ${r['certificateNo']}', color: HrColors.teal),
                            ],
                            const SizedBox(height: 10),
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: [
                                if (status == 'PENDING') ...[
                                  ElevatedButton.icon(
                                    style: ElevatedButton.styleFrom(backgroundColor: HrColors.indigo, foregroundColor: Colors.white),
                                    onPressed: () => _updateStatus(r, 'APPROVED'),
                                    icon: const Icon(Icons.check_rounded, size: 16),
                                    label: const Text('Approve'),
                                  ),
                                  OutlinedButton(
                                    style: OutlinedButton.styleFrom(foregroundColor: HrColors.rose),
                                    onPressed: () => _updateStatus(r, 'REJECTED'),
                                    child: const Text('Reject'),
                                  ),
                                ],
                                if (status == 'APPROVED')
                                  ElevatedButton.icon(
                                    style: ElevatedButton.styleFrom(backgroundColor: HrColors.emerald, foregroundColor: Colors.white),
                                    onPressed: () => _updateStatus(r, 'COMPLETED'),
                                    icon: const Icon(Icons.done_all_rounded, size: 16),
                                    label: const Text('Complete Exit'),
                                  ),
                                if (canPrintCert)
                                  OutlinedButton.icon(
                                    style: OutlinedButton.styleFrom(foregroundColor: HrColors.indigo),
                                    onPressed: () => _generateExperienceCertificatePdf(r),
                                    icon: const Icon(Icons.picture_as_pdf_outlined, size: 16),
                                    label: const Text('Exp. Cert PDF'),
                                  ),
                                IconButton(
                                  icon: const Icon(Icons.delete_outline_rounded, color: HrColors.rose),
                                  onPressed: () async {
                                    final ok = await hrConfirmDelete(
                                      context,
                                      title: 'Delete Resignation?',
                                      message: 'Delete exit record for ${r['staffName']}?',
                                    );
                                    if (!ok) return;
                                    final res = await ApiService.deleteHrResignation(r['id'].toString());
                                    if (!mounted) return;
                                    if (res['success'] == true) {
                                      hrShowSnack(context, 'Record deleted');
                                      _loadAll();
                                    } else {
                                      hrShowSnack(context, res['message']?.toString() ?? 'Failed', isError: true);
                                    }
                                  },
                                ),
                              ],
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
}
