import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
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
  static const Color _navy = Color(0xFF0E2666);
  static const Color _navyDark = Color(0xFF081742);
  static const Color _bg = Color(0xFFF3F6FB);
  static const Color _emerald = Color(0xFF059669);
  static const Color _amber = Color(0xFFD97706);
  static const Color _rose = Color(0xFFDC2626);

  MobileScannerController? _scannerController;
  final TextEditingController _searchCtrl = TextEditingController();

  bool _mealSelected = false;
  bool _isProcessing = false;
  bool _manualMode = false;
  bool _torchOn = false;
  String? _selectedMeal;
  String? _lastScannedToken;
  DateTime? _lastScanTime;

  Map<String, dynamic>? _stats;
  Map<String, dynamic>? _scanResult;
  List<dynamic> _allPlans = [];
  bool _loadingPlans = false;

  static const List<Map<String, dynamic>> _meals = [
    {
      'key': 'BREAKFAST',
      'label': 'Breakfast',
      'subtitle': 'Morning meal',
      'icon': Icons.free_breakfast_rounded,
      'colors': [Color(0xFFF59E0B), Color(0xFFEA580C)],
    },
    {
      'key': 'LUNCH',
      'label': 'Lunch',
      'subtitle': 'Afternoon meal',
      'icon': Icons.lunch_dining_rounded,
      'colors': [Color(0xFF10B981), Color(0xFF059669)],
    },
    {
      'key': 'SNACKS',
      'label': 'Snacks',
      'subtitle': 'Evening snacks',
      'icon': Icons.cookie_rounded,
      'colors': [Color(0xFF0EA5E9), Color(0xFF2563EB)],
    },
    {
      'key': 'DINNER',
      'label': 'Dinner',
      'subtitle': 'Night meal',
      'icon': Icons.dinner_dining_rounded,
      'colors': [Color(0xFF6366F1), Color(0xFF4338CA)],
    },
  ];

  @override
  void initState() {
    super.initState();
    _loadStats();
  }

  @override
  void dispose() {
    _disposeScanner();
    _searchCtrl.dispose();
    super.dispose();
  }

  void _initScanner() {
    if (_scannerController != null) return;
    _scannerController = MobileScannerController(
      detectionSpeed: DetectionSpeed.noDuplicates,
    );
  }

  void _disposeScanner() {
    _scannerController?.dispose();
    _scannerController = null;
    _torchOn = false;
  }

  Map<String, dynamic> _mealMeta(String key) {
    return _meals.firstWhere(
      (m) => m['key'] == key,
      orElse: () => _meals[1],
    );
  }

  Future<void> _playScanFeedback(String status) async {
    try {
      if (status == 'ALLOWED') {
        await SystemSound.play(SystemSoundType.click);
        await HapticFeedback.mediumImpact();
      } else {
        await SystemSound.play(SystemSoundType.alert);
        await HapticFeedback.heavyImpact();
        await Future.delayed(const Duration(milliseconds: 130));
        await HapticFeedback.vibrate();
      }
    } catch (_) {}
  }

  Future<void> _loadStats() async {
    try {
      final res = await ApiService.get('/api/hostel/mess/stats/today');
      if (mounted && res is Map && res['success'] == true && res['data'] is Map) {
        setState(() {
          _stats = Map<String, dynamic>.from(res['data'] as Map);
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

  void _selectMeal(String mealKey) {
    _initScanner();
    setState(() {
      _selectedMeal = mealKey;
      _mealSelected = true;
      _manualMode = false;
      _scanResult = null;
      _lastScannedToken = null;
      _lastScanTime = null;
    });
  }

  void _changeMeal() {
    _disposeScanner();
    setState(() {
      _mealSelected = false;
      _manualMode = false;
      _scanResult = null;
      _lastScannedToken = null;
      _lastScanTime = null;
    });
    _loadStats();
  }

  void _onBarcodeDetected(BarcodeCapture capture) {
    if (_isProcessing || _manualMode || !_mealSelected) return;
    final code = capture.barcodes
        .map((b) => (b.rawValue ?? '').trim())
        .firstWhere((v) => v.isNotEmpty, orElse: () => '');
    if (code.isEmpty) return;

    // Prevent rapid re-fire of the exact same QR within 3 seconds
    final now = DateTime.now();
    if (_lastScannedToken == code &&
        _lastScanTime != null &&
        now.difference(_lastScanTime!).inSeconds < 3) {
      return;
    }
    _lastScannedToken = code;
    _lastScanTime = now;

    _submitScan(qrToken: code);
  }

  Future<void> _submitScan({
    String? qrToken,
    String? studentId,
    bool manual = false,
  }) async {
    if (_isProcessing) return;
    setState(() => _isProcessing = true);

    try {
      final body = <String, dynamic>{
        if (qrToken != null && qrToken.isNotEmpty) 'qrToken': qrToken,
        if (studentId != null && studentId.isNotEmpty) 'studentId': studentId,
        if (_selectedMeal != null && _selectedMeal!.isNotEmpty)
          'mealType': _selectedMeal,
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
        final status = (resultMap['status'] ?? 'NOT_ALLOWED')
            .toString()
            .toUpperCase();
        setState(() {
          _scanResult = resultMap;
          _isProcessing = false;
        });
        _playScanFeedback(status);
        _loadStats();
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
        _playScanFeedback('NOT_ALLOWED');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final canPop = Navigator.of(context).canPop();

    return Scaffold(
      backgroundColor: _bg,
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
          style: GoogleFonts.outfit(
            color: Colors.white,
            fontWeight: FontWeight.w700,
            fontSize: 19,
          ),
        ),
        actions: [
          if (!_mealSelected)
            IconButton(
              tooltip: 'Refresh Counts',
              icon: const Icon(Icons.refresh_rounded, color: Colors.white),
              onPressed: _loadStats,
            ),
          if (_mealSelected)
            IconButton(
              tooltip: _manualMode ? 'Camera Scanner' : 'Manual Search',
              icon: Icon(
                _manualMode ? Icons.qr_code_scanner_rounded : Icons.search_rounded,
                color: Colors.white,
              ),
              onPressed: () {
                setState(() {
                  _manualMode = !_manualMode;
                  if (_manualMode) {
                    _disposeScanner();
                    if (_allPlans.isEmpty) _loadPlans();
                  } else {
                    _initScanner();
                  }
                });
              },
            ),
        ],
      ),
      body: SafeArea(
        bottom: true,
        child: _mealSelected
            ? _buildScannerStage()
            : _buildMealSelectionStep(),
      ),
    );
  }

  // ══════════════════════════════════════════════════════════════
  // STEP 1: MEAL SELECTION (BREAKFAST / LUNCH / SNACKS / DINNER)
  // ══════════════════════════════════════════════════════════════
  Widget _buildMealSelectionStep() {
    final activeMeal = _stats?['activeMeal']?.toString().toUpperCase();
    int totalServed = 0;
    for (final m in _meals) {
      final k = m['key'] as String;
      final c = _stats?['counts']?[k];
      if (c is num) totalServed += c.toInt();
    }

    return RefreshIndicator(
      onRefresh: _loadStats,
      color: _navy,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(18, 18, 18, 24),
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [_navy, Color(0xFF1E3A8A)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(24),
              boxShadow: [
                BoxShadow(
                  color: _navy.withOpacity(0.24),
                  blurRadius: 18,
                  offset: const Offset(0, 8),
                ),
              ],
            ),
            child: Row(
              children: [
                Container(
                  width: 52,
                  height: 52,
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.16),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: const Icon(
                    Icons.restaurant_menu_rounded,
                    color: Colors.white,
                    size: 28,
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Select Meal Session',
                        style: GoogleFonts.outfit(
                          fontSize: 20,
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Choose a meal to open the QR scanner',
                        style: GoogleFonts.poppins(
                          fontSize: 12,
                          color: Colors.white70,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              crossAxisSpacing: 14,
              mainAxisSpacing: 14,
              childAspectRatio: 0.96,
            ),
            itemCount: _meals.length,
            itemBuilder: (_, idx) {
              final m = _meals[idx];
              final key = m['key'] as String;
              final label = m['label'] as String;
              final subtitle = m['subtitle'] as String;
              final icon = m['icon'] as IconData;
              final colors = m['colors'] as List<Color>;
              final isLive = activeMeal == key;
              final served = _stats?['counts']?[key] ?? 0;
              final eligible = _stats?['eligible']?[key] ?? 0;

              return Material(
                color: Colors.transparent,
                child: InkWell(
                  onTap: () => _selectMeal(key),
                  borderRadius: BorderRadius.circular(24),
                  child: Ink(
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(
                        color: isLive
                            ? colors[0].withOpacity(0.8)
                            : const Color(0xFFE2E8F0),
                        width: isLive ? 2 : 1,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: colors[0].withOpacity(isLive ? 0.16 : 0.06),
                          blurRadius: 16,
                          offset: const Offset(0, 6),
                        ),
                      ],
                    ),
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Container(
                              width: 48,
                              height: 48,
                              decoration: BoxDecoration(
                                gradient: LinearGradient(
                                  colors: colors,
                                  begin: Alignment.topLeft,
                                  end: Alignment.bottomRight,
                                ),
                                borderRadius: BorderRadius.circular(15),
                                boxShadow: [
                                  BoxShadow(
                                    color: colors[0].withOpacity(0.32),
                                    blurRadius: 10,
                                    offset: const Offset(0, 4),
                                  ),
                                ],
                              ),
                              child: Icon(icon, color: Colors.white, size: 25),
                            ),
                            if (isLive)
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 4,
                                ),
                                decoration: BoxDecoration(
                                  color: _emerald.withOpacity(0.12),
                                  borderRadius: BorderRadius.circular(99),
                                ),
                                child: Text(
                                  'NOW',
                                  style: GoogleFonts.outfit(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w800,
                                    color: _emerald,
                                  ),
                                ),
                              ),
                          ],
                        ),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              label,
                              style: GoogleFonts.outfit(
                                fontSize: 19,
                                fontWeight: FontWeight.w800,
                                color: const Color(0xFF0F172A),
                              ),
                            ),
                            Text(
                              subtitle,
                              style: GoogleFonts.poppins(
                                fontSize: 11,
                                color: const Color(0xFF64748B),
                              ),
                            ),
                            const SizedBox(height: 8),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 5,
                              ),
                              decoration: BoxDecoration(
                                color: colors[0].withOpacity(0.10),
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Text(
                                'Served: $served / $eligible',
                                style: GoogleFonts.outfit(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w800,
                                  color: colors[1],
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
          const SizedBox(height: 18),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Row(
              children: [
                const Icon(Icons.today_rounded, color: _navy, size: 22),
                const SizedBox(width: 10),
                Text(
                  "Today's Total Entries",
                  style: GoogleFonts.poppins(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: const Color(0xFF475569),
                  ),
                ),
                const Spacer(),
                Text(
                  '$totalServed',
                  style: GoogleFonts.outfit(
                    fontSize: 22,
                    fontWeight: FontWeight.w900,
                    color: _navy,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ══════════════════════════════════════════════════════════════
  // STEP 2: SQUARE CAMERA BOX (TOP) + PERSISTENT STUDENT CARD
  // ══════════════════════════════════════════════════════════════
  Widget _buildScannerStage() {
    final activeMealKey = _selectedMeal ?? 'LUNCH';
    final meta = _mealMeta(activeMealKey);
    final colors = meta['colors'] as List<Color>;
    final servedCount = _stats?['counts']?[activeMealKey] ?? 0;
    final eligibleCount = _stats?['eligible']?[activeMealKey] ?? 0;

    return Column(
      children: [
        // Compact Active Meal Bar
        Container(
          width: double.infinity,
          padding: const EdgeInsets.fromLTRB(16, 10, 14, 10),
          decoration: const BoxDecoration(
            color: Colors.white,
            border: Border(
              bottom: BorderSide(color: Color(0xFFE2E8F0)),
            ),
          ),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  gradient: LinearGradient(colors: colors),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(
                  meta['icon'] as IconData,
                  color: Colors.white,
                  size: 18,
                ),
              ),
              const SizedBox(width: 10),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    (meta['label'] as String).toUpperCase(),
                    style: GoogleFonts.outfit(
                      fontSize: 14,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF0F172A),
                    ),
                  ),
                  Text(
                    'Live Count: $servedCount / $eligibleCount',
                    style: GoogleFonts.poppins(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: _emerald,
                    ),
                  ),
                ],
              ),
              const Spacer(),
              TextButton.icon(
                onPressed: _changeMeal,
                style: TextButton.styleFrom(
                  backgroundColor: _navy.withOpacity(0.08),
                  foregroundColor: _navy,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 7,
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
                icon: const Icon(Icons.swap_horiz_rounded, size: 16),
                label: Text(
                  'Change',
                  style: GoogleFonts.outfit(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ),
        ),

        Expanded(
          child: _manualMode
              ? _buildManualSearchView()
              : _buildSquareCameraAndCard(),
        ),
      ],
    );
  }

  Widget _buildSquareCameraAndCard() {
    final status = (_scanResult?['status'] ?? '').toString().toUpperCase();
    Color frameColor = Colors.white;
    if (_isProcessing) {
      frameColor = const Color(0xFFFACC15);
    } else if (status == 'ALLOWED') {
      frameColor = const Color(0xFF34D399);
    } else if (status == 'ALREADY_TAKEN') {
      frameColor = const Color(0xFFFBBF24);
    } else if (status == 'NOT_ALLOWED') {
      frameColor = const Color(0xFFFB7185);
    }

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(18, 16, 18, 22),
      child: Column(
        children: [
          // Elevated Square Camera Box ONLY (positioned cleanly at top)
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: const Color(0xFF0F172A),
              borderRadius: BorderRadius.circular(28),
              boxShadow: [
                BoxShadow(
                  color: _navy.withOpacity(0.18),
                  blurRadius: 20,
                  offset: const Offset(0, 10),
                ),
              ],
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(20),
              child: SizedBox(
                width: 224,
                height: 224,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    if (_scannerController != null)
                      MobileScanner(
                        controller: _scannerController!,
                        onDetect: _onBarcodeDetected,
                      )
                    else
                      const Center(
                        child: CircularProgressIndicator(color: Colors.white),
                      ),
                    // Crisp corner bracket guide
                    IgnorePointer(
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: CustomPaint(
                          painter: _ScannerCornerPainter(color: frameColor),
                        ),
                      ),
                    ),
                    // Compact torch toggle inside square box
                    Positioned(
                      right: 8,
                      top: 8,
                      child: Material(
                        color: Colors.black.withOpacity(0.55),
                        shape: const CircleBorder(),
                        child: InkWell(
                          customBorder: const CircleBorder(),
                          onTap: () async {
                            await _scannerController?.toggleTorch();
                            setState(() => _torchOn = !_torchOn);
                          },
                          child: Padding(
                            padding: const EdgeInsets.all(7),
                            child: Icon(
                              _torchOn
                                  ? Icons.flash_on_rounded
                                  : Icons.flash_off_rounded,
                              color: Colors.white,
                              size: 18,
                            ),
                          ),
                        ),
                      ),
                    ),
                    if (_isProcessing)
                      Container(
                        color: Colors.black45,
                        child: const Center(
                          child: CircularProgressIndicator(color: Colors.white),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),

          const SizedBox(height: 18),

          // Persistent Student Detail Card (NEVER auto-hides)
          if (_scanResult != null)
            _buildStudentResultCard(_scanResult!)
          else
            _buildReadyCard(),
        ],
      ),
    );
  }

  Widget _buildReadyCard() {
    final activeMealLabel =
        _mealMeta(_selectedMeal ?? 'LUNCH')['label'] as String;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 28),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            blurRadius: 14,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        children: [
          Container(
            width: 60,
            height: 60,
            decoration: BoxDecoration(
              color: _navy.withOpacity(0.07),
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.qr_code_2_rounded,
              color: _navy,
              size: 32,
            ),
          ),
          const SizedBox(height: 14),
          Text(
            'Ready to Scan',
            style: GoogleFonts.outfit(
              fontSize: 19,
              fontWeight: FontWeight.w800,
              color: const Color(0xFF0F172A),
            ),
          ),
          const SizedBox(height: 6),
          Text(
            'Hold the student Mess QR card inside the square box above for $activeMealLabel entry.',
            textAlign: TextAlign.center,
            style: GoogleFonts.poppins(
              fontSize: 12.5,
              color: const Color(0xFF64748B),
              height: 1.45,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStudentResultCard(Map<String, dynamic> res) {
    final status = (res['status'] ?? 'NOT_ALLOWED').toString().toUpperCase();
    final student = res['student'] is Map
        ? Map<String, dynamic>.from(res['student'] as Map)
        : null;
    final name = student?['name']?.toString() ?? 'Unknown Student';
    final className = student?['className']?.toString() ?? '';
    final rollNo = student?['rollNo']?.toString() ?? '';
    final photoUrl = student?['photoUrl']?.toString() ?? '';
    final planType = (res['planType'] ?? student?['planType'] ?? '').toString();
    final meal = (res['mealType'] ?? _selectedMeal ?? '').toString();

    String timeStr = '';
    if (res['scannedAt'] != null) {
      try {
        timeStr = DateFormat('hh:mm a')
            .format(DateTime.parse(res['scannedAt'].toString()).toLocal());
      } catch (_) {}
    } else {
      timeStr = DateFormat('hh:mm a').format(DateTime.now());
    }

    Color accent = _rose;
    IconData icon = Icons.cancel_rounded;
    String headline = 'NOT ALLOWED';
    String detail =
        (res['reason'] ?? res['message'] ?? 'Access denied').toString();

    if (status == 'ALLOWED') {
      accent = _emerald;
      icon = Icons.check_circle_rounded;
      headline = 'ENTRY ALLOWED';
      detail = meal.isNotEmpty
          ? '$meal entry recorded successfully'
          : 'Meal entry recorded successfully';
    } else if (status == 'ALREADY_TAKEN') {
      accent = _amber;
      icon = Icons.warning_amber_rounded;
      headline = 'ALREADY TAKEN';
      detail = timeStr.isNotEmpty
          ? 'Already took $meal at $timeStr'
          : 'Already took $meal today';
    }

    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: accent.withOpacity(0.45), width: 1.8),
        boxShadow: [
          BoxShadow(
            color: accent.withOpacity(0.16),
            blurRadius: 20,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Top colored status banner
          Container(
            padding: const EdgeInsets.fromLTRB(16, 11, 10, 11),
            color: accent,
            child: Row(
              children: [
                Icon(icon, color: Colors.white, size: 22),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    headline,
                    style: GoogleFonts.outfit(
                      fontSize: 16,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.6,
                      color: Colors.white,
                    ),
                  ),
                ),
                Text(
                  timeStr,
                  style: GoogleFonts.outfit(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: Colors.white.withOpacity(0.92),
                  ),
                ),
                const SizedBox(width: 4),
                InkWell(
                  onTap: () => setState(() {
                    _scanResult = null;
                    _lastScannedToken = null;
                  }),
                  borderRadius: BorderRadius.circular(99),
                  child: Container(
                    padding: const EdgeInsets.all(5),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.22),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.close_rounded,
                      color: Colors.white,
                      size: 16,
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Main Student Profile Card Body
          Padding(
            padding: const EdgeInsets.all(18),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                Container(
                  width: 78,
                  height: 92,
                  decoration: BoxDecoration(
                    color: accent.withOpacity(0.08),
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(
                      color: accent.withOpacity(0.28),
                      width: 1.5,
                    ),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: photoUrl.isNotEmpty
                      ? CustomNetworkImage(
                          ApiService.getImageUrl(photoUrl),
                          width: 78,
                          height: 92,
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) => Icon(
                            Icons.person_rounded,
                            color: accent,
                            size: 42,
                          ),
                        )
                      : Icon(
                          Icons.person_rounded,
                          color: accent,
                          size: 44,
                        ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        name,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.outfit(
                          fontSize: 20,
                          fontWeight: FontWeight.w900,
                          height: 1.15,
                          color: const Color(0xFF0F172A),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: [
                          if (className.isNotEmpty)
                            _metaChip(className, _navy),
                          if (rollNo.isNotEmpty)
                            _metaChip(rollNo, const Color(0xFF475569)),
                          if (planType.isNotEmpty && planType != 'NONE')
                            _metaChip(planType.replaceAll('_', ' '), _emerald),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: accent.withOpacity(0.09),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Text(
                          detail,
                          style: GoogleFonts.poppins(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: accent,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _metaChip(String text, Color color) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3.5),
        decoration: BoxDecoration(
          color: color.withOpacity(0.09),
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: color.withOpacity(0.22)),
        ),
        child: Text(
          text,
          style: GoogleFonts.outfit(
            fontSize: 11,
            fontWeight: FontWeight.w800,
            color: color,
          ),
        ),
      );

  // ══════════════════════════════════════════════════════════════
  // MANUAL SEARCH FALLBACK
  // ══════════════════════════════════════════════════════════════
  Widget _buildManualSearchView() {
    final q = _searchCtrl.text.trim().toLowerCase();
    final filtered = _allPlans.where((item) {
      if (q.isEmpty) return item['planType'] != 'NONE';
      final name = (item['name'] ?? '').toString().toLowerCase();
      final roll = (item['rollNo'] ?? '').toString().toLowerCase();
      return name.contains(q) || roll.contains(q);
    }).toList();

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(14),
          child: TextField(
            controller: _searchCtrl,
            onChanged: (_) => setState(() {}),
            style: GoogleFonts.poppins(fontSize: 13.5),
            decoration: InputDecoration(
              hintText: 'Search student name or roll no...',
              prefixIcon: const Icon(Icons.search_rounded),
              filled: true,
              fillColor: Colors.white,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
              ),
            ),
          ),
        ),
        if (_scanResult != null)
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 0, 14, 12),
            child: _buildStudentResultCard(_scanResult!),
          ),
        Expanded(
          child: _loadingPlans
              ? const Center(child: CircularProgressIndicator(color: _navy))
              : ListView.separated(
                  padding: const EdgeInsets.fromLTRB(14, 0, 14, 24),
                  itemCount: filtered.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 8),
                  itemBuilder: (ctx, idx) {
                    final st = filtered[idx] as Map;
                    final planType = (st['planType'] ?? 'NONE').toString();
                    final isActive =
                        st['isActive'] == true && planType != 'NONE';
                    return Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(16),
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
                                  style: GoogleFonts.outfit(
                                    fontSize: 14.5,
                                    fontWeight: FontWeight.w800,
                                    color: const Color(0xFF0F172A),
                                  ),
                                ),
                                Text(
                                  '${st['className'] ?? ''} • ${st['rollNo'] ?? ''} • ${planType.replaceAll('_', ' ')}',
                                  style: GoogleFonts.poppins(
                                    fontSize: 11,
                                    color: const Color(0xFF64748B),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          ElevatedButton(
                            onPressed: isActive && !_isProcessing
                                ? () => _submitScan(
                                      studentId: st['studentId']?.toString(),
                                      manual: true,
                                    )
                                : null,
                            style: ElevatedButton.styleFrom(
                              backgroundColor: _emerald,
                              foregroundColor: Colors.white,
                              elevation: 0,
                              padding: const EdgeInsets.symmetric(
                                horizontal: 14,
                                vertical: 9,
                              ),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(10),
                              ),
                            ),
                            child: Text(
                              'Mark Meal',
                              style: GoogleFonts.outfit(
                                fontWeight: FontWeight.w800,
                                fontSize: 12.5,
                              ),
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }
}

class _ScannerCornerPainter extends CustomPainter {
  final Color color;
  const _ScannerCornerPainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = 4
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;

    const len = 26.0;
    final w = size.width;
    final h = size.height;

    // Top-left
    canvas.drawLine(const Offset(0, len), const Offset(0, 0), paint);
    canvas.drawLine(const Offset(0, 0), const Offset(len, 0), paint);
    // Top-right
    canvas.drawLine(Offset(w - len, 0), Offset(w, 0), paint);
    canvas.drawLine(Offset(w, 0), Offset(w, len), paint);
    // Bottom-left
    canvas.drawLine(Offset(0, h - len), Offset(0, h), paint);
    canvas.drawLine(Offset(0, h), Offset(len, h), paint);
    // Bottom-right
    canvas.drawLine(Offset(w - len, h), Offset(w, h), paint);
    canvas.drawLine(Offset(w, h), Offset(w, h - len), paint);
  }

  @override
  bool shouldRepaint(covariant _ScannerCornerPainter oldDelegate) =>
      oldDelegate.color != color;
}
