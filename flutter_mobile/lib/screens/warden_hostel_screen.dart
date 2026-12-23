import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';

import '../services/api_service.dart';
import '../widgets/app_drawer.dart';
import 'mess_scanner_screen.dart';

class WardenHostelScreen extends StatefulWidget {
  final int initialTab;
  const WardenHostelScreen({super.key, this.initialTab = 0});

  @override
  State<WardenHostelScreen> createState() => _WardenHostelScreenState();
}

class _WardenHostelScreenState extends State<WardenHostelScreen> {
  static const Color _navy = Color(0xFF0E2666);
  static const Color _navyDark = Color(0xFF081742);
  static const Color _bg = Color(0xFFF3F6FB);
  static const Color _border = Color(0xFFE2E8F0);
  static const Color _textPrimary = Color(0xFF0F172A);
  static const Color _textMuted = Color(0xFF64748B);
  static const Color _indigo = Color(0xFF4F46E5);
  static const Color _emerald = Color(0xFF059669);
  static const Color _amber = Color(0xFFD97706);
  static const Color _rose = Color(0xFFDC2626);
  static const Color _sky = Color(0xFF0284C7);

  static const List<String> _sectionKeys = [
    'home',
    'roll_call',
    'outpasses',
    'active_out',
    'complaints',
  ];

  String _section = 'home';

  String _role = '';
  String _userId = '';

  bool _loadingOverview = true;
  bool _loadingRoster = false;
  bool _savingAttendance = false;
  String? _busyPassId;

  List<dynamic> _hostels = [];
  List<dynamic> _allAllocations = [];
  List<dynamic> _gatePasses = [];
  List<dynamic> _activePasses = [];
  List<dynamic> _complaints = [];
  String _compStatusFilter = 'OPEN';
  String? _busyComplaintId;

  // Overview filter
  String _overviewHostelId = '';

  // Roll Call state
  String _attHostelId = '';
  DateTime _attDate = DateTime.now();
  String _attSlot = 'morning'; // 'morning' | 'evening'
  final TextEditingController _attSearchCtrl = TextEditingController();
  List<Map<String, dynamic>> _roster = [];
  Map<String, Map<String, String>> _marks = {}; // studentId -> {morningStatus, eveningStatus}
  int _savedTodayCount = 0;

