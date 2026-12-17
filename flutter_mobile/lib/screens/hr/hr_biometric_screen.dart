import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import '../../services/api_service.dart';
import 'hr_ui_helpers.dart';

class HrBiometricScreen extends StatefulWidget {
  const HrBiometricScreen({super.key});

  @override
  State<HrBiometricScreen> createState() => _HrBiometricScreenState();
}

class _HrBiometricScreenState extends State<HrBiometricScreen> {
  bool _isLoading = true;
  String _selectedDate = DateFormat('yyyy-MM-dd').format(DateTime.now());
  String _filterMode = 'ALL'; // ALL, ON_TIME, LATE, EARLY_EXIT

  List<dynamic> _logs = [];
  List<dynamic> _staff = [];
  Map<String, dynamic> _config = {
    'pfEnabled': true,
    'pfEmployeePercent': 12,
    'pfEmployerPercent': 12,
    'esiEnabled': true,
    'esiEmployeePercent': 0.75,
    'esiEmployerPercent': 3.25,
    'esiWageCeiling': 21000,
    'shiftStartTime': '09:00',
    'graceMinutes': 15,
    'shiftEndTime': '16:00',
  };

  @override
  void initState() {
    super.initState();
    _loadAll();
  }

  Future<void> _loadAll() async {
    if (mounted) setState(() => _isLoading = true);
    final results = await Future.wait([
      ApiService.getHrBiometricLogs(date: _selectedDate),
      ApiService.getHrStaff(),
      ApiService.getHrStatutoryConfig(),
    ]);
    if (!mounted) return;
    setState(() {
      _logs = results[0]['success'] == true && results[0]['data'] is List
          ? List<dynamic>.from(results[0]['data'])
          : [];
      _staff = results[1]['success'] == true && results[1]['data'] is List
          ? List<dynamic>.from(results[1]['data'])
          : [];
      if (results[2]['success'] == true && results[2]['data'] is Map) {
        _config = Map<String, dynamic>.from(results[2]['data'] as Map);
      }
      _isLoading = false;
    });
  }

  List<dynamic> get _filteredLogs {
    return _logs.where((raw) {
      if (raw is! Map) return false;
      final isLate = raw['isLate'] == true;
      final isEarly = raw['isEarlyExit'] == true;
      if (_filterMode == 'ON_TIME') return !isLate && !isEarly;
      if (_filterMode == 'LATE') return isLate;
      if (_filterMode == 'EARLY_EXIT') return isEarly;
      return true;
    }).toList();
  }

