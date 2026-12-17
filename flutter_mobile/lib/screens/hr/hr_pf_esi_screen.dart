import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import '../../services/api_service.dart';
import 'hr_ui_helpers.dart';

class HrPfEsiScreen extends StatefulWidget {
  const HrPfEsiScreen({super.key});

  @override
  State<HrPfEsiScreen> createState() => _HrPfEsiScreenState();
}

class _HrPfEsiScreenState extends State<HrPfEsiScreen> {
  bool _isLoading = true;
  int _month = DateTime.now().month;
  int _year = DateTime.now().year;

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
  List<dynamic> _rows = [];

  @override
  void initState() {
    super.initState();
    _loadReport();
  }

  Future<void> _loadReport() async {
    if (mounted) setState(() => _isLoading = true);
    final res = await ApiService.getHrPfEsiReport(month: _month, year: _year);
    if (!mounted) return;
    if (res['success'] == true && res['data'] is Map) {
      final data = Map<String, dynamic>.from(res['data'] as Map);
      setState(() {
        if (data['config'] is Map) {
          _config = Map<String, dynamic>.from(data['config'] as Map);
        }
        _rows = data['rows'] is List ? List<dynamic>.from(data['rows']) : [];
        _isLoading = false;
      });
    } else {
      setState(() {
        _rows = [];
        _isLoading = false;
      });
      hrShowSnack(context, res['message']?.toString() ?? 'Failed to load PF/ESI report', isError: true);
    }
  }

  double _sumField(String key) {
    double total = 0;
    for (final r in _rows) {
      if (r is Map && r[key] is num) {
        total += (r[key] as num).toDouble();
      } else if (r is Map && r[key] != null) {
        total += double.tryParse(r[key].toString()) ?? 0;
      }
    }
    return total;
  }

