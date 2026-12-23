import 'dart:async';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

import '../services/api_service.dart';
import '../widgets/app_drawer.dart';
import '../widgets/custom_network_image.dart';

class MessScannerScreen extends StatefulWidget {
  const MessScannerScreen({super.key});

  @override
  State<MessScannerScreen> createState() => _MessScannerScreenState();
}

class _MessScannerScreenState extends State<MessScannerScreen> {
  static const Color _navy = Color(0xFF00114F);
  static const Color _navyDark = Color(0xFF000A30);
  static const Color _emerald = Color(0xFF059669);
  static const Color _amber = Color(0xFFD97706);
  static const Color _rose = Color(0xFFDC2626);

  final MobileScannerController _scannerController = MobileScannerController(
    detectionSpeed: DetectionSpeed.noDuplicates,
  );
  final TextEditingController _searchCtrl = TextEditingController();

  bool _isProcessing = false;
  bool _manualMode = false;
  bool _torchOn = false;
  String? _selectedMeal; // null => auto-detect active session
  String? _lastScannedToken;
  DateTime? _lastScanTime;

  Map<String, dynamic>? _stats;
  Map<String, dynamic>? _scanResult;
  List<dynamic> _allPlans = [];
  bool _loadingPlans = false;
  Timer? _dismissTimer;

  static const List<Map<String, String>> _meals = [
    {'key': 'BREAKFAST', 'label': 'Breakfast'},
    {'key': 'LUNCH', 'label': 'Lunch'},
    {'key': 'SNACKS', 'label': 'Snacks'},
    {'key': 'DINNER', 'label': 'Dinner'},
  ];

  @override
  void initState() {
    super.initState();
    _loadStats();
  }