  Future<void> _openShiftRulesModal() async {
    final startCtrl = TextEditingController(text: (_config['shiftStartTime'] ?? '09:00').toString());
    final graceCtrl = TextEditingController(text: (_config['graceMinutes'] ?? 15).toString());
    final endCtrl = TextEditingController(text: (_config['shiftEndTime'] ?? '16:00').toString());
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
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Shift & Grace Time Rules', style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w700, color: HrColors.navy)),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: startCtrl,
                        decoration: hrInputDecoration('Shift Start (HH:MM)'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        controller: graceCtrl,
                        keyboardType: TextInputType.number,
                        decoration: hrInputDecoration('Grace (Mins)'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: endCtrl,
                  decoration: hrInputDecoration('Shift End (HH:MM)'),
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
                          setModalState(() => saving = true);
                          final payload = Map<String, dynamic>.from(_config);
                          payload['shiftStartTime'] = startCtrl.text.trim();
                          payload['graceMinutes'] = int.tryParse(graceCtrl.text.trim()) ?? 15;
                          payload['shiftEndTime'] = endCtrl.text.trim();
                          final res = await ApiService.updateHrStatutoryConfig(payload);
                          if (!ctx.mounted) return;
                          setModalState(() => saving = false);
                          if (res['success'] == true) {
                            Navigator.of(ctx).pop();
                            hrShowSnack(context, 'Shift rules saved');
                            _loadAll();
                          } else {
                            hrShowSnack(context, res['message']?.toString() ?? 'Failed to save rules', isError: true);
                          }
                        },
                  icon: const Icon(Icons.save_rounded, size: 18),
                  label: Text(saving ? 'Saving...' : 'Save Shift Rules', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    startCtrl.dispose();
    graceCtrl.dispose();
    endCtrl.dispose();
  }

  Future<void> _openRecordPunchModal() async {
    Map<String, dynamic>? selectedStaff;
    final inCtrl = TextEditingController(text: (_config['shiftStartTime'] ?? '09:00').toString());
    final outCtrl = TextEditingController(text: (_config['shiftEndTime'] ?? '16:00').toString());
    final remarksCtrl = TextEditingController();
    String source = 'BIOMETRIC';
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
                  Text('Record Staff Punch', style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w700, color: HrColors.navy)),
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
                      Expanded(child: TextField(controller: inCtrl, decoration: hrInputDecoration('Check-In (HH:MM)'))),
                      const SizedBox(width: 10),
                      Expanded(child: TextField(controller: outCtrl, decoration: hrInputDecoration('Check-Out (HH:MM)'))),
                    ],
                  ),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    value: source,
                    decoration: hrInputDecoration('Punch Source'),
                    items: const [
                      DropdownMenuItem(value: 'BIOMETRIC', child: Text('Biometric Device')),
                      DropdownMenuItem(value: 'MANUAL', child: Text('Manual Entry')),
                    ],
                    onChanged: (v) => setModalState(() => source = v ?? 'BIOMETRIC'),
                  ),
                  const SizedBox(height: 12),
                  TextField(controller: remarksCtrl, decoration: hrInputDecoration('Remarks')),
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
                            final res = await ApiService.createHrBiometricLog({
                              'staffType': selectedStaff!['staffType'] ?? 'TEACHER',
                              'staffId': selectedStaff!['id'].toString(),
                              'employeeCode': (selectedStaff!['employeeCode'] ?? '').toString(),
                              'staffName': selectedStaff!['fullName'].toString(),
                              'logDate': _selectedDate,
                              'checkInTime': inCtrl.text.trim(),
                              'checkOutTime': outCtrl.text.trim(),
                              'source': source,
                              'remarks': remarksCtrl.text.trim(),
                            });
                            if (!ctx.mounted) return;
                            setModalState(() => saving = false);
                            if (res['success'] == true) {
                              Navigator.of(ctx).pop();
                              hrShowSnack(context, 'Punch record saved');
                              _loadAll();
                            } else {
                              hrShowSnack(context, res['message']?.toString() ?? 'Failed to save punch', isError: true);
                            }
                          },
                    icon: const Icon(Icons.fingerprint_rounded, size: 18),
                    label: Text(saving ? 'Saving...' : 'Save Punch Entry', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    inCtrl.dispose();
    outCtrl.dispose();
    remarksCtrl.dispose();
  }

  Future<void> _openCsvImportModal() async {
    final csvCtrl = TextEditingController();
    bool importing = false;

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
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Import Biometric CSV', style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w700, color: HrColors.navy)),
                const SizedBox(height: 6),
                Text(
                  'One entry per line: EmployeeCode,CheckIn,CheckOut\nExample: SVJY-001,08:55,16:05',
                  style: GoogleFonts.plusJakartaSans(fontSize: 12, color: HrColors.slate),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: csvCtrl,
                  maxLines: 6,
                  decoration: hrInputDecoration('Paste CSV lines here'),
                ),
                const SizedBox(height: 14),
                ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: HrColors.indigo,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  onPressed: importing
                      ? null
                      : () async {
                          final lines = csvCtrl.text
                              .split('\n')
                              .map((l) => l.trim())
                              .where((l) => l.isNotEmpty)
                              .toList();
                          final entries = <Map<String, dynamic>>[];
                          for (final line in lines) {
                            final parts = line.split(',').map((p) => p.trim()).toList();
                            if (parts.isEmpty) continue;
                            final code = parts[0].toUpperCase();
                            Map<String, dynamic>? match;
                            for (final s in _staff) {
                              if (s is Map && (s['employeeCode'] ?? '').toString().toUpperCase() == code) {
                                match = Map<String, dynamic>.from(s);
                                break;
                              }
                            }
                            if (match != null) {
                              entries.add({
                                'staffType': match['staffType'] ?? 'TEACHER',
                                'staffId': match['id'].toString(),
                                'employeeCode': match['employeeCode'] ?? code,
                                'staffName': match['fullName'] ?? code,
                                'logDate': _selectedDate,
                                'checkInTime': parts.length > 1 ? parts[1] : '',
                                'checkOutTime': parts.length > 2 ? parts[2] : '',
                                'source': 'CSV_IMPORT',
                              });
                            }
                          }
                          if (entries.isEmpty) {
                            hrShowSnack(context, 'No matching employee codes found in CSV', isError: true);
                            return;
                          }
                          setModalState(() => importing = true);
                          final res = await ApiService.createHrBiometricLog({'entries': entries});
                          if (!ctx.mounted) return;
                          setModalState(() => importing = false);
                          if (res['success'] == true) {
                            Navigator.of(ctx).pop();
                            hrShowSnack(context, '${entries.length} punch record(s) imported');
                            _loadAll();
                          } else {
                            hrShowSnack(context, res['message']?.toString() ?? 'Import failed', isError: true);
                          }
                        },
                  icon: const Icon(Icons.upload_file_rounded, size: 18),
                  label: Text(importing ? 'Importing...' : 'Process CSV Logs', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    csvCtrl.dispose();
  }

  Future<void> _exportPdf() async {
    final doc = pw.Document();
    doc.addPage(
      pw.MultiPage(
        pageFormat: PdfPageFormat.a4,
        margin: const pw.EdgeInsets.all(24),
        build: (_) => [
          pw.Text('Biometric Attendance & Punch Logs ($_selectedDate)',
              style: pw.TextStyle(fontSize: 16, fontWeight: pw.FontWeight.bold)),
          pw.SizedBox(height: 4),
          pw.Text(
            'Shift: ${_config['shiftStartTime']} - ${_config['shiftEndTime']} (Grace: ${_config['graceMinutes']} mins)',
            style: const pw.TextStyle(fontSize: 10, color: PdfColors.grey700),
          ),
          pw.SizedBox(height: 12),
          pw.TableHelper.fromTextArray(
            headerStyle: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 9, color: PdfColors.white),
            headerDecoration: const pw.BoxDecoration(color: PdfColors.indigo),
            cellStyle: const pw.TextStyle(fontSize: 9),
            headers: ['Code', 'Staff Name', 'Check-In', 'Check-Out', 'Status', 'Source'],
            data: _filteredLogs.whereType<Map>().map((l) {
              final late = l['isLate'] == true;
              final early = l['isEarlyExit'] == true;
              final status = [
                if (late) 'Late +${l['lateMinutes'] ?? 0}m' else 'On Time',
                if (early) 'Early -${l['earlyMinutes'] ?? 0}m',
              ].join(', ');
              return [
                (l['employeeCode'] ?? '-').toString(),
                (l['staffName'] ?? '-').toString(),
                (l['checkInTime'] ?? '-').toString(),
                (l['checkOutTime'] ?? '-').toString(),
                status,
                (l['source'] ?? 'BIOMETRIC').toString(),
              ];
            }).toList(),
          ),
        ],
      ),
    );
    await Printing.layoutPdf(onLayout: (_) async => doc.save(), name: 'biometric_$_selectedDate.pdf');
  }

  @override
  Widget build(BuildContext context) {
    final total = _logs.length;
    final onTime = _logs.where((l) => l is Map && l['isLate'] != true && l['isEarlyExit'] != true).length;
    final lateCount = _logs.where((l) => l is Map && l['isLate'] == true).length;
    final earlyCount = _logs.where((l) => l is Map && l['isEarlyExit'] == true).length;
    final filtered = _filteredLogs;

    return Scaffold(
      backgroundColor: HrColors.bg,
      appBar: HrAppBar(
        title: 'Biometric Punch Logs',
        subtitle: 'Shift: ${_config['shiftStartTime']} - ${_config['shiftEndTime']} (+${_config['graceMinutes']}m grace)',
        actions: [
          IconButton(tooltip: 'Shift Rules', icon: const Icon(Icons.tune_rounded), onPressed: _openShiftRulesModal),
          IconButton(tooltip: 'Import CSV', icon: const Icon(Icons.upload_file_rounded), onPressed: _openCsvImportModal),
          IconButton(tooltip: 'Print PDF', icon: const Icon(Icons.picture_as_pdf_outlined), onPressed: _exportPdf),
        ],
      ),
      floatingActionButton: SafeArea(
        bottom: true,
        child: FloatingActionButton.extended(
          backgroundColor: HrColors.indigo,
          foregroundColor: Colors.white,
          onPressed: _openRecordPunchModal,
          icon: const Icon(Icons.fingerprint_rounded),
          label: Text('Record Punch', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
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
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: HrColors.border),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.calendar_today_rounded, color: HrColors.indigo, size: 18),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            'Date: $_selectedDate',
                            style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 15, color: HrColors.navy),
                          ),
                        ),
                        TextButton(
                          onPressed: () async {
                            final initial = DateTime.tryParse(_selectedDate) ?? DateTime.now();
                            final picked = await showDatePicker(
                              context: context,
                              initialDate: initial,
                              firstDate: DateTime(2020),
                              lastDate: DateTime(2035),
                            );
                            if (picked != null) {
                              setState(() => _selectedDate = DateFormat('yyyy-MM-dd').format(picked));
                              _loadAll();
                            }
                          },
                          child: Text('Change Date', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  GridView.count(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    crossAxisCount: 2,
                    mainAxisSpacing: 10,
                    crossAxisSpacing: 10,
                    childAspectRatio: 1.45,
                    children: [
                      HrKpiTile(
                        label: 'Total Punches',
                        value: '$total',
                        icon: Icons.fingerprint_rounded,
                        color: HrColors.indigo,
                        isSelected: _filterMode == 'ALL',
                        onTap: () => setState(() => _filterMode = 'ALL'),
                      ),
                      HrKpiTile(
                        label: 'On-Time',
                        value: '$onTime',
                        icon: Icons.check_circle_outline_rounded,
                        color: HrColors.emerald,
                        isSelected: _filterMode == 'ON_TIME',
                        onTap: () => setState(() => _filterMode = 'ON_TIME'),
                      ),
                      HrKpiTile(
                        label: 'Late Entries',
                        value: '$lateCount',
                        icon: Icons.schedule_rounded,
                        color: HrColors.rose,
                        isSelected: _filterMode == 'LATE',
                        onTap: () => setState(() => _filterMode = 'LATE'),
                      ),
                      HrKpiTile(
                        label: 'Early Exits',
                        value: '$earlyCount',
                        icon: Icons.logout_rounded,
                        color: HrColors.amber,
                        isSelected: _filterMode == 'EARLY_EXIT',
                        onTap: () => setState(() => _filterMode = 'EARLY_EXIT'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  if (filtered.isEmpty)
                    const HrEmptyState(
                      icon: Icons.fingerprint_rounded,
                      title: 'No punch logs for this filter',
                      subtitle: 'Tap "Record Punch" or import CSV biometric entries.',
                    )
                  else
                    ...filtered.whereType<Map>().map((log) {
                      final isLate = log['isLate'] == true;
                      final isEarly = log['isEarlyExit'] == true;
                      return Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: HrColors.border),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    (log['staffName'] ?? 'Staff').toString(),
                                    style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 15, color: HrColors.navy),
                                  ),
                                  const SizedBox(height: 3),
                                  Text(
                                    '${log['employeeCode'] ?? ''} • In: ${log['checkInTime'] ?? '—'} → Out: ${log['checkOutTime'] ?? '—'}',
                                    style: GoogleFonts.plusJakartaSans(fontSize: 12, color: HrColors.slate),
                                  ),
                                  const SizedBox(height: 7),
                                  Wrap(
                                    spacing: 6,
                                    runSpacing: 4,
                                    children: [
                                      HrStatusBadge(
                                        isLate ? 'LATE +${log['lateMinutes'] ?? 0}m' : 'ON TIME',
                                        color: isLate ? HrColors.rose : HrColors.emerald,
                                      ),
                                      if (isEarly)
                                        HrStatusBadge(
                                          'EARLY -${log['earlyMinutes'] ?? 0}m',
                                          color: HrColors.amber,
                                        ),
                                      HrStatusBadge((log['source'] ?? 'BIOMETRIC').toString(), color: HrColors.sky),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                            IconButton(
                              icon: const Icon(Icons.delete_outline_rounded, color: HrColors.rose),
                              onPressed: () async {
                                final ok = await hrConfirmDelete(
                                  context,
                                  title: 'Delete Punch Log?',
                                  message: 'Remove punch entry for ${log['staffName']}?',
                                );
                                if (!ok) return;
                                final res = await ApiService.deleteHrBiometricLog(log['id'].toString());
                                if (!mounted) return;
                                if (res['success'] == true) {
                                  hrShowSnack(context, 'Punch log deleted');
                                  _loadAll();
                                } else {
                                  hrShowSnack(context, res['message']?.toString() ?? 'Failed', isError: true);
                                }
                              },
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
