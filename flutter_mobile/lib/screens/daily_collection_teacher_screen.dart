import 'dart:io';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:path_provider/path_provider.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import '../config/branding.dart';
import '../services/api_service.dart';

enum _DatePreset { today, yesterday, last7Days, thisMonth, custom }

enum _ViewMode { grouped, flat }

class _DailyPaymentItem {
  final String id;
  final String receiptNo;
  final String studentId;
  final String rollNo;
  final String studentName;
  final String fatherName;
  final String phone;
  final String classId;
  final String className;
  final String teacherKey;
  final String teacherName;
  final String teacherPhone;
  final String teacherEmpId;
  final String teacherPhoto;
  final String feeCategory;
  final double amountPaid;
  final String method;
  final String status;
  final double balanceDue;
  final String localDateKey;
  final String displayDate;
  final String displayTime;
  final int sortTimestamp;

  const _DailyPaymentItem({
    required this.id,
    required this.receiptNo,
    required this.studentId,
    required this.rollNo,
    required this.studentName,
    required this.fatherName,
    required this.phone,
    required this.classId,
    required this.className,
    required this.teacherKey,
    required this.teacherName,
    required this.teacherPhone,
    required this.teacherEmpId,
    required this.teacherPhoto,
    required this.feeCategory,
    required this.amountPaid,
    required this.method,
    required this.status,
    required this.balanceDue,
    required this.localDateKey,
    required this.displayDate,
    required this.displayTime,
    required this.sortTimestamp,
  });
}

class _TeacherCollectionGroup {
  final String teacherKey;
  final String teacherName;
  final String teacherPhone;
  final String teacherEmpId;
  final String teacherPhoto;
  final List<String> classNames;
  final List<_DailyPaymentItem> rows;
  final double totalCollected;
  final double cashAmount;
  final double upiAmount;
  final double otherAmount;
  final int uniqueStudentCount;
  final int pendingCount;

  const _TeacherCollectionGroup({
    required this.teacherKey,
    required this.teacherName,
    required this.teacherPhone,
    required this.teacherEmpId,
    required this.teacherPhoto,
    required this.classNames,
    required this.rows,
    required this.totalCollected,
    required this.cashAmount,
    required this.upiAmount,
    required this.otherAmount,
    required this.uniqueStudentCount,
    required this.pendingCount,
  });
}

class _RecentDateStat {
  final String dateKey;
  final int count;
  final double amount;

  const _RecentDateStat({
    required this.dateKey,
    required this.count,
    required this.amount,
  });
}

class DailyCollectionTeacherScreen extends StatefulWidget {
  const DailyCollectionTeacherScreen({super.key});

  @override
  State<DailyCollectionTeacherScreen> createState() =>
      _DailyCollectionTeacherScreenState();
}