  @override
  void dispose() {
    _dismissTimer?.cancel();
    _scannerController.dispose();
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadStats() async {
    try {
      final res = await ApiService.get('/api/hostel/mess/stats/today');
      if (mounted && res is Map && res['success'] == true && res['data'] is Map) {
        final data = Map<String, dynamic>.from(res['data'] as Map);
        setState(() {
          _stats = data;
          if (_selectedMeal == null && data['activeMeal'] != null) {
            _selectedMeal = data['activeMeal'].toString();
          }
        });
      }
    } catch (_) {}
  }

  Future<void> _loadPlans() async {
    setState(() => _loadingPlans = true);
    try {
      final res = await ApiService.get('/api/hostel/mess/plans');
      if (mounted && res is Map && res['success'] == true && res['data'] is List) {
        setState(() {
          _allPlans = res['data'] as List;
          _loadingPlans = false;
        });
        return;
      }
    } catch (_) {}
    if (mounted) setState(() => _loadingPlans = false);
  }

  void _onBarcodeDetected(BarcodeCapture capture) {
    if (_isProcessing || _manualMode) return;
    final code = capture.barcodes
        .map((b) => (b.rawValue ?? '').trim())
        .firstWhere((v) => v.isNotEmpty, orElse: () => '');
    if (code.isEmpty) return;

    // Prevent rapid re-fire of the exact same QR within 3 seconds
    final now = DateTime.now();
    if (_lastScannedToken == code && _lastScanTime != null && now.difference(_lastScanTime!).inSeconds < 3) {
      return;
    }
    _lastScannedToken = code;
    _lastScanTime = now;

    _submitScan(qrToken: code);
  }

  Future<void> _submitScan({String? qrToken, String? studentId, bool manual = false}) async {
    if (_isProcessing) return;
    setState(() => _isProcessing = true);

    try {
      final body = <String, dynamic>{
        if (qrToken != null && qrToken.isNotEmpty) 'qrToken': qrToken,
        if (studentId != null && studentId.isNotEmpty) 'studentId': studentId,
        if (_selectedMeal != null && _selectedMeal!.isNotEmpty) 'mealType': _selectedMeal,
        'manual': manual,
      };
      final res = await ApiService.post('/api/hostel/mess/scan', body);
      if (mounted) {
        final resultMap = res is Map
            ? Map<String, dynamic>.from(res)
            : <String, dynamic>{
                'status': 'NOT_ALLOWED',
                'reason': 'Unable to verify QR code. Check internet connection.',
              };
        setState(() {
          _scanResult = resultMap;
          _isProcessing = false;
        });
        _loadStats();

        _dismissTimer?.cancel();
        _dismissTimer = Timer(const Duration(seconds: 4), () {
          if (mounted) setState(() => _scanResult = null);
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _scanResult = {
            'status': 'NOT_ALLOWED',
            'reason': 'Network error. Please retry.',
          };
          _isProcessing = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final activeMealKey = _selectedMeal ?? _stats?['activeMeal']?.toString() ?? 'LUNCH';
    final servedCount = _stats?['counts']?[activeMealKey] ?? 0;
    final eligibleCount = _stats?['eligible']?[activeMealKey] ?? 0;
    final canPop = Navigator.of(context).canPop();

    return Scaffold(
      backgroundColor: const Color(0xFF0F172A),
      drawer: canPop ? null : const AppDrawer(currentRoute: 'mess_scanner'),
      appBar: AppBar(
        toolbarHeight: 62,
        backgroundColor: Colors.transparent,
        elevation: 0,
        automaticallyImplyLeading: false,
        leading: canPop
            ? const BackButton(color: Colors.white)
            : Builder(
                builder: (ctx) => IconButton(
                  icon: const Icon(Icons.menu, color: Colors.white),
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
          'Mess QR Scanner',
          style: GoogleFonts.outfit(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 19),
        ),
        actions: [
          if (!_manualMode)
            IconButton(
              tooltip: 'Flashlight',
              icon: Icon(_torchOn ? Icons.flash_on : Icons.flash_off, color: Colors.white),
              onPressed: () {
                _scannerController.toggleTorch();
                setState(() => _torchOn = !_torchOn);
              },
            ),
          IconButton(
            tooltip: _manualMode ? 'Camera Scanner' : 'Manual Search',
            icon: Icon(_manualMode ? Icons.qr_code_scanner : Icons.search, color: Colors.white),
            onPressed: () {
              setState(() => _manualMode = !_manualMode);
              if (_manualMode && _allPlans.isEmpty) _loadPlans();
            },
          ),
        ],
      ),
      body: Column(
        children: [
          // Top Meal Selector + Live Counter Bar
          Container(
            color: const Color(0xFF1E293B),
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
            child: Column(
              children: [
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: _meals.map((m) {
                      final key = m['key']!;
                      final isSel = activeMealKey == key;
                      return GestureDetector(
                        onTap: () => setState(() => _selectedMeal = key),
                        child: Container(
                          margin: const EdgeInsets.only(right: 8),
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
                          decoration: BoxDecoration(
                            color: isSel ? _emerald : const Color(0xFF334155),
                            borderRadius: BorderRadius.circular(99),
                          ),
                          child: Text(
                            m['label']!,
                            style: GoogleFonts.poppins(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w600,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Text(
                      '$activeMealKey LIVE COUNT',
                      style: GoogleFonts.poppins(fontSize: 10.5, fontWeight: FontWeight.w600, color: Colors.white70),
                    ),
                    const Spacer(),
                    Text(
                      '$servedCount / $eligibleCount',
                      style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.w800, color: const Color(0xFF6EE7B7)),
                    ),
                  ],
                ),
              ],
            ),
          ),

          // Main Area: Live Camera Scanner OR Manual Search Fallback
          Expanded(
            child: _manualMode
                ? _buildManualSearchView()
                : Stack(
                    children: [
                      MobileScanner(
                        controller: _scannerController,
                        onDetect: _onBarcodeDetected,
                      ),
                      // Center scan frame overlay
                      Center(
                        child: Container(
                          width: 245,
                          height: 245,
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(24),
                            border: Border.all(
                              color: _isProcessing ? const Color(0xFFFACC15) : Colors.white,
                              width: 3,
                            ),
                          ),
                        ),
                      ),
                      if (_isProcessing)
                        const Center(
                          child: CircularProgressIndicator(color: Colors.white),
                        ),
                      if (_scanResult != null)
                        Positioned(
                          left: 16,
                          right: 16,
                          bottom: 18,
                          child: SafeArea(
                            bottom: true,
                            child: _buildResultOverlay(_scanResult!),
                          ),
                        )
                      else
                        Positioned(
                          left: 20,
                          right: 20,
                          bottom: 24,
                          child: SafeArea(
                            bottom: true,
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                              decoration: BoxDecoration(
                                color: Colors.black.withOpacity(0.65),
                                borderRadius: BorderRadius.circular(14),
                              ),
                              child: Text(
                                'Point camera at student ID card Mess QR code',
                                textAlign: TextAlign.center,
                                style: GoogleFonts.poppins(color: Colors.white, fontSize: 12.5, fontWeight: FontWeight.w500),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
          ),
        ],
      ),
    );
  }

  Widget _buildResultOverlay(Map<String, dynamic> res) {
    final status = (res['status'] ?? 'NOT_ALLOWED').toString().toUpperCase();
    final student = res['student'] is Map ? Map<String, dynamic>.from(res['student'] as Map) : null;
    final name = student?['name']?.toString() ?? '';
    final className = student?['className']?.toString() ?? '';
    final rollNo = student?['rollNo']?.toString() ?? '';
    final photoUrl = student?['photoUrl']?.toString() ?? '';
    final meal = res['mealType']?.toString() ?? '';

    Color bg = _rose;
    IconData icon = Icons.cancel;
    String headline = 'NOT ALLOWED';
    String detail = (res['reason'] ?? res['message'] ?? 'Access denied').toString();

    if (status == 'ALLOWED') {
      bg = _emerald;
      icon = Icons.check_circle;
      headline = 'ALLOWED';
      detail = meal.isNotEmpty ? '$meal entry recorded!' : 'Meal entry recorded!';
    } else if (status == 'ALREADY_TAKEN') {
      bg = _amber;
      icon = Icons.warning_amber;
      headline = 'ALREADY TAKEN';
      String timeStr = '';
      if (res['scannedAt'] != null) {
        try {
          timeStr = DateFormat('hh:mm a').format(DateTime.parse(res['scannedAt'].toString()).toLocal());
        } catch (_) {}
      }
      detail = timeStr.isNotEmpty ? 'Already took $meal at $timeStr' : 'Already took $meal today';
    }

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.35), blurRadius: 18, offset: const Offset(0, 8)),
        ],
      ),
      child: Row(
        children: [
          if (photoUrl.isNotEmpty)
            ClipRRect(
              borderRadius: BorderRadius.circular(14),
              child: CustomNetworkImage(
                ApiService.getImageUrl(photoUrl),
                width: 56,
                height: 64,
                fit: BoxFit.cover,
                errorBuilder: (_, __, ___) => Icon(icon, color: Colors.white, size: 42),
              ),
            )
          else
            Icon(icon, color: Colors.white, size: 44),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  headline,
                  style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.w800, color: Colors.white),
                ),
                if (name.isNotEmpty)
                  Text(
                    name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w700, color: Colors.white),
                  ),
                if (className.isNotEmpty || rollNo.isNotEmpty)
                  Text(
                    '$className • $rollNo',
                    style: GoogleFonts.poppins(fontSize: 11.5, color: Colors.white70, fontWeight: FontWeight.w500),
                  ),
                const SizedBox(height: 2),
                Text(
                  detail,
                  style: GoogleFonts.poppins(fontSize: 12, color: Colors.white, fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () => setState(() => _scanResult = null),
            icon: const Icon(Icons.close, color: Colors.white),
          ),
        ],
      ),
    );
  }

  Widget _buildManualSearchView() {
    final q = _searchCtrl.text.trim().toLowerCase();
    final filtered = _allPlans.where((item) {
      if (q.isEmpty) return item['planType'] != 'NONE';
      final name = (item['name'] ?? '').toString().toLowerCase();
      final roll = (item['rollNo'] ?? '').toString().toLowerCase();
      return name.contains(q) || roll.contains(q);
    }).toList();

    return Container(
      color: const Color(0xFFF4F7FC),
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(14),
            child: TextField(
              controller: _searchCtrl,
              onChanged: (_) => setState(() {}),
              style: GoogleFonts.poppins(fontSize: 13.5),
              decoration: InputDecoration(
                hintText: 'Search student name or roll no...',
                prefixIcon: const Icon(Icons.search),
                filled: true,
                fillColor: Colors.white,
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none),
              ),
            ),
          ),
          if (_scanResult != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 0, 14, 10),
              child: _buildResultOverlay(_scanResult!),
            ),
          Expanded(
            child: _loadingPlans
                ? const Center(child: CircularProgressIndicator(color: _navy))
                : ListView.separated(
                    padding: EdgeInsets.fromLTRB(14, 0, 14, 24 + MediaQuery.of(context).padding.bottom),
                    itemCount: filtered.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 8),
                    itemBuilder: (ctx, idx) {
                      final st = filtered[idx] as Map;
                      final planType = (st['planType'] ?? 'NONE').toString();
                      final isActive = st['isActive'] == true && planType != 'NONE';
                      return Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    (st['name'] ?? 'Student').toString(),
                                    style: GoogleFonts.outfit(fontSize: 14.5, fontWeight: FontWeight.w700, color: const Color(0xFF0F172A)),
                                  ),
                                  Text(
                                    '${st['className'] ?? ''} • ${st['rollNo'] ?? ''} • ${planType.replaceAll('_', ' ')}',
                                    style: GoogleFonts.poppins(fontSize: 11, color: const Color(0xFF64748B)),
                                  ),
                                ],
                              ),
                            ),
                            ElevatedButton(
                              onPressed: isActive && !_isProcessing
                                  ? () => _submitScan(studentId: st['studentId']?.toString(), manual: true)
                                  : null,
                              style: ElevatedButton.styleFrom(
                                backgroundColor: _emerald,
                                foregroundColor: Colors.white,
                                elevation: 0,
                                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                              ),
                              child: Text('Mark Meal', style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 12.5)),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}