  // Outpass filter state
  String _passStatusFilter = 'PENDING';
  String _passHostelFilter = '';
  final TextEditingController _passSearchCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    final safeIdx = widget.initialTab.clamp(0, _sectionKeys.length - 1);
    _section = _sectionKeys[safeIdx];
    _initAndLoad();
  }

  @override
  void dispose() {
    _attSearchCtrl.dispose();
    _passSearchCtrl.dispose();
    super.dispose();
  }

  void _openSection(String key) {
    setState(() => _section = key);
  }

  String get _sectionTitle {
    switch (_section) {
      case 'roll_call':
        return 'Hostel Roll Call';
      case 'outpasses':
        return 'Gate Pass Approvals';
      case 'active_out':
        return 'Students Currently Out';
      case 'complaints':
        return 'Hostel Complaints';
      default:
        return 'Hostel Warden';
    }
  }

  bool get _isAdmin => _role == 'SUPER_ADMIN' || _role == 'ADMIN';
  bool get _isSecurity => _role == 'SECURITY';

  bool _canWardenActForHostel(String? hostelId) {
    if (_isAdmin) return true;
    if (_role == 'TEACHER' && hostelId != null && hostelId.isNotEmpty) {
      for (final h in _hostels) {
        if (h is Map && h['id']?.toString() == hostelId) {
          final wUserId = h['warden']?['userId']?.toString() ??
              h['warden']?['user']?['id']?.toString() ??
              '';
          if (wUserId.isNotEmpty && wUserId == _userId) return true;
        }
      }
    }
    return false;
  }

  bool get _canGateOperate => _isAdmin || _isSecurity;

  Future<void> _initAndLoad() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString('user');
      if (raw != null && raw.isNotEmpty) {
        final user = jsonDecode(raw) as Map<String, dynamic>;
        _role = (user['role'] ?? '').toString().toUpperCase();
        _userId = (user['id'] ?? user['userId'] ?? '').toString();
      }
    } catch (_) {}
    await _loadAll();
  }

  List<dynamic> _unwrapList(dynamic res) {
    if (res is Map && res['data'] is List) return res['data'] as List;
    if (res is List) return res;
    return [];
  }

  String _dateKey(DateTime d) => DateFormat('yyyy-MM-dd').format(d);

  Future<void> _loadAll() async {
    if (!mounted) return;
    setState(() => _loadingOverview = true);

    try {
      final results = await Future.wait([
        ApiService.get('/api/hostel/hostels'),
        ApiService.get('/api/hostel/allocations?status=ACTIVE'),
        ApiService.get('/api/hostel/gate-passes'),
        ApiService.get('/api/hostel/gate-passes/active'),
        ApiService.get('/api/hostel/complaints'),
      ]);

      final hostels = _unwrapList(results[0]);
      final allocs = _unwrapList(results[1]);
      final passes = _unwrapList(results[2]);
      final active = _unwrapList(results[3]);
      final complaints = _unwrapList(results[4]);

      if (!mounted) return;
      setState(() {
        _hostels = hostels;
        _allAllocations = allocs;
        _gatePasses = passes;
        _activePasses = active;
        _complaints = complaints;

        if (_attHostelId.isEmpty && hostels.isNotEmpty) {
          // Prefer a block where the current teacher is assigned as warden
          String picked = hostels.first['id']?.toString() ?? '';
          if (!_isAdmin && _role == 'TEACHER') {
            for (final h in hostels) {
              if (h is Map) {
                final wUid = h['warden']?['userId']?.toString() ??
                    h['warden']?['user']?['id']?.toString() ??
                    '';
                if (wUid.isNotEmpty && wUid == _userId) {
                  picked = h['id']?.toString() ?? picked;
                  break;
                }
              }
            }
          }
          _attHostelId = picked;
        }
        _loadingOverview = false;
      });

      await _loadRoster();
    } catch (_) {
      if (mounted) {
        setState(() => _loadingOverview = false);
        _showSnack('Failed to load hostel data', isError: true);
      }
    }
  }

  Future<void> _loadRoster() async {
    if (_attHostelId.isEmpty) {
      if (mounted) {
        setState(() {
          _roster = [];
          _marks = {};
          _savedTodayCount = 0;
        });
      }
      return;
    }

    if (mounted) setState(() => _loadingRoster = true);
    try {
      final dateStr = _dateKey(_attDate);
      final results = await Future.wait([
        ApiService.get('/api/hostel/allocations?hostelId=$_attHostelId&status=ACTIVE'),
        ApiService.get('/api/hostel/attendance/$dateStr?hostelId=$_attHostelId'),
      ]);

      final allocs = _unwrapList(results[0]);
      final existing = _unwrapList(results[1]);

      final roster = <Map<String, dynamic>>[];
      final map = <String, Map<String, String>>{};

      for (final a in allocs) {
        if (a is! Map) continue;
        final sid = (a['studentId'] ?? '').toString();
        if (sid.isEmpty) continue;
        final student = a['student'] as Map?;
        final cls = student?['class'] as Map?;
        roster.add({
          'id': sid,
          'name': (student?['user']?['name'] ?? 'Student').toString(),
          'rollNo': (student?['rollNo'] ?? '-').toString(),
          'phone': (student?['user']?['phone'] ?? '').toString(),
          'className': cls != null ? '${cls['name'] ?? ''}-${cls['section'] ?? ''}' : '-',
          'room': (a['room']?['roomNumber'] ?? '').toString(),
          'bed': (a['bed']?['bedNumber'] ?? '').toString(),
        });
        map[sid] = {'morningStatus': 'PRESENT', 'eveningStatus': 'PRESENT'};
      }

      roster.sort((a, b) {
        final rComp = a['room'].toString().compareTo(b['room'].toString());
        if (rComp != 0) return rComp;
        return a['name'].toString().compareTo(b['name'].toString());
      });

      int saved = 0;
      for (final rec in existing) {
        if (rec is! Map) continue;
        final sid = (rec['studentId'] ?? '').toString();
        if (map.containsKey(sid)) {
          saved++;
          map[sid] = {
            'morningStatus': _normalizeStatus(rec['morningStatus']),
            'eveningStatus': _normalizeStatus(rec['eveningStatus']),
          };
        }
      }

      if (!mounted) return;
      setState(() {
        _roster = roster;
        _marks = map;
        _savedTodayCount = saved;
        _loadingRoster = false;
      });
    } catch (_) {
      if (mounted) {
        setState(() => _loadingRoster = false);
        _showSnack('Failed to load hostel roll call', isError: true);
      }
    }
  }

  String _normalizeStatus(dynamic raw) {
    final s = (raw ?? 'PRESENT').toString().trim().toUpperCase().replaceAll(' ', '_');
    if (s == 'ABSENT' || s == 'ON_LEAVE') return s;
    return 'PRESENT';
  }

  Future<void> _saveAttendance() async {
    if (_attHostelId.isEmpty || _roster.isEmpty || _savingAttendance) return;
    if (!_canWardenActForHostel(_attHostelId)) {
      _showSnack('Only admins or the assigned warden can save attendance', isError: true);
      return;
    }

    setState(() => _savingAttendance = true);
    try {
      final records = _roster.map((s) {
        final sid = s['id'].toString();
        final m = _marks[sid];
        return {
          'studentId': sid,
          'morningStatus': m?['morningStatus'] ?? 'PRESENT',
          'eveningStatus': m?['eveningStatus'] ?? 'PRESENT',
        };
      }).toList();

      final res = await ApiService.post('/api/hostel/attendance/bulk', {
        'hostelId': _attHostelId,
        'date': _dateKey(_attDate),
        'records': records,
      });

      if (!mounted) return;
      if (res is Map && res['success'] == true) {
        _showSnack('Attendance saved for ${records.length} student(s)');
        await _loadRoster();
      } else {
        _showSnack(
          (res is Map ? res['message']?.toString() : null) ?? 'Failed to save attendance',
          isError: true,
        );
      }
    } catch (_) {
      if (mounted) _showSnack('Failed to save attendance', isError: true);
    } finally {
      if (mounted) setState(() => _savingAttendance = false);
    }
  }

  Future<void> _pickAttendanceDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _attDate,
      firstDate: DateTime.now().subtract(const Duration(days: 180)),
      lastDate: DateTime.now().add(const Duration(days: 1)),
    );
    if (picked != null) {
      setState(() => _attDate = picked);
      await _loadRoster();
    }
  }

  void _markAllCurrentSlot(String status) {
    setState(() {
      final key = _attSlot == 'morning' ? 'morningStatus' : 'eveningStatus';
      for (final sid in _marks.keys) {
        _marks[sid] = {..._marks[sid]!, key: status};
      }
    });
  }

  Future<void> _performPassAction(Map pass, String action, {String? reason}) async {
    final id = (pass['id'] ?? '').toString();
    if (id.isEmpty || _busyPassId != null) return;

    setState(() => _busyPassId = id);
    try {
      dynamic res;
      if (action == 'approve') {
        res = await ApiService.put('/api/hostel/gate-passes/$id/approve-warden', {});
      } else if (action == 'reject') {
        res = await ApiService.put('/api/hostel/gate-passes/$id/reject', {
          'rejectionReason': (reason ?? '').trim(),
        });
      } else if (action == 'exit') {
        res = await ApiService.put('/api/hostel/gate-passes/$id/exit', {});
      } else if (action == 'entry') {
        res = await ApiService.put('/api/hostel/gate-passes/$id/entry', {});
      }

      if (!mounted) return;
      if (res is Map && res['success'] == true) {
        final msg = action == 'approve'
            ? 'Outpass approved by warden'
            : action == 'reject'
                ? 'Outpass rejected'
                : action == 'exit'
                    ? 'Student exit recorded'
                    : 'Student return recorded';
        _showSnack(msg);
        await _loadAll();
      } else {
        _showSnack(
          (res is Map ? res['message']?.toString() : null) ?? 'Action failed. Check permissions.',
          isError: true,
        );
      }
    } catch (_) {
      if (mounted) _showSnack('Network error while updating outpass', isError: true);
    } finally {
      if (mounted) setState(() => _busyPassId = null);
    }
  }

  void _openRejectSheet(Map pass) {
    final reasonCtrl = TextEditingController();
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (sheetCtx) {
        return SafeArea(
          bottom: true,
          child: Padding(
            padding: EdgeInsets.fromLTRB(
              20,
              16,
              20,
              20 + MediaQuery.of(sheetCtx).viewInsets.bottom,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 4,
                    decoration: BoxDecoration(
                      color: const Color(0xFFCBD5E1),
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: _rose.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Icon(Icons.cancel_rounded, color: _rose, size: 20),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Reject Gate Pass',
                        style: GoogleFonts.outfit(
                          fontSize: 18,
                          fontWeight: FontWeight.w700,
                          color: _textPrimary,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: _bg,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: _border),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        (pass['student']?['user']?['name'] ?? 'Student').toString(),
                        style: GoogleFonts.outfit(
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
                          color: _textPrimary,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${pass['passType'] ?? 'LEAVE'} • ${pass['destination']?.toString().isNotEmpty == true ? pass['destination'] : 'No destination'}',
                        style: GoogleFonts.poppins(fontSize: 12, color: _textMuted),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                Text(
                  'REJECTION REASON *',
                  style: GoogleFonts.poppins(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: _textMuted,
                    letterSpacing: 0.6,
                  ),
                ),
                const SizedBox(height: 6),
                TextField(
                  controller: reasonCtrl,
                  maxLines: 3,
                  autofocus: true,
                  decoration: InputDecoration(
                    hintText: 'Enter reason for rejection...',
                    filled: true,
                    fillColor: _bg,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: const BorderSide(color: _border),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: const BorderSide(color: _border),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: const BorderSide(color: _indigo, width: 1.5),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: ElevatedButton.icon(
                    onPressed: () {
                      final r = reasonCtrl.text.trim();
                      if (r.isEmpty) {
                        _showSnack('Please enter a rejection reason', isError: true);
                        return;
                      }
                      Navigator.pop(sheetCtx);
                      _performPassAction(pass, 'reject', reason: r);
                    },
                    icon: const Icon(Icons.close_rounded, size: 18),
                    label: Text(
                      'Confirm Rejection',
                      style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w700),
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: _rose,
                      foregroundColor: Colors.white,
                      elevation: 0,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    ).whenComplete(reasonCtrl.dispose);
  }

  Future<void> _callPhone(String rawPhone) async {
    final clean = rawPhone.replaceAll(RegExp(r'[^0-9+]'), '');
    if (clean.isEmpty) {
      _showSnack('No phone number available', isError: true);
      return;
    }
    final uri = Uri(scheme: 'tel', path: clean);
    try {
      await launchUrl(uri);
    } catch (_) {
      if (mounted) _showSnack('Unable to open dialer', isError: true);
    }
  }

  void _showSnack(String message, {bool isError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message, style: GoogleFonts.poppins(fontWeight: FontWeight.w500)),
        backgroundColor: isError ? _rose : _emerald,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      ),
    );
  }

  bool _isOverdue(Map pass) {
    final toDateStr = pass['toDate']?.toString();
    if (toDateStr == null || toDateStr.isEmpty) return false;
    final parsed = DateTime.tryParse(toDateStr);
    if (parsed == null) return false;
    final local = parsed.toLocal();
    int hour = 23;
    int minute = 59;
    final toTime = (pass['toTime'] ?? '').toString().trim();
    if (toTime.contains(':')) {
      final parts = toTime.split(':');
      hour = int.tryParse(parts[0]) ?? 23;
      minute = int.tryParse(parts[1]) ?? 59;
    }
    final deadline = DateTime(local.year, local.month, local.day, hour, minute);
    return DateTime.now().isAfter(deadline);
  }

  String _formatDate(dynamic raw) {
    if (raw == null) return '-';
    final d = DateTime.tryParse(raw.toString());
    if (d == null) return '-';
    return DateFormat('dd MMM yyyy').format(d.toLocal());
  }

  String _formatTime(dynamic raw) {
    if (raw == null) return '-';
    final d = DateTime.tryParse(raw.toString());
    if (d == null) return '-';
    return DateFormat('hh:mm a').format(d.toLocal());
  }

  String _studentClass(Map? student) {
    final cls = student?['class'] as Map?;
    if (cls == null) return '';
    return '${cls['name'] ?? ''}-${cls['section'] ?? ''}'.trim();
  }

  @override
  Widget build(BuildContext context) {
    final isHome = _section == 'home';

    return Scaffold(
      backgroundColor: _bg,
      drawer: isHome ? const AppDrawer(currentRoute: 'hostel_warden') : null,
      appBar: AppBar(
        toolbarHeight: 62,
        backgroundColor: Colors.transparent,
        elevation: 0,
        automaticallyImplyLeading: false,
        iconTheme: const IconThemeData(color: Colors.white),
        foregroundColor: Colors.white,
        leading: isHome
            ? Builder(
                builder: (ctx) => IconButton(
                  icon: const Icon(Icons.menu, color: Colors.white),
                  onPressed: () => Scaffold.of(ctx).openDrawer(),
                ),
              )
            : IconButton(
                tooltip: 'Back to Warden Hub',
                icon: const Icon(Icons.arrow_back, color: Colors.white),
                onPressed: () => _openSection('home'),
              ),
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [_navy, _navyDark],
              begin: Alignment.centerLeft,
              end: Alignment.centerRight,
            ),
          ),
        ),
        title: Text(
          _sectionTitle,
          style: GoogleFonts.outfit(
            color: Colors.white,
            fontWeight: FontWeight.w700,
            fontSize: 19,
          ),
        ),
        actions: [
          IconButton(
            tooltip: 'Mess QR Scanner',
            icon: const Icon(Icons.qr_code_scanner_rounded, color: Colors.white),
            onPressed: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const MessScannerScreen()),
            ),
          ),
          IconButton(
            tooltip: 'Refresh',
            icon: const Icon(Icons.refresh_rounded, color: Colors.white),
            onPressed: _loadAll,
          ),
        ],
      ),
      body: SafeArea(
        bottom: true,
        child: _loadingOverview && _hostels.isEmpty
            ? const Center(child: CircularProgressIndicator(color: _navy))
            : _section == 'roll_call'
                ? _buildRollCallTab()
                : _section == 'outpasses'
                    ? _buildOutpassesTab()
                    : _section == 'active_out'
                        ? _buildStudentsOutTab()
                        : _section == 'complaints'
                            ? _buildComplaintsTab()
                            : _buildOverviewTab(),
      ),
    );
  }

  // ──────────────────── HOME HUB (ZERO TABS — EXECUTIVE CARDS) ────────────────────
  Widget _buildOverviewTab() {
    final staying = _overviewHostelId.isEmpty
        ? _allAllocations.length
        : _allAllocations.where((a) => a is Map && a['hostelId']?.toString() == _overviewHostelId).length;
    final pending = _gatePasses
        .where((p) =>
            p is Map &&
            p['status']?.toString() == 'PENDING' &&
            (_overviewHostelId.isEmpty || p['hostelId']?.toString() == _overviewHostelId))
        .length;
    final openComplaints = _complaints
        .where((c) =>
            c is Map &&
            (c['status']?.toString() == 'OPEN' || c['status']?.toString() == 'IN_PROGRESS') &&
            (_overviewHostelId.isEmpty || c['hostelId']?.toString() == _overviewHostelId))
        .length;
    final outNow = _activePasses
        .where((p) =>
            p is Map &&
            (_overviewHostelId.isEmpty || p['hostelId']?.toString() == _overviewHostelId))
        .toList();
    final overdueCount = outNow.where((p) => p is Map && _isOverdue(p)).length;
    final totalRooms = _hostels
        .where((h) => h is Map && (_overviewHostelId.isEmpty || h['id']?.toString() == _overviewHostelId))
        .fold<int>(0, (sum, h) => sum + ((h['_count']?['rooms'] as num?)?.toInt() ?? 0));

    return RefreshIndicator(
      onRefresh: _loadAll,
      color: _navy,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 26),
        children: [
          // Dark Navy Hero Command Card
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [_navy, Color(0xFF1E3A8A), _navyDark],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(24),
              boxShadow: [
                BoxShadow(
                  color: _navy.withOpacity(0.28),
                  blurRadius: 20,
                  offset: const Offset(0, 10),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.14),
                        borderRadius: BorderRadius.circular(99),
                        border: Border.all(color: Colors.white.withOpacity(0.2)),
                      ),
                      child: Text(
                        'RESIDENTIAL COMMAND',
                        style: GoogleFonts.outfit(
                          fontSize: 10,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 0.9,
                          color: const Color(0xFFBAE6FD),
                        ),
                      ),
                    ),
                    const Spacer(),
                    Text(
                      DateFormat('dd MMM').format(DateTime.now()),
                      style: GoogleFonts.outfit(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: Colors.white70,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      '$staying',
                      style: GoogleFonts.outfit(
                        fontSize: 38,
                        fontWeight: FontWeight.w900,
                        height: 1,
                        color: Colors.white,
                      ),
                    ),
                    const SizedBox(width: 10),
                    Padding(
                      padding: const EdgeInsets.only(bottom: 5),
                      child: Text(
                        'Students Staying • $totalRooms Rooms',
                        style: GoogleFonts.poppins(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w500,
                          color: Colors.white70,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    _heroMetric('Marked', '$_savedTodayCount/${_roster.length}', const Color(0xFF6EE7B7)),
                    const SizedBox(width: 10),
                    _heroMetric('Out Now', '${outNow.length}', const Color(0xFF7DD3FC)),
                    const SizedBox(width: 10),
                    _heroMetric('Pending', '$pending', const Color(0xFFFCD34D)),
                  ],
                ),
                if (_hostels.isNotEmpty) ...[
                  const SizedBox(height: 14),
                  SizedBox(
                    height: 32,
                    child: ListView(
                      scrollDirection: Axis.horizontal,
                      children: [
                        _heroBlockPill('All Blocks', _overviewHostelId.isEmpty, () {
                          setState(() => _overviewHostelId = '');
                        }),
                        ..._hostels.whereType<Map>().map((h) {
                          final hid = (h['id'] ?? '').toString();
                          return Padding(
                            padding: const EdgeInsets.only(left: 8),
                            child: _heroBlockPill(
                              (h['name'] ?? 'Hostel').toString(),
                              _overviewHostelId == hid,
                              () => setState(() => _overviewHostelId = hid),
                            ),
                          );
                        }),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),

          if (overdueCount > 0) ...[
            const SizedBox(height: 14),
            InkWell(
              onTap: () => _openSection('active_out'),
              borderRadius: BorderRadius.circular(16),
              child: Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEF2F2),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFFECACA)),
                ),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(9),
                      decoration: BoxDecoration(
                        color: _rose,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Icon(Icons.warning_amber_rounded, color: Colors.white, size: 18),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '$overdueCount Student${overdueCount > 1 ? 's' : ''} Overdue',
                            style: GoogleFonts.outfit(
                              color: _rose,
                              fontWeight: FontWeight.w800,
                              fontSize: 14.5,
                            ),
                          ),
                          Text(
                            'Return deadline passed. Tap to open live list.',
                            style: GoogleFonts.poppins(
                              color: const Color(0xFF991B1B),
                              fontSize: 11.5,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Icon(Icons.chevron_right_rounded, color: _rose),
                  ],
                ),
              ),
            ),
          ],

          const SizedBox(height: 20),
          Text(
            'Warden Modules',
            style: GoogleFonts.outfit(
              fontSize: 15,
              fontWeight: FontWeight.w800,
              color: _textPrimary,
            ),
          ),
          const SizedBox(height: 10),

          // 2x2 Executive Module Grid (Zero Tabs!)
          Row(
            children: [
              Expanded(
                child: _moduleHubCard(
                  title: 'Roll Call',
                  subtitle: 'Morning & evening',
                  badge: '$_savedTodayCount/${_roster.length}',
                  icon: Icons.how_to_reg_rounded,
                  colors: const [Color(0xFF10B981), Color(0xFF059669)],
                  onTap: () => _openSection('roll_call'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _moduleHubCard(
                  title: 'Outpasses',
                  subtitle: 'Approve or reject',
                  badge: '$pending Pending',
                  icon: Icons.verified_user_rounded,
                  colors: const [Color(0xFFF59E0B), Color(0xFFD97706)],
                  onTap: () => _openSection('outpasses'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: _moduleHubCard(
                  title: 'Students Out',
                  subtitle: overdueCount > 0 ? '$overdueCount overdue!' : 'Live outside list',
                  badge: '${outNow.length} Out',
                  icon: Icons.exit_to_app_rounded,
                  colors: overdueCount > 0
                      ? const [Color(0xFFEF4444), Color(0xFFDC2626)]
                      : const [Color(0xFF0EA5E9), Color(0xFF0284C7)],
                  onTap: () => _openSection('active_out'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _moduleHubCard(
                  title: 'Complaints',
                  subtitle: 'Student requests',
                  badge: '$openComplaints Open',
                  icon: Icons.report_problem_rounded,
                  colors: const [Color(0xFFF43F5E), Color(0xFFE11D48)],
                  onTap: () => _openSection('complaints'),
                ),
              ),
            ],
          ),

          const SizedBox(height: 12),

          // Full-width Mess QR Scanner Action Card
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () => Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const MessScannerScreen()),
              ),
              borderRadius: BorderRadius.circular(20),
              child: Ink(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFF4F46E5), Color(0xFF0E2666)],
                    begin: Alignment.centerLeft,
                    end: Alignment.centerRight,
                  ),
                  borderRadius: BorderRadius.circular(20),
                  boxShadow: [
                    BoxShadow(
                      color: _indigo.withOpacity(0.24),
                      blurRadius: 14,
                      offset: const Offset(0, 6),
                    ),
                  ],
                ),
                child: Row(
                  children: [
                    Container(
                      width: 48,
                      height: 48,
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.18),
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: const Icon(Icons.qr_code_scanner_rounded, color: Colors.white, size: 26),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Mess QR Scanner',
                            style: GoogleFonts.outfit(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: Colors.white,
                            ),
                          ),
                          Text(
                            'Verify Breakfast, Lunch, Snacks & Dinner cards',
                            style: GoogleFonts.poppins(fontSize: 11.5, color: Colors.white70),
                          ),
                        ],
                      ),
                    ),
                    const Icon(Icons.chevron_right_rounded, color: Colors.white, size: 24),
                  ],
                ),
              ),
            ),
          ),

          const SizedBox(height: 22),

          // Hostel blocks list
          Text(
            'Hostel Blocks',
            style: GoogleFonts.outfit(
              fontSize: 15,
              fontWeight: FontWeight.w800,
              color: _textPrimary,
            ),
          ),
          const SizedBox(height: 10),
          if (_hostels.isEmpty)
            _emptyState(
              icon: Icons.domain_rounded,
              title: 'No Hostel Blocks Found',
              subtitle: 'Add hostel blocks and room allocations from the Web Admin portal.',
            )
          else
            ..._hostels.whereType<Map>().map((h) {
              final cap = (h['capacity'] as num?)?.toInt() ?? 0;
              final students = (h['_count']?['allocations'] as num?)?.toInt() ?? 0;
              final rooms = (h['_count']?['rooms'] as num?)?.toInt() ?? 0;
              final pct = cap > 0 ? (students / cap).clamp(0.0, 1.0) : 0.0;
              final wardenName = (h['warden']?['user']?['name'] ?? '').toString();

              return Container(
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.all(15),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: _border),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.03),
                      blurRadius: 10,
                      offset: const Offset(0, 3),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 42,
                          height: 42,
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              colors: [_navy.withOpacity(0.12), _indigo.withOpacity(0.12)],
                            ),
                            borderRadius: BorderRadius.circular(13),
                          ),
                          child: const Icon(Icons.domain_rounded, color: _navy, size: 22),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                (h['name'] ?? 'Hostel').toString(),
                                style: GoogleFonts.outfit(
                                  fontSize: 15.5,
                                  fontWeight: FontWeight.w800,
                                  color: _textPrimary,
                                ),
                              ),
                              if (wardenName.isNotEmpty)
                                Text(
                                  'Warden: $wardenName',
                                  style: GoogleFonts.poppins(fontSize: 11.5, color: _textMuted),
                                ),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3.5),
                          decoration: BoxDecoration(
                            color: _indigo.withOpacity(0.08),
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: _indigo.withOpacity(0.2)),
                          ),
                          child: Text(
                            (h['type'] ?? 'HOSTEL').toString().toUpperCase(),
                            style: GoogleFonts.outfit(
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              color: _indigo,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(6),
                      child: LinearProgressIndicator(
                        value: pct,
                        minHeight: 7,
                        backgroundColor: const Color(0xFFE2E8F0),
                        valueColor: AlwaysStoppedAnimation<Color>(
                          pct >= 0.9 ? _rose : _emerald,
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          '$students / $cap students',
                          style: GoogleFonts.poppins(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: _textPrimary,
                          ),
                        ),
                        Text(
                          '$rooms rooms',
                          style: GoogleFonts.poppins(fontSize: 12, color: _textMuted),
                        ),
                      ],
                    ),
                  ],
                ),
              );
            }),
        ],
      ),
    );
  }

  Widget _heroMetric(String label, String value, Color color) => Expanded(
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
          decoration: BoxDecoration(
            color: Colors.white.withOpacity(0.11),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: Colors.white.withOpacity(0.14)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                value,
                style: GoogleFonts.outfit(
                  fontSize: 17,
                  fontWeight: FontWeight.w900,
                  color: color,
                ),
              ),
              Text(
                label,
                style: GoogleFonts.poppins(
                  fontSize: 10,
                  fontWeight: FontWeight.w500,
                  color: Colors.white70,
                ),
              ),
            ],
          ),
        ),
      );

  Widget _heroBlockPill(String label, bool selected, VoidCallback onTap) => GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: selected ? Colors.white : Colors.white.withOpacity(0.14),
            borderRadius: BorderRadius.circular(99),
          ),
          child: Text(
            label,
            style: GoogleFonts.outfit(
              fontSize: 11.5,
              fontWeight: FontWeight.w800,
              color: selected ? _navy : Colors.white,
            ),
          ),
        ),
      );

  Widget _moduleHubCard({
    required String title,
    required String subtitle,
    required String badge,
    required IconData icon,
    required List<Color> colors,
    required VoidCallback onTap,
  }) =>
      Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(20),
          child: Ink(
            padding: const EdgeInsets.all(15),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: _border),
              boxShadow: [
                BoxShadow(
                  color: colors[0].withOpacity(0.08),
                  blurRadius: 14,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          colors: colors,
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        borderRadius: BorderRadius.circular(14),
                        boxShadow: [
                          BoxShadow(
                            color: colors[0].withOpacity(0.28),
                            blurRadius: 8,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Icon(icon, color: Colors.white, size: 22),
                    ),
                    const Icon(Icons.chevron_right_rounded, color: Color(0xFF94A3B8), size: 20),
                  ],
                ),
                const SizedBox(height: 14),
                Text(
                  title,
                  style: GoogleFonts.outfit(
                    fontSize: 15.5,
                    fontWeight: FontWeight.w800,
                    color: _textPrimary,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  subtitle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.poppins(fontSize: 11, color: _textMuted),
                ),
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3.5),
                  decoration: BoxDecoration(
                    color: colors[0].withOpacity(0.10),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    badge,
                    style: GoogleFonts.outfit(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: colors[1],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      );

  // ────────────────────────── TAB 2: ROLL CALL ──────────────────────────
  Widget _buildRollCallTab() {
    final slotKey = _attSlot == 'morning' ? 'morningStatus' : 'eveningStatus';
    final canEdit = _canWardenActForHostel(_attHostelId);

    int presentCount = 0;
    int absentCount = 0;
    int leaveCount = 0;
    for (final s in _roster) {
      final st = _marks[s['id']]?[slotKey] ?? 'PRESENT';
      if (st == 'ABSENT') {
        absentCount++;
      } else if (st == 'ON_LEAVE') {
        leaveCount++;
      } else {
        presentCount++;
      }
    }

    final q = _attSearchCtrl.text.trim().toLowerCase();
    final filtered = _roster.where((s) {
      if (q.isEmpty) return true;
      return s['name'].toString().toLowerCase().contains(q) ||
          s['rollNo'].toString().toLowerCase().contains(q) ||
          s['room'].toString().toLowerCase().contains(q);
    }).toList();

    return Column(
      children: [
        // Controls header
        Container(
          padding: const EdgeInsets.fromLTRB(14, 12, 14, 10),
          decoration: const BoxDecoration(
            color: Colors.white,
            border: Border(bottom: BorderSide(color: _border)),
          ),
          child: Column(
            children: [
              Row(
                children: [
                  Expanded(
                    flex: 3,
                    child: Container(
                      height: 42,
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      decoration: BoxDecoration(
                        color: _bg,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: _border),
                      ),
                      child: DropdownButtonHideUnderline(
                        child: DropdownButton<String>(
                          isExpanded: true,
                          value: _attHostelId.isEmpty ? null : _attHostelId,
                          hint: Text('Select hostel', style: GoogleFonts.poppins(fontSize: 12.5)),
                          items: _hostels.whereType<Map>().map((h) {
                            return DropdownMenuItem<String>(
                              value: h['id'].toString(),
                              child: Text(
                                (h['name'] ?? 'Hostel').toString(),
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.outfit(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w600,
                                  color: _textPrimary,
                                ),
                              ),
                            );
                          }).toList(),
                          onChanged: (val) async {
                            if (val == null) return;
                            setState(() => _attHostelId = val);
                            await _loadRoster();
                          },
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  InkWell(
                    onTap: _pickAttendanceDate,
                    borderRadius: BorderRadius.circular(10),
                    child: Container(
                      height: 42,
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      decoration: BoxDecoration(
                        color: _bg,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: _border),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.calendar_today_rounded, size: 15, color: _indigo),
                          const SizedBox(width: 6),
                          Text(
                            DateFormat('dd MMM').format(_attDate),
                            style: GoogleFonts.outfit(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                              color: _textPrimary,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              // Morning / Evening toggle + Mark All Present
              Row(
                children: [
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.all(3),
                      decoration: BoxDecoration(
                        color: _bg,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: _border),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: _slotToggle(
                              label: 'Morning',
                              icon: Icons.wb_sunny_outlined,
                              active: _attSlot == 'morning',
                              onTap: () => setState(() => _attSlot = 'morning'),
                            ),
                          ),
                          Expanded(
                            child: _slotToggle(
                              label: 'Evening',
                              icon: Icons.nightlight_outlined,
                              active: _attSlot == 'evening',
                              onTap: () => setState(() => _attSlot = 'evening'),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  if (canEdit && _roster.isNotEmpty) ...[
                    const SizedBox(width: 8),
                    TextButton.icon(
                      onPressed: () => _markAllCurrentSlot('PRESENT'),
                      icon: const Icon(Icons.done_all_rounded, size: 16),
                      label: const Text('All P'),
                      style: TextButton.styleFrom(
                        backgroundColor: _emerald.withOpacity(0.1),
                        foregroundColor: _emerald,
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                        textStyle: GoogleFonts.outfit(fontSize: 12, fontWeight: FontWeight.w700),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                    ),
                  ],
                ],
              ),
              const SizedBox(height: 10),
              // Search + live counts
              Row(
                children: [
                  Expanded(
                    child: SizedBox(
                      height: 36,
                      child: TextField(
                        controller: _attSearchCtrl,
                        onChanged: (_) => setState(() {}),
                        style: GoogleFonts.poppins(fontSize: 12.5),
                        decoration: InputDecoration(
                          hintText: 'Search name, roll or room...',
                          prefixIcon: const Icon(Icons.search_rounded, size: 17, color: _textMuted),
                          contentPadding: const EdgeInsets.symmetric(horizontal: 10),
                          filled: true,
                          fillColor: _bg,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(10),
                            borderSide: const BorderSide(color: _border),
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(10),
                            borderSide: const BorderSide(color: _border),
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  _countDot('P', presentCount, _emerald),
                  const SizedBox(width: 4),
                  _countDot('A', absentCount, _rose),
                  const SizedBox(width: 4),
                  _countDot('L', leaveCount, _amber),
                ],
              ),
            ],
          ),
        ),

        // Roster list
        Expanded(
          child: _loadingRoster
              ? const Center(child: CircularProgressIndicator(color: _navy))
              : filtered.isEmpty
                  ? ListView(
                      padding: const EdgeInsets.all(24),
                      children: [
                        _emptyState(
                          icon: Icons.people_outline_rounded,
                          title: 'No Hostel Students',
                          subtitle: _hostels.isEmpty
                              ? 'Add hostels and allocate students on the web portal.'
                              : 'No active allocations found matching this filter.',
                        ),
                      ],
                    )
                  : ListView.builder(
                      padding: const EdgeInsets.fromLTRB(14, 12, 14, 16),
                      itemCount: filtered.length,
                      itemBuilder: (ctx, i) {
                        final s = filtered[i];
                        final sid = s['id'].toString();
                        final current = _marks[sid]?[slotKey] ?? 'PRESENT';
                        final roomText = s['room'].toString().isNotEmpty
                            ? 'Rm ${s['room']}${s['bed'].toString().isNotEmpty ? ' • ${s['bed']}' : ''}'
                            : 'No Room';

                        return Container(
                          margin: const EdgeInsets.only(bottom: 8),
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(
                              color: current == 'ABSENT'
                                  ? _rose.withOpacity(0.35)
                                  : current == 'ON_LEAVE'
                                      ? _amber.withOpacity(0.35)
                                      : _border,
                            ),
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      s['name'].toString(),
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: GoogleFonts.outfit(
                                        fontSize: 14,
                                        fontWeight: FontWeight.w700,
                                        color: _textPrimary,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      'Roll ${s['rollNo']} • ${s['className']} • $roomText',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: GoogleFonts.poppins(fontSize: 11, color: _textMuted),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 8),
                              _statusBtn('P', current == 'PRESENT', _emerald, canEdit, () {
                                setState(() => _marks[sid] = {..._marks[sid]!, slotKey: 'PRESENT'});
                              }),
                              const SizedBox(width: 4),
                              _statusBtn('A', current == 'ABSENT', _rose, canEdit, () {
                                setState(() => _marks[sid] = {..._marks[sid]!, slotKey: 'ABSENT'});
                              }),
                              const SizedBox(width: 4),
                              _statusBtn('L', current == 'ON_LEAVE', _amber, canEdit, () {
                                setState(() => _marks[sid] = {..._marks[sid]!, slotKey: 'ON_LEAVE'});
                              }),
                            ],
                          ),
                        );
                      },
                    ),
        ),

        // Bottom sticky Save bar
        if (canEdit && _roster.isNotEmpty)
          Container(
            decoration: BoxDecoration(
              color: Colors.white,
              border: const Border(top: BorderSide(color: _border)),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.05),
                  blurRadius: 10,
                  offset: const Offset(0, -2),
                ),
              ],
            ),
            child: SafeArea(
              bottom: true,
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
                child: Row(
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          _savedTodayCount > 0 ? 'Saved: $_savedTodayCount/${_roster.length}' : 'Not saved yet',
                          style: GoogleFonts.outfit(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w700,
                            color: _savedTodayCount > 0 ? _emerald : _amber,
                          ),
                        ),
                        Text(
                          '${_attSlot == 'morning' ? 'Morning' : 'Evening'} • ${DateFormat('dd MMM').format(_attDate)}',
                          style: GoogleFonts.poppins(fontSize: 10.5, color: _textMuted),
                        ),
                      ],
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: SizedBox(
                        height: 46,
                        child: ElevatedButton.icon(
                          onPressed: _savingAttendance ? null : _saveAttendance,
                          icon: _savingAttendance
                              ? const SizedBox(
                                  width: 16,
                                  height: 16,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Colors.white,
                                  ),
                                )
                              : const Icon(Icons.save_rounded, size: 18),
                          label: Text(
                            _savingAttendance ? 'Saving...' : 'Save Attendance',
                            style: GoogleFonts.outfit(fontSize: 14.5, fontWeight: FontWeight.w700),
                          ),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: _navy,
                            foregroundColor: Colors.white,
                            elevation: 0,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }

  Widget _slotToggle({
    required String label,
    required IconData icon,
    required bool active,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 7),
        decoration: BoxDecoration(
          color: active ? _navy : Colors.transparent,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 14, color: active ? Colors.white : _textMuted),
            const SizedBox(width: 5),
            Text(
              label,
              style: GoogleFonts.outfit(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: active ? Colors.white : _textMuted,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _countDot(String code, int count, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 5),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: color.withOpacity(0.25)),
      ),
      child: Text(
        '$code:$count',
        style: GoogleFonts.outfit(fontSize: 11, fontWeight: FontWeight.w800, color: color),
      ),
    );
  }

  Widget _statusBtn(
    String label,
    bool active,
    Color color,
    bool enabled,
    VoidCallback onTap,
  ) {
    return InkWell(
      onTap: enabled ? onTap : null,
      borderRadius: BorderRadius.circular(8),
      child: Container(
        width: 34,
        height: 34,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: active ? color : _bg,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: active ? color : _border),
        ),
        child: Text(
          label,
          style: GoogleFonts.outfit(
            fontSize: 12.5,
            fontWeight: FontWeight.w800,
            color: active ? Colors.white : _textMuted,
          ),
        ),
      ),
    );
  }

  // ────────────────────────── TAB 3: OUTPASSES ──────────────────────────
  Widget _buildOutpassesTab() {
    final q = _passSearchCtrl.text.trim().toLowerCase();
    final filtered = _gatePasses.whereType<Map>().where((p) {
      if (_passStatusFilter.isNotEmpty && p['status']?.toString() != _passStatusFilter) {
        return false;
      }
      if (_passHostelFilter.isNotEmpty && p['hostelId']?.toString() != _passHostelFilter) {
        return false;
      }
      if (q.isNotEmpty) {
        final name = (p['student']?['user']?['name'] ?? '').toString().toLowerCase();
        final roll = (p['student']?['rollNo'] ?? '').toString().toLowerCase();
        final dest = (p['destination'] ?? '').toString().toLowerCase();
        if (!name.contains(q) && !roll.contains(q) && !dest.contains(q)) return false;
      }
      return true;
    }).toList();

    final statuses = [
      {'key': 'PENDING', 'label': 'Pending'},
      {'key': 'APPROVED', 'label': 'Approved'},
      {'key': 'ACTIVE', 'label': 'Out Now'},
      {'key': 'COMPLETED', 'label': 'Returned'},
      {'key': 'REJECTED', 'label': 'Rejected'},
      {'key': '', 'label': 'All'},
    ];

    return Column(
      children: [
        Container(
          padding: const EdgeInsets.fromLTRB(14, 10, 14, 10),
          decoration: const BoxDecoration(
            color: Colors.white,
            border: Border(bottom: BorderSide(color: _border)),
          ),
          child: Column(
            children: [
              SizedBox(
                height: 34,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: statuses.map((s) {
                    final key = s['key']!;
                    return Padding(
                      padding: const EdgeInsets.only(right: 6),
                      child: _filterChip(
                        label: s['label']!,
                        selected: _passStatusFilter == key,
                        onTap: () => setState(() => _passStatusFilter = key),
                      ),
                    );
                  }).toList(),
                ),
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: SizedBox(
                      height: 38,
                      child: TextField(
                        controller: _passSearchCtrl,
                        onChanged: (_) => setState(() {}),
                        style: GoogleFonts.poppins(fontSize: 12.5),
                        decoration: InputDecoration(
                          hintText: 'Search student or destination...',
                          prefixIcon: const Icon(Icons.search_rounded, size: 17, color: _textMuted),
                          contentPadding: const EdgeInsets.symmetric(horizontal: 10),
                          filled: true,
                          fillColor: _bg,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(10),
                            borderSide: const BorderSide(color: _border),
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(10),
                            borderSide: const BorderSide(color: _border),
                          ),
                        ),
                      ),
                    ),
                  ),
                  if (_hostels.length > 1) ...[
                    const SizedBox(width: 8),
                    Container(
                      height: 38,
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                      decoration: BoxDecoration(
                        color: _bg,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: _border),
                      ),
                      child: DropdownButtonHideUnderline(
                        child: DropdownButton<String>(
                          value: _passHostelFilter,
                          items: [
                            DropdownMenuItem(
                              value: '',
                              child: Text('All Blocks', style: GoogleFonts.outfit(fontSize: 12)),
                            ),
                            ..._hostels.whereType<Map>().map(
                                  (h) => DropdownMenuItem(
                                    value: h['id'].toString(),
                                    child: Text(
                                      (h['name'] ?? 'Hostel').toString(),
                                      style: GoogleFonts.outfit(fontSize: 12),
                                    ),
                                  ),
                                ),
                          ],
                          onChanged: (v) => setState(() => _passHostelFilter = v ?? ''),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _loadAll,
            child: filtered.isEmpty
                ? ListView(
                    padding: const EdgeInsets.all(24),
                    children: [
                      _emptyState(
                        icon: Icons.exit_to_app_rounded,
                        title: 'No Gate Passes Found',
                        subtitle: 'Requests matching this filter will appear here.',
                      ),
                    ],
                  )
                : ListView.builder(
                    padding: EdgeInsets.fromLTRB(
                      14,
                      12,
                      14,
                      24 + MediaQuery.of(context).padding.bottom,
                    ),
                    itemCount: filtered.length,
                    itemBuilder: (ctx, i) => _buildPassCard(filtered[i]),
                  ),
          ),
        ),
      ],
    );
  }

  Widget _buildPassCard(Map pass) {
    final status = (pass['status'] ?? 'PENDING').toString().toUpperCase();
    final student = pass['student'] as Map?;
    final name = (student?['user']?['name'] ?? 'Student').toString();
    final phone = (student?['user']?['phone'] ?? '').toString();
    final roll = (student?['rollNo'] ?? '-').toString();
    final cls = _studentClass(student);
    final hostelName = (pass['hostel']?['name'] ?? '').toString();
    final hostelId = (pass['hostelId'] ?? '').toString();
    final passId = (pass['id'] ?? '').toString();
    final parentApp = (pass['parentApproval'] ?? 'PENDING').toString().toUpperCase();
    final wardenApp = (pass['wardenApproval'] ?? 'PENDING').toString().toUpperCase();
    final busy = _busyPassId == passId;

    final canApprove = _canWardenActForHostel(hostelId);
    final statusColor = status == 'APPROVED'
        ? _emerald
        : status == 'ACTIVE'
            ? _sky
            : status == 'REJECTED'
                ? _rose
                : status == 'COMPLETED'
                    ? _textMuted
                    : _amber;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _border),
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
          // Top row: avatar + name + status badge
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              CircleAvatar(
                radius: 20,
                backgroundColor: statusColor.withOpacity(0.12),
                child: Text(
                  name.isNotEmpty ? name[0].toUpperCase() : 'S',
                  style: GoogleFonts.outfit(
                    color: statusColor,
                    fontWeight: FontWeight.w800,
                    fontSize: 16,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      name,
                      style: GoogleFonts.outfit(
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                        color: _textPrimary,
                      ),
                    ),
                    Text(
                      'Roll $roll${cls.isNotEmpty ? ' • $cls' : ''}${hostelName.isNotEmpty ? ' • $hostelName' : ''}',
                      style: GoogleFonts.poppins(fontSize: 11.5, color: _textMuted),
                    ),
                  ],
                ),
              ),
              _statusPill(status, statusColor),
            ],
          ),
          const SizedBox(height: 10),
          // Details box
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: _bg,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: _border),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Icon(Icons.schedule_rounded, size: 14, color: _indigo),
                    const SizedBox(width: 5),
                    Expanded(
                      child: Text(
                        '${_formatDate(pass['fromDate'])} ${pass['fromTime'] ?? ''}  →  ${_formatDate(pass['toDate'])} ${pass['toTime'] ?? ''}',
                        style: GoogleFonts.poppins(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          color: _textPrimary,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  '${pass['passType'] ?? 'LEAVE'}${pass['destination']?.toString().isNotEmpty == true ? ' • To: ${pass['destination']}' : ''}',
                  style: GoogleFonts.poppins(fontSize: 11.5, color: _textMuted),
                ),
                if (pass['reason']?.toString().isNotEmpty == true) ...[
                  const SizedBox(height: 3),
                  Text(
                    'Reason: ${pass['reason']}',
                    style: GoogleFonts.poppins(fontSize: 11.5, color: _textPrimary),
                  ),
                ],
                if (status == 'REJECTED' && pass['rejectionReason']?.toString().isNotEmpty == true) ...[
                  const SizedBox(height: 4),
                  Text(
                    'Rejected: ${pass['rejectionReason']}',
                    style: GoogleFonts.poppins(
                      fontSize: 11.5,
                      color: _rose,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 8),
          // Dual approval badges
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              _miniApprovalBadge('Parent', parentApp),
              _miniApprovalBadge('Warden', wardenApp),
            ],
          ),
          const SizedBox(height: 10),
          // Action buttons
          Row(
            children: [
              if (phone.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: IconButton(
                    tooltip: 'Call Student',
                    onPressed: () => _callPhone(phone),
                    icon: const Icon(Icons.call_rounded, size: 18),
                    style: IconButton.styleFrom(
                      backgroundColor: _indigo.withOpacity(0.1),
                      foregroundColor: _indigo,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                  ),
                ),
              if (status == 'PENDING' && canApprove) ...[
                if (wardenApp != 'APPROVED')
                  Expanded(
                    child: SizedBox(
                      height: 40,
                      child: ElevatedButton.icon(
                        onPressed: busy ? null : () => _performPassAction(pass, 'approve'),
                        icon: busy
                            ? const SizedBox(
                                width: 14,
                                height: 14,
                                child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                              )
                            : const Icon(Icons.check_circle_rounded, size: 16),
                        label: const Text('Approve'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: _emerald,
                          foregroundColor: Colors.white,
                          elevation: 0,
                          textStyle: GoogleFonts.outfit(fontSize: 13, fontWeight: FontWeight.w700),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                        ),
                      ),
                    ),
                  )
                else
                  Expanded(
                    child: Container(
                      height: 40,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: _amber.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: _amber.withOpacity(0.3)),
                      ),
                      child: Text(
                        'Waiting Parent Approval',
                        style: GoogleFonts.outfit(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: _amber,
                        ),
                      ),
                    ),
                  ),
                const SizedBox(width: 8),
                SizedBox(
                  height: 40,
                  child: OutlinedButton.icon(
                    onPressed: busy ? null : () => _openRejectSheet(pass),
                    icon: const Icon(Icons.close_rounded, size: 16),
                    label: const Text('Reject'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: _rose,
                      side: const BorderSide(color: Color(0xFFFECACA)),
                      textStyle: GoogleFonts.outfit(fontSize: 13, fontWeight: FontWeight.w700),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                  ),
                ),
              ],
              if (status == 'APPROVED' && _canGateOperate)
                Expanded(
                  child: SizedBox(
                    height: 40,
                    child: ElevatedButton.icon(
                      onPressed: busy ? null : () => _performPassAction(pass, 'exit'),
                      icon: const Icon(Icons.logout_rounded, size: 16),
                      label: const Text('Mark Exit (Out)'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: _sky,
                        foregroundColor: Colors.white,
                        elevation: 0,
                        textStyle: GoogleFonts.outfit(fontSize: 13, fontWeight: FontWeight.w700),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                    ),
                  ),
                ),
              if (status == 'ACTIVE' && _canGateOperate)
                Expanded(
                  child: SizedBox(
                    height: 40,
                    child: ElevatedButton.icon(
                      onPressed: busy ? null : () => _performPassAction(pass, 'entry'),
                      icon: const Icon(Icons.login_rounded, size: 16),
                      label: const Text('Mark Returned (Entry)'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: _emerald,
                        foregroundColor: Colors.white,
                        elevation: 0,
                        textStyle: GoogleFonts.outfit(fontSize: 13, fontWeight: FontWeight.w700),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }

  // ────────────────────────── TAB 4: STUDENTS OUT ──────────────────────────
  Widget _buildStudentsOutTab() {
    final activeList = _activePasses.whereType<Map>().toList()
      ..sort((a, b) {
        final ao = _isOverdue(a) ? 0 : 1;
        final bo = _isOverdue(b) ? 0 : 1;
        return ao.compareTo(bo);
      });

    return RefreshIndicator(
      onRefresh: _loadAll,
      child: activeList.isEmpty
          ? ListView(
              padding: const EdgeInsets.all(24),
              children: [
                _emptyState(
                  icon: Icons.check_circle_rounded,
                  title: 'Everyone Is Inside',
                  subtitle: 'No students are currently outside on an active hostel gate pass.',
                ),
              ],
            )
          : ListView.builder(
              padding: EdgeInsets.fromLTRB(
                14,
                14,
                14,
                24 + MediaQuery.of(context).padding.bottom,
              ),
              itemCount: activeList.length,
              itemBuilder: (ctx, i) {
                final pass = activeList[i];
                final student = pass['student'] as Map?;
                final name = (student?['user']?['name'] ?? 'Student').toString();
                final phone = (student?['user']?['phone'] ?? '').toString();
                final roll = (student?['rollNo'] ?? '-').toString();
                final cls = _studentClass(student);
                final hostelName = (pass['hostel']?['name'] ?? '-').toString();
                final overdue = _isOverdue(pass);
                final passId = (pass['id'] ?? '').toString();
                final busy = _busyPassId == passId;

                return Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(
                      color: overdue ? const Color(0xFFFCA5A5) : _sky.withOpacity(0.3),
                      width: overdue ? 1.5 : 1,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: (overdue ? _rose : _sky).withOpacity(0.06),
                        blurRadius: 10,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          CircleAvatar(
                            radius: 20,
                            backgroundColor: (overdue ? _rose : _sky).withOpacity(0.12),
                            child: Icon(
                              overdue ? Icons.warning_amber_rounded : Icons.exit_to_app_rounded,
                              color: overdue ? _rose : _sky,
                              size: 20,
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  name,
                                  style: GoogleFonts.outfit(
                                    fontSize: 15,
                                    fontWeight: FontWeight.w700,
                                    color: _textPrimary,
                                  ),
                                ),
                                Text(
                                  'Roll $roll${cls.isNotEmpty ? ' • $cls' : ''} • $hostelName',
                                  style: GoogleFonts.poppins(fontSize: 11.5, color: _textMuted),
                                ),
                              ],
                            ),
                          ),
                          _statusPill(overdue ? 'OVERDUE' : 'OUT', overdue ? _rose : _sky),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: overdue ? const Color(0xFFFEF2F2) : _bg,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Out Since: ${_formatDate(pass['actualOutTime'])} at ${_formatTime(pass['actualOutTime'])}',
                              style: GoogleFonts.poppins(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w600,
                                color: _textPrimary,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              'Expected Return: ${_formatDate(pass['toDate'])} ${pass['toTime'] ?? ''}',
                              style: GoogleFonts.poppins(
                                fontSize: 11.5,
                                fontWeight: overdue ? FontWeight.w700 : FontWeight.w500,
                                color: overdue ? _rose : _textMuted,
                              ),
                            ),
                            if (pass['destination']?.toString().isNotEmpty == true) ...[
                              const SizedBox(height: 2),
                              Text(
                                'Destination: ${pass['destination']}',
                                style: GoogleFonts.poppins(fontSize: 11.5, color: _textMuted),
                              ),
                            ],
                          ],
                        ),
                      ),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          if (phone.isNotEmpty)
                            Padding(
                              padding: const EdgeInsets.only(right: 8),
                              child: OutlinedButton.icon(
                                onPressed: () => _callPhone(phone),
                                icon: const Icon(Icons.call_rounded, size: 16),
                                label: const Text('Call'),
                                style: OutlinedButton.styleFrom(
                                  foregroundColor: _indigo,
                                  side: BorderSide(color: _indigo.withOpacity(0.3)),
                                  textStyle: GoogleFonts.outfit(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w700,
                                  ),
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                ),
                              ),
                            ),
                          if (_canGateOperate)
                            Expanded(
                              child: SizedBox(
                                height: 40,
                                child: ElevatedButton.icon(
                                  onPressed: busy ? null : () => _performPassAction(pass, 'entry'),
                                  icon: busy
                                      ? const SizedBox(
                                          width: 14,
                                          height: 14,
                                          child: CircularProgressIndicator(
                                            strokeWidth: 2,
                                            color: Colors.white,
                                          ),
                                        )
                                      : const Icon(Icons.login_rounded, size: 16),
                                  label: const Text('Mark Returned'),
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: _emerald,
                                    foregroundColor: Colors.white,
                                    elevation: 0,
                                    textStyle: GoogleFonts.outfit(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                    ),
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                  ),
                                ),
                              ),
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

  // ────────────────────────── HELPERS ──────────────────────────
  Widget _filterChip({
    required String label,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: selected ? _navy : Colors.white,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: selected ? _navy : _border),
        ),
        child: Text(
          label,
          style: GoogleFonts.outfit(
            fontSize: 12.5,
            fontWeight: FontWeight.w700,
            color: selected ? Colors.white : _textMuted,
          ),
        ),
      ),
    );
  }

  Widget _statusPill(String label, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: color.withOpacity(0.3)),
      ),
      child: Text(
        label,
        style: GoogleFonts.outfit(
          fontSize: 10.5,
          fontWeight: FontWeight.w800,
          color: color,
        ),
      ),
    );
  }

  Widget _miniApprovalBadge(String roleLabel, String state) {
    final approved = state == 'APPROVED';
    final color = approved ? _emerald : _amber;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: color.withOpacity(0.25)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            approved ? Icons.check_circle_rounded : Icons.schedule_rounded,
            size: 12,
            color: color,
          ),
          const SizedBox(width: 4),
          Text(
            '$roleLabel: ${approved ? 'Approved' : 'Pending'}',
            style: GoogleFonts.outfit(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: color,
            ),
          ),
        ],
      ),
    );
  }

  // ────────────────────────── TAB 5: COMPLAINTS ──────────────────────────
  Future<void> _updateComplaintStatus(
    Map comp,
    String nextStatus, {
    String? note,
  }) async {
    final id = (comp['id'] ?? '').toString();
    if (id.isEmpty || _busyComplaintId != null) return;
    setState(() => _busyComplaintId = id);
    try {
      final body = <String, dynamic>{'status': nextStatus};
      if (nextStatus == 'RESOLVED' && note != null && note.trim().isNotEmpty) {
        body['resolution'] = note.trim();
      }
      if (nextStatus == 'REJECTED') {
        body['rejectionReason'] = (note ?? '').trim();
      }
      final res = await ApiService.put('/api/hostel/complaints/$id', body);
      if (!mounted) return;
      if (res is Map && res['success'] == true) {
        _showSnack('Complaint updated to ${nextStatus.replaceAll('_', ' ')}');
        await _loadAll();
      } else {
        _showSnack(
          (res is Map ? res['message']?.toString() : null) ?? 'Failed to update complaint',
          isError: true,
        );
      }
    } catch (_) {
      if (mounted) _showSnack('Network error while updating complaint', isError: true);
    } finally {
      if (mounted) setState(() => _busyComplaintId = null);
    }
  }

  void _openComplaintActionSheet(Map comp, String action) {
    final noteCtrl = TextEditingController();
    final isResolve = action == 'RESOLVED';
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (sheetCtx) => SafeArea(
        bottom: true,
        child: Padding(
          padding: EdgeInsets.fromLTRB(
            20,
            16,
            20,
            20 + MediaQuery.of(sheetCtx).viewInsets.bottom,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: const Color(0xFFCBD5E1),
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              Text(
                isResolve ? 'Resolve Complaint' : 'Reject Complaint',
                style: GoogleFonts.outfit(
                  fontSize: 18,
                  fontWeight: FontWeight.w700,
                  color: _textPrimary,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                (comp['subject'] ?? '').toString(),
                style: GoogleFonts.poppins(fontSize: 12.5, color: _textMuted),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: noteCtrl,
                maxLines: 3,
                autofocus: true,
                decoration: InputDecoration(
                  hintText: isResolve
                      ? 'Resolution notes (optional)...'
                      : 'Enter rejection reason *',
                  filled: true,
                  fillColor: _bg,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: const BorderSide(color: _border),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              SizedBox(
                width: double.infinity,
                height: 46,
                child: ElevatedButton(
                  onPressed: () {
                    if (!isResolve && noteCtrl.text.trim().isEmpty) {
                      _showSnack('Rejection reason is required', isError: true);
                      return;
                    }
                    Navigator.pop(sheetCtx);
                    _updateComplaintStatus(comp, action, note: noteCtrl.text.trim());
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: isResolve ? _emerald : _rose,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: Text(
                    isResolve ? 'Confirm & Notify Student' : 'Confirm Rejection',
                    style: GoogleFonts.outfit(fontSize: 14.5, fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    ).whenComplete(noteCtrl.dispose);
  }

  Widget _buildComplaintsTab() {
    final statuses = [
      {'key': 'OPEN', 'label': 'Open'},
      {'key': 'IN_PROGRESS', 'label': 'In Progress'},
      {'key': 'RESOLVED', 'label': 'Resolved'},
      {'key': 'REJECTED', 'label': 'Rejected'},
      {'key': '', 'label': 'All'},
    ];

    final filtered = _complaints.whereType<Map>().where((c) {
      if (_compStatusFilter.isNotEmpty && c['status']?.toString() != _compStatusFilter) {
        return false;
      }
      return true;
    }).toList();

    return Column(
      children: [
        Container(
          padding: const EdgeInsets.fromLTRB(14, 10, 14, 10),
          decoration: const BoxDecoration(
            color: Colors.white,
            border: Border(bottom: BorderSide(color: _border)),
          ),
          child: SizedBox(
            height: 34,
            child: ListView(
              scrollDirection: Axis.horizontal,
              children: statuses.map((s) {
                final key = s['key']!;
                return Padding(
                  padding: const EdgeInsets.only(right: 6),
                  child: _filterChip(
                    label: s['label']!,
                    selected: _compStatusFilter == key,
                    onTap: () => setState(() => _compStatusFilter = key),
                  ),
                );
              }).toList(),
            ),
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _loadAll,
            child: filtered.isEmpty
                ? ListView(
                    padding: const EdgeInsets.all(24),
                    children: [
                      _emptyState(
                        icon: Icons.feedback_rounded,
                        title: 'No Complaints Found',
                        subtitle: 'Student hostel complaints matching this status will appear here.',
                      ),
                    ],
                  )
                : ListView.builder(
                    padding: EdgeInsets.fromLTRB(
                      14,
                      12,
                      14,
                      24 + MediaQuery.of(context).padding.bottom,
                    ),
                    itemCount: filtered.length,
                    itemBuilder: (ctx, i) {
                      final c = filtered[i];
                      final st = (c['status'] ?? 'OPEN').toString().toUpperCase();
                      final pri = (c['priority'] ?? 'MEDIUM').toString().toUpperCase();
                      final hostelId = (c['hostelId'] ?? '').toString();
                      final canAct = _canWardenActForHostel(hostelId);
                      final id = (c['id'] ?? '').toString();
                      final busy = _busyComplaintId == id;
                      final phone = (c['studentPhone'] ?? '').toString();
                      final stColor = st == 'RESOLVED'
                          ? _emerald
                          : st == 'REJECTED'
                              ? _rose
                              : st == 'IN_PROGRESS'
                                  ? _sky
                                  : _amber;

                      return Container(
                        margin: const EdgeInsets.only(bottom: 12),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: _border),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Wrap(
                              spacing: 6,
                              runSpacing: 6,
                              crossAxisAlignment: WrapCrossAlignment.center,
                              children: [
                                _statusPill(st.replaceAll('_', ' '), stColor),
                                _statusPill(pri, pri == 'URGENT' ? _rose : pri == 'HIGH' ? _amber : _indigo),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                  decoration: BoxDecoration(
                                    color: _bg,
                                    borderRadius: BorderRadius.circular(8),
                                    border: Border.all(color: _border),
                                  ),
                                  child: Text(
                                    (c['category'] ?? 'OTHER').toString(),
                                    style: GoogleFonts.outfit(fontSize: 10.5, fontWeight: FontWeight.w700, color: _textMuted),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Text(
                              (c['subject'] ?? '').toString(),
                              style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w700, color: _textPrimary),
                            ),
                            const SizedBox(height: 3),
                            Text(
                              (c['description'] ?? '').toString(),
                              style: GoogleFonts.poppins(fontSize: 12.2, color: const Color(0xFF475569)),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              '${c['studentName'] ?? 'Student'} • Roll ${c['rollNo'] ?? '-'} • ${c['className'] ?? '-'}${c['roomNumber'] != null ? ' • Rm ${c['roomNumber']}' : ''}',
                              style: GoogleFonts.poppins(fontSize: 11, color: _textMuted),
                            ),
                            if ((c['resolution'] ?? '').toString().trim().isNotEmpty) ...[
                              const SizedBox(height: 8),
                              Container(
                                width: double.infinity,
                                padding: const EdgeInsets.all(9),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFECFDF5),
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                child: Text(
                                  'Resolution: ${c['resolution']}',
                                  style: GoogleFonts.poppins(fontSize: 11.5, color: _emerald, fontWeight: FontWeight.w600),
                                ),
                              ),
                            ],
                            if ((c['rejectionReason'] ?? '').toString().trim().isNotEmpty) ...[
                              const SizedBox(height: 8),
                              Container(
                                width: double.infinity,
                                padding: const EdgeInsets.all(9),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFFEF2F2),
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                child: Text(
                                  'Rejected: ${c['rejectionReason']}',
                                  style: GoogleFonts.poppins(fontSize: 11.5, color: _rose, fontWeight: FontWeight.w600),
                                ),
                              ),
                            ],
                            const SizedBox(height: 10),
                            Row(
                              children: [
                                if (phone.isNotEmpty)
                                  Padding(
                                    padding: const EdgeInsets.only(right: 8),
                                    child: IconButton(
                                      tooltip: 'Call Student',
                                      onPressed: () => _callPhone(phone),
                                      icon: const Icon(Icons.call_rounded, size: 18),
                                      style: IconButton.styleFrom(
                                        backgroundColor: _indigo.withOpacity(0.1),
                                        foregroundColor: _indigo,
                                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                      ),
                                    ),
                                  ),
                                if (canAct && st == 'OPEN')
                                  Padding(
                                    padding: const EdgeInsets.only(right: 8),
                                    child: OutlinedButton(
                                      onPressed: busy ? null : () => _updateComplaintStatus(c, 'IN_PROGRESS'),
                                      style: OutlinedButton.styleFrom(
                                        foregroundColor: _sky,
                                        side: BorderSide(color: _sky.withOpacity(0.4)),
                                        textStyle: GoogleFonts.outfit(fontSize: 12.5, fontWeight: FontWeight.w700),
                                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                      ),
                                      child: const Text('Start'),
                                    ),
                                  ),
                                if (canAct && (st == 'OPEN' || st == 'IN_PROGRESS')) ...[
                                  Expanded(
                                    child: SizedBox(
                                      height: 38,
                                      child: ElevatedButton(
                                        onPressed: busy ? null : () => _openComplaintActionSheet(c, 'RESOLVED'),
                                        style: ElevatedButton.styleFrom(
                                          backgroundColor: _emerald,
                                          foregroundColor: Colors.white,
                                          elevation: 0,
                                          textStyle: GoogleFonts.outfit(fontSize: 12.5, fontWeight: FontWeight.w700),
                                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                        ),
                                        child: const Text('Resolve'),
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  SizedBox(
                                    height: 38,
                                    child: OutlinedButton(
                                      onPressed: busy ? null : () => _openComplaintActionSheet(c, 'REJECTED'),
                                      style: OutlinedButton.styleFrom(
                                        foregroundColor: _rose,
                                        side: const BorderSide(color: Color(0xFFFECACA)),
                                        textStyle: GoogleFonts.outfit(fontSize: 12.5, fontWeight: FontWeight.w700),
                                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                      ),
                                      child: const Text('Reject'),
                                    ),
                                  ),
                                ],
                              ],
                            ),
                          ],
                        ),
                      );
                    },
                  ),
          ),
        ),
      ],
    );
  }

  Widget _emptyState({
    required IconData icon,
    required String title,
    required String subtitle,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 42, horizontal: 20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: _border),
      ),
      child: Column(
        children: [
          Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              color: _bg,
              borderRadius: BorderRadius.circular(16),
            ),
            child: Icon(icon, size: 28, color: const Color(0xFF94A3B8)),
          ),
          const SizedBox(height: 12),
          Text(
            title,
            style: GoogleFonts.outfit(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: _textPrimary,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            subtitle,
            textAlign: TextAlign.center,
            style: GoogleFonts.poppins(fontSize: 12.5, color: _textMuted),
          ),
        ],
      ),
    );
  }
}
