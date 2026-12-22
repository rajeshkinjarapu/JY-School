import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../services/api_service.dart';

class FeeInstallmentReportScreen extends StatefulWidget {
  const FeeInstallmentReportScreen({super.key});

  @override
  State<FeeInstallmentReportScreen> createState() => _FeeInstallmentReportScreenState();
}

class _FeeInstallmentReportScreenState extends State<FeeInstallmentReportScreen> {
  bool _loading = true;
  List<dynamic> _students = [];
  List<dynamic> _structures = [];
  List<dynamic> _payments = [];
  List<dynamic> _classes = [];
  List<dynamic> _filtered = [];

  String _selectedClassId = 'ALL';
  String _paymentFilter = 'all'; // all, zero, partial, full
  String _search = '';

  final _currency = NumberFormat.currency(symbol: '₹', decimalDigits: 0, locale: 'en_IN');

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() => _loading = true);
    final results = await Future.wait([
      ApiService.getAllStudents(),
      ApiService.getFeeStructures(),
      ApiService.getFeePayments(),
      ApiService.getClasses(),
    ]);
    if (mounted) {
      setState(() {
        _students   = results[0]['success'] ? (results[0]['data'] ?? []) : [];
        _structures = results[1]['success'] ? (results[1]['data'] ?? []) : [];
        _payments   = results[2]['success'] ? (results[2]['data'] ?? []) : [];
        _classes    = results[3]['success'] ? (results[3]['data'] ?? []) : [];
        _loading = false;
        _buildReport();
      });
    }
  }

  void _buildReport() {
    // Compute per-student totals
    final Map<String, Map<String, dynamic>> studentMap = {};

    for (final s in _students) {
      final id = s['id']?.toString() ?? '';
      if (id.isEmpty) continue;
      
      final user = s['user'] ?? {};
      String name = user['name']?.toString() ?? '';
      if (name.isEmpty) {
        name = '${s['firstName'] ?? ''} ${s['lastName'] ?? ''}'.trim();
      }
      if (name.isEmpty) name = 'Unknown Student';
      
      final classId = s['class']?['id']?.toString() ?? '';
      final className = '${s['class']?['className'] ?? s['class']?['name'] ?? ''} ${s['class']?['section'] ?? ''}'.trim();

      // Total fee from structures for this student's class
      double totalFee = 0;
      for (final st in _structures) {
        final structClassId = st['class']?['id']?.toString() ?? st['classId']?.toString();
        final structStudentId = st['student']?['id']?.toString() ?? st['studentId']?.toString();
        if (structClassId == classId || structStudentId == id) {
          totalFee += double.tryParse(st['amount']?.toString() ?? '0') ?? 0;
        }
      }

      // Payments for this student
      final studentPayments = _payments.where((p) => p['student']?['id']?.toString() == id || p['studentId']?.toString() == id).toList();
      double totalPaid = 0;
      for (final p in studentPayments) {
        totalPaid += double.tryParse(p['amountPaid']?.toString() ?? '0') ?? 0;
      }

      studentMap[id] = {
        'id': id,
        'name': name,
        'classId': classId,
        'className': className,
        'totalFee': totalFee,
        'totalPaid': totalPaid,
        'balance': totalFee - totalPaid,
        'payments': studentPayments,
      };
    }

    var list = studentMap.values.toList();

    // Class filter
    if (_selectedClassId != 'ALL') {
      list = list.where((s) => s['classId'] == _selectedClassId).toList();
    }

    // Payment filter
    if (_paymentFilter == 'zero') {
      list = list.where((s) => (s['totalPaid'] as double) == 0).toList();
    } else if (_paymentFilter == 'partial') {
      list = list.where((s) {
        final paid = s['totalPaid'] as double;
        final total = s['totalFee'] as double;
        return paid > 0 && paid < total;
      }).toList();
    } else if (_paymentFilter == 'full') {
      list = list.where((s) {
        final paid = s['totalPaid'] as double;
        final total = s['totalFee'] as double;
        return total > 0 && paid >= total;
      }).toList();
    }

    // Search
    if (_search.isNotEmpty) {
      final q = _search.toLowerCase();
      list = list.where((s) => (s['name'] as String).toLowerCase().contains(q)).toList();
    }

    // Sort by name
    list.sort((a, b) => (a['name'] as String).compareTo(b['name'] as String));

    setState(() => _filtered = list);
  }

  @override
  Widget build(BuildContext context) {
    // Summary totals
    double totalFeeSum = 0, totalPaidSum = 0;
    for (final s in _filtered) {
      totalFeeSum += s['totalFee'] as double;
      totalPaidSum += s['totalPaid'] as double;
    }
    final totalBalance = totalFeeSum - totalPaidSum;

    return Scaffold(
      backgroundColor: const Color(0xFFF1F5F9),
      appBar: AppBar(
        title: Text('Payment Installment Log', style: GoogleFonts.outfit(fontWeight: FontWeight.bold, fontSize: 19, color: Colors.white)),
        iconTheme: const IconThemeData(color: Colors.white),
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(colors: [Color(0xFF00114F), Color(0xFF000A30)], begin: Alignment.topLeft, end: Alignment.bottomRight),
          ),
        ),
        elevation: 0,
        actions: [
          IconButton(icon: const Icon(Icons.refresh_rounded), onPressed: _loadData),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: Color(0xFF00114F)))
          : Column(
              children: [
                // Unified Summary & Filter Panel
                Container(
                  color: Colors.white,
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
                  child: Column(
                    children: [
                      // Premium 3-Column KPI Strip with Overall Progress
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                        decoration: BoxDecoration(
                          gradient: const LinearGradient(
                            colors: [Color(0xFFF8FAFC), Color(0xFFEEF2FF)],
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                          ),
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Column(
                          children: [
                            Row(
                              children: [
                                _summaryChip('TOTAL', _currency.format(totalFeeSum), const Color(0xFF00114F)),
                                Container(width: 1, height: 32, color: const Color(0xFFCBD5E1)),
                                _summaryChip('COLLECTED', _currency.format(totalPaidSum), const Color(0xFF059669)),
                                Container(width: 1, height: 32, color: const Color(0xFFCBD5E1)),
                                _summaryChip('DUE', _currency.format(totalBalance), const Color(0xFFE11D48)),
                              ],
                            ),
                            const SizedBox(height: 10),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(6),
                              child: LinearProgressIndicator(
                                value: totalFeeSum > 0 ? (totalPaidSum / totalFeeSum).clamp(0.0, 1.0) : 0.0,
                                minHeight: 6,
                                backgroundColor: const Color(0xFFE2E8F0),
                                valueColor: const AlwaysStoppedAnimation<Color>(Color(0xFF059669)),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 10),
                      // Search
                      TextField(
                        onChanged: (v) { _search = v; _buildReport(); },
                        style: GoogleFonts.poppins(fontSize: 13),
                        decoration: InputDecoration(
                          hintText: 'Search student name...',
                          hintStyle: GoogleFonts.poppins(color: const Color(0xFF94A3B8), fontSize: 12.5),
                          prefixIcon: const Icon(Icons.search_rounded, color: Color(0xFF64748B), size: 20),
                          filled: true,
                          fillColor: const Color(0xFFF1F5F9),
                          border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
                          focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: Color(0xFF00114F), width: 1.4)),
                          contentPadding: const EdgeInsets.symmetric(vertical: 10, horizontal: 12),
                          isDense: true,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Row(children: [
                        Expanded(child: _filterDropdown<String>(
                          value: _selectedClassId,
                          items: [
                            const DropdownMenuItem(value: 'ALL', child: Text('All Classes')),
                            ..._classes.map((c) => DropdownMenuItem(
                              value: c['id']?.toString() ?? '',
                              child: Text('${c['name'] ?? c['className'] ?? ''} ${c['section'] ?? ''}'.trim()),
                            )),
                          ],
                          onChanged: (v) { setState(() => _selectedClassId = v ?? 'ALL'); _buildReport(); },
                        )),
                        const SizedBox(width: 8),
                        Expanded(child: _filterDropdown<String>(
                          value: _paymentFilter,
                          items: const [
                            DropdownMenuItem(value: 'all', child: Text('All Status')),
                            DropdownMenuItem(value: 'zero', child: Text('Unpaid')),
                            DropdownMenuItem(value: 'partial', child: Text('Partial')),
                            DropdownMenuItem(value: 'full', child: Text('Fully Paid')),
                          ],
                          onChanged: (v) { setState(() => _paymentFilter = v ?? 'all'); _buildReport(); },
                        )),
                      ]),
                    ],
                  ),
                ),
                const Divider(height: 1, color: Color(0xFFE2E8F0)),
                // Count bar
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 10, 16, 4),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        '${_filtered.length} Students',
                        style: GoogleFonts.poppins(fontSize: 12, fontWeight: FontWeight.w700, color: const Color(0xFF475569)),
                      ),
                      if (totalFeeSum > 0)
                        Text(
                          '${((totalPaidSum / totalFeeSum) * 100).toStringAsFixed(1)}% Collected',
                          style: GoogleFonts.poppins(fontSize: 11.5, fontWeight: FontWeight.w700, color: const Color(0xFF059669)),
                        ),
                    ],
                  ),
                ),
                // List
                Expanded(
                  child: _filtered.isEmpty
                      ? Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                          const Icon(Icons.assignment_outlined, size: 58, color: Color(0xFFCBD5E1)),
                          const SizedBox(height: 10),
                          Text('No students found', style: GoogleFonts.outfit(color: const Color(0xFF64748B), fontSize: 16, fontWeight: FontWeight.w600)),
                        ]))
                      : ListView.builder(
                          padding: EdgeInsets.fromLTRB(16, 8, 16, 20 + MediaQuery.of(context).padding.bottom),
                          itemCount: _filtered.length,
                          itemBuilder: (ctx, i) => _buildStudentCard(_filtered[i]),
                        ),
                ),
              ],
            ),
    );
  }

  Widget _buildStudentCard(Map<String, dynamic> student) {
    final name = student['name'] as String;
    final className = student['className'] as String;
    final totalFee = student['totalFee'] as double;
    final totalPaid = student['totalPaid'] as double;
    final balance = student['balance'] as double;
    final payments = student['payments'] as List<dynamic>;

    final isFullPaid = totalFee > 0 && totalPaid >= totalFee;
    final hasNoPayment = totalPaid == 0;

    Color statusColor = const Color(0xFFD97706);
    Color statusBg = const Color(0xFFFFFBEB);
    String statusLabel = 'PARTIAL';
    if (isFullPaid) {
      statusColor = const Color(0xFF059669);
      statusBg = const Color(0xFFECFDF5);
      statusLabel = 'PAID';
    } else if (hasNoPayment) {
      statusColor = const Color(0xFFE11D48);
      statusBg = const Color(0xFFFFF1F2);
      statusLabel = 'UNPAID';
    }

    final pct = totalFee > 0 ? (totalPaid / totalFee).clamp(0.0, 1.0) : 0.0;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(color: const Color(0xFF0F172A).withOpacity(0.04), blurRadius: 10, offset: const Offset(0, 4)),
        ],
      ),
      child: Theme(
        data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
        child: ExpansionTile(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
          collapsedShape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
          tilePadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
          iconColor: const Color(0xFF00114F),
          collapsedIconColor: const Color(0xFF94A3B8),
          title: Row(
            children: [
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  color: statusBg,
                  borderRadius: BorderRadius.circular(13),
                  border: Border.all(color: statusColor.withOpacity(0.2)),
                ),
                alignment: Alignment.center,
                child: Text(
                  name.isNotEmpty ? name[0].toUpperCase() : 'S',
                  style: GoogleFonts.outfit(color: statusColor, fontWeight: FontWeight.w800, fontSize: 17),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      name,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.outfit(
                        fontWeight: FontWeight.w700,
                        fontSize: 14.5,
                        color: const Color(0xFF0F172A),
                        height: 1.15,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 1.5),
                          decoration: BoxDecoration(
                            color: const Color(0xFFF1F5F9),
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Text(
                            className.isEmpty ? 'Unknown' : className,
                            style: GoogleFonts.poppins(fontSize: 10.5, fontWeight: FontWeight.w600, color: const Color(0xFF475569)),
                          ),
                        ),
                        const SizedBox(width: 6),
                        Text(
                          '${(pct * 100).round()}%',
                          style: GoogleFonts.poppins(fontSize: 10.5, fontWeight: FontWeight.w700, color: statusColor),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 6),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  color: statusBg,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: statusColor.withOpacity(0.25)),
                ),
                child: Text(
                  statusLabel,
                  style: GoogleFonts.poppins(fontSize: 9.5, fontWeight: FontWeight.w800, color: statusColor, letterSpacing: 0.3),
                ),
              ),
            ],
          ),
          subtitle: Padding(
            padding: const EdgeInsets.only(top: 10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(6),
                  child: LinearProgressIndicator(
                    value: pct,
                    minHeight: 6,
                    backgroundColor: const Color(0xFFF1F5F9),
                    valueColor: AlwaysStoppedAnimation<Color>(statusColor),
                  ),
                ),
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      _miniMetric('Paid', _currency.format(totalPaid), const Color(0xFF059669)),
                      _miniMetric('Due', _currency.format(balance), const Color(0xFFE11D48)),
                      _miniMetric('Total', _currency.format(totalFee), const Color(0xFF0F172A)),
                    ],
                  ),
                ),
              ],
            ),
          ),
          children: [
            if (payments.isEmpty)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
                child: Text('No payment records yet.', style: GoogleFonts.poppins(color: const Color(0xFF94A3B8), fontSize: 12.5)),
              )
            else
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 0, 14, 14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Divider(height: 12, color: Color(0xFFE2E8F0)),
                    Text(
                      'Installment History (${payments.length})',
                      style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 13, color: const Color(0xFF0F172A)),
                    ),
                    const SizedBox(height: 8),
                    ...payments.asMap().entries.map((entry) {
                      final idx = entry.key + 1;
                      final p = entry.value;
                      final amt = double.tryParse(p['amountPaid']?.toString() ?? '0') ?? 0;
                      final method = p['paymentMethod']?.toString() ?? p['method']?.toString() ?? 'CASH';
                      final date = p['paymentDate']?.toString() ?? p['createdAt']?.toString() ?? '';
                      final dateStr = date.isNotEmpty ? date.split('T')[0] : 'N/A';
                      return Container(
                        margin: const EdgeInsets.only(bottom: 7),
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF8FAFC),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 26,
                              height: 26,
                              decoration: BoxDecoration(
                                color: const Color(0xFF00114F).withOpacity(0.1),
                                shape: BoxShape.circle,
                              ),
                              alignment: Alignment.center,
                              child: Text(
                                '$idx',
                                style: GoogleFonts.outfit(color: const Color(0xFF00114F), fontWeight: FontWeight.bold, fontSize: 12),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    _currency.format(amt),
                                    style: GoogleFonts.outfit(fontWeight: FontWeight.w800, fontSize: 14, color: const Color(0xFF0F172A)),
                                  ),
                                  Text(
                                    '$method  •  $dateStr',
                                    style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF64748B)),
                                  ),
                                ],
                              ),
                            ),
                            const Icon(Icons.verified_rounded, color: Color(0xFF059669), size: 18),
                          ],
                        ),
                      );
                    }),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _miniMetric(String label, String value, Color color) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: GoogleFonts.poppins(fontSize: 9.5, fontWeight: FontWeight.w600, color: const Color(0xFF64748B))),
        Text(value, style: GoogleFonts.outfit(fontSize: 12.5, fontWeight: FontWeight.w800, color: color)),
      ],
    );
  }

  Widget _summaryChip(String label, String value, Color color) {
    return Expanded(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 6),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Text(label, style: GoogleFonts.poppins(fontSize: 9.5, color: const Color(0xFF64748B), fontWeight: FontWeight.w700, letterSpacing: 0.4)),
            const SizedBox(height: 2),
            FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(value, style: GoogleFonts.outfit(fontSize: 14.5, color: color, fontWeight: FontWeight.w800)),
            ),
          ],
        ),
      ),
    );
  }

  Widget _filterDropdown<T>({required T value, required List<DropdownMenuItem<T>> items, required ValueChanged<T?> onChanged}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10),
      decoration: BoxDecoration(color: const Color(0xFFF1F5F9), borderRadius: BorderRadius.circular(12)),
      child: DropdownButtonHideUnderline(
        child: DropdownButton<T>(
          value: value,
          items: items,
          onChanged: onChanged,
          isExpanded: true,
          isDense: true,
          style: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF1E293B), fontWeight: FontWeight.w600),
          dropdownColor: Colors.white,
          icon: const Icon(Icons.keyboard_arrow_down_rounded, size: 18, color: Color(0xFF64748B)),
        ),
      ),
    );
  }
}
