import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../services/api_service.dart';
import '../widgets/app_drawer.dart';

class StudentHostelScreen extends StatefulWidget {
  const StudentHostelScreen({super.key});

  @override
  State<StudentHostelScreen> createState() => _StudentHostelScreenState();
}

class _StudentHostelScreenState extends State<StudentHostelScreen> with SingleTickerProviderStateMixin {
  static const Color _navy = Color(0xFF00114F);
  static const Color _navyDark = Color(0xFF000A30);
  static const Color _bg = Color(0xFFF4F7FC);
  static const Color _border = Color(0xFFE2E8F0);
  static const Color _textPrimary = Color(0xFF0F172A);
  static const Color _textMuted = Color(0xFF64748B);
  static const Color _emerald = Color(0xFF059669);
  static const Color _amber = Color(0xFFD97706);
  static const Color _rose = Color(0xFFDC2626);
  static const Color _sky = Color(0xFF0284C7);

  late TabController _tabController;

  bool _isLoading = true;
  String? _errorMessage;
  String? _studentId;

  Map<String, dynamic>? _allocation;
  List<dynamic> _hostels = [];
  List<dynamic> _attendance = [];
  Map<String, dynamic> _attendanceStats = {'total': 0, 'present': 0, 'absent': 0, 'leave': 0};
  List<dynamic> _outpassHistory = [];
  Map<String, dynamic> _outpassStats = {'total': 0, 'approved': 0, 'rejected': 0, 'pending': 0};
  List<dynamic> _weeklyMenu = [];
  String _todayMenuDay = 'MONDAY';
  String _selectedMenuDay = 'MONDAY';
  List<dynamic> _complaints = [];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 6, vsync: this);
    _tabController.addListener(() {
      if (mounted) setState(() {});
    });
    _loadHostelData();
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<String?> _resolveStudentId() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final userStr = prefs.getString('user');
      if (userStr != null && userStr.isNotEmpty) {
        final user = jsonDecode(userStr) as Map<String, dynamic>;
        final id = user['student']?['id']?.toString() ?? user['studentId']?.toString();
        if (id != null && id.isNotEmpty) return id;
      }
    } catch (_) {}

    // Fallback to student profile endpoint
    try {
      final profileRes = await ApiService.getMyStudentProfile();
      if (profileRes['success'] == true && profileRes['data'] is Map) {
        final id = profileRes['data']['id']?.toString();
        if (id != null && id.isNotEmpty) return id;
      }
    } catch (_) {}

    return null;
  }

  Future<void> _loadHostelData() async {
    if (!mounted) return;
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final sid = await _resolveStudentId();
      _studentId = sid;

      if (sid != null && sid.isNotEmpty) {
        final allocRes = await ApiService.get('/api/hostel/allocations/student/$sid');
        final allocData = (allocRes is Map && allocRes['success'] == true) ? allocRes['data'] : null;

        if (allocData is Map<String, dynamic>) {
          // Hosteler: fetch attendance, outpass history, weekly menu & complaints in parallel
          final results = await Future.wait([
            ApiService.get('/api/hostel/attendance/student/$sid'),
            ApiService.get('/api/hostel/gate-passes/student/$sid/history'),
            ApiService.get('/api/hostel/menu/weekly'),
            ApiService.get('/api/hostel/complaints?studentId=$sid'),
          ]);

          final attRes = results[0];
          final gpRes = results[1];
          final menuRes = results[2];
          final compRes = results[3];

          List<dynamic> attList = [];
          Map<String, dynamic> attStats = {'total': 0, 'present': 0, 'absent': 0, 'leave': 0};
          if (attRes is Map && attRes['success'] == true && attRes['data'] is Map) {
            final attData = attRes['data'] as Map;
            if (attData['attendance'] is List) attList = attData['attendance'] as List;
            if (attData['statistics'] is Map) {
              attStats = Map<String, dynamic>.from(attData['statistics'] as Map);
            }
          }

          List<dynamic> gpList = [];
          Map<String, dynamic> gpStats = {'total': 0, 'approved': 0, 'rejected': 0, 'pending': 0};
          if (gpRes is Map && gpRes['success'] == true && gpRes['data'] is Map) {
            final gpData = gpRes['data'] as Map;
            if (gpData['history'] is List) gpList = gpData['history'] as List;
            if (gpData['statistics'] is Map) {
              gpStats = Map<String, dynamic>.from(gpData['statistics'] as Map);
            }
          }

          List<dynamic> menuList = [];
          String todayDay = 'MONDAY';
          if (menuRes is Map && menuRes['success'] == true && menuRes['data'] is Map) {
            final md = menuRes['data'] as Map;
            if (md['today'] != null) todayDay = md['today'].toString().toUpperCase();
            if (md['menu'] is List) menuList = md['menu'] as List;
          }

          List<dynamic> compList = [];
          if (compRes is Map && compRes['success'] == true && compRes['data'] is List) {
            compList = compRes['data'] as List;
          }

          if (mounted) {
            setState(() {
              _allocation = allocData;
              _attendance = attList;
              _attendanceStats = attStats;
              _outpassHistory = gpList;
              _outpassStats = gpStats;
              _weeklyMenu = menuList;
              _todayMenuDay = todayDay;
              _selectedMenuDay = todayDay;
              _complaints = compList;
              _hostels = [];
              _isLoading = false;
            });
          }
          return;
        }
      }

      // Day Scholar (not allocated): load available school hostels info
      final hostelsRes = await ApiService.get('/api/hostel/hostels');
      List<dynamic> hostelList = [];
      if (hostelsRes is Map && hostelsRes['success'] == true && hostelsRes['data'] is List) {
        hostelList = hostelsRes['data'] as List;
      }

      if (mounted) {
        setState(() {
          _allocation = null;
          _hostels = hostelList;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoading = false;
          _errorMessage = 'Unable to load hostel details. Please try again.';
        });
      }
    }
  }

  void _showSnack(String message, {bool isError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message, style: GoogleFonts.poppins(fontSize: 12.5, fontWeight: FontWeight.w500)),
        backgroundColor: isError ? _rose : _emerald,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }

  String _formatDate(dynamic raw, {String pattern = 'dd MMM yyyy'}) {
    if (raw == null || raw.toString().trim().isEmpty) return '—';
    try {
      return DateFormat(pattern).format(DateTime.parse(raw.toString()).toLocal());
    } catch (_) {
      return raw.toString();
    }
  }

  Color _statusColor(String status) {
    switch (status.toUpperCase()) {
      case 'PRESENT':
      case 'APPROVED':
      case 'ACTIVE':
      case 'COMPLETED':
        return _emerald;
      case 'ABSENT':
      case 'REJECTED':
      case 'CANCELLED':
        return _rose;
      case 'ON_LEAVE':
      case 'LEAVE':
      case 'PENDING':
        return _amber;
      default:
        return _textMuted;
    }
  }

  String _formatStatusLabel(String raw) {
    return raw.toUpperCase().replaceAll('_', ' ');
  }

  Future<void> _cancelOutpass(String passId) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        title: Text('Cancel Outpass Request?', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
        content: Text(
          'This pending hostel outpass request will be cancelled.',
          style: GoogleFonts.poppins(fontSize: 13, color: _textMuted),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: Text('Keep', style: GoogleFonts.poppins(color: _textMuted, fontWeight: FontWeight.w600)),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(
              backgroundColor: _rose,
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            ),
            child: Text('Cancel Request', style: GoogleFonts.poppins(fontWeight: FontWeight.w600)),
          ),
        ],
      ),
    );

    if (confirm != true) return;

    try {
      final res = await ApiService.delete('/api/hostel/gate-passes/$passId');
      if (res is Map && res['success'] == true) {
        _showSnack('Outpass request cancelled.');
        _loadHostelData();
      } else {
        _showSnack(res is Map ? (res['message'] ?? 'Failed to cancel request.') : 'Failed to cancel request.', isError: true);
      }
    } catch (_) {
      _showSnack('Unable to cancel outpass request.', isError: true);
    }
  }

  Future<void> _openRequestOutpassSheet() async {
    if (_allocation == null || _studentId == null) return;
    final hostelId = _allocation!['hostelId']?.toString() ?? _allocation!['hostel']?['id']?.toString();
    if (hostelId == null || hostelId.isEmpty) return;

    String passType = 'LOCAL';
    DateTime fromDate = DateTime.now();
    DateTime toDate = DateTime.now();
    TimeOfDay fromTime = const TimeOfDay(hour: 9, minute: 0);
    TimeOfDay toTime = const TimeOfDay(hour: 18, minute: 0);
    final destinationCtrl = TextEditingController();
    final reasonCtrl = TextEditingController();
    bool isSubmitting = false;

    String formatTime24(TimeOfDay t) => '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetCtx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            return Container(
              decoration: const BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
              ),
              padding: EdgeInsets.fromLTRB(
                20,
                14,
                20,
                MediaQuery.of(ctx).viewInsets.bottom + MediaQuery.of(ctx).padding.bottom + 18,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Center(
                      child: Container(
                        width: 40,
                        height: 4,
                        decoration: BoxDecoration(
                          color: const Color(0xFFCBD5E1),
                          borderRadius: BorderRadius.circular(99),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(9),
                          decoration: BoxDecoration(
                            color: const Color(0xFFEEF2FF),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Icon(Icons.door_front_door_outlined, color: _navy, size: 20),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            'Request Hostel Outpass',
                            style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.w700, color: _textPrimary),
                          ),
                        ),
                        IconButton(
                          onPressed: () => Navigator.pop(sheetCtx),
                          icon: const Icon(Icons.close_rounded, color: _textMuted),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'PASS TYPE',
                      style: GoogleFonts.poppins(fontSize: 10.5, fontWeight: FontWeight.w700, color: _textMuted, letterSpacing: 0.5),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: ['LOCAL', 'HOME', 'EMERGENCY'].map((type) {
                        final selected = passType == type;
                        return Expanded(
                          child: GestureDetector(
                            onTap: () => setSheetState(() => passType = type),
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 160),
                              margin: EdgeInsets.only(right: type == 'EMERGENCY' ? 0 : 8),
                              padding: const EdgeInsets.symmetric(vertical: 10),
                              decoration: BoxDecoration(
                                color: selected ? _navy : const Color(0xFFF1F5F9),
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Text(
                                type == 'LOCAL'
                                    ? 'Local'
                                    : type == 'HOME'
                                        ? 'Home Visit'
                                        : 'Emergency',
                                textAlign: TextAlign.center,
                                style: GoogleFonts.poppins(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w600,
                                  color: selected ? Colors.white : const Color(0xFF475569),
                                ),
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        Expanded(
                          child: _sheetPickerTile(
                            label: 'FROM DATE',
                            value: DateFormat('dd MMM yyyy').format(fromDate),
                            icon: Icons.calendar_today_outlined,
                            onTap: () async {
                              final picked = await showDatePicker(
                                context: ctx,
                                initialDate: fromDate,
                                firstDate: DateTime.now(),
                                lastDate: DateTime.now().add(const Duration(days: 90)),
                              );
                              if (picked != null) {
                                setSheetState(() {
                                  fromDate = picked;
                                  if (toDate.isBefore(fromDate)) toDate = fromDate;
                                });
                              }
                            },
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: _sheetPickerTile(
                            label: 'TO DATE',
                            value: DateFormat('dd MMM yyyy').format(toDate),
                            icon: Icons.event_outlined,
                            onTap: () async {
                              final picked = await showDatePicker(
                                context: ctx,
                                initialDate: toDate.isBefore(fromDate) ? fromDate : toDate,
                                firstDate: fromDate,
                                lastDate: DateTime.now().add(const Duration(days: 120)),
                              );
                              if (picked != null) setSheetState(() => toDate = picked);
                            },
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: _sheetPickerTile(
                            label: 'EXIT TIME',
                            value: fromTime.format(ctx),
                            icon: Icons.schedule_rounded,
                            onTap: () async {
                              final picked = await showTimePicker(context: ctx, initialTime: fromTime);
                              if (picked != null) setSheetState(() => fromTime = picked);
                            },
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: _sheetPickerTile(
                            label: 'RETURN TIME',
                            value: toTime.format(ctx),
                            icon: Icons.update_rounded,
                            onTap: () async {
                              final picked = await showTimePicker(context: ctx, initialTime: toTime);
                              if (picked != null) setSheetState(() => toTime = picked);
                            },
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    TextField(
                      controller: destinationCtrl,
                      style: GoogleFonts.poppins(fontSize: 13.5),
                      decoration: InputDecoration(
                        labelText: 'Destination / Place',
                        labelStyle: GoogleFonts.poppins(fontSize: 12.5, color: _textMuted),
                        prefixIcon: const Icon(Icons.location_on_outlined, size: 19, color: _textMuted),
                        filled: true,
                        fillColor: const Color(0xFFF8FAFC),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _border)),
                        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _border)),
                        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _navy, width: 1.4)),
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: reasonCtrl,
                      maxLines: 3,
                      style: GoogleFonts.poppins(fontSize: 13.5),
                      decoration: InputDecoration(
                        labelText: 'Reason *',
                        alignLabelWithHint: true,
                        labelStyle: GoogleFonts.poppins(fontSize: 12.5, color: _textMuted),
                        filled: true,
                        fillColor: const Color(0xFFF8FAFC),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _border)),
                        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _border)),
                        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _navy, width: 1.4)),
                      ),
                    ),
                    const SizedBox(height: 18),
                    ElevatedButton(
                      onPressed: isSubmitting
                          ? null
                          : () async {
                              if (reasonCtrl.text.trim().isEmpty) {
                                _showSnack('Please enter a reason for the outpass.', isError: true);
                                return;
                              }
                              setSheetState(() => isSubmitting = true);
                              try {
                                final res = await ApiService.post('/api/hostel/gate-passes', {
                                  'studentId': _studentId,
                                  'hostelId': hostelId,
                                  'passType': passType,
                                  'fromDate': DateFormat('yyyy-MM-dd').format(fromDate),
                                  'toDate': DateFormat('yyyy-MM-dd').format(toDate),
                                  'fromTime': formatTime24(fromTime),
                                  'toTime': formatTime24(toTime),
                                  'destination': destinationCtrl.text.trim(),
                                  'reason': reasonCtrl.text.trim(),
                                });
                                if (res is Map && res['success'] == true) {
                                  if (Navigator.canPop(sheetCtx)) Navigator.pop(sheetCtx);
                                  _showSnack('Outpass request submitted successfully.');
                                  _loadHostelData();
                                } else {
                                  setSheetState(() => isSubmitting = false);
                                  _showSnack(
                                    res is Map ? (res['message'] ?? 'Failed to submit request.') : 'Failed to submit request.',
                                    isError: true,
                                  );
                                }
                              } catch (_) {
                                setSheetState(() => isSubmitting = false);
                                _showSnack('Unable to submit outpass request.', isError: true);
                              }
                            },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: _navy,
                        foregroundColor: Colors.white,
                        elevation: 0,
                        padding: const EdgeInsets.symmetric(vertical: 15),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      child: isSubmitting
                          ? const SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.2),
                            )
                          : Text('Submit Outpass Request', style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w700)),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );

    destinationCtrl.dispose();
    reasonCtrl.dispose();
  }

  Future<void> _openDigitalMessQrSheet() async {
    final sid = _studentId ?? await _resolveStudentId();
    if (sid == null || sid.isEmpty) {
      _showSnack('Student profile not found.', isError: true);
      return;
    }

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetCtx) {
        return FutureBuilder<dynamic>(
          future: ApiService.get('/api/hostel/mess/my-card/$sid'),
          builder: (ctx, snap) {
            final loading = snap.connectionState == ConnectionState.waiting;
            final data = (snap.data is Map && snap.data['data'] is Map)
                ? Map<String, dynamic>.from(snap.data['data'] as Map)
                : <String, dynamic>{};
            final plan = data['plan'] is Map ? Map<String, dynamic>.from(data['plan'] as Map) : null;
            final entries = data['recentEntries'] is List ? data['recentEntries'] as List : <dynamic>[];
            final planType = (plan?['planType'] ?? 'NONE').toString().toUpperCase();
            final qrToken = (plan?['qrToken'] ?? '').toString();
            final isActive = plan?['isActive'] == true && planType != 'NONE' && qrToken.isNotEmpty;

            return Container(
              decoration: const BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
              ),
              padding: EdgeInsets.fromLTRB(20, 14, 20, MediaQuery.of(ctx).padding.bottom + 20),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: const Color(0xFFCBD5E1),
                        borderRadius: BorderRadius.circular(99),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(9),
                          decoration: BoxDecoration(
                            color: const Color(0xFFECFDF5),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Icon(Icons.restaurant_menu, color: _emerald, size: 20),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            'Digital Mess QR Card',
                            style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.w700, color: _textPrimary),
                          ),
                        ),
                        IconButton(
                          onPressed: () => Navigator.pop(sheetCtx),
                          icon: const Icon(Icons.close, color: _textMuted),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    if (loading)
                      const Padding(
                        padding: EdgeInsets.symmetric(vertical: 36),
                        child: CircularProgressIndicator(color: _navy),
                      )
                    else if (plan == null || planType == 'NONE' || qrToken.isEmpty)
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(20),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF8FAFC),
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: _border),
                        ),
                        child: Column(
                          children: [
                            const Icon(Icons.no_meals, size: 40, color: _textMuted),
                            const SizedBox(height: 10),
                            Text(
                              'No Active Mess Plan',
                              style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.w700, color: _textPrimary),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              'Please contact the school office or mess supervisor to activate your mess card.',
                              textAlign: TextAlign.center,
                              style: GoogleFonts.poppins(fontSize: 12, color: _textMuted),
                            ),
                          ],
                        ),
                      )
                    else ...[
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(20),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF8FAFC),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(color: isActive ? _emerald.withOpacity(0.45) : _rose.withOpacity(0.45), width: 1.5),
                        ),
                        child: Column(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                              decoration: BoxDecoration(
                                color: isActive ? const Color(0xFFD1FAE5) : const Color(0xFFFFE4E6),
                                borderRadius: BorderRadius.circular(99),
                              ),
                              child: Text(
                                isActive ? '${planType.replaceAll('_', ' ')} • ACTIVE' : 'CARD BLOCKED',
                                style: GoogleFonts.poppins(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w700,
                                  color: isActive ? const Color(0xFF065F46) : _rose,
                                ),
                              ),
                            ),
                            const SizedBox(height: 14),
                            Container(
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(color: _border),
                              ),
                              child: QrImageView(
                                data: qrToken,
                                version: QrVersions.auto,
                                size: 170,
                                backgroundColor: Colors.white,
                              ),
                            ),
                            const SizedBox(height: 10),
                            Text(
                              qrToken,
                              style: GoogleFonts.firaCode(fontSize: 12.5, fontWeight: FontWeight.w700, color: _navy),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              'Show this QR at the mess counter',
                              style: GoogleFonts.poppins(fontSize: 11, color: _textMuted),
                            ),
                          ],
                        ),
                      ),
                      if (entries.isNotEmpty) ...[
                        const SizedBox(height: 16),
                        Align(
                          alignment: Alignment.centerLeft,
                          child: Text(
                            'Recent Meals',
                            style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w700, color: _textPrimary),
                          ),
                        ),
                        const SizedBox(height: 8),
                        ...entries.take(5).map((e) {
                          final m = Map<String, dynamic>.from(e as Map);
                          return Container(
                            margin: const EdgeInsets.only(bottom: 6),
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF8FAFC),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: _border),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  (m['mealType'] ?? 'MEAL').toString(),
                                  style: GoogleFonts.outfit(fontSize: 13.5, fontWeight: FontWeight.w700, color: _navy),
                                ),
                                Text(
                                  _formatDate(m['scannedAt'], pattern: 'dd MMM, hh:mm a'),
                                  style: GoogleFonts.poppins(fontSize: 11.5, color: _textMuted),
                                ),
                              ],
                            ),
                          );
                        }),
                      ],
                    ],
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  Widget _sheetPickerTile({
    required String label,
    required String value,
    required IconData icon,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(
          color: const Color(0xFFF8FAFC),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: _border),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: GoogleFonts.poppins(fontSize: 9.5, fontWeight: FontWeight.w700, color: _textMuted)),
            const SizedBox(height: 3),
            Row(
              children: [
                Icon(icon, size: 15, color: _navy),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    value,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.poppins(fontSize: 12.5, fontWeight: FontWeight.w600, color: _textPrimary),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  PreferredSizeWidget _buildAppBar({required bool showTabs}) {
    final canPop = Navigator.of(context).canPop();
    return AppBar(
      toolbarHeight: 62,
      backgroundColor: Colors.transparent,
      elevation: 0,
      automaticallyImplyLeading: false,
      leading: canPop
          ? const BackButton(color: Colors.white)
          : Builder(
              builder: (ctx) => IconButton(
                icon: const Icon(Icons.menu_rounded, color: Colors.white),
                onPressed: () => Scaffold.of(ctx).openDrawer(),
              ),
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
        'My Hostel',
        style: GoogleFonts.outfit(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 19),
      ),
      iconTheme: const IconThemeData(color: Colors.white),
      foregroundColor: Colors.white,
      actions: [
        IconButton(
          tooltip: 'Weekly Mess Menu',
          icon: const Icon(Icons.restaurant_menu_rounded, color: Colors.white),
          onPressed: () {
            if (_allocation != null) {
              _tabController.animateTo(3);
            } else {
              _openMessMenuSheet();
            }
          },
        ),
        IconButton(
          tooltip: 'My Mess QR Card',
          icon: const Icon(Icons.qr_code_2, color: Colors.white),
          onPressed: _openDigitalMessQrSheet,
        ),
        IconButton(
          tooltip: 'Refresh',
          icon: const Icon(Icons.refresh_rounded, color: Colors.white),
          onPressed: _loadHostelData,
        ),
      ],
      bottom: showTabs
          ? TabBar(
              controller: _tabController,
              isScrollable: true,
              tabAlignment: TabAlignment.start,
              indicatorColor: const Color(0xFFFACC15),
              indicatorWeight: 3,
              labelColor: Colors.white,
              unselectedLabelColor: Colors.white70,
              labelStyle: GoogleFonts.outfit(fontSize: 13, fontWeight: FontWeight.w700),
              unselectedLabelStyle: GoogleFonts.outfit(fontSize: 12.5, fontWeight: FontWeight.w500),
              tabs: const [
                Tab(text: 'Room'),
                Tab(text: 'Attendance'),
                Tab(text: 'Outpass'),
                Tab(text: 'Menu'),
                Tab(text: 'Complaints'),
                Tab(text: 'Info'),
              ],
            )
          : null,
    );
  }

  @override
  Widget build(BuildContext context) {
    final hasAllocation = !_isLoading && _errorMessage == null && _allocation != null;

    return Scaffold(
      backgroundColor: _bg,
      appBar: _buildAppBar(showTabs: hasAllocation),
      drawer: Navigator.of(context).canPop() ? null : const AppDrawer(currentRoute: 'student_hostel'),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: _navy))
          : _errorMessage != null
              ? _buildErrorState()
              : hasAllocation
                  ? TabBarView(
                      controller: _tabController,
                      children: [
                        _buildRoomTab(),
                        _buildAttendanceTab(),
                        _buildOutpassTab(),
                        _buildMessMenuTab(),
                        _buildComplaintsTab(),
                        _buildInfoTab(),
                      ],
                    )
                  : _buildDayScholarView(),
      bottomNavigationBar: hasAllocation && (_tabController.index == 2 || _tabController.index == 4)
          ? Container(
              decoration: BoxDecoration(
                color: Colors.white,
                border: const Border(top: BorderSide(color: _border)),
                boxShadow: [
                  BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 12, offset: const Offset(0, -3)),
                ],
              ),
              child: SafeArea(
                bottom: true,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
                  child: ElevatedButton.icon(
                    onPressed: _tabController.index == 2
                        ? _openRequestOutpassSheet
                        : _openSubmitComplaintSheet,
                    icon: Icon(
                      _tabController.index == 2
                          ? Icons.add_circle_outline_rounded
                          : Icons.report_gmailerrorred_rounded,
                      size: 20,
                    ),
                    label: Text(
                      _tabController.index == 2
                          ? 'Request Hostel Outpass'
                          : 'Raise Hostel Complaint',
                      style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w700),
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: _tabController.index == 2 ? _navy : _amber,
                      foregroundColor: Colors.white,
                      elevation: 0,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                  ),
                ),
              ),
            )
          : null,
    );
  }

  Widget _buildErrorState() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.all(18),
              decoration: const BoxDecoration(color: Color(0xFFFFE4E6), shape: BoxShape.circle),
              child: const Icon(Icons.wifi_off_rounded, size: 42, color: _rose),
            ),
            const SizedBox(height: 16),
            Text(
              _errorMessage ?? 'Something went wrong',
              textAlign: TextAlign.center,
              style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.w700, color: _textPrimary),
            ),
            const SizedBox(height: 14),
            ElevatedButton.icon(
              onPressed: _loadHostelData,
              icon: const Icon(Icons.refresh_rounded, size: 18),
              label: Text('Retry', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
              style: ElevatedButton.styleFrom(
                backgroundColor: _navy,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // OPTION A: Day Scholar View (No Allocation) + Real Available School Hostels
  Widget _buildDayScholarView() {
    return RefreshIndicator(
      onRefresh: _loadHostelData,
      color: _navy,
      child: ListView(
        padding: EdgeInsets.fromLTRB(16, 18, 16, 28 + MediaQuery.of(context).padding.bottom),
        children: [
          // Status Hero Card
          Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(22),
              border: Border.all(color: _border),
              boxShadow: [
                BoxShadow(color: const Color(0xFF0F172A).withOpacity(0.04), blurRadius: 16, offset: const Offset(0, 5)),
              ],
            ),
            child: Column(
              children: [
                Container(
                  padding: const EdgeInsets.all(18),
                  decoration: const BoxDecoration(color: Color(0xFFE0F2FE), shape: BoxShape.circle),
                  child: const Icon(Icons.hotel_rounded, size: 44, color: _sky),
                ),
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF1F5F9),
                    borderRadius: BorderRadius.circular(99),
                  ),
                  child: Text(
                    'DAY SCHOLAR',
                    style: GoogleFonts.poppins(fontSize: 10.5, fontWeight: FontWeight.w700, color: _textMuted, letterSpacing: 0.6),
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  'No Hostel Room Assigned',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w800, color: _textPrimary),
                ),
                const SizedBox(height: 6),
                Text(
                  'You are currently not assigned to any hostel room. Contact the school office or hostel warden if you would like to apply for hostel accommodation.',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.poppins(fontSize: 12.5, color: _textMuted, height: 1.5),
                ),
              ],
            ),
          ),

          const SizedBox(height: 22),

          if (_hostels.isNotEmpty) ...[
            Row(
              children: [
                Text(
                  'Available School Hostels',
                  style: GoogleFonts.outfit(fontSize: 16.5, fontWeight: FontWeight.w700, color: _textPrimary),
                ),
                const Spacer(),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                  decoration: BoxDecoration(
                    color: const Color(0xFFEEF2FF),
                    borderRadius: BorderRadius.circular(99),
                  ),
                  child: Text(
                    '${_hostels.length} Active',
                    style: GoogleFonts.poppins(fontSize: 10.5, fontWeight: FontWeight.w700, color: _navy),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            ..._hostels.map((h) => _buildAvailableHostelCard(Map<String, dynamic>.from(h as Map))),
          ] else ...[
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: _border),
              ),
              child: Row(
                children: [
                  const Icon(Icons.info_outline_rounded, color: _sky, size: 22),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      'Hostel room details, daily attendance, and outpass tracking will appear here once assigned by the school.',
                      style: GoogleFonts.poppins(fontSize: 12, color: _textMuted, height: 1.45),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildAvailableHostelCard(Map<String, dynamic> hostel) {
    final name = hostel['name']?.toString() ?? 'School Hostel';
    final type = (hostel['type']?.toString() ?? 'HOSTEL').toUpperCase();
    final capacity = hostel['capacity']?.toString() ?? '—';
    final floors = hostel['totalFloors']?.toString() ?? '—';
    final address = hostel['address']?.toString() ?? '';
    final contact = hostel['contactNumber']?.toString() ?? '';
    final wardenName = hostel['warden']?['user']?['name']?.toString() ?? '';
    final roomsCount = hostel['_count']?['rooms']?.toString() ?? '—';
    final occupiedCount = hostel['_count']?['allocations']?.toString() ?? '0';

    final isGirls = type.contains('GIRL');
    final badgeColor = isGirls ? const Color(0xFFBE185D) : _navy;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: _border),
        boxShadow: [
          BoxShadow(color: const Color(0xFF0F172A).withOpacity(0.03), blurRadius: 12, offset: const Offset(0, 3)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: badgeColor.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(Icons.apartment_rounded, color: badgeColor, size: 22),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      name,
                      style: GoogleFonts.outfit(fontSize: 15.5, fontWeight: FontWeight.w700, color: _textPrimary),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '$floors Floor(s) • $roomsCount Rooms',
                      style: GoogleFonts.poppins(fontSize: 11.5, color: _textMuted),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  color: badgeColor.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  type.replaceAll('_', ' '),
                  style: GoogleFonts.poppins(fontSize: 10, fontWeight: FontWeight.w700, color: badgeColor),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          const Divider(height: 1, color: Color(0xFFF1F5F9)),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: _miniInfoChip(Icons.bed_outlined, 'Capacity: $capacity'),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _miniInfoChip(Icons.groups_outlined, 'Occupied: $occupiedCount'),
              ),
            ],
          ),
          if (wardenName.isNotEmpty || contact.isNotEmpty) ...[
            const SizedBox(height: 8),
            Row(
              children: [
                if (wardenName.isNotEmpty)
                  Expanded(
                    child: _miniInfoChip(Icons.person_outline_rounded, 'Warden: $wardenName'),
                  ),
                if (wardenName.isNotEmpty && contact.isNotEmpty) const SizedBox(width: 8),
                if (contact.isNotEmpty)
                  Expanded(
                    child: _miniInfoChip(Icons.phone_outlined, contact),
                  ),
              ],
            ),
          ],
          if (address.isNotEmpty) ...[
            const SizedBox(height: 8),
            _miniInfoChip(Icons.location_on_outlined, address),
          ],
        ],
      ),
    );
  }

  Widget _miniInfoChip(IconData icon, String text) {
    return Row(
      children: [
        Icon(icon, size: 14, color: _textMuted),
        const SizedBox(width: 6),
        Expanded(
          child: Text(
            text,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: GoogleFonts.poppins(fontSize: 11.5, color: const Color(0xFF334155), fontWeight: FontWeight.w500),
          ),
        ),
      ],
    );
  }

  // TAB 1: MY ROOM
  Widget _buildRoomTab() {
    final alloc = _allocation ?? {};
    final hostel = alloc['hostel'] is Map ? Map<String, dynamic>.from(alloc['hostel'] as Map) : <String, dynamic>{};
    final room = alloc['room'] is Map ? Map<String, dynamic>.from(alloc['room'] as Map) : <String, dynamic>{};
    final bed = alloc['bed'] is Map ? Map<String, dynamic>.from(alloc['bed'] as Map) : <String, dynamic>{};

    final hostelName = hostel['name']?.toString() ?? 'School Hostel';
    final hostelType = (hostel['type']?.toString() ?? 'HOSTEL').toUpperCase().replaceAll('_', ' ');
    final roomNumber = room['roomNumber']?.toString() ?? '—';
    final floor = room['floor']?.toString() ?? '—';
    final roomType = room['type']?.toString() ?? 'Standard';
    final bedNumber = bed['bedNumber']?.toString() ?? '—';
    final checkIn = _formatDate(alloc['checkInDate']);
    final academicYear = alloc['academicYear']?.toString() ?? '—';
    final rent = alloc['monthlyRent']?.toString();
    final deposit = alloc['depositAmount']?.toString();

    final occupiedBeds = room['beds'] is List ? (room['beds'] as List) : <dynamic>[];
    final roommates = occupiedBeds.where((b) {
      final bStudentId = b is Map ? (b['studentId']?.toString() ?? b['student']?['id']?.toString()) : null;
      return bStudentId != _studentId;
    }).toList();

    return RefreshIndicator(
      onRefresh: _loadHostelData,
      color: _navy,
      child: ListView(
        padding: EdgeInsets.fromLTRB(16, 16, 16, 28 + MediaQuery.of(context).padding.bottom),
        children: [
          // Hero Hostel Card
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [_navy, Color(0xFF1E3A8A)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(22),
              boxShadow: [
                BoxShadow(color: _navy.withOpacity(0.24), blurRadius: 18, offset: const Offset(0, 8)),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.14),
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: const Icon(Icons.hotel_rounded, color: Colors.white, size: 24),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            hostelName,
                            style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.w800, color: Colors.white),
                          ),
                          Text(
                            'Academic Year $academicYear',
                            style: GoogleFonts.poppins(fontSize: 11.5, color: Colors.white70),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.18),
                        borderRadius: BorderRadius.circular(99),
                      ),
                      child: Text(
                        hostelType,
                        style: GoogleFonts.poppins(fontSize: 10, fontWeight: FontWeight.w700, color: Colors.white),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 18),
                Container(
                  padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.12),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Row(
                    children: [
                      _heroStat('ROOM', roomNumber),
                      Container(width: 1, height: 28, color: Colors.white24),
                      _heroStat('FLOOR', floor),
                      Container(width: 1, height: 28, color: Colors.white24),
                      _heroStat('BED', bedNumber),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    const Icon(Icons.calendar_today_outlined, size: 14, color: Colors.white70),
                    const SizedBox(width: 6),
                    Text(
                      'Check-in: $checkIn  •  $roomType',
                      style: GoogleFonts.poppins(fontSize: 11.5, color: Colors.white.withOpacity(0.9)),
                    ),
                  ],
                ),
              ],
            ),
          ),

          const SizedBox(height: 14),

          // Fee Strip
          if ((rent != null && rent.isNotEmpty) || (deposit != null && deposit.isNotEmpty))
            Row(
              children: [
                Expanded(
                  child: _kpiCard('MONTHLY RENT', rent != null ? '₹$rent' : '—', Icons.payments_outlined, _emerald),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _kpiCard('SECURITY DEPOSIT', deposit != null ? '₹$deposit' : '—', Icons.shield_outlined, _sky),
                ),
              ],
            ),

          const SizedBox(height: 20),

          // Roommates Section
          Row(
            children: [
              Text(
                'Roommates',
                style: GoogleFonts.outfit(fontSize: 16.5, fontWeight: FontWeight.w700, color: _textPrimary),
              ),
              const Spacer(),
              Text(
                '${roommates.length} co-resident(s)',
                style: GoogleFonts.poppins(fontSize: 11.5, color: _textMuted, fontWeight: FontWeight.w500),
              ),
            ],
          ),
          const SizedBox(height: 10),
          if (roommates.isEmpty)
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: _border),
              ),
              child: Row(
                children: [
                  const Icon(Icons.single_bed_outlined, color: _textMuted, size: 22),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      'No other roommates are currently assigned to this room.',
                      style: GoogleFonts.poppins(fontSize: 12.5, color: _textMuted),
                    ),
                  ),
                ],
              ),
            )
          else
            ...roommates.map((b) {
              final map = Map<String, dynamic>.from(b as Map);
              final name = map['student']?['user']?['name']?.toString() ?? 'Student';
              final bedNo = map['bedNumber']?.toString() ?? '—';
              final initials = name
                  .trim()
                  .split(RegExp(r'\s+'))
                  .take(2)
                  .map((p) => p.isNotEmpty ? p[0].toUpperCase() : '')
                  .join();

              return Container(
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.all(13),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(15),
                  border: Border.all(color: _border),
                ),
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 20,
                      backgroundColor: const Color(0xFFEEF2FF),
                      child: Text(
                        initials.isEmpty ? 'S' : initials,
                        style: GoogleFonts.outfit(fontWeight: FontWeight.w700, color: _navy, fontSize: 14),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        name,
                        style: GoogleFonts.outfit(fontSize: 14.5, fontWeight: FontWeight.w700, color: _textPrimary),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF1F5F9),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        'Bed $bedNo',
                        style: GoogleFonts.poppins(fontSize: 11, fontWeight: FontWeight.w600, color: _navy),
                      ),
                    ),
                  ],
                ),
              );
            }),
        ],
      ),
    );
  }

  Widget _heroStat(String label, String value) {
    return Expanded(
      child: Column(
        children: [
          Text(label, style: GoogleFonts.poppins(fontSize: 9.5, fontWeight: FontWeight.w700, color: Colors.white70, letterSpacing: 0.6)),
          const SizedBox(height: 2),
          Text(value, style: GoogleFonts.outfit(fontSize: 17, fontWeight: FontWeight.w800, color: Colors.white)),
        ],
      ),
    );
  }

  Widget _kpiCard(String label, String value, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _border),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(9),
            decoration: BoxDecoration(color: color.withOpacity(0.1), borderRadius: BorderRadius.circular(11)),
            child: Icon(icon, color: color, size: 19),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: GoogleFonts.poppins(fontSize: 9.2, fontWeight: FontWeight.w700, color: _textMuted)),
                Text(value, style: GoogleFonts.outfit(fontSize: 17, fontWeight: FontWeight.w800, color: _textPrimary)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // TAB 2: HOSTEL ATTENDANCE
  Widget _buildAttendanceTab() {
    final total = int.tryParse(_attendanceStats['total']?.toString() ?? '0') ?? 0;
    final present = int.tryParse(_attendanceStats['present']?.toString() ?? '0') ?? 0;
    final absent = int.tryParse(_attendanceStats['absent']?.toString() ?? '0') ?? 0;
    final leave = int.tryParse(_attendanceStats['leave']?.toString() ?? '0') ?? 0;

    return RefreshIndicator(
      onRefresh: _loadHostelData,
      color: _navy,
      child: ListView(
        padding: EdgeInsets.fromLTRB(16, 16, 16, 28 + MediaQuery.of(context).padding.bottom),
        children: [
          // 4-Column KPI Strip
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 14),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: _border),
            ),
            child: Row(
              children: [
                _statCol('TOTAL', '$total', _navy),
                _vDivider(),
                _statCol('PRESENT', '$present', _emerald),
                _vDivider(),
                _statCol('ABSENT', '$absent', _rose),
                _vDivider(),
                _statCol('LEAVE', '$leave', _amber),
              ],
            ),
          ),
          const SizedBox(height: 16),
          Text(
            'Daily Roll-Call History',
            style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.w700, color: _textPrimary),
          ),
          const SizedBox(height: 10),
          if (_attendance.isEmpty)
            _emptyCard(Icons.fact_check_outlined, 'No Attendance Records Yet', 'Your morning and evening hostel roll-call logs will appear here.')
          else
            ..._attendance.map((item) {
              final rec = Map<String, dynamic>.from(item as Map);
              final morning = rec['morningStatus']?.toString() ?? '—';
              final evening = rec['eveningStatus']?.toString() ?? '—';
              final remarks = rec['remarks']?.toString() ?? '';

              return Container(
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: _border),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.calendar_today_outlined, size: 15, color: _navy),
                        const SizedBox(width: 8),
                        Text(
                          _formatDate(rec['date']),
                          style: GoogleFonts.outfit(fontSize: 14.5, fontWeight: FontWeight.w700, color: _textPrimary),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(child: _sessionBadge('Morning', morning)),
                        const SizedBox(width: 10),
                        Expanded(child: _sessionBadge('Evening', evening)),
                      ],
                    ),
                    if (remarks.isNotEmpty) ...[
                      const SizedBox(height: 8),
                      Text(
                        'Note: $remarks',
                        style: GoogleFonts.poppins(fontSize: 11.5, color: _textMuted, fontStyle: FontStyle.italic),
                      ),
                    ],
                  ],
                ),
              );
            }),
        ],
      ),
    );
  }

  Widget _sessionBadge(String session, String status) {
    final color = _statusColor(status);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
      decoration: BoxDecoration(
        color: color.withOpacity(0.08),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: color.withOpacity(0.25)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(session, style: GoogleFonts.poppins(fontSize: 11, fontWeight: FontWeight.w600, color: _textMuted)),
          Text(_formatStatusLabel(status), style: GoogleFonts.poppins(fontSize: 10.5, fontWeight: FontWeight.w700, color: color)),
        ],
      ),
    );
  }

  // TAB 3: HOSTEL OUTPASS
  Widget _buildOutpassTab() {
    final total = int.tryParse(_outpassStats['total']?.toString() ?? '0') ?? 0;
    final approved = int.tryParse(_outpassStats['approved']?.toString() ?? '0') ?? 0;
    final pending = int.tryParse(_outpassStats['pending']?.toString() ?? '0') ?? 0;
    final rejected = int.tryParse(_outpassStats['rejected']?.toString() ?? '0') ?? 0;

    return RefreshIndicator(
      onRefresh: _loadHostelData,
      color: _navy,
      child: ListView(
        padding: EdgeInsets.fromLTRB(16, 16, 16, 28 + MediaQuery.of(context).padding.bottom),
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 14),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: _border),
            ),
            child: Row(
              children: [
                _statCol('TOTAL', '$total', _navy),
                _vDivider(),
                _statCol('APPROVED', '$approved', _emerald),
                _vDivider(),
                _statCol('PENDING', '$pending', _amber),
                _vDivider(),
                _statCol('REJECTED', '$rejected', _rose),
              ],
            ),
          ),
          const SizedBox(height: 16),
          Text(
            'Outpass History',
            style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.w700, color: _textPrimary),
          ),
          const SizedBox(height: 10),
          if (_outpassHistory.isEmpty)
            _emptyCard(Icons.door_front_door_outlined, 'No Outpass Requests', 'Tap "Request Hostel Outpass" below whenever you need leave permission.')
          else
            ..._outpassHistory.map((item) {
              final gp = Map<String, dynamic>.from(item as Map);
              final id = gp['id']?.toString() ?? '';
              final status = (gp['status']?.toString() ?? 'PENDING').toUpperCase();
              final passType = (gp['passType']?.toString() ?? 'LOCAL').toUpperCase();
              final parentApp = (gp['parentApproval']?.toString() ?? 'PENDING').toUpperCase();
              final wardenApp = (gp['wardenApproval']?.toString() ?? 'PENDING').toUpperCase();
              final reason = gp['reason']?.toString() ?? '';
              final destination = gp['destination']?.toString() ?? '';
              final color = _statusColor(status);

              return Container(
                margin: const EdgeInsets.only(bottom: 12),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: _border),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                          decoration: BoxDecoration(
                            color: const Color(0xFFEEF2FF),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(passType, style: GoogleFonts.poppins(fontSize: 10, fontWeight: FontWeight.w700, color: _navy)),
                        ),
                        const Spacer(),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                          decoration: BoxDecoration(
                            color: color.withOpacity(0.12),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(_formatStatusLabel(status), style: GoogleFonts.poppins(fontSize: 10, fontWeight: FontWeight.w700, color: color)),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        const Icon(Icons.date_range_rounded, size: 15, color: _textMuted),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            '${_formatDate(gp['fromDate'])} (${gp['fromTime'] ?? ''}) → ${_formatDate(gp['toDate'])} (${gp['toTime'] ?? ''})',
                            style: GoogleFonts.poppins(fontSize: 11.8, fontWeight: FontWeight.w600, color: _textPrimary),
                          ),
                        ),
                      ],
                    ),
                    if (destination.isNotEmpty) ...[
                      const SizedBox(height: 5),
                      Row(
                        children: [
                          const Icon(Icons.location_on_outlined, size: 15, color: _textMuted),
                          const SizedBox(width: 6),
                          Expanded(child: Text(destination, style: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF334155)))),
                        ],
                      ),
                    ],
                    if (reason.isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Text(reason, style: GoogleFonts.poppins(fontSize: 12, color: _textMuted, height: 1.4)),
                    ],
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(child: _approvalChip('Parent', parentApp)),
                        const SizedBox(width: 8),
                        Expanded(child: _approvalChip('Warden', wardenApp)),
                      ],
                    ),
                    if (status == 'PENDING' && id.isNotEmpty) ...[
                      const SizedBox(height: 10),
                      Align(
                        alignment: Alignment.centerRight,
                        child: TextButton.icon(
                          onPressed: () => _cancelOutpass(id),
                          icon: const Icon(Icons.close_rounded, size: 16, color: _rose),
                          label: Text('Cancel Request', style: GoogleFonts.poppins(fontSize: 12, fontWeight: FontWeight.w600, color: _rose)),
                        ),
                      ),
                    ],
                  ],
                ),
              );
            }),
        ],
      ),
    );
  }

  Widget _approvalChip(String label, String status) {
    final color = _statusColor(status);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: color.withOpacity(0.08),
        borderRadius: BorderRadius.circular(9),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: GoogleFonts.poppins(fontSize: 10.5, fontWeight: FontWeight.w600, color: _textMuted)),
          Text(_formatStatusLabel(status), style: GoogleFonts.poppins(fontSize: 10, fontWeight: FontWeight.w700, color: color)),
        ],
      ),
    );
  }

  // TAB 4: INFO & RULES
  Widget _buildInfoTab() {
    final hostel = _allocation?['hostel'] is Map ? Map<String, dynamic>.from(_allocation!['hostel'] as Map) : <String, dynamic>{};
    final hostelName = hostel['name']?.toString() ?? 'School Hostel';
    final contact = hostel['contactNumber']?.toString() ?? '';
    final address = hostel['address']?.toString() ?? '';
    final floors = hostel['totalFloors']?.toString() ?? '—';
    final capacity = hostel['capacity']?.toString() ?? '—';

    return ListView(
      padding: EdgeInsets.fromLTRB(16, 16, 16, 28 + MediaQuery.of(context).padding.bottom),
      children: [
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: _border),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(9),
                    decoration: BoxDecoration(color: const Color(0xFFEEF2FF), borderRadius: BorderRadius.circular(11)),
                    child: const Icon(Icons.apartment_rounded, color: _navy, size: 20),
                  ),
                  const SizedBox(width: 10),
                  Text('Hostel Contact & Details', style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.w700, color: _textPrimary)),
                ],
              ),
              const SizedBox(height: 12),
              _infoRow('Hostel Name', hostelName),
              _infoRow('Floors / Capacity', '$floors Floor(s) • $capacity Beds'),
              if (contact.isNotEmpty) _infoRow('Contact Number', contact),
              if (address.isNotEmpty) _infoRow('Address', address, isLast: true),
            ],
          ),
        ),
        const SizedBox(height: 14),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: _border),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(9),
                    decoration: BoxDecoration(color: const Color(0xFFECFDF5), borderRadius: BorderRadius.circular(11)),
                    child: const Icon(Icons.route_rounded, color: _emerald, size: 20),
                  ),
                  const SizedBox(width: 10),
                  Text('Outpass Approval Workflow', style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.w700, color: _textPrimary)),
                ],
              ),
              const SizedBox(height: 12),
              _stepRow('1', 'Submit outpass request from the Outpass tab.'),
              _stepRow('2', 'Parent verifies and approves your outing request.'),
              _stepRow('3', 'Hostel Warden reviews and grants final permission.'),
              _stepRow('4', 'Security records your Exit & Return timestamps at the gate.', isLast: true),
            ],
          ),
        ),
        const SizedBox(height: 14),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: _border),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(9),
                    decoration: BoxDecoration(color: const Color(0xFFFEF3C7), borderRadius: BorderRadius.circular(11)),
                    child: const Icon(Icons.rule_rounded, color: _amber, size: 20),
                  ),
                  const SizedBox(width: 10),
                  Text('General Hostel Guidelines', style: GoogleFonts.outfit(fontSize: 16, fontWeight: FontWeight.w700, color: _textPrimary)),
                ],
              ),
              const SizedBox(height: 10),
              _bulletLine('Be present for both Morning and Evening roll calls on time.'),
              _bulletLine('Do not leave the hostel campus without an approved outpass.'),
              _bulletLine('Keep your room, bed, and common areas clean and tidy.'),
              _bulletLine('Report any maintenance or health issues to the Warden immediately.'),
            ],
          ),
        ),
      ],
    );
  }

  Widget _statCol(String label, String value, Color color) {
    return Expanded(
      child: Column(
        children: [
          Text(label, style: GoogleFonts.poppins(fontSize: 9.2, fontWeight: FontWeight.w700, color: _textMuted, letterSpacing: 0.4)),
          const SizedBox(height: 2),
          Text(value, style: GoogleFonts.outfit(fontSize: 19, fontWeight: FontWeight.w800, color: color)),
        ],
      ),
    );
  }

  Widget _vDivider() => Container(width: 1, height: 30, color: _border);

  Widget _infoRow(String label, String value, {bool isLast = false}) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 8),
      decoration: BoxDecoration(border: isLast ? null : const Border(bottom: BorderSide(color: Color(0xFFF1F5F9)))),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(width: 120, child: Text(label, style: GoogleFonts.poppins(fontSize: 12, color: _textMuted))),
          Expanded(child: Text(value, style: GoogleFonts.outfit(fontSize: 13.5, fontWeight: FontWeight.w700, color: _textPrimary))),
        ],
      ),
    );
  }

  Widget _stepRow(String num, String text, {bool isLast = false}) {
    return Padding(
      padding: EdgeInsets.only(bottom: isLast ? 0 : 10),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 22,
            height: 22,
            alignment: Alignment.center,
            decoration: const BoxDecoration(color: _navy, shape: BoxShape.circle),
            child: Text(num, style: GoogleFonts.outfit(fontSize: 11, fontWeight: FontWeight.w700, color: Colors.white)),
          ),
          const SizedBox(width: 10),
          Expanded(child: Text(text, style: GoogleFonts.poppins(fontSize: 12.2, color: const Color(0xFF334155), height: 1.4))),
        ],
      ),
    );
  }

  Widget _bulletLine(String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 7),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Padding(
            padding: EdgeInsets.only(top: 6),
            child: Icon(Icons.circle, size: 6, color: _navy),
          ),
          const SizedBox(width: 10),
          Expanded(child: Text(text, style: GoogleFonts.poppins(fontSize: 12.2, color: const Color(0xFF334155), height: 1.45))),
        ],
      ),
    );
  }

  // ────────────────────────── PHASE 3: WEEKLY MENU & COMPLAINTS ──────────────────────────
  static const List<String> _weekDays = [
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
    'SUNDAY',
  ];

  static const List<Map<String, dynamic>> _mealMeta = [
    {'key': 'BREAKFAST', 'label': 'Breakfast', 'icon': Icons.free_breakfast_rounded, 'color': Color(0xFFD97706)},
    {'key': 'LUNCH', 'label': 'Lunch', 'icon': Icons.lunch_dining_rounded, 'color': Color(0xFF059669)},
    {'key': 'SNACKS', 'label': 'Evening Snacks', 'icon': Icons.cookie_rounded, 'color': Color(0xFF0284C7)},
    {'key': 'DINNER', 'label': 'Dinner', 'icon': Icons.dinner_dining_rounded, 'color': Color(0xFF4F46E5)},
  ];

  String _dayShort(String d) => d.length >= 3 ? d.substring(0, 3) : d;

  Future<void> _openMessMenuSheet() async {
    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (ctx) => DraggableScrollableSheet(
        initialChildSize: 0.78,
        minChildSize: 0.5,
        maxChildSize: 0.92,
        expand: false,
        builder: (c, scrollCtrl) => FutureBuilder<dynamic>(
          future: ApiService.get('/api/hostel/menu/weekly'),
          builder: (bCtx, snap) {
            if (snap.connectionState == ConnectionState.waiting) {
              return const Center(child: CircularProgressIndicator(color: _navy));
            }
            final data = (snap.data is Map && snap.data['data'] is Map)
                ? Map<String, dynamic>.from(snap.data['data'] as Map)
                : <String, dynamic>{};
            final today = (data['today'] ?? 'MONDAY').toString().toUpperCase();
            final menu = data['menu'] is List ? data['menu'] as List : <dynamic>[];
            final todayItems = menu.where((m) => m is Map && m['dayOfWeek']?.toString().toUpperCase() == today).toList();
            return SafeArea(
              bottom: true,
              child: ListView(
                controller: scrollCtrl,
                padding: const EdgeInsets.all(20),
                children: [
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(color: const Color(0xFFCBD5E1), borderRadius: BorderRadius.circular(4)),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Text('Today\'s Mess Menu ($today)', style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.w700, color: _textPrimary)),
                  const SizedBox(height: 12),
                  ..._mealMeta.map((meta) {
                    final hit = todayItems.cast<Map?>().firstWhere(
                          (m) => m?['mealType']?.toString().toUpperCase() == meta['key'],
                          orElse: () => null,
                        );
                    final text = (hit?['items'] ?? '').toString().trim();
                    final color = meta['color'] as Color;
                    return Container(
                      margin: const EdgeInsets.only(bottom: 10),
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: color.withOpacity(0.06),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: color.withOpacity(0.22)),
                      ),
                      child: Row(
                        children: [
                          Icon(meta['icon'] as IconData, color: color, size: 22),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(meta['label'].toString(), style: GoogleFonts.outfit(fontSize: 14, fontWeight: FontWeight.w700, color: color)),
                                Text(
                                  text.isNotEmpty ? text : 'Menu not updated yet',
                                  style: GoogleFonts.poppins(fontSize: 12.5, color: text.isNotEmpty ? _textPrimary : _textMuted),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    );
                  }),
                ],
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _buildMessMenuTab() {
    final dayRows = _weeklyMenu
        .whereType<Map>()
        .where((m) => m['dayOfWeek']?.toString().toUpperCase() == _selectedMenuDay)
        .toList();

    return RefreshIndicator(
      onRefresh: _loadHostelData,
      child: ListView(
        padding: EdgeInsets.fromLTRB(16, 14, 16, 24 + MediaQuery.of(context).padding.bottom),
        children: [
          SizedBox(
            height: 44,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: _weekDays.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (ctx, i) {
                final day = _weekDays[i];
                final active = _selectedMenuDay == day;
                final isToday = _todayMenuDay == day;
                return GestureDetector(
                  onTap: () => setState(() => _selectedMenuDay = day),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    decoration: BoxDecoration(
                      color: active ? _navy : Colors.white,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: active ? _navy : (isToday ? _sky : _border)),
                    ),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          _dayShort(day),
                          style: GoogleFonts.outfit(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w800,
                            color: active ? Colors.white : _textPrimary,
                          ),
                        ),
                        if (isToday)
                          Text(
                            'TODAY',
                            style: GoogleFonts.outfit(
                              fontSize: 8.5,
                              fontWeight: FontWeight.w800,
                              color: active ? const Color(0xFFFACC15) : _sky,
                            ),
                          ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 16),
          ..._mealMeta.map((meta) {
            final hit = dayRows.cast<Map?>().firstWhere(
                  (m) => m?['mealType']?.toString().toUpperCase() == meta['key'],
                  orElse: () => null,
                );
            final items = (hit?['items'] ?? '').toString().trim();
            final color = meta['color'] as Color;
            return Container(
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: color.withOpacity(0.22)),
                boxShadow: [
                  BoxShadow(color: color.withOpacity(0.05), blurRadius: 8, offset: const Offset(0, 3)),
                ],
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      color: color.withOpacity(0.12),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(meta['icon'] as IconData, color: color, size: 22),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          meta['label'].toString(),
                          style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w700, color: _textPrimary),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          items.isNotEmpty ? items : 'Not updated by hostel mess yet.',
                          style: GoogleFonts.poppins(
                            fontSize: 13,
                            color: items.isNotEmpty ? const Color(0xFF334155) : _textMuted,
                            height: 1.45,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            );
          }),
        ],
      ),
    );
  }

  Widget _buildComplaintsTab() {
    final openCount = _complaints.where((c) => c is Map && (c['status'] == 'OPEN' || c['status'] == 'IN_PROGRESS')).length;
    final resolvedCount = _complaints.where((c) => c is Map && c['status'] == 'RESOLVED').length;

    return RefreshIndicator(
      onRefresh: _loadHostelData,
      child: ListView(
        padding: EdgeInsets.fromLTRB(16, 14, 16, 28 + MediaQuery.of(context).padding.bottom),
        children: [
          Container(
            padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: _border),
            ),
            child: Row(
              children: [
                _statCol('TOTAL', '${_complaints.length}', _navy),
                _vDivider(),
                _statCol('ACTIVE', '$openCount', _amber),
                _vDivider(),
                _statCol('RESOLVED', '$resolvedCount', _emerald),
              ],
            ),
          ),
          const SizedBox(height: 14),
          if (_complaints.isEmpty)
            _emptyCard(
              Icons.support_agent_rounded,
              'No Complaints Raised',
              'Need help with food, room, water, or cleaning? Tap below to report.',
            )
          else
            ..._complaints.whereType<Map>().map((c) {
              final st = (c['status'] ?? 'OPEN').toString().toUpperCase();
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
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: stColor.withOpacity(0.1),
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: stColor.withOpacity(0.3)),
                          ),
                          child: Text(
                            st.replaceAll('_', ' '),
                            style: GoogleFonts.outfit(fontSize: 10.5, fontWeight: FontWeight.w800, color: stColor),
                          ),
                        ),
                        const SizedBox(width: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: const Color(0xFFF1F5F9),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            (c['category'] ?? 'OTHER').toString(),
                            style: GoogleFonts.outfit(fontSize: 10.5, fontWeight: FontWeight.w700, color: _textMuted),
                          ),
                        ),
                        const Spacer(),
                        Text(
                          _formatDate(c['createdAt'], pattern: 'dd MMM'),
                          style: GoogleFonts.poppins(fontSize: 11, color: _textMuted),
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
                    if ((c['resolution'] ?? '').toString().trim().isNotEmpty) ...[
                      const SizedBox(height: 8),
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: const Color(0xFFECFDF5),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: const Color(0xFFA7F3D0)),
                        ),
                        child: Text(
                          'Resolution: ${c['resolution']}',
                          style: GoogleFonts.poppins(fontSize: 11.8, color: _emerald, fontWeight: FontWeight.w600),
                        ),
                      ),
                    ],
                    if ((c['rejectionReason'] ?? '').toString().trim().isNotEmpty) ...[
                      const SizedBox(height: 8),
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFEF2F2),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: const Color(0xFFFECACA)),
                        ),
                        child: Text(
                          'Rejected: ${c['rejectionReason']}',
                          style: GoogleFonts.poppins(fontSize: 11.8, color: _rose, fontWeight: FontWeight.w600),
                        ),
                      ),
                    ],
                  ],
                ),
              );
            }),
        ],
      ),
    );
  }

  Future<void> _openSubmitComplaintSheet() async {
    if (_allocation == null || _studentId == null) return;
    final hostelId = _allocation!['hostelId']?.toString() ?? _allocation!['hostel']?['id']?.toString() ?? '';
    final roomId = _allocation!['roomId']?.toString() ?? _allocation!['room']?['id']?.toString();
    String category = 'FOOD';
    String priority = 'MEDIUM';
    final subjectCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    bool submitting = false;

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (sheetCtx) => StatefulBuilder(
        builder: (ctx, setSheetState) => SafeArea(
          bottom: true,
          child: SingleChildScrollView(
            padding: EdgeInsets.fromLTRB(20, 14, 20, 20 + MediaQuery.of(ctx).viewInsets.bottom),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 4,
                    decoration: BoxDecoration(color: const Color(0xFFCBD5E1), borderRadius: BorderRadius.circular(4)),
                  ),
                ),
                const SizedBox(height: 14),
                Text('Raise Hostel Complaint', style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.w700, color: _textPrimary)),
                const SizedBox(height: 14),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: ['FOOD', 'ROOM', 'WATER', 'ELECTRICITY', 'CLEANING', 'SECURITY', 'OTHER'].map((cat) {
                    final sel = category == cat;
                    return ChoiceChip(
                      label: Text(cat, style: GoogleFonts.outfit(fontSize: 11.5, fontWeight: FontWeight.w700)),
                      selected: sel,
                      selectedColor: _navy,
                      labelStyle: TextStyle(color: sel ? Colors.white : _textPrimary),
                      onSelected: (_) => setSheetState(() => category = cat),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: priority,
                  decoration: InputDecoration(
                    labelText: 'Priority',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _border)),
                  ),
                  items: const [
                    DropdownMenuItem(value: 'LOW', child: Text('Low')),
                    DropdownMenuItem(value: 'MEDIUM', child: Text('Medium')),
                    DropdownMenuItem(value: 'HIGH', child: Text('High')),
                    DropdownMenuItem(value: 'URGENT', child: Text('Urgent')),
                  ],
                  onChanged: (v) => setSheetState(() => priority = v ?? 'MEDIUM'),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: subjectCtrl,
                  decoration: InputDecoration(
                    labelText: 'Subject *',
                    hintText: 'e.g., Water cooler not working',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _border)),
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: descCtrl,
                  maxLines: 3,
                  decoration: InputDecoration(
                    labelText: 'Description *',
                    hintText: 'Share clear details so the warden can resolve faster...',
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _border)),
                  ),
                ),
                const SizedBox(height: 16),
                ElevatedButton(
                  onPressed: submitting
                      ? null
                      : () async {
                          if (subjectCtrl.text.trim().isEmpty || descCtrl.text.trim().isEmpty) {
                            _showSnack('Please enter subject and description.', isError: true);
                            return;
                          }
                          setSheetState(() => submitting = true);
                          try {
                            final res = await ApiService.post('/api/hostel/complaints', {
                              'studentId': _studentId,
                              'hostelId': hostelId,
                              if (roomId != null && roomId.isNotEmpty) 'roomId': roomId,
                              'category': category,
                              'priority': priority,
                              'subject': subjectCtrl.text.trim(),
                              'description': descCtrl.text.trim(),
                            });
                            if (res is Map && res['success'] == true) {
                              if (Navigator.canPop(sheetCtx)) Navigator.pop(sheetCtx);
                              _showSnack('Complaint submitted & warden notified.');
                              _loadHostelData();
                            } else {
                              setSheetState(() => submitting = false);
                              _showSnack('Failed to submit complaint.', isError: true);
                            }
                          } catch (_) {
                            setSheetState(() => submitting = false);
                            _showSnack('Unable to submit complaint.', isError: true);
                          }
                        },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: _amber,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  child: submitting
                      ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                      : Text('Submit Complaint', style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w700)),
                ),
              ],
            ),
          ),
        ),
      ),
    );

    subjectCtrl.dispose();
    descCtrl.dispose();
  }

  Widget _emptyCard(IconData icon, String title, String subtitle) {
    return Container(
      padding: const EdgeInsets.all(28),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: _border),
      ),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(14),
            decoration: const BoxDecoration(color: Color(0xFFF1F5F9), shape: BoxShape.circle),
            child: Icon(icon, size: 32, color: _textMuted),
          ),
          const SizedBox(height: 12),
          Text(title, style: GoogleFonts.outfit(fontSize: 15.5, fontWeight: FontWeight.w700, color: _textPrimary)),
          const SizedBox(height: 4),
          Text(subtitle, textAlign: TextAlign.center, style: GoogleFonts.poppins(fontSize: 12, color: _textMuted)),
        ],
      ),
    );
  }
}
