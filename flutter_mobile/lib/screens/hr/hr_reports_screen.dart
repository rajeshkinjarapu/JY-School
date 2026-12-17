import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import '../../services/api_service.dart';
import 'hr_ui_helpers.dart';

class HrReportsScreen extends StatefulWidget {
  final String initialType;
  const HrReportsScreen({super.key, this.initialType = 'STAFF_DETAILS'});

  @override
  State<HrReportsScreen> createState() => _HrReportsScreenState();
}

class _HrReportsScreenState extends State<HrReportsScreen> {
  static const List<Map<String, String>> _reportTypes = [
    {'key': 'STAFF_DETAILS', 'label': 'Staff Details'},
    {'key': 'ATTENDANCE', 'label': 'Attendance'},
    {'key': 'SALARY', 'label': 'Payroll / Salary'},
    {'key': 'LEAVE', 'label': 'Leaves'},
    {'key': 'DEPARTMENT_WISE', 'label': 'Dept Summary'},
    {'key': 'JOINING_RESIGNATION', 'label': 'Joining & Exit'},
  ];

  bool _isLoading = true;
  late String _type;
  int _month = DateTime.now().month;
  int _year = DateTime.now().year;
  List<dynamic> _rows = [];

  @override
  void initState() {
    super.initState();
    _type = widget.initialType;
    _loadReport();
  }

  Future<void> _loadReport() async {
    if (mounted) setState(() => _isLoading = true);
    final res = await ApiService.getHrReports(type: _type, month: _month, year: _year);
    if (!mounted) return;
    if (res['success'] == true && res['data'] is Map) {
      final d = Map<String, dynamic>.from(res['data'] as Map);
      setState(() {
        _rows = d['rows'] is List ? List<dynamic>.from(d['rows']) : [];
        _isLoading = false;
      });
    } else {
      setState(() {
        _rows = [];
        _isLoading = false;
      });
      hrShowSnack(context, res['message']?.toString() ?? 'Failed to load HR report', isError: true);
    }
  }

  String _formatHeader(String camel) {
    final spaced = camel.replaceAllMapped(RegExp(r'([A-Z])'), (m) => ' ${m.group(1)}');
    if (spaced.isEmpty) return '';
    return spaced[0].toUpperCase() + spaced.substring(1);
  }