class _DailyCollectionTeacherScreenState
    extends State<DailyCollectionTeacherScreen> {
  final NumberFormat _currency = NumberFormat.currency(
    locale: 'en_IN',
    symbol: '₹',
    decimalDigits: 0,
  );
  final TextEditingController _searchCtrl = TextEditingController();

  bool _isLoading = true;
  bool _isExporting = false;
  String? _errorMessage;

  List<dynamic> _students = [];
  List<dynamic> _classes = [];
  List<dynamic> _structures = [];
  List<dynamic> _payments = [];

  List<_DailyPaymentItem> _allEnriched = [];
  List<_RecentDateStat> _recentDates = [];
  List<Map<String, String>> _teacherOptions = [];

  late String _todayStr;
  late String _fromDate;
  late String _toDate;
  _DatePreset _datePreset = _DatePreset.today;
  _ViewMode _viewMode = _ViewMode.grouped;

  String _searchTerm = '';
  String _selectedTeacherKey = 'ALL';
  String _methodFilter = 'ALL';
  String _statusFilter = 'ALL';
  final Map<String, bool> _collapsedTeachers = {};

  @override
  void initState() {
    super.initState();
    _todayStr = _toLocalYMD(DateTime.now());
    _fromDate = _todayStr;
    _toDate = _todayStr;
    _fetchData();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  String _toLocalYMD(DateTime d) {
    final yyyy = d.year.toString().padLeft(4, '0');
    final mm = d.month.toString().padLeft(2, '0');
    final dd = d.day.toString().padLeft(2, '0');
    return '$yyyy-$mm-$dd';
  }

  String _formatReadableDate(String ymd) {
    final parsed = DateTime.tryParse('${ymd}T00:00:00');
    if (parsed == null) return ymd;
    return DateFormat('dd MMM yyyy').format(parsed);
  }

  DateTime _getEffectivePaymentDate(dynamic p) {
    final rawPay = p['paymentDate']?.toString();
    final rawCreated = p['createdAt']?.toString();
    DateTime? parsed = rawPay != null && rawPay.isNotEmpty
        ? DateTime.tryParse(rawPay)?.toLocal()
        : null;
    if (parsed == null || parsed.year < 2000) {
      parsed = rawCreated != null && rawCreated.isNotEmpty
          ? DateTime.tryParse(rawCreated)?.toLocal()
          : null;
    }
    return parsed ?? DateTime.now();
  }

  String _normalizeMethodBucket(String method) {
    final m = method.toUpperCase();
    if (m.contains('CASH')) return 'CASH';
    if (m.contains('UPI') || m.contains('PHONEPE') || m.contains('GPAY')) {
      return 'UPI';
    }
    return 'OTHER';
  }

  Future<void> _fetchData() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final results = await Future.wait([
        ApiService.getFeePayments(),
        ApiService.getClasses(),
        ApiService.getAllStudents(),
        ApiService.getFeeStructures(),
      ]);

      if (!mounted) return;

      final paymentsRes = results[0];
      final classesRes = results[1];
      final studentsRes = results[2];
      final structuresRes = results[3];

      if (paymentsRes['success'] == true || classesRes['success'] == true) {
        setState(() {
          _payments = paymentsRes['success'] == true
              ? (paymentsRes['data'] as List<dynamic>? ?? [])
              : [];
          _classes = classesRes['success'] == true
              ? (classesRes['data'] as List<dynamic>? ?? [])
              : [];
          _students = studentsRes['success'] == true
              ? (studentsRes['data'] as List<dynamic>? ?? [])
              : [];
          _structures = structuresRes['success'] == true
              ? (structuresRes['data'] as List<dynamic>? ?? [])
              : [];
          _buildEnrichedData();
          _isLoading = false;
        });
      } else {
        setState(() {
          _errorMessage = paymentsRes['message']?.toString() ??
              'Failed to load daily collection data';
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _errorMessage = 'Network error while loading fee report: $e';
          _isLoading = false;
        });
      }
    }
  }

  void _buildEnrichedData() {
    final Map<String, Map<String, dynamic>> studentsById = {};
    for (final s in _students) {
      if (s is Map && s['id'] != null) {
        studentsById[s['id'].toString()] = Map<String, dynamic>.from(s);
      }
    }

    final Map<String, Map<String, dynamic>> classesById = {};
    final Map<String, Map<String, dynamic>> classesByNameSec = {};
    for (final c in _classes) {
      if (c is Map) {
        final cMap = Map<String, dynamic>.from(c);
        if (cMap['id'] != null) {
          classesById[cMap['id'].toString()] = cMap;
        }
        final nameKey =
            '${(cMap['name'] ?? '').toString().trim().toLowerCase()}|${(cMap['section'] ?? '').toString().trim().toLowerCase()}';
        if (nameKey != '|') {
          classesByNameSec[nameKey] = cMap;
        }
      }
    }

    final Map<String, double> classFeeMap = {};
    final Map<String, double> studentFeeMap = {};
    for (final st in _structures) {
      if (st is Map) {
        final amt = double.tryParse(st['amount']?.toString() ?? '0') ?? 0;
        final cId = st['classId']?.toString() ?? st['class']?['id']?.toString();
        final sId =
            st['studentId']?.toString() ?? st['student']?['id']?.toString();
        if (cId != null && cId.isNotEmpty) {
          classFeeMap[cId] = (classFeeMap[cId] ?? 0) + amt;
        }
        if (sId != null && sId.isNotEmpty) {
          studentFeeMap[sId] = (studentFeeMap[sId] ?? 0) + amt;
        }
      }
    }

    final Map<String, double> studentPaidMap = {};
    for (final p in _payments) {
      if (p is Map) {
        final status = (p['status'] ?? '').toString().toUpperCase();
        if (status == 'PAID' || status == 'PARTIAL') {
          final sId =
              (p['studentId'] ?? p['student']?['id'] ?? '').toString();
          if (sId.isNotEmpty) {
            final amt = double.tryParse(p['amountPaid']?.toString() ?? '0') ?? 0;
            studentPaidMap[sId] = (studentPaidMap[sId] ?? 0) + amt;
          }
        }
      }
    }

    final Map<String, _RecentDateStat> dateTotals = {};
    final List<_DailyPaymentItem> enriched = [];

    for (final p in _payments) {
      if (p is! Map) continue;
      final sId = (p['studentId'] ?? p['student']?['id'] ?? '').toString();
      final studFromList = studentsById[sId];
      final studInline = p['student'] is Map
          ? Map<String, dynamic>.from(p['student'])
          : <String, dynamic>{};
      final studObj = studFromList ?? studInline;

      final paymentClass = studInline['class'] is Map
          ? Map<String, dynamic>.from(studInline['class'])
          : (studObj['class'] is Map
              ? Map<String, dynamic>.from(studObj['class'])
              : null);

      final rawClassId =
          (studObj['classId'] ?? paymentClass?['id'] ?? '').toString();
      Map<String, dynamic>? classObj =
          rawClassId.isNotEmpty ? classesById[rawClassId] : null;
      if (classObj == null && paymentClass != null) {
        final nKey =
            '${(paymentClass['name'] ?? '').toString().trim().toLowerCase()}|${(paymentClass['section'] ?? '').toString().trim().toLowerCase()}';
        classObj = classesByNameSec[nKey] ?? paymentClass;
      }

      final resolvedClassId =
          (classObj?['id'] ?? rawClassId).toString();
      final rawCName = (classObj?['name'] ?? paymentClass?['name'] ?? '').toString().trim();
      final rawCSec = (classObj?['section'] ?? paymentClass?['section'] ?? '').toString().trim();
      final className = rawCName.isNotEmpty
          ? (rawCSec.isNotEmpty ? '$rawCName - $rawCSec' : rawCName)
          : 'General';

      final teacherObjRaw = classObj?['classTeacher'] ?? paymentClass?['classTeacher'];
      final teacherObj = teacherObjRaw is Map
          ? Map<String, dynamic>.from(teacherObjRaw)
          : null;
      final teacherUser = teacherObj?['user'] is Map
          ? Map<String, dynamic>.from(teacherObj!['user'])
          : null;

      final teacherName =
          (teacherUser?['name'] ?? teacherObj?['name'] ?? 'Not Assigned')
              .toString()
              .trim();
      final teacherPhone =
          (teacherUser?['phone'] ?? teacherObj?['phone'] ?? '').toString().trim();
      final teacherEmpId = (teacherObj?['employeeId'] ?? '').toString().trim();
      final teacherPhoto = (teacherUser?['photoUrl'] ?? '').toString().trim();

      final teacherKey = teacherObj?['id'] != null
          ? teacherObj!['id'].toString()
          : (teacherName.isNotEmpty && teacherName != 'Not Assigned'
              ? 'name:${teacherName.toLowerCase()}'
              : 'UNASSIGNED');

      final studUser = (studInline['user'] is Map
              ? studInline['user']
              : studObj['user']) ??
          {};
      final studentName =
          (studUser['name'] ?? 'Student').toString().trim();
      final rollNo =
          (studInline['rollNo'] ?? studObj['rollNo'] ?? '-').toString();
      final fatherName =
          (studObj['fatherName'] ?? studInline['fatherName'] ?? '-').toString();
      final phone = (studObj['fatherPhone'] ??
              studUser['phone'] ??
              studInline['phone'] ??
              '-')
          .toString();

      final double totalExpected =
          (resolvedClassId.isNotEmpty ? (classFeeMap[resolvedClassId] ?? 0) : 0) +
              (studentFeeMap[sId] ?? 0);
      final double amountPaid =
          double.tryParse(p['amountPaid']?.toString() ?? '0') ?? 0;
      final double overallPaid = studentPaidMap[sId] ?? amountPaid;
      final double balanceDue =
          totalExpected > overallPaid ? (totalExpected - overallPaid) : 0;

      final effDate = _getEffectivePaymentDate(p);
      final localDateKey = _toLocalYMD(effDate);
      final displayDate = DateFormat('dd MMM yyyy').format(effDate);

      final createdParsed = p['createdAt'] != null
          ? DateTime.tryParse(p['createdAt'].toString())?.toLocal()
          : null;
      final timeSource = createdParsed ?? effDate;
      final displayTime = DateFormat('hh:mm a').format(timeSource);

      final prevStat = dateTotals[localDateKey];
      dateTotals[localDateKey] = _RecentDateStat(
        dateKey: localDateKey,
        count: (prevStat?.count ?? 0) + 1,
        amount: (prevStat?.amount ?? 0) + amountPaid,
      );

      enriched.add(
        _DailyPaymentItem(
          id: (p['id'] ?? '').toString(),
          receiptNo:
              (p['receiptNo'] ?? (p['id'] ?? '').toString().padRight(8).substring(0, 8))
                  .toString(),
          studentId: sId,
          rollNo: rollNo,
          studentName: studentName,
          fatherName: fatherName,
          phone: phone,
          classId: resolvedClassId,
          className: className,
          teacherKey: teacherKey,
          teacherName: teacherName.isEmpty ? 'Not Assigned' : teacherName,
          teacherPhone: teacherPhone,
          teacherEmpId: teacherEmpId,
          teacherPhoto: teacherPhoto,
          feeCategory:
              (p['feeStructure']?['name'] ?? 'School Fee').toString(),
          amountPaid: amountPaid,
          method: (p['method'] ?? 'CASH').toString(),
          status: (p['status'] ?? 'PAID').toString(),
          balanceDue: balanceDue,
          localDateKey: localDateKey,
          displayDate: displayDate,
          displayTime: displayTime,
          sortTimestamp: timeSource.millisecondsSinceEpoch,
        ),
      );
    }

    enriched.sort((a, b) => b.sortTimestamp.compareTo(a.sortTimestamp));

    final recentList = dateTotals.values.toList()
      ..sort((a, b) => b.dateKey.compareTo(a.dateKey));

    final Map<String, Map<String, String>> teacherOptMap = {};
    for (final c in _classes) {
      if (c is Map) {
        final t = c['classTeacher'];
        final key = (t is Map && t['id'] != null)
            ? t['id'].toString()
            : 'UNASSIGNED';
        final tName = (t is Map
                ? (t['user']?['name'] ?? t['name'] ?? 'Not Assigned')
                : 'Not Assigned')
            .toString();
        final clsLabel =
            '${c['name'] ?? ''}${(c['section'] ?? '').toString().isNotEmpty ? '-${c['section']}' : ''}';
        if (teacherOptMap.containsKey(key)) {
          final existing = teacherOptMap[key]!['classes'] ?? '';
          if (!existing.contains(clsLabel)) {
            teacherOptMap[key]!['classes'] = '$existing, $clsLabel';
          }
        } else {
          teacherOptMap[key] = {
            'key': key,
            'name': tName,
            'classes': clsLabel,
          };
        }
      }
    }

    final teacherOpts = teacherOptMap.values.toList()
      ..sort((a, b) {
        if (a['key'] == 'UNASSIGNED') return 1;
        if (b['key'] == 'UNASSIGNED') return -1;
        return (a['name'] ?? '').compareTo(b['name'] ?? '');
      });

    _allEnriched = enriched;
    _recentDates = recentList.take(6).toList();
    _teacherOptions = teacherOpts;
  }

  void _applyDatePreset(_DatePreset preset) {
    final now = DateTime.now();
    final today = _toLocalYMD(now);
    setState(() {
      _datePreset = preset;
      if (preset == _DatePreset.today) {
        _fromDate = today;
        _toDate = today;
      } else if (preset == _DatePreset.yesterday) {
        final yest = now.subtract(const Duration(days: 1));
        final yStr = _toLocalYMD(yest);
        _fromDate = yStr;
        _toDate = yStr;
      } else if (preset == _DatePreset.last7Days) {
        _fromDate = _toLocalYMD(now.subtract(const Duration(days: 6)));
        _toDate = today;
      } else if (preset == _DatePreset.thisMonth) {
        _fromDate = _toLocalYMD(DateTime(now.year, now.month, 1));
        _toDate = today;
      }
    });
  }

  void _shiftDay(int deltaDays) {
    final base = DateTime.tryParse('${_fromDate}T00:00:00');
    if (base == null) return;
    final next = base.add(Duration(days: deltaDays));
    final nextYMD = _toLocalYMD(next);
    final yestYMD = _toLocalYMD(DateTime.now().subtract(const Duration(days: 1)));
    setState(() {
      _fromDate = nextYMD;
      _toDate = nextYMD;
      if (nextYMD == _todayStr) {
        _datePreset = _DatePreset.today;
      } else if (nextYMD == yestYMD) {
        _datePreset = _DatePreset.yesterday;
      } else {
        _datePreset = _DatePreset.custom;
      }
    });
  }

  Future<void> _pickSingleDate() async {
    final initial =
        DateTime.tryParse('${_fromDate}T00:00:00') ?? DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: initial,
      firstDate: DateTime(2020),
      lastDate: DateTime.now().add(const Duration(days: 30)),
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: Color(0xFF4F46E5),
              onPrimary: Colors.white,
              surface: Colors.white,
              onSurface: Color(0xFF0F172A),
            ),
          ),
          child: child!,
        );
      },
    );
    if (picked != null) {
      final ymd = _toLocalYMD(picked);
      setState(() {
        _fromDate = ymd;
        _toDate = ymd;
        _datePreset = ymd == _todayStr ? _DatePreset.today : _DatePreset.custom;
      });
    }
  }

  Future<void> _pickDateRange() async {
    final startInit =
        DateTime.tryParse('${_fromDate}T00:00:00') ?? DateTime.now();
    final endInit =
        DateTime.tryParse('${_toDate}T00:00:00') ?? DateTime.now();
    final picked = await showDateRangePicker(
      context: context,
      firstDate: DateTime(2020),
      lastDate: DateTime.now().add(const Duration(days: 30)),
      initialDateRange: DateTimeRange(
        start: startInit.isBefore(endInit) ? startInit : endInit,
        end: startInit.isBefore(endInit) ? endInit : startInit,
      ),
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: Color(0xFF4F46E5),
              onPrimary: Colors.white,
              surface: Colors.white,
              onSurface: Color(0xFF0F172A),
            ),
          ),
          child: child!,
        );
      },
    );
    if (picked != null) {
      setState(() {
        _fromDate = _toLocalYMD(picked.start);
        _toDate = _toLocalYMD(picked.end);
        _datePreset = _DatePreset.custom;
      });
    }
  }

  List<_DailyPaymentItem> get _filteredRows {
    final start = _fromDate.compareTo(_toDate) <= 0 ? _fromDate : _toDate;
    final end = _fromDate.compareTo(_toDate) <= 0 ? _toDate : _fromDate;
    final term = _searchTerm.trim().toLowerCase();

    return _allEnriched.where((row) {
      if (row.localDateKey.compareTo(start) < 0) return false;
      if (row.localDateKey.compareTo(end) > 0) return false;
      if (_selectedTeacherKey != 'ALL' &&
          row.teacherKey != _selectedTeacherKey) {
        return false;
      }
      if (_methodFilter != 'ALL' &&
          row.method.toUpperCase() != _methodFilter.toUpperCase()) {
        return false;
      }
      if (_statusFilter != 'ALL' &&
          row.status.toUpperCase() != _statusFilter.toUpperCase()) {
        return false;
      }
      if (term.isNotEmpty) {
        final hit = row.studentName.toLowerCase().contains(term) ||
            row.rollNo.toLowerCase().contains(term) ||
            row.fatherName.toLowerCase().contains(term) ||
            row.phone.toLowerCase().contains(term) ||
            row.receiptNo.toLowerCase().contains(term) ||
            row.className.toLowerCase().contains(term) ||
            row.teacherName.toLowerCase().contains(term) ||
            row.feeCategory.toLowerCase().contains(term);
        if (!hit) return false;
      }
      return true;
    }).toList();
  }

  List<_TeacherCollectionGroup> _groupByTeacher(
      List<_DailyPaymentItem> rows) {
    final Map<String, List<_DailyPaymentItem>> groupedRows = {};
    for (final r in rows) {
      groupedRows.putIfAbsent(r.teacherKey, () => []).add(r);
    }

    final List<_TeacherCollectionGroup> groups = [];
    groupedRows.forEach((key, list) {
      final first = list.first;
      double total = 0;
      double cash = 0;
      double upi = 0;
      double other = 0;
      int pending = 0;
      final Set<String> studentsSet = {};
      final List<String> clsNames = [];

      for (final item in list) {
        total += item.amountPaid;
        final b = _normalizeMethodBucket(item.method);
        if (b == 'CASH') {
          cash += item.amountPaid;
        } else if (b == 'UPI') {
          upi += item.amountPaid;
        } else {
          other += item.amountPaid;
        }
        if (item.status.toUpperCase() == 'PENDING') pending++;
        studentsSet.add(item.studentId);
        if (!clsNames.contains(item.className)) clsNames.add(item.className);
      }

      groups.add(
        _TeacherCollectionGroup(
          teacherKey: key,
          teacherName: first.teacherName,
          teacherPhone: first.teacherPhone,
          teacherEmpId: first.teacherEmpId,
          teacherPhoto: first.teacherPhoto,
          classNames: clsNames,
          rows: list,
          totalCollected: total,
          cashAmount: cash,
          upiAmount: upi,
          otherAmount: other,
          uniqueStudentCount: studentsSet.length,
          pendingCount: pending,
        ),
      );
    });

    groups.sort((a, b) {
      if (a.teacherKey == 'UNASSIGNED') return 1;
      if (b.teacherKey == 'UNASSIGNED') return -1;
      return b.totalCollected.compareTo(a.totalCollected);
    });
    return groups;
  }

  String get _dateRangeLabel {
    if (_fromDate == _toDate) {
      final formatted = _formatReadableDate(_fromDate);
      return _fromDate == _todayStr ? 'Today · $formatted' : formatted;
    }
    return '${_formatReadableDate(_fromDate)} – ${_formatReadableDate(_toDate)}';
  }

  bool get _hasActiveFilters =>
      _datePreset != _DatePreset.today ||
      _fromDate != _todayStr ||
      _toDate != _todayStr ||
      _searchTerm.isNotEmpty ||
      _selectedTeacherKey != 'ALL' ||
      _methodFilter != 'ALL' ||
      _statusFilter != 'ALL';

  void _resetFilters() {
    _searchCtrl.clear();
    setState(() {
      _searchTerm = '';
      _selectedTeacherKey = 'ALL';
      _methodFilter = 'ALL';
      _statusFilter = 'ALL';
    });
    _applyDatePreset(_DatePreset.today);
  }

  Future<void> _callPhone(String phone) async {
    final clean = phone.replaceAll(RegExp(r'[^0-9+]'), '');
    if (clean.isEmpty) return;
    final uri = Uri.parse('tel:$clean');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri);
    }
  }

  Future<void> _shareToTeacherWhatsApp(_TeacherCollectionGroup group) async {
    final buffer = StringBuffer()
      ..writeln('*${Branding.schoolShortName} - Daily Fee Collection*')
      ..writeln('Date: *$_dateRangeLabel*')
      ..writeln('Class Teacher: *${group.teacherName}*')
      ..writeln('Classes: ${group.classNames.join(', ')}')
      ..writeln(
          'Total Collected: *${_currency.format(group.totalCollected)}* (${group.rows.length} receipts)')
      ..writeln('');

    final cap = group.rows.length > 25 ? 25 : group.rows.length;
    for (int i = 0; i < cap; i++) {
      final r = group.rows[i];
      final balLabel = r.balanceDue > 0
          ? 'Bal: ${_currency.format(r.balanceDue)}'
          : 'Cleared';
      buffer.writeln(
          '${i + 1}. ${r.studentName} (${r.rollNo}) - ${_currency.format(r.amountPaid)} [${r.method}] | $balLabel');
    }
    if (group.rows.length > 25) {
      buffer.writeln('...and ${group.rows.length - 25} more payments.');
    }

    final cleanPhone = group.teacherPhone.replaceAll(RegExp(r'\D'), '');
    final waPhone = cleanPhone.length == 10 ? '91$cleanPhone' : cleanPhone;

    if (waPhone.isNotEmpty) {
      final uri = Uri.parse(
          'https://wa.me/$waPhone?text=${Uri.encodeComponent(buffer.toString())}');
      if (await canLaunchUrl(uri)) {
        await launchUrl(uri, mode: LaunchMode.externalApplication);
        return;
      }
    }
    await Share.share(buffer.toString());
  }

  Future<void> _exportPdf({
    required List<_DailyPaymentItem> rows,
    _TeacherCollectionGroup? group,
  }) async {
    if (rows.isEmpty || _isExporting) return;
    setState(() => _isExporting = true);

    try {
      final pdf = pw.Document();
      double total = 0;
      double cash = 0;
      double upi = 0;
      for (final r in rows) {
        total += r.amountPaid;
        final b = _normalizeMethodBucket(r.method);
        if (b == 'CASH') cash += r.amountPaid;
        if (b == 'UPI') upi += r.amountPaid;
      }
      final other = total - cash - upi;

      final headers = group != null
          ? [
              'S.No',
              'Receipt',
              'ID',
              'Student Name',
              'Class',
              'Fee Head',
              'Mode',
              'Paid (Rs)',
              'Balance'
            ]
          : [
              'S.No',
              'Receipt',
              'Student Name',
              'Class',
              'Class Teacher',
              'Fee Head',
              'Mode',
              'Paid (Rs)',
              'Balance'
            ];

      final tableData = List<List<String>>.generate(rows.length, (i) {
        final r = rows[i];
        return group != null
            ? [
                '${i + 1}',
                r.receiptNo,
                r.rollNo,
                r.studentName,
                r.className,
                r.feeCategory,
                r.method,
                'Rs.${r.amountPaid.toStringAsFixed(0)}',
                r.balanceDue > 0
                    ? 'Rs.${r.balanceDue.toStringAsFixed(0)}'
                    : 'Cleared',
              ]
            : [
                '${i + 1}',
                r.receiptNo,
                '${r.studentName} (${r.rollNo})',
                r.className,
                r.teacherName,
                r.feeCategory,
                r.method,
                'Rs.${r.amountPaid.toStringAsFixed(0)}',
                r.balanceDue > 0
                    ? 'Rs.${r.balanceDue.toStringAsFixed(0)}'
                    : 'Cleared',
              ];
      });

      pdf.addPage(
        pw.MultiPage(
          pageFormat: PdfPageFormat.a4.landscape,
          margin: const pw.EdgeInsets.all(24),
          build: (pw.Context ctx) => [
            pw.Header(
              level: 0,
              child: pw.Row(
                mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                children: [
                  pw.Column(
                    crossAxisAlignment: pw.CrossAxisAlignment.start,
                    children: [
                      pw.Text(
                        Branding.schoolShortName,
                        style: pw.TextStyle(
                          fontSize: 18,
                          fontWeight: pw.FontWeight.bold,
                          color: PdfColors.indigo800,
                        ),
                      ),
                      pw.Text(
                        group != null
                            ? 'Daily Fee Collection - Class Teacher: ${group.teacherName}'
                            : 'Daily Fee Collection Report (Student & Class Teacher Wise)',
                        style: pw.TextStyle(
                          fontSize: 11,
                          fontWeight: pw.FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                  pw.Column(
                    crossAxisAlignment: pw.CrossAxisAlignment.end,
                    children: [
                      pw.Text(
                        'Date: $_dateRangeLabel',
                        style: const pw.TextStyle(fontSize: 10),
                      ),
                      pw.Text(
                        'Total: Rs.${total.toStringAsFixed(0)} (Cash: Rs.${cash.toStringAsFixed(0)} | UPI: Rs.${upi.toStringAsFixed(0)}${other > 0 ? ' | Other: Rs.${other.toStringAsFixed(0)}' : ''})',
                        style: pw.TextStyle(
                          fontSize: 9,
                          fontWeight: pw.FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            pw.SizedBox(height: 10),
            pw.TableHelper.fromTextArray(
              headers: headers,
              data: tableData,
              border: pw.TableBorder.all(color: PdfColors.grey300, width: 0.5),
              headerStyle: pw.TextStyle(
                fontWeight: pw.FontWeight.bold,
                fontSize: 8.5,
                color: PdfColors.white,
              ),
              headerDecoration: const pw.BoxDecoration(
                color: PdfColors.indigo700,
              ),
              cellStyle: const pw.TextStyle(fontSize: 8),
              cellPadding: const pw.EdgeInsets.symmetric(
                horizontal: 5,
                vertical: 4,
              ),
            ),
          ],
        ),
      );

      final dir = await getTemporaryDirectory();
      final safeDate =
          _fromDate == _toDate ? _fromDate : '${_fromDate}_to_$_toDate';
      final fileName = group != null
          ? 'Daily_Fee_${group.teacherName.replaceAll(RegExp(r'[^a-zA-Z0-9]'), '_')}_$safeDate.pdf'
          : 'Daily_Fee_Collection_$safeDate.pdf';
      final file = File('${dir.path}/$fileName');
      await file.writeAsBytes(await pdf.save());

      await Share.shareXFiles(
        [XFile(file.path)],
        text: '${Branding.schoolShortName} Daily Fee Collection ($_dateRangeLabel)',
      );
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not export PDF: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _isExporting = false);
    }
  }

  void _openTeacherPickerSheet() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return SafeArea(
          bottom: true,
          child: ConstrainedBox(
            constraints: BoxConstraints(
              maxHeight: MediaQuery.of(ctx).size.height * 0.65,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const SizedBox(height: 10),
                Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: const Color(0xFFCBD5E1),
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 14, 20, 10),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Filter by Class Teacher',
                        style: GoogleFonts.outfit(
                          fontSize: 17,
                          fontWeight: FontWeight.bold,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                      TextButton(
                        onPressed: () {
                          setState(() => _selectedTeacherKey = 'ALL');
                          Navigator.pop(ctx);
                        },
                        child: const Text('Show All'),
                      ),
                    ],
                  ),
                ),
                const Divider(height: 1),
                Flexible(
                  child: ListView(
                    shrinkWrap: true,
                    children: [
                      ListTile(
                        leading: const CircleAvatar(
                          backgroundColor: Color(0xFFEEF2FF),
                          child: Icon(Icons.groups_rounded,
                              color: Color(0xFF4F46E5), size: 20),
                        ),
                        title: Text(
                          'All Class Teachers',
                          style: GoogleFonts.outfit(
                            fontWeight: FontWeight.bold,
                            fontSize: 14,
                            color: const Color(0xFF0F172A),
                          ),
                        ),
                        trailing: _selectedTeacherKey == 'ALL'
                            ? const Icon(Icons.check_circle_rounded,
                                color: Color(0xFF4F46E5))
                            : null,
                        onTap: () {
                          setState(() => _selectedTeacherKey = 'ALL');
                          Navigator.pop(ctx);
                        },
                      ),
                      ..._teacherOptions.map((opt) {
                        final key = opt['key'] ?? '';
                        final selected = _selectedTeacherKey == key;
                        return ListTile(
                          leading: CircleAvatar(
                            backgroundColor: key == 'UNASSIGNED'
                                ? const Color(0xFFFEF3C7)
                                : const Color(0xFFEEF2FF),
                            child: Text(
                              (opt['name'] ?? 'T')[0].toUpperCase(),
                              style: GoogleFonts.outfit(
                                fontWeight: FontWeight.bold,
                                color: key == 'UNASSIGNED'
                                    ? const Color(0xFFB45309)
                                    : const Color(0xFF4F46E5),
                              ),
                            ),
                          ),
                          title: Text(
                            opt['name'] ?? '',
                            style: GoogleFonts.outfit(
                              fontWeight: FontWeight.w700,
                              fontSize: 14,
                              color: const Color(0xFF0F172A),
                            ),
                          ),
                          subtitle: Text(
                            opt['classes'] ?? '',
                            style: GoogleFonts.poppins(
                              fontSize: 11,
                              color: const Color(0xFF64748B),
                            ),
                          ),
                          trailing: selected
                              ? const Icon(Icons.check_circle_rounded,
                                  color: Color(0xFF4F46E5))
                              : null,
                          onTap: () {
                            setState(() => _selectedTeacherKey = key);
                            Navigator.pop(ctx);
                          },
                        );
                      }),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final rows = _filteredRows;
    final groups = _groupByTeacher(rows);

    double totalCollected = 0;
    double cashTotal = 0;
    double upiTotal = 0;
    final Set<String> uniqueStudents = {};
    for (final r in rows) {
      totalCollected += r.amountPaid;
      final b = _normalizeMethodBucket(r.method);
      if (b == 'CASH') cashTotal += r.amountPaid;
      if (b == 'UPI') upiTotal += r.amountPaid;
      uniqueStudents.add(r.studentId);
    }
    final int activeTeacherCount =
        groups.where((g) => g.teacherKey != 'UNASSIGNED').length;

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FC),
      appBar: AppBar(
        backgroundColor: const Color(0xFF4F46E5),
        foregroundColor: Colors.white,
        elevation: 0,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              "Today's Fee & Teacher",
              style: GoogleFonts.outfit(
                fontWeight: FontWeight.bold,
                fontSize: 17,
                color: Colors.white,
              ),
            ),
            Text(
              _dateRangeLabel,
              style: GoogleFonts.poppins(
                fontSize: 11,
                color: Colors.white.withOpacity(0.85),
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        actions: [
          if (rows.isNotEmpty)
            IconButton(
              icon: _isExporting
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(
                        color: Colors.white,
                        strokeWidth: 2,
                      ),
                    )
                  : const Icon(Icons.picture_as_pdf_rounded),
              tooltip: 'Export PDF',
              onPressed: _isExporting ? null : () => _exportPdf(rows: rows),
            ),
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            tooltip: 'Refresh',
            onPressed: _fetchData,
          ),
        ],
      ),
      body: _isLoading
          ? const Center(
              child: CircularProgressIndicator(color: Color(0xFF4F46E5)),
            )
          : _errorMessage != null
              ? _buildErrorView()
              : RefreshIndicator(
                  onRefresh: _fetchData,
                  color: const Color(0xFF4F46E5),
                  child: SingleChildScrollView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.fromLTRB(14, 12, 14, 24),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _buildDateControlsCard(),
                        const SizedBox(height: 10),
                        _buildSearchAndFiltersCard(),
                        const SizedBox(height: 10),
                        _buildSummaryStrip(
                          totalCollected: totalCollected,
                          cashTotal: cashTotal,
                          upiTotal: upiTotal,
                          studentCount: uniqueStudents.length,
                          receiptCount: rows.length,
                          teacherCount: activeTeacherCount,
                        ),
                        const SizedBox(height: 12),
                        if (rows.isEmpty)
                          _buildEmptyState()
                        else if (_viewMode == _ViewMode.grouped)
                          ...groups.map(_buildTeacherGroupCard)
                        else
                          ...rows.map(_buildFlatPaymentCard),
                      ],
                    ),
                  ),
                ),
      bottomNavigationBar: rows.isEmpty
          ? null
          : SafeArea(
              bottom: true,
              child: Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                decoration: BoxDecoration(
                  color: Colors.white,
                  border: const Border(
                    top: BorderSide(color: Color(0xFFE2E8F0)),
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.05),
                      blurRadius: 10,
                      offset: const Offset(0, -3),
                    ),
                  ],
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${rows.length} Receipts · ${uniqueStudents.length} Students',
                            style: GoogleFonts.poppins(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: const Color(0xFF64748B),
                            ),
                          ),
                          Text(
                            _currency.format(totalCollected),
                            style: GoogleFonts.outfit(
                              fontSize: 18,
                              fontWeight: FontWeight.w900,
                              color: const Color(0xFF047857),
                            ),
                          ),
                        ],
                      ),
                    ),
                    ElevatedButton.icon(
                      onPressed:
                          _isExporting ? null : () => _exportPdf(rows: rows),
                      icon: const Icon(Icons.share_rounded, size: 17),
                      label: Text(
                        'Share PDF',
                        style: GoogleFonts.outfit(
                          fontWeight: FontWeight.bold,
                          fontSize: 13,
                        ),
                      ),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF4F46E5),
                        foregroundColor: Colors.white,
                        elevation: 0,
                        padding: const EdgeInsets.symmetric(
                            horizontal: 16, vertical: 11),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
    );
  }

  Widget _buildErrorView() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline_rounded,
                size: 56, color: Color(0xFFEF4444)),
            const SizedBox(height: 12),
            Text(
              _errorMessage ?? 'Unable to load report',
              textAlign: TextAlign.center,
              style: GoogleFonts.poppins(
                fontSize: 14,
                color: const Color(0xFF475569),
              ),
            ),
            const SizedBox(height: 16),
            ElevatedButton.icon(
              onPressed: _fetchData,
              icon: const Icon(Icons.refresh_rounded),
              label: const Text('Retry'),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF4F46E5),
                foregroundColor: Colors.white,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDateControlsCard() {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        children: [
          Row(
            children: [
              InkWell(
                onTap: () => _shiftDay(-1),
                borderRadius: BorderRadius.circular(10),
                child: Container(
                  padding: const EdgeInsets.all(7),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: const Icon(Icons.chevron_left_rounded,
                      size: 18, color: Color(0xFF334155)),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: InkWell(
                  onTap: _pickSingleDate,
                  borderRadius: BorderRadius.circular(10),
                  child: Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEEF2FF),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: const Color(0xFFC7D2FE)),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(Icons.calendar_today_rounded,
                            size: 14, color: Color(0xFF4F46E5)),
                        const SizedBox(width: 8),
                        Flexible(
                          child: Text(
                            _dateRangeLabel,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.outfit(
                              fontWeight: FontWeight.w800,
                              fontSize: 13,
                              color: const Color(0xFF3730A3),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              InkWell(
                onTap: () => _shiftDay(1),
                borderRadius: BorderRadius.circular(10),
                child: Container(
                  padding: const EdgeInsets.all(7),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: const Icon(Icons.chevron_right_rounded,
                      size: 18, color: Color(0xFF334155)),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                _buildPresetChip('Today', _DatePreset.today),
                const SizedBox(width: 6),
                _buildPresetChip('Yesterday', _DatePreset.yesterday),
                const SizedBox(width: 6),
                _buildPresetChip('7 Days', _DatePreset.last7Days),
                const SizedBox(width: 6),
                _buildPresetChip('This Month', _DatePreset.thisMonth),
                const SizedBox(width: 6),
                ActionChip(
                  avatar: const Icon(Icons.date_range_rounded,
                      size: 14, color: Color(0xFF4F46E5)),
                  label: Text(
                    'Range',
                    style: GoogleFonts.poppins(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: _datePreset == _DatePreset.custom
                          ? const Color(0xFF4F46E5)
                          : const Color(0xFF475569),
                    ),
                  ),
                  backgroundColor: _datePreset == _DatePreset.custom
                      ? const Color(0xFFEEF2FF)
                      : const Color(0xFFF8FAFC),
                  side: BorderSide(
                    color: _datePreset == _DatePreset.custom
                        ? const Color(0xFF4F46E5)
                        : const Color(0xFFE2E8F0),
                  ),
                  onPressed: _pickDateRange,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPresetChip(String label, _DatePreset preset) {
    final active = _datePreset == preset;
    return ChoiceChip(
      label: Text(
        label,
        style: GoogleFonts.poppins(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          color: active ? Colors.white : const Color(0xFF475569),
        ),
      ),
      selected: active,
      selectedColor: const Color(0xFF4F46E5),
      backgroundColor: const Color(0xFFF8FAFC),
      side: BorderSide(
        color: active ? const Color(0xFF4F46E5) : const Color(0xFFE2E8F0),
      ),
      showCheckmark: false,
      onSelected: (_) => _applyDatePreset(preset),
    );
  }

  Widget _buildSearchAndFiltersCard() {
    String selectedTeacherLabel = 'All Teachers';
    if (_selectedTeacherKey != 'ALL') {
      final match = _teacherOptions.firstWhere(
        (e) => e['key'] == _selectedTeacherKey,
        orElse: () => {'name': 'Teacher'},
      );
      selectedTeacherLabel = match['name'] ?? 'Teacher';
    }

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        children: [
          TextField(
            controller: _searchCtrl,
            onChanged: (val) => setState(() => _searchTerm = val),
            style: GoogleFonts.poppins(
                fontSize: 13, color: const Color(0xFF0F172A)),
            decoration: InputDecoration(
              hintText: 'Search student, ID, receipt, or class teacher...',
              hintStyle: GoogleFonts.poppins(
                  fontSize: 12, color: const Color(0xFF94A3B8)),
              prefixIcon: const Icon(Icons.search_rounded,
                  size: 19, color: Color(0xFF64748B)),
              suffixIcon: _searchTerm.isNotEmpty
                  ? IconButton(
                      icon: const Icon(Icons.close_rounded, size: 18),
                      onPressed: () {
                        _searchCtrl.clear();
                        setState(() => _searchTerm = '');
                      },
                    )
                  : null,
              filled: true,
              fillColor: const Color(0xFFF8FAFC),
              isDense: true,
              contentPadding:
                  const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(color: Color(0xFF4F46E5)),
              ),
            ),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              // View Switcher
              Container(
                padding: const EdgeInsets.all(3),
                decoration: BoxDecoration(
                  color: const Color(0xFFF1F5F9),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _buildViewToggleBtn(
                      label: 'By Teacher',
                      icon: Icons.layers_rounded,
                      active: _viewMode == _ViewMode.grouped,
                      onTap: () =>
                          setState(() => _viewMode = _ViewMode.grouped),
                    ),
                    _buildViewToggleBtn(
                      label: 'All List',
                      icon: Icons.view_list_rounded,
                      active: _viewMode == _ViewMode.flat,
                      onTap: () => setState(() => _viewMode = _ViewMode.flat),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              // Teacher Filter Pill
              Expanded(
                child: InkWell(
                  onTap: _openTeacherPickerSheet,
                  borderRadius: BorderRadius.circular(10),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 10, vertical: 8),
                    decoration: BoxDecoration(
                      color: _selectedTeacherKey == 'ALL'
                          ? const Color(0xFFF8FAFC)
                          : const Color(0xFFEEF2FF),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: _selectedTeacherKey == 'ALL'
                            ? const Color(0xFFE2E8F0)
                            : const Color(0xFF4F46E5),
                      ),
                    ),
                    child: Row(
                      children: [
                        Icon(
                          Icons.person_search_rounded,
                          size: 15,
                          color: _selectedTeacherKey == 'ALL'
                              ? const Color(0xFF64748B)
                              : const Color(0xFF4F46E5),
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            selectedTeacherLabel,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.poppins(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: _selectedTeacherKey == 'ALL'
                                  ? const Color(0xFF334155)
                                  : const Color(0xFF3730A3),
                            ),
                          ),
                        ),
                        const Icon(Icons.keyboard_arrow_down_rounded,
                            size: 16, color: Color(0xFF64748B)),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                _buildModePill('All Modes', 'ALL'),
                const SizedBox(width: 6),
                _buildModePill('Cash', 'CASH'),
                const SizedBox(width: 6),
                _buildModePill('UPI', 'UPI'),
                const SizedBox(width: 6),
                _buildModePill('Bank', 'BANK_TRANSFER'),
                const SizedBox(width: 6),
                _buildModePill('Card', 'CARD'),
                if (_hasActiveFilters) ...[
                  const SizedBox(width: 8),
                  InkWell(
                    onTap: _resetFilters,
                    borderRadius: BorderRadius.circular(8),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 5),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFFF1F2),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: const Color(0xFFFECDD3)),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.restart_alt_rounded,
                              size: 13, color: Color(0xFFBE123C)),
                          const SizedBox(width: 4),
                          Text(
                            'Reset',
                            style: GoogleFonts.poppins(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: const Color(0xFFBE123C),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildViewToggleBtn({
    required String label,
    required IconData icon,
    required bool active,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: active ? Colors.white : Colors.transparent,
          borderRadius: BorderRadius.circular(8),
          boxShadow: active
              ? [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.05),
                    blurRadius: 4,
                    offset: const Offset(0, 1),
                  )
                ]
              : null,
        ),
        child: Row(
          children: [
            Icon(
              icon,
              size: 14,
              color: active
                  ? const Color(0xFF4F46E5)
                  : const Color(0xFF64748B),
            ),
            const SizedBox(width: 4),
            Text(
              label,
              style: GoogleFonts.poppins(
                fontSize: 11,
                fontWeight: FontWeight.w700,
                color: active
                    ? const Color(0xFF3730A3)
                    : const Color(0xFF64748B),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildModePill(String label, String value) {
    final active = _methodFilter == value;
    return InkWell(
      onTap: () => setState(() => _methodFilter = value),
      borderRadius: BorderRadius.circular(8),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        decoration: BoxDecoration(
          color: active ? const Color(0xFFEEF2FF) : const Color(0xFFF8FAFC),
          borderRadius: BorderRadius.circular(8),
          border: Border.all(
            color: active ? const Color(0xFF4F46E5) : const Color(0xFFE2E8F0),
          ),
        ),
        child: Text(
          label,
          style: GoogleFonts.poppins(
            fontSize: 11,
            fontWeight: FontWeight.w600,
            color: active ? const Color(0xFF4F46E5) : const Color(0xFF475569),
          ),
        ),
      ),
    );
  }

  Widget _buildSummaryStrip({
    required double totalCollected,
    required double cashTotal,
    required double upiTotal,
    required int studentCount,
    required int receiptCount,
    required int teacherCount,
  }) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: _buildMiniStatTile(
                  icon: Icons.account_balance_wallet_rounded,
                  iconBg: const Color(0xFFECFDF5),
                  iconColor: const Color(0xFF059669),
                  label: 'Total Collected',
                  value: _currency.format(totalCollected),
                  sub: '$studentCount students · $receiptCount receipts',
                ),
              ),
              Container(width: 1, height: 38, color: const Color(0xFFE2E8F0)),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.only(left: 12),
                  child: _buildMiniStatTile(
                    icon: Icons.groups_rounded,
                    iconBg: const Color(0xFFE0F2FE),
                    iconColor: const Color(0xFF0284C7),
                    label: 'Class Teachers',
                    value: '$teacherCount Active',
                    sub: 'Cash ${_currency.format(cashTotal)} · UPI ${_currency.format(upiTotal)}',
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildMiniStatTile({
    required IconData icon,
    required Color iconBg,
    required Color iconColor,
    required String label,
    required String value,
    required String sub,
  }) {
    return Row(
      children: [
        Container(
          width: 36,
          height: 36,
          decoration: BoxDecoration(
            color: iconBg,
            borderRadius: BorderRadius.circular(10),
          ),
          child: Icon(icon, color: iconColor, size: 18),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: GoogleFonts.poppins(
                  fontSize: 10,
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFF64748B),
                ),
              ),
              Text(
                value,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.outfit(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              Text(
                sub,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.poppins(
                  fontSize: 10,
                  color: const Color(0xFF64748B),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildEmptyState() {
    final latest = _recentDates.isNotEmpty ? _recentDates.first : null;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        children: [
          Container(
            width: 52,
            height: 52,
            decoration: BoxDecoration(
              color: const Color(0xFFEEF2FF),
              borderRadius: BorderRadius.circular(16),
            ),
            child: const Icon(Icons.receipt_long_rounded,
                color: Color(0xFF4F46E5), size: 26),
          ),
          const SizedBox(height: 12),
          Text(
            'No Payments Found for $_dateRangeLabel',
            textAlign: TextAlign.center,
            style: GoogleFonts.outfit(
              fontSize: 16,
              fontWeight: FontWeight.bold,
              color: const Color(0xFF0F172A),
            ),
          ),
          const SizedBox(height: 6),
          Text(
            latest != null
                ? 'Latest collection was on ${_formatReadableDate(latest.dateKey)} (${_currency.format(latest.amount)}). Tap any recent date below to view:'
                : 'Try selecting another date or clearing your filters.',
            textAlign: TextAlign.center,
            style: GoogleFonts.poppins(
              fontSize: 12,
              color: const Color(0xFF64748B),
            ),
          ),
          if (_recentDates.isNotEmpty) ...[
            const SizedBox(height: 16),
            ..._recentDates.map((d) {
              return Container(
                margin: const EdgeInsets.only(bottom: 8),
                child: InkWell(
                  onTap: () {
                    setState(() {
                      _fromDate = d.dateKey;
                      _toDate = d.dateKey;
                      _datePreset = d.dateKey == _todayStr
                          ? _DatePreset.today
                          : _DatePreset.custom;
                    });
                  },
                  borderRadius: BorderRadius.circular(12),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 14, vertical: 11),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.event_available_rounded,
                            size: 18, color: Color(0xFF4F46E5)),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                _formatReadableDate(d.dateKey),
                                style: GoogleFonts.outfit(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 13,
                                  color: const Color(0xFF0F172A),
                                ),
                              ),
                              Text(
                                '${d.count} ${d.count == 1 ? 'payment' : 'payments'}',
                                style: GoogleFonts.poppins(
                                  fontSize: 11,
                                  color: const Color(0xFF64748B),
                                ),
                              ),
                            ],
                          ),
                        ),
                        Text(
                          _currency.format(d.amount),
                          style: GoogleFonts.outfit(
                            fontWeight: FontWeight.w800,
                            fontSize: 15,
                            color: const Color(0xFF047857),
                          ),
                        ),
                        const SizedBox(width: 6),
                        const Icon(Icons.arrow_forward_ios_rounded,
                            size: 13, color: Color(0xFF64748B)),
                      ],
                    ),
                  ),
                ),
              );
            }),
          ],
        ],
      ),
    );
  }

  Widget _buildTeacherGroupCard(_TeacherCollectionGroup group) {
    final isCollapsed = _collapsedTeachers[group.teacherKey] ?? false;
    final isUnassigned = group.teacherKey == 'UNASSIGNED';
    final imgUrl = ApiService.getImageUrl(group.teacherPhoto);

    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.03),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header
          Container(
            padding: const EdgeInsets.all(14),
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                colors: [Color(0xFFEEF2FF), Color(0xFFF8FAFC)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
              border: Border(bottom: BorderSide(color: Color(0xFFE2E8F0))),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    CircleAvatar(
                      radius: 22,
                      backgroundColor: isUnassigned
                          ? const Color(0xFFFEF3C7)
                          : const Color(0xFF4F46E5),
                      backgroundImage:
                          imgUrl.isNotEmpty ? NetworkImage(imgUrl) : null,
                      child: imgUrl.isEmpty
                          ? Text(
                              group.teacherName.isNotEmpty
                                  ? group.teacherName[0].toUpperCase()
                                  : 'T',
                              style: GoogleFonts.outfit(
                                fontWeight: FontWeight.bold,
                                fontSize: 16,
                                color: isUnassigned
                                    ? const Color(0xFFB45309)
                                    : Colors.white,
                              ),
                            )
                          : null,
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: isUnassigned
                                      ? const Color(0xFFFEF3C7)
                                      : const Color(0xFFE0E7FF),
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: Text(
                                  'CLASS TEACHER',
                                  style: GoogleFonts.poppins(
                                    fontSize: 9,
                                    fontWeight: FontWeight.w800,
                                    color: isUnassigned
                                        ? const Color(0xFFB45309)
                                        : const Color(0xFF3730A3),
                                  ),
                                ),
                              ),
                              if (group.teacherEmpId.isNotEmpty) ...[
                                const SizedBox(width: 6),
                                Text(
                                  group.teacherEmpId,
                                  style: GoogleFonts.poppins(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w600,
                                    color: const Color(0xFF64748B),
                                  ),
                                ),
                              ],
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(
                            group.teacherName,
                            style: GoogleFonts.outfit(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: const Color(0xFF0F172A),
                            ),
                          ),
                          Text(
                            '${group.classNames.join(', ')} · ${group.uniqueStudentCount} Students',
                            style: GoogleFonts.poppins(
                              fontSize: 11,
                              fontWeight: FontWeight.w500,
                              color: const Color(0xFF475569),
                            ),
                          ),
                        ],
                      ),
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 10, vertical: 5),
                          decoration: BoxDecoration(
                            color: const Color(0xFFECFDF5),
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: const Color(0xFFA7F3D0)),
                          ),
                          child: Text(
                            _currency.format(group.totalCollected),
                            style: GoogleFonts.outfit(
                              fontSize: 15,
                              fontWeight: FontWeight.w900,
                              color: const Color(0xFF047857),
                            ),
                          ),
                        ),
                        const SizedBox(height: 4),
                        InkWell(
                          onTap: () => setState(() {
                            _collapsedTeachers[group.teacherKey] =
                                !isCollapsed;
                          }),
                          child: Icon(
                            isCollapsed
                                ? Icons.expand_more_rounded
                                : Icons.expand_less_rounded,
                            color: const Color(0xFF475569),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                // Teacher Action Buttons
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      if (group.teacherPhone.isNotEmpty) ...[
                        _buildActionChip(
                          label: 'Call',
                          icon: Icons.call_rounded,
                          bgColor: Colors.white,
                          textColor: const Color(0xFF334155),
                          borderColor: const Color(0xFFCBD5E1),
                          onTap: () => _callPhone(group.teacherPhone),
                        ),
                        const SizedBox(width: 6),
                      ],
                      _buildActionChip(
                        label: 'WhatsApp',
                        icon: Icons.chat_rounded,
                        bgColor: const Color(0xFF16A34A),
                        textColor: Colors.white,
                        borderColor: const Color(0xFF16A34A),
                        onTap: () => _shareToTeacherWhatsApp(group),
                      ),
                      const SizedBox(width: 6),
                      _buildActionChip(
                        label: 'PDF',
                        icon: Icons.picture_as_pdf_rounded,
                        bgColor: Colors.white,
                        textColor: const Color(0xFF4F46E5),
                        borderColor: const Color(0xFFC7D2FE),
                        onTap: () => _exportPdf(rows: group.rows, group: group),
                      ),
                      if (group.cashAmount > 0) ...[
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: const Color(0xFFECFDF5),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            'Cash: ${_currency.format(group.cashAmount)}',
                            style: GoogleFonts.poppins(
                              fontSize: 10,
                              fontWeight: FontWeight.w600,
                              color: const Color(0xFF047857),
                            ),
                          ),
                        ),
                      ],
                      if (group.upiAmount > 0) ...[
                        const SizedBox(width: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: const Color(0xFFEEF2FF),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            'UPI: ${_currency.format(group.upiAmount)}',
                            style: GoogleFonts.poppins(
                              fontSize: 10,
                              fontWeight: FontWeight.w600,
                              color: const Color(0xFF3730A3),
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Student Rows
          if (!isCollapsed)
            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: group.rows.length,
              separatorBuilder: (_, __) =>
                  const Divider(height: 1, color: Color(0xFFF1F5F9)),
              itemBuilder: (ctx, i) => _buildStudentRowInsideGroup(group.rows[i], i + 1),
            ),
        ],
      ),
    );
  }

  Widget _buildActionChip({
    required String label,
    required IconData icon,
    required Color bgColor,
    required Color textColor,
    required Color borderColor,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(9),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: bgColor,
          borderRadius: BorderRadius.circular(9),
          border: Border.all(color: borderColor),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 13, color: textColor),
            const SizedBox(width: 4),
            Text(
              label,
              style: GoogleFonts.poppins(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: textColor,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStudentRowInsideGroup(_DailyPaymentItem r, int index) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          CircleAvatar(
            radius: 17,
            backgroundColor: const Color(0xFFEEF2FF),
            child: Text(
              r.studentName.isNotEmpty ? r.studentName[0].toUpperCase() : 'S',
              style: GoogleFonts.outfit(
                fontWeight: FontWeight.bold,
                fontSize: 13,
                color: const Color(0xFF4F46E5),
              ),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$index. ${r.studentName}',
                  style: GoogleFonts.outfit(
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                    color: const Color(0xFF0F172A),
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'ID: ${r.rollNo} · ${r.className} · ${r.feeCategory}',
                  style: GoogleFonts.poppins(
                    fontSize: 11,
                    fontWeight: FontWeight.w500,
                    color: const Color(0xFF475569),
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'Father: ${r.fatherName} · ${r.phone} · #${r.receiptNo}',
                  style: GoogleFonts.poppins(
                    fontSize: 10.5,
                    color: const Color(0xFF64748B),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                _currency.format(r.amountPaid),
                style: GoogleFonts.outfit(
                  fontWeight: FontWeight.w900,
                  fontSize: 15,
                  color: const Color(0xFF047857),
                ),
              ),
              const SizedBox(height: 3),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: const Color(0xFFEEF2FF),
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  r.method,
                  style: GoogleFonts.poppins(
                    fontSize: 9.5,
                    fontWeight: FontWeight.w700,
                    color: const Color(0xFF3730A3),
                  ),
                ),
              ),
              const SizedBox(height: 3),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: r.balanceDue > 0
                      ? const Color(0xFFFFF1F2)
                      : const Color(0xFFECFDF5),
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  r.balanceDue > 0
                      ? 'Bal: ${_currency.format(r.balanceDue)}'
                      : 'Cleared',
                  style: GoogleFonts.poppins(
                    fontSize: 9.5,
                    fontWeight: FontWeight.w700,
                    color: r.balanceDue > 0
                        ? const Color(0xFFBE123C)
                        : const Color(0xFF047857),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildFlatPaymentCard(_DailyPaymentItem r) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.03),
            blurRadius: 8,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              CircleAvatar(
                radius: 19,
                backgroundColor: const Color(0xFFEEF2FF),
                child: Text(
                  r.studentName.isNotEmpty
                      ? r.studentName[0].toUpperCase()
                      : 'S',
                  style: GoogleFonts.outfit(
                    fontWeight: FontWeight.bold,
                    color: const Color(0xFF4F46E5),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      r.studentName,
                      style: GoogleFonts.outfit(
                        fontWeight: FontWeight.w800,
                        fontSize: 15,
                        color: const Color(0xFF0F172A),
                      ),
                    ),
                    Text(
                      'ID: ${r.rollNo} · ${r.className} · ${r.feeCategory}',
                      style: GoogleFonts.poppins(
                        fontSize: 11,
                        fontWeight: FontWeight.w500,
                        color: const Color(0xFF475569),
                      ),
                    ),
                    Text(
                      '${r.displayDate} ${r.displayTime} · #${r.receiptNo}',
                      style: GoogleFonts.poppins(
                        fontSize: 10.5,
                        color: const Color(0xFF64748B),
                      ),
                    ),
                  ],
                ),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    _currency.format(r.amountPaid),
                    style: GoogleFonts.outfit(
                      fontWeight: FontWeight.w900,
                      fontSize: 16,
                      color: const Color(0xFF047857),
                    ),
                  ),
                  const SizedBox(height: 2),
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEEF2FF),
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      r.method,
                      style: GoogleFonts.poppins(
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFF3730A3),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Row(
              children: [
                const Icon(Icons.person_pin_rounded,
                    size: 15, color: Color(0xFF4F46E5)),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    'Class Teacher: ${r.teacherName}${r.teacherPhone.isNotEmpty ? ' (${r.teacherPhone})' : ''}',
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.poppins(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: const Color(0xFF3730A3),
                    ),
                  ),
                ),
                Text(
                  r.balanceDue > 0
                      ? 'Bal: ${_currency.format(r.balanceDue)}'
                      : 'Cleared',
                  style: GoogleFonts.poppins(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w700,
                    color: r.balanceDue > 0
                        ? const Color(0xFFBE123C)
                        : const Color(0xFF047857),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