  Future<void> _openRulesModal() async {
    bool pfEnabled = _config['pfEnabled'] != false;
    bool esiEnabled = _config['esiEnabled'] != false;
    final pfEmpCtrl = TextEditingController(text: (_config['pfEmployeePercent'] ?? 12).toString());
    final pfEmprCtrl = TextEditingController(text: (_config['pfEmployerPercent'] ?? 12).toString());
    final esiEmpCtrl = TextEditingController(text: (_config['esiEmployeePercent'] ?? 0.75).toString());
    final esiEmprCtrl = TextEditingController(text: (_config['esiEmployerPercent'] ?? 3.25).toString());
    final ceilingCtrl = TextEditingController(text: (_config['esiWageCeiling'] ?? 21000).toString());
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
                  Text('PF & ESI Statutory Rules', style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w700, color: HrColors.navy)),
                  const SizedBox(height: 10),
                  SwitchListTile.adaptive(
                    contentPadding: EdgeInsets.zero,
                    title: Text('Enable Provident Fund (PF)', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                    value: pfEnabled,
                    activeColor: HrColors.indigo,
                    onChanged: (v) => setModalState(() => pfEnabled = v),
                  ),
                  Row(
                    children: [
                      Expanded(child: TextField(controller: pfEmpCtrl, keyboardType: TextInputType.number, decoration: hrInputDecoration('PF Emp %'))),
                      const SizedBox(width: 10),
                      Expanded(child: TextField(controller: pfEmprCtrl, keyboardType: TextInputType.number, decoration: hrInputDecoration('PF Empr %'))),
                    ],
                  ),
                  const SizedBox(height: 10),
                  SwitchListTile.adaptive(
                    contentPadding: EdgeInsets.zero,
                    title: Text('Enable ESI Statutory', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                    value: esiEnabled,
                    activeColor: HrColors.indigo,
                    onChanged: (v) => setModalState(() => esiEnabled = v),
                  ),
                  Row(
                    children: [
                      Expanded(child: TextField(controller: esiEmpCtrl, keyboardType: TextInputType.number, decoration: hrInputDecoration('ESI Emp %'))),
                      const SizedBox(width: 10),
                      Expanded(child: TextField(controller: esiEmprCtrl, keyboardType: TextInputType.number, decoration: hrInputDecoration('ESI Empr %'))),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextField(controller: ceilingCtrl, keyboardType: TextInputType.number, decoration: hrInputDecoration('ESI Wage Ceiling (₹)')),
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
                            payload['pfEnabled'] = pfEnabled;
                            payload['esiEnabled'] = esiEnabled;
                            payload['pfEmployeePercent'] = double.tryParse(pfEmpCtrl.text.trim()) ?? 12;
                            payload['pfEmployerPercent'] = double.tryParse(pfEmprCtrl.text.trim()) ?? 12;
                            payload['esiEmployeePercent'] = double.tryParse(esiEmpCtrl.text.trim()) ?? 0.75;
                            payload['esiEmployerPercent'] = double.tryParse(esiEmprCtrl.text.trim()) ?? 3.25;
                            payload['esiWageCeiling'] = double.tryParse(ceilingCtrl.text.trim()) ?? 21000;
                            final res = await ApiService.updateHrStatutoryConfig(payload);
                            if (!ctx.mounted) return;
                            setModalState(() => saving = false);
                            if (res['success'] == true) {
                              Navigator.of(ctx).pop();
                              hrShowSnack(context, 'Statutory rules updated');
                              _loadReport();
                            } else {
                              hrShowSnack(context, res['message']?.toString() ?? 'Failed to save', isError: true);
                            }
                          },
                    icon: const Icon(Icons.save_rounded, size: 18),
                    label: Text(saving ? 'Saving...' : 'Save Statutory Rules', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    pfEmpCtrl.dispose();
    pfEmprCtrl.dispose();
    esiEmpCtrl.dispose();
    esiEmprCtrl.dispose();
    ceilingCtrl.dispose();
  }

  Future<void> _exportChallanPdf() async {
    final doc = pw.Document();
    doc.addPage(
      pw.MultiPage(
        pageFormat: PdfPageFormat.a4.landscape,
        margin: const pw.EdgeInsets.all(22),
        build: (_) => [
          pw.Text(
            'PF & ESI Statutory Challan Report — ${hrMonthName(_month)} $_year',
            style: pw.TextStyle(fontSize: 16, fontWeight: pw.FontWeight.bold),
          ),
          pw.SizedBox(height: 10),
          pw.TableHelper.fromTextArray(
            headerStyle: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 8.5, color: PdfColors.white),
            headerDecoration: const pw.BoxDecoration(color: PdfColors.indigo),
            cellStyle: const pw.TextStyle(fontSize: 8.5),
            headers: ['Code', 'Staff Name', 'Basic', 'Gross', 'PF Emp', 'PF Empr', 'ESI Emp', 'ESI Empr', 'Total Challan'],
            data: _rows.whereType<Map>().map((r) {
              final esiOk = r['esiEligible'] == true;
              return [
                (r['employeeCode'] ?? '-').toString(),
                (r['name'] ?? '-').toString(),
                'Rs.${r['basicSalary'] ?? 0}',
                'Rs.${r['grossSalary'] ?? 0}',
                'Rs.${r['pfEmployee'] ?? 0}',
                'Rs.${r['pfEmployer'] ?? 0}',
                esiOk ? 'Rs.${r['esiEmployee'] ?? 0}' : 'Exempt',
                esiOk ? 'Rs.${r['esiEmployer'] ?? 0}' : 'Exempt',
                'Rs.${r['totalStatutory'] ?? 0}',
              ];
            }).toList(),
          ),
        ],
      ),
    );
    await Printing.layoutPdf(onLayout: (_) async => doc.save(), name: 'pf_esi_${_month}_$_year.pdf');
  }

  @override
  Widget build(BuildContext context) {
    final totalPf = _sumField('totalPf');
    final totalEsi = _sumField('totalEsi');
    final grandTotal = _sumField('totalStatutory');
    final esiEligibleCount = _rows.where((r) => r is Map && r['esiEligible'] == true).length;

    return Scaffold(
      backgroundColor: HrColors.bg,
      appBar: HrAppBar(
        title: 'PF & ESI Compliance',
        subtitle: '${hrMonthName(_month)} $_year Challan',
        actions: [
          IconButton(tooltip: 'Statutory Rules', icon: const Icon(Icons.tune_rounded), onPressed: _openRulesModal),
          IconButton(tooltip: 'Challan PDF', icon: const Icon(Icons.picture_as_pdf_outlined), onPressed: _exportChallanPdf),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _loadReport,
        color: HrColors.indigo,
        child: _isLoading
            ? const Center(child: CircularProgressIndicator(color: HrColors.indigo))
            : ListView(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: HrColors.border),
                          ),
                          child: DropdownButtonHideUnderline(
                            child: DropdownButton<int>(
                              value: _month,
                              isExpanded: true,
                              items: List.generate(
                                12,
                                (i) => DropdownMenuItem(value: i + 1, child: Text(hrMonthName(i + 1))),
                              ),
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
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: HrColors.border),
                          ),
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
                        label: 'Covered Staff',
                        value: '${_rows.length}',
                        subtitle: 'Salary slips generated',
                        icon: Icons.groups_rounded,
                        color: HrColors.indigo,
                      ),
                      HrKpiTile(
                        label: 'Total PF',
                        value: hrFormatCurrency(totalPf),
                        subtitle: 'Emp ${_config['pfEmployeePercent']}% + Empr ${_config['pfEmployerPercent']}%',
                        icon: Icons.savings_outlined,
                        color: HrColors.emerald,
                      ),
                      HrKpiTile(
                        label: 'ESI ($esiEligibleCount Staff)',
                        value: hrFormatCurrency(totalEsi),
                        subtitle: 'Ceiling ${hrFormatCurrency(_config['esiWageCeiling'])}',
                        icon: Icons.health_and_safety_outlined,
                        color: HrColors.sky,
                      ),
                      HrKpiTile(
                        label: 'Total Challan',
                        value: hrFormatCurrency(grandTotal),
                        subtitle: 'Net statutory payable',
                        icon: Icons.account_balance_rounded,
                        color: HrColors.violet,
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  if (_rows.isEmpty)
                    const HrEmptyState(
                      icon: Icons.receipt_long_outlined,
                      title: 'No payroll slips for this period',
                      subtitle: 'Generate monthly salaries in HR Payroll first to compute PF & ESI challans.',
                    )
                  else
                    ..._rows.whereType<Map>().map((r) {
                      final esiOk = r['esiEligible'] == true;
                      return Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: HrColors.border),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    (r['name'] ?? 'Staff').toString(),
                                    style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 15, color: HrColors.navy),
                                  ),
                                ),
                                HrStatusBadge(
                                  'Challan: ${hrFormatCurrency(r['totalStatutory'])}',
                                  color: HrColors.indigo,
                                ),
                              ],
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${r['employeeCode'] ?? ''} • Basic ${hrFormatCurrency(r['basicSalary'])} • Gross ${hrFormatCurrency(r['grossSalary'])}',
                              style: GoogleFonts.plusJakartaSans(fontSize: 12, color: HrColors.slate),
                            ),
                            const SizedBox(height: 8),
                            Row(
                              children: [
                                Expanded(
                                  child: _miniMetric('PF (Emp / Empr)', '${hrFormatCurrency(r['pfEmployee'])} / ${hrFormatCurrency(r['pfEmployer'])}'),
                                ),
                                Expanded(
                                  child: _miniMetric(
                                    'ESI (Emp / Empr)',
                                    esiOk
                                        ? '${hrFormatCurrency(r['esiEmployee'])} / ${hrFormatCurrency(r['esiEmployer'])}'
                                        : 'Exempt',
                                  ),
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

  Widget _miniMetric(String label, String val) {
    return Container(
      margin: const EdgeInsets.only(right: 6),
      padding: const EdgeInsets.all(8),
      decoration: BoxDecoration(color: HrColors.bg, borderRadius: BorderRadius.circular(10)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: GoogleFonts.plusJakartaSans(fontSize: 10, color: HrColors.slate, fontWeight: FontWeight.w600)),
          const SizedBox(height: 2),
          Text(val, style: GoogleFonts.outfit(fontSize: 12.5, fontWeight: FontWeight.w700, color: HrColors.navy)),
        ],
      ),
    );
  }
}