  Future<void> _exportPdf() async {
    if (_rows.isEmpty || _rows.first is! Map) {
      hrShowSnack(context, 'No report rows to export', isError: true);
      return;
    }
    final keys = (_rows.first as Map).keys.map((k) => k.toString()).toList();
    final titleLabel = _reportTypes.firstWhere((t) => t['key'] == _type, orElse: () => {'label': _type})['label']!;
    final doc = pw.Document();
    doc.addPage(
      pw.MultiPage(
        pageFormat: PdfPageFormat.a4.landscape,
        margin: const pw.EdgeInsets.all(20),
        build: (_) => [
          pw.Text('HR Report: $titleLabel (${hrMonthName(_month)} $_year)', style: pw.TextStyle(fontSize: 15, fontWeight: pw.FontWeight.bold)),
          pw.SizedBox(height: 10),
          pw.TableHelper.fromTextArray(
            headerStyle: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 8, color: PdfColors.white),
            headerDecoration: const pw.BoxDecoration(color: PdfColors.indigo),
            cellStyle: const pw.TextStyle(fontSize: 8),
            headers: keys.map(_formatHeader).toList(),
            data: _rows.whereType<Map>().map((r) => keys.map((k) => (r[k] ?? '-').toString()).toList()).toList(),
          ),
        ],
      ),
    );
    await Printing.layoutPdf(onLayout: (_) async => doc.save(), name: 'HR_${_type}_${_month}_$_year.pdf');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HrColors.bg,
      appBar: HrAppBar(
        title: 'HR Reports Center',
        subtitle: '${hrMonthName(_month)} $_year • ${_rows.length} records',
        actions: [
          IconButton(tooltip: 'Print / PDF', icon: const Icon(Icons.picture_as_pdf_outlined), onPressed: _exportPdf),
          IconButton(tooltip: 'Refresh', icon: const Icon(Icons.refresh_rounded), onPressed: _loadReport),
        ],
      ),
      body: Column(
        children: [
          SizedBox(
            height: 52,
            child: ListView.separated(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 4),
              scrollDirection: Axis.horizontal,
              itemCount: _reportTypes.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (_, i) {
                final item = _reportTypes[i];
                final active = item['key'] == _type;
                return ChoiceChip(
                  label: Text(item['label']!),
                  selected: active,
                  selectedColor: HrColors.indigo,
                  labelStyle: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: active ? Colors.white : HrColors.navy,
                  ),
                  onSelected: (_) {
                    setState(() => _type = item['key']!);
                    _loadReport();
                  },
                );
              },
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: Row(
              children: [
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12), border: Border.all(color: HrColors.border)),
                    child: DropdownButtonHideUnderline(
                      child: DropdownButton<int>(
                        value: _month,
                        isExpanded: true,
                        items: List.generate(12, (i) => DropdownMenuItem(value: i + 1, child: Text(hrMonthName(i + 1)))),
                        onChanged: (v) {
                          if (v != null) {
                            setState(() => _month = v);
                            _loadReport();
                          }
                        },
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12), border: Border.all(color: HrColors.border)),
                    child: DropdownButtonHideUnderline(
                      child: DropdownButton<int>(
                        value: _year,
                        isExpanded: true,
                        items: [DateTime.now().year - 1, DateTime.now().year, DateTime.now().year + 1]
                            .map((y) => DropdownMenuItem(value: y, child: Text('$y')))
                            .toList(),
                        onChanged: (v) {
                          if (v != null) {
                            setState(() => _year = v);
                            _loadReport();
                          }
                        },
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator(color: HrColors.indigo))
                : _rows.isEmpty
                    ? const HrEmptyState(icon: Icons.bar_chart_rounded, title: 'No report records', subtitle: 'No data matches this report type and period.')
                    : RefreshIndicator(
                        onRefresh: _loadReport,
                        child: ListView.builder(
                          padding: const EdgeInsets.fromLTRB(16, 4, 16, 32),
                          itemCount: _rows.length,
                          itemBuilder: (_, idx) {
                            final row = Map<String, dynamic>.from(_rows[idx] as Map);
                            final primary = (row['name'] ?? row['department'] ?? 'Record #${idx + 1}').toString();
                            final statusVal = row['status']?.toString();
                            return Container(
                              margin: const EdgeInsets.only(bottom: 10),
                              padding: const EdgeInsets.all(14),
                              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: HrColors.border)),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Expanded(
                                        child: Text(primary, style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 15, color: HrColors.navy)),
                                      ),
                                      if (statusVal != null && statusVal.isNotEmpty) HrStatusBadge(statusVal),
                                    ],
                                  ),
                                  const SizedBox(height: 8),
                                  Wrap(
                                    spacing: 12,
                                    runSpacing: 6,
                                    children: row.entries
                                        .where((e) => e.key != 'name' && e.key != 'department' && e.key != 'status')
                                        .map((e) {
                                      return RichText(
                                        text: TextSpan(
                                          style: GoogleFonts.plusJakartaSans(fontSize: 12, color: HrColors.navy),
                                          children: [
                                            TextSpan(text: '${_formatHeader(e.key)}: ', style: const TextStyle(color: HrColors.slate, fontWeight: FontWeight.w600)),
                                            TextSpan(text: '${e.value ?? "—"}', style: const TextStyle(fontWeight: FontWeight.w700)),
                                          ],
                                        ),
                                      );
                                    }).toList(),
                                  ),
                                ],
                              ),
                            );
                          },
                        ),
                      ),
          ),
        ],
      ),
    );
  }
}
