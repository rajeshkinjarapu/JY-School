import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';
import '../config/branding.dart';
import '../services/api_service.dart';

class _UpperCaseTextFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    return newValue.copyWith(
      text: newValue.text.toUpperCase(),
      selection: newValue.selection,
    );
  }
}

class TeacherTalentTestScreen extends StatefulWidget {
  final int initialTab; // 0 = Register Student, 1 = Registered List

  const TeacherTalentTestScreen({
    super.key,
    this.initialTab = 0,
  });

  @override
  State<TeacherTalentTestScreen> createState() => _TeacherTalentTestScreenState();
}

class _TeacherTalentTestScreenState extends State<TeacherTalentTestScreen> {
  final _formKey = GlobalKey<FormState>();

  late int _activeTab; // 0 = Register Flow, 1 = Registered Entries
  int _regStep = 0; // 0 = Student Details Form, 1 = Payment Collection Page
  bool _isLoading = true;
  bool _isSubmitting = false;
  bool _isUploadingScreenshot = false;
  bool _upiPaymentInitiated = false;
  double _uploadProgress = 0.0;
  String _uploadedFileName = '';
  int _uploadedFileSize = 0;
  static const int _maxScreenshotBytes = 5 * 1024 * 1024; // 5 MB

  List<dynamic> _events = [];
  String _selectedEventId = '1';
  Map<String, dynamic> _config = {};
  Map<String, dynamic> _school = {};
  List<dynamic> _registrations = [];

  String _userRole = 'TEACHER';
  String _loggedInUserId = '';
  String _loggedInTeacherName = '';
  String _searchQuery = '';
  String _statusFilter = 'ALL'; // ALL, VERIFIED, PENDING
  Map<String, dynamic>? _lastCreatedReg;

  // Form controllers
  final _studentNameCtrl = TextEditingController();
  final _fatherNameCtrl = TextEditingController();
  final _motherNameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _schoolNameCtrl = TextEditingController();
  final _villageCtrl = TextEditingController();
  final _dobCtrl = TextEditingController();
  final _refTeacherCtrl = TextEditingController();
  final _utrCtrl = TextEditingController();

  String _selectedGender = 'MALE';
  String _selectedClass = 'Class 6';
  String _selectedMedium = 'English';
  String _selectedPaymentMethod = 'UPI'; // UPI or CASH
  String _uploadedScreenshotUrl = '';
  Uint8List? _localScreenshotBytes;

  static const List<String> _defaultClasses = [
    'Class 3',
    'Class 4',
    'Class 5',
    'Class 6',
    'Class 7',
    'Class 8',
    'Class 9',
    'Class 10',
  ];

  bool get _isAdminUser {
    final r = _userRole.toUpperCase();
    return r == 'SUPER_ADMIN' || r == 'ADMIN' || r == 'GROUP_CHAIRMAN';
  }

  @override
  void initState() {
    super.initState();
    _activeTab = widget.initialTab;
    _initLoad();
  }

  @override
  void dispose() {
    _studentNameCtrl.dispose();
    _fatherNameCtrl.dispose();
    _motherNameCtrl.dispose();
    _phoneCtrl.dispose();
    _schoolNameCtrl.dispose();
    _villageCtrl.dispose();
    _dobCtrl.dispose();
    _refTeacherCtrl.dispose();
    _utrCtrl.dispose();
    super.dispose();
  }

  Future<void> _initLoad() async {
    setState(() => _isLoading = true);
    try {
      final prefs = await SharedPreferences.getInstance();
      final userStr = prefs.getString('user');
      if (userStr != null) {
        final decoded = jsonDecode(userStr);
        if (decoded is Map<String, dynamic>) {
          _userRole = (decoded['role'] ?? 'TEACHER').toString().toUpperCase();
          _loggedInUserId = (decoded['id'] ?? '').toString().trim();
          _loggedInTeacherName = (decoded['name'] ?? '').toString().trim();
          if (_refTeacherCtrl.text.isEmpty && _loggedInTeacherName.isNotEmpty && !_isAdminUser) {
            _refTeacherCtrl.text = _loggedInTeacherName.toUpperCase();
          }
        }
      }

      final evRes = await ApiService.getTalentTestEvents();
      List<dynamic> eventsList = [];
      if (evRes['success'] == true) {
        final raw = evRes['data'];
        if (raw is List) {
          eventsList = raw;
        } else if (raw is Map && raw['events'] is List) {
          eventsList = raw['events'];
        }
      }

      String targetEventId = '1';
      if (eventsList.isNotEmpty) {
        final primary = eventsList.firstWhere(
          (e) => (e['slug'] ?? '').toString().contains('ramanujan'),
          orElse: () => eventsList.first,
        );
        targetEventId = (primary['id'] ?? '1').toString();
      }

      if (mounted) {
        setState(() {
          _events = eventsList;
          _selectedEventId = targetEventId;
        });
      }
      await _loadEventDetails(targetEventId);
    } catch (_) {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  Future<void> _loadEventDetails(String eventId) async {
    setState(() => _isLoading = true);
    final res = await ApiService.getTalentTestRegistrations(eventId: eventId);
    if (!mounted) return;

    if (res['success'] == true && res['data'] is Map) {
      final data = res['data'] as Map<String, dynamic>;
      final cfg = (data['event'] ?? data['config'] ?? {}) as Map<String, dynamic>;
      final sch = (data['school'] is Map) ? Map<String, dynamic>.from(data['school']) : <String, dynamic>{};
      final regs = (data['registrations'] is List) ? List<dynamic>.from(data['registrations']) : [];

      final classOpts = _getClassOptions(cfg);
      final bool isFree = cfg['isFreeEvent'] == true ||
          (int.tryParse(cfg['registrationFee']?.toString() ?? '50') ?? 50) <= 0;

      setState(() {
        _config = cfg;
        _school = sch;
        _registrations = regs;
        _selectedClass = classOpts.contains(_selectedClass) ? _selectedClass : classOpts.first;
        if (isFree) {
          _selectedPaymentMethod = 'FREE';
        } else if (_selectedPaymentMethod == 'FREE') {
          _selectedPaymentMethod = 'UPI';
        }
        _isLoading = false;
      });
    } else {
      setState(() => _isLoading = false);
    }
  }

  List<String> _getClassOptions(Map<String, dynamic> cfg) {
    final raw = cfg['classOptions'];
    if (raw is List && raw.isNotEmpty) {
      return raw.map((e) => e.toString()).toList();
    }
    return _defaultClasses;
  }

  String get _effectiveUpiId {
    final cfgUpi = (_config['effectiveUpiId'] ?? _config['upiId'] ?? '').toString().trim();
    if (cfgUpi.isNotEmpty) return cfgUpi;
    final schUpi = (_school['upiId'] ?? '').toString().trim();
    return schUpi.isNotEmpty ? schUpi : 'jyschool@upi';
  }

  String get _effectiveQrUrl {
    final raw = (_config['effectiveQrUrl'] ?? _config['qrCodeUrl'] ?? _school['qrCodeUrl'] ?? '').toString().trim();
    if (raw.isEmpty || raw == 'null') return '';
    if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
    if (raw.startsWith('/')) return '${ApiService.baseUrl}$raw';
    return '${ApiService.baseUrl}/$raw';
  }

  int get _eventFee {
    if (_config['isFreeEvent'] == true) return 0;
    return int.tryParse(_config['registrationFee']?.toString() ?? '50') ?? 50;
  }

  bool get _isFreeEvent => _eventFee <= 0;

  Uri _buildUpiPaymentUri() {
    final student = _studentNameCtrl.text.trim().toUpperCase();
    final eventTitle = (_config['title'] ?? 'Talent Test').toString().trim();
    final payeeName = (_school['schoolName'] ?? Branding.schoolName).toString().trim();
    final note = student.isNotEmpty ? '$eventTitle Fee - $student' : '$eventTitle Registration Fee';

    return Uri(
      scheme: 'upi',
      host: 'pay',
      queryParameters: {
        'pa': _effectiveUpiId,
        'pn': payeeName,
        'tn': note,
        'am': _eventFee.toString(),
        'cu': 'INR',
      },
    );
  }

  Future<void> _launchDirectUpiPayment() async {
    setState(() => _upiPaymentInitiated = true);
    final upiUri = _buildUpiPaymentUri();
    try {
      final launched = await launchUrl(
        upiUri,
        mode: LaunchMode.externalApplication,
      );
      if (!launched && mounted) {
        _showSnack('No UPI app found. Please scan the QR code or copy UPI ID.', isError: true);
      }
    } catch (_) {
      if (mounted) {
        _showSnack('Unable to launch UPI app directly. Please scan the QR code above.', isError: true);
      }
    }
  }

  bool _isValidJpgOrPngBytes(Uint8List bytes, String filename) {
    final lower = filename.toLowerCase().trim();
    final hasValidExt = lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.png');
    if (!hasValidExt || bytes.length < 4) return false;
    final isJpeg = bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF;
    final isPng = bytes[0] == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47;
    return isJpeg || isPng;
  }

  Future<void> _pickAndUploadScreenshot() async {
    try {
      final picker = ImagePicker();
      final picked = await picker.pickImage(
        source: ImageSource.gallery,
        maxWidth: 1600,
        imageQuality: 88,
      );
      if (picked == null) return;

      final bytes = await picked.readAsBytes();
      if (!_isValidJpgOrPngBytes(bytes, picked.name)) {
        _showSnack('Only JPG and PNG screenshot formats are allowed.', isError: true);
        return;
      }
      if (bytes.length > _maxScreenshotBytes) {
        _showSnack('File size exceeds the 5 MB limit. Please select a smaller screenshot.', isError: true);
        return;
      }

      setState(() {
        _localScreenshotBytes = bytes;
        _isUploadingScreenshot = true;
        _uploadProgress = 0.05;
        _uploadedFileName = picked.name;
        _uploadedFileSize = bytes.length;
      });

      final upRes = await ApiService.uploadPaymentScreenshot(
        bytes,
        picked.name,
        onProgress: (progress) {
          if (mounted) {
            setState(() => _uploadProgress = progress.clamp(0.05, 1.0));
          }
        },
      );
      if (!mounted) return;
      setState(() {
        _isUploadingScreenshot = false;
        _uploadProgress = upRes['success'] == true ? 1.0 : 0.0;
      });
      if (upRes['success'] == true && (upRes['url'] ?? '').toString().isNotEmpty) {
        setState(() {
          _uploadedScreenshotUrl = upRes['url'].toString();
        });
        _showSnack('Payment screenshot uploaded securely!');
      } else {
        setState(() {
          _localScreenshotBytes = null;
          _uploadedScreenshotUrl = '';
        });
        _showSnack(upRes['message']?.toString() ?? 'Screenshot upload failed', isError: true);
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _isUploadingScreenshot = false;
          _uploadProgress = 0.0;
        });
        _showSnack('Could not pick screenshot image', isError: true);
      }
    }
  }

  Future<void> _pickDob() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: DateTime(now.year - 12, 1, 1),
      firstDate: DateTime(2004),
      lastDate: DateTime(now.year - 4),
    );
    if (picked != null) {
      final y = picked.year.toString();
      final m = picked.month.toString().padLeft(2, '0');
      final d = picked.day.toString().padLeft(2, '0');
      setState(() {
        _dobCtrl.text = '$y-$m-$d';
      });
    }
  }

  void _proceedToPaymentStep() {
    if (!_formKey.currentState!.validate()) {
      _showSnack('Please fill all required (*) fields.', isError: true);
      return;
    }
    if (_isFreeEvent) {
      _submitRegistration();
      return;
    }
    setState(() => _regStep = 1);
  }

  Future<void> _submitRegistration() async {
    final bool isFree = _isFreeEvent;
    final String method = isFree ? 'FREE' : _selectedPaymentMethod;
    if (!isFree && method == 'UPI' && _utrCtrl.text.trim().isEmpty && _uploadedScreenshotUrl.isEmpty) {
      _showSnack('Enter 12-digit UTR number or upload payment screenshot after paying via UPI.', isError: true);
      return;
    }

    setState(() => _isSubmitting = true);
    final payload = <String, dynamic>{
      'studentName': _studentNameCtrl.text.trim().toUpperCase(),
      'gender': _selectedGender,
      'dob': _dobCtrl.text.trim(),
      'fatherName': _fatherNameCtrl.text.trim().toUpperCase(),
      'motherName': _motherNameCtrl.text.trim().toUpperCase(),
      'phone': _phoneCtrl.text.trim(),
      'schoolName': _schoolNameCtrl.text.trim().toUpperCase(),
      'classStudying': _selectedClass,
      'medium': _selectedMedium,
      'village': _villageCtrl.text.trim().toUpperCase(),
      'referenceTeacher': _refTeacherCtrl.text.trim().toUpperCase(),
      'paymentMethod': method,
      'paymentStatus': isFree
          ? 'VERIFIED'
          : (method == 'CASH' ? 'VERIFIED' : 'PENDING_VERIFICATION'),
      'utrNumber': method == 'UPI' ? _utrCtrl.text.trim().toUpperCase() : null,
      'paymentScreenshotUrl': method == 'UPI' && _uploadedScreenshotUrl.isNotEmpty
          ? _uploadedScreenshotUrl
          : null,
    };

    final res = await ApiService.registerTalentTestStudent(_selectedEventId, payload);
    if (!mounted) return;
    setState(() => _isSubmitting = false);

    if (res['success'] == true) {
      final created = (res['data'] is Map) ? Map<String, dynamic>.from(res['data']) : <String, dynamic>{};
      setState(() {
        _lastCreatedReg = created;
        if (created.isNotEmpty) {
          _registrations.insert(0, created);
        }
        _regStep = 0;
        _studentNameCtrl.clear();
        _fatherNameCtrl.clear();
        _motherNameCtrl.clear();
        _phoneCtrl.clear();
        _schoolNameCtrl.clear();
        _villageCtrl.clear();
        _dobCtrl.clear();
        _utrCtrl.clear();
        _uploadedScreenshotUrl = '';
        _localScreenshotBytes = null;
        _upiPaymentInitiated = false;
        _uploadProgress = 0.0;
        _uploadedFileName = '';
        _uploadedFileSize = 0;
        if (!_isAdminUser && _loggedInTeacherName.isNotEmpty) {
          _refTeacherCtrl.text = _loggedInTeacherName.toUpperCase();
        } else {
          _refTeacherCtrl.clear();
        }
      });
      _showSnack('Registered! Hall Ticket No: ${created['hallTicketNo'] ?? 'Issued'}');
    } else {
      _showSnack(res['message']?.toString() ?? 'Registration failed', isError: true);
    }
  }

  Future<void> _verifyPendingRegistration(Map<String, dynamic> reg) async {
    final id = (reg['id'] ?? '').toString();
    if (id.isEmpty) return;
    final res = await ApiService.verifyTalentTestRegistration(id, paymentStatus: 'VERIFIED');
    if (!mounted) return;
    if (res['success'] == true) {
      setState(() {
        reg['paymentStatus'] = 'VERIFIED';
      });
      _showSnack('Payment verified! Hall Ticket ${reg['hallTicketNo'] ?? ''} unlocked.');
    } else {
      _showSnack(res['message']?.toString() ?? 'Failed to verify payment', isError: true);
    }
  }

  void _showSnack(String msg, {bool isError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: isError ? const Color(0xFFE11D48) : const Color(0xFF059669),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        content: Text(
          msg,
          style: GoogleFonts.poppins(fontWeight: FontWeight.w600, color: Colors.white, fontSize: 12.5),
        ),
      ),
    );
  }

  List<dynamic> get _filteredRegistrations {
    final q = _searchQuery.trim().toLowerCase();
    return _registrations.where((r) {
      // Role-based strict visibility guard on client as well:
      // Teacher sees only registrations created by them or referencing them; Admin sees all.
      if (!_isAdminUser) {
        final createdBy = (r['createdByUserId'] ?? '').toString().trim();
        final refT = (r['referenceTeacher'] ?? '').toString().trim().toLowerCase();
        final matchesId = _loggedInUserId.isNotEmpty && createdBy == _loggedInUserId;
        final matchesName = _loggedInTeacherName.isNotEmpty && refT == _loggedInTeacherName.toLowerCase();
        if (!matchesId && !matchesName) return false;
      }

      if (_statusFilter == 'VERIFIED' && r['paymentStatus'] != 'VERIFIED') return false;
      if (_statusFilter == 'PENDING' && r['paymentStatus'] == 'VERIFIED') return false;

      if (q.isEmpty) return true;
      return (r['studentName'] ?? '').toString().toLowerCase().contains(q) ||
          (r['hallTicketNo'] ?? '').toString().toLowerCase().contains(q) ||
          (r['phone'] ?? '').toString().toLowerCase().contains(q) ||
          (r['village'] ?? '').toString().toLowerCase().contains(q) ||
          (r['referenceTeacher'] ?? '').toString().toLowerCase().contains(q);
    }).toList();
  }

  String get _headerTitle {
    if (_activeTab == 1) return 'Registered Candidates';
    if (_regStep == 1) return 'Fee & UPI Payment';
    return 'Talent Test Portal';
  }

  String get _headerSubtitle {
    if (_isAdminUser) {
      return _activeTab == 1
          ? 'Admin Full Access • All Entries'
          : 'Admin Desk • Registration & Payment';
    }
    return _activeTab == 1
        ? 'Your Registered Candidates Only'
        : (_regStep == 1 ? 'Step 2 of 2 • Complete Fee Payment' : 'Step 1 of 2 • Candidate Registration');
  }

  void _handleHeaderBack() {
    if (_activeTab == 0 && _regStep == 1) {
      setState(() => _regStep = 0);
    } else if (_activeTab == 1) {
      setState(() => _activeTab = 0);
    } else {
      Navigator.maybePop(context);
    }
  }

  Widget _buildConsistentHeader() {
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(bottom: BorderSide(color: Color(0xFFE2E8F0))),
      ),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(12, 8, 12, 10),
          child: Row(
            children: [
              Material(
                color: const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(12),
                child: InkWell(
                  onTap: _handleHeaderBack,
                  borderRadius: BorderRadius.circular(12),
                  child: Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: const Icon(Icons.arrow_back_ios_new_rounded, size: 17, color: Color(0xFF0F172A)),
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      _headerTitle,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.outfit(
                        color: const Color(0xFF0F172A),
                        fontSize: 17,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 1),
                    Text(
                      _headerSubtitle,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.poppins(
                        color: const Color(0xFF64748B),
                        fontSize: 11,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
                decoration: BoxDecoration(
                  color: _isAdminUser ? const Color(0xFFFEF3C7) : const Color(0xFFEEF2FF),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: _isAdminUser ? const Color(0xFFFDE68A) : const Color(0xFFC7D2FE),
                  ),
                ),
                child: Text(
                  _isAdminUser ? 'ADMIN' : 'TEACHER',
                  style: GoogleFonts.outfit(
                    color: _isAdminUser ? const Color(0xFFB45309) : const Color(0xFF4338CA),
                    fontSize: 10.5,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.4,
                  ),
                ),
              ),
              const SizedBox(width: 6),
              Material(
                color: const Color(0xFFEEF2FF),
                borderRadius: BorderRadius.circular(12),
                child: InkWell(
                  onTap: () => _loadEventDetails(_selectedEventId),
                  borderRadius: BorderRadius.circular(12),
                  child: const SizedBox(
                    width: 38,
                    height: 38,
                    child: Icon(Icons.refresh_rounded, color: Color(0xFF4F46E5), size: 20),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildEventSummaryAndNavBar() {
    final eventTitle = (_config['title'] ?? 'Srinivasa Ramanujan Talent Test').toString();
    final examDate = (_config['examDate'] ?? 'Date TBA').toString();
    final examTime = (_config['examTime'] ?? '').toString();
    final fee = _eventFee;
    final isFree = _isFreeEvent;
    final visibleCount = _filteredRegistrations.length;

    return Container(
      color: Colors.white,
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (_events.length > 1) ...[
            SizedBox(
              height: 34,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: _events.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (_, idx) {
                  final ev = _events[idx];
                  final id = (ev['id'] ?? '').toString();
                  final selected = id == _selectedEventId;
                  return ChoiceChip(
                    label: Text(
                      (ev['title'] ?? 'Event').toString(),
                      style: GoogleFonts.poppins(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: selected ? Colors.white : const Color(0xFF334155),
                      ),
                    ),
                    selected: selected,
                    selectedColor: const Color(0xFF4F46E5),
                    backgroundColor: const Color(0xFFF1F5F9),
                    onSelected: (_) {
                      setState(() {
                        _selectedEventId = id;
                        _lastCreatedReg = null;
                        _regStep = 0;
                      });
                      _loadEventDetails(id);
                    },
                  );
                },
              ),
            ),
            const SizedBox(height: 8),
          ],
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFFF5F7FF), Color(0xFFFFFFFF)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFFE0E7FF)),
            ),
            child: Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    color: const Color(0xFF4F46E5),
                    borderRadius: BorderRadius.circular(13),
                  ),
                  child: const Icon(Icons.emoji_events_rounded, color: Colors.white, size: 22),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        eventTitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.outfit(
                          color: const Color(0xFF0F172A),
                          fontSize: 14.5,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        examTime.isNotEmpty ? '$examDate • $examTime' : examDate,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.poppins(
                          color: const Color(0xFF475569),
                          fontSize: 11,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
                  decoration: BoxDecoration(
                    color: isFree ? const Color(0xFFDCFCE7) : const Color(0xFFFEF3C7),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: isFree ? const Color(0xFF86EFAC) : const Color(0xFFFDE68A),
                    ),
                  ),
                  child: Text(
                    isFree ? 'FREE' : '₹$fee',
                    style: GoogleFonts.outfit(
                      color: isFree ? const Color(0xFF15803D) : const Color(0xFFB45309),
                      fontSize: 12.5,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(
              color: const Color(0xFFF1F5F9),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Row(
              children: [
                Expanded(
                  child: _buildTabPill(
                    active: _activeTab == 0 && _regStep == 0,
                    label: 'Register',
                    icon: Icons.person_add_alt_1_rounded,
                    onTap: () => setState(() {
                      _activeTab = 0;
                      _regStep = 0;
                    }),
                  ),
                ),
                if (!_isFreeEvent)
                  Expanded(
                    child: _buildTabPill(
                      active: _activeTab == 0 && _regStep == 1,
                      label: 'Payment',
                      icon: Icons.qr_code_2_rounded,
                      onTap: () {
                        if (_activeTab == 0 && _regStep == 0) {
                          _proceedToPaymentStep();
                        } else {
                          setState(() {
                            _activeTab = 0;
                            _regStep = 1;
                          });
                        }
                      },
                    ),
                  ),
                Expanded(
                  child: _buildTabPill(
                    active: _activeTab == 1,
                    label: _isAdminUser ? 'All ($visibleCount)' : 'My List ($visibleCount)',
                    icon: Icons.fact_check_outlined,
                    onTap: () => setState(() => _activeTab = 1),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTabPill({
    required bool active,
    required String label,
    required IconData icon,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.symmetric(vertical: 9),
        decoration: BoxDecoration(
          color: active ? Colors.white : Colors.transparent,
          borderRadius: BorderRadius.circular(10),
          boxShadow: active
              ? [BoxShadow(color: Colors.black.withOpacity(0.06), blurRadius: 6, offset: const Offset(0, 2))]
              : null,
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 15, color: active ? const Color(0xFF4F46E5) : const Color(0xFF64748B)),
            const SizedBox(width: 5),
            Flexible(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.poppins(
                  fontSize: 11.5,
                  fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                  color: active ? const Color(0xFF4F46E5) : const Color(0xFF64748B),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FC),
      body: Column(
        children: [
          _buildConsistentHeader(),
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator(color: Color(0xFF4F46E5)))
                : Column(
                    children: [
                      _buildEventSummaryAndNavBar(),
                      Expanded(
                        child: _activeTab == 0
                            ? (_regStep == 0
                                ? _buildRegistrationForm()
                                : _buildPaymentCollectionPage())
                            : _buildRegisteredList(),
                      ),
                    ],
                  ),
          ),
        ],
      ),
    );
  }

  Widget _buildRegistrationForm() {
    final classOpts = _getClassOptions(_config);

    return Column(
      children: [
        Expanded(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
            child: Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (_lastCreatedReg != null) _buildSuccessBanner(),
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withOpacity(0.025),
                          blurRadius: 10,
                          offset: const Offset(0, 3),
                        ),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _buildInput(
                          controller: _studentNameCtrl,
                          label: 'Student Full Name *',
                          hint: 'ENTER STUDENT FULL NAME',
                          icon: Icons.person_outline_rounded,
                          forceUppercase: true,
                          validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter student name' : null,
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            Expanded(
                              child: _buildDropdown(
                                label: 'Gender',
                                value: _selectedGender,
                                items: const ['MALE', 'FEMALE'],
                                onChanged: (v) {
                                  if (v != null) setState(() => _selectedGender = v);
                                },
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: GestureDetector(
                                onTap: _pickDob,
                                child: AbsorbPointer(
                                  child: _buildInput(
                                    controller: _dobCtrl,
                                    label: 'Date of Birth',
                                    hint: 'Select DOB',
                                    icon: Icons.calendar_today_rounded,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        _buildInput(
                          controller: _fatherNameCtrl,
                          label: 'Father / Guardian Name *',
                          hint: 'ENTER FATHER FULL NAME',
                          icon: Icons.family_restroom_rounded,
                          forceUppercase: true,
                          validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter father name' : null,
                        ),
                        const SizedBox(height: 12),
                        _buildInput(
                          controller: _motherNameCtrl,
                          label: 'Mother Name',
                          hint: 'ENTER MOTHER FULL NAME',
                          icon: Icons.person_2_outlined,
                          forceUppercase: true,
                        ),
                        const SizedBox(height: 12),
                        _buildInput(
                          controller: _phoneCtrl,
                          label: 'Parent Mobile / WhatsApp *',
                          hint: '10-digit WhatsApp number',
                          icon: Icons.phone_android_rounded,
                          keyboardType: TextInputType.phone,
                          digitsOnly: true,
                          maxLength: 10,
                          validator: (v) {
                            final digits = (v ?? '').replaceAll(RegExp(r'\D'), '');
                            if (digits.length < 10) return 'Enter valid 10-digit mobile number';
                            return null;
                          },
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            Expanded(
                              child: _buildDropdown(
                                label: 'Class *',
                                value: _selectedClass,
                                items: classOpts,
                                onChanged: (v) {
                                  if (v != null) setState(() => _selectedClass = v);
                                },
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: _buildDropdown(
                                label: 'Medium',
                                value: _selectedMedium,
                                items: const ['English', 'Telugu'],
                                onChanged: (v) {
                                  if (v != null) setState(() => _selectedMedium = v);
                                },
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        _buildInput(
                          controller: _schoolNameCtrl,
                          label: 'Current School Name *',
                          hint: 'ENTER CURRENT SCHOOL NAME',
                          icon: Icons.school_outlined,
                          forceUppercase: true,
                          validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter school name' : null,
                        ),
                        const SizedBox(height: 12),
                        _buildInput(
                          controller: _villageCtrl,
                          label: 'Village / Town *',
                          hint: 'ENTER VILLAGE / TOWN NAME',
                          icon: Icons.location_on_outlined,
                          forceUppercase: true,
                          validator: (v) => (v == null || v.trim().isEmpty) ? 'Village / Town is required' : null,
                        ),
                        const SizedBox(height: 12),
                        _buildInput(
                          controller: _refTeacherCtrl,
                          label: 'Reference Teacher Name (Optional)',
                          hint: 'TYPE REFERENCE TEACHER NAME',
                          icon: Icons.badge_outlined,
                          forceUppercase: true,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        SafeArea(
          bottom: true,
          child: Container(
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
            decoration: const BoxDecoration(
              color: Colors.white,
              border: Border(top: BorderSide(color: Color(0xFFE2E8F0))),
            ),
            child: SizedBox(
              width: double.infinity,
              height: 50,
              child: ElevatedButton.icon(
                onPressed: _isSubmitting ? null : _proceedToPaymentStep,
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF4F46E5),
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  elevation: 0,
                ),
                icon: _isSubmitting
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                      )
                    : Icon(
                        _isFreeEvent ? Icons.check_circle_outline_rounded : Icons.arrow_forward_rounded,
                        size: 20,
                      ),
                label: Text(
                  _isSubmitting
                      ? 'Registering Candidate...'
                      : (_isFreeEvent
                          ? 'Submit & Issue Hall Ticket'
                          : 'Proceed to Payment (₹$_eventFee)'),
                  style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w800),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildSuccessBanner() {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: const Color(0xFFECFDF5),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFF6EE7B7)),
      ),
      child: Row(
        children: [
          const Icon(Icons.check_circle_rounded, color: Color(0xFF059669), size: 28),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Registration Confirmed!',
                  style: GoogleFonts.outfit(
                    color: const Color(0xFF065F46),
                    fontSize: 14.5,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                Text(
                  '${_lastCreatedReg!['studentName']} • Hall Ticket: ${_lastCreatedReg!['hallTicketNo']}',
                  style: GoogleFonts.poppins(
                    color: const Color(0xFF047857),
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
          TextButton(
            onPressed: () => setState(() => _activeTab = 1),
            child: Text(
              'View',
              style: GoogleFonts.poppins(
                color: const Color(0xFF059669),
                fontWeight: FontWeight.w800,
                fontSize: 12,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPaymentCollectionPage() {
    final studentName = _studentNameCtrl.text.trim().isNotEmpty
        ? _studentNameCtrl.text.trim().toUpperCase()
        : 'NEW CANDIDATE';
    final upiPayload = _buildUpiPaymentUri().toString();
    final qrImageUrl = _effectiveQrUrl;

    return Column(
      children: [
        Expanded(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Candidate Summary Card
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: const Color(0xFFE0E7FF)),
                  ),
                  child: Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: const Color(0xFFEEF2FF),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Icon(Icons.person_pin_rounded, color: Color(0xFF4F46E5), size: 22),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              studentName,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.outfit(
                                color: const Color(0xFF0F172A),
                                fontSize: 14.5,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            Text(
                              '$_selectedClass • ${_phoneCtrl.text.trim().isNotEmpty ? _phoneCtrl.text.trim() : 'No mobile'}',
                              style: GoogleFonts.poppins(
                                color: const Color(0xFF64748B),
                                fontSize: 11.5,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                        decoration: BoxDecoration(
                          color: const Color(0xFFECFDF5),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(color: const Color(0xFFA7F3D0)),
                        ),
                        child: Text(
                          'Fee: ₹$_eventFee',
                          style: GoogleFonts.outfit(
                            color: const Color(0xFF047857),
                            fontSize: 13,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),

                // Payment Method Cards (UPI / Cash)
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Select Payment Mode',
                        style: GoogleFonts.outfit(
                          color: const Color(0xFF0F172A),
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Expanded(
                            child: _buildPaymentModeCard(
                              mode: 'UPI',
                              title: 'UPI QR / App',
                              subtitle: 'Pay & Verify',
                              icon: Icons.qr_code_scanner_rounded,
                              accentColor: const Color(0xFF4F46E5),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: _buildPaymentModeCard(
                              mode: 'CASH',
                              title: 'Cash Received',
                              subtitle: 'Instant Verify',
                              icon: Icons.payments_outlined,
                              accentColor: const Color(0xFF059669),
                            ),
                          ),
                        ],
                      ),

                      if (_selectedPaymentMethod == 'UPI') ...[
                        const SizedBox(height: 16),
                        // QR Code Display Card
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            color: const Color(0xFFF8FAFF),
                            borderRadius: BorderRadius.circular(18),
                            border: Border.all(color: const Color(0xFFC7D2FE)),
                          ),
                          child: Column(
                            children: [
                              Text(
                                'SCAN UPI QR CODE OR PAY DIRECTLY BELOW',
                                textAlign: TextAlign.center,
                                style: GoogleFonts.outfit(
                                  color: const Color(0xFF4338CA),
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 0.5,
                                ),
                              ),
                              const SizedBox(height: 12),
                              Container(
                                padding: const EdgeInsets.all(12),
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(color: const Color(0xFFE2E8F0)),
                                  boxShadow: [
                                    BoxShadow(
                                      color: Colors.black.withOpacity(0.04),
                                      blurRadius: 10,
                                      offset: const Offset(0, 4),
                                    ),
                                  ],
                                ),
                                child: qrImageUrl.isNotEmpty
                                    ? ClipRRect(
                                        borderRadius: BorderRadius.circular(10),
                                        child: Image.network(
                                          qrImageUrl,
                                          width: 185,
                                          height: 185,
                                          fit: BoxFit.contain,
                                          errorBuilder: (_, __, ___) => QrImageView(
                                            data: upiPayload,
                                            version: QrVersions.auto,
                                            size: 185,
                                            backgroundColor: Colors.white,
                                          ),
                                        ),
                                      )
                                    : QrImageView(
                                        data: upiPayload,
                                        version: QrVersions.auto,
                                        size: 185,
                                        backgroundColor: Colors.white,
                                      ),
                              ),
                              const SizedBox(height: 12),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(color: const Color(0xFFE2E8F0)),
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Text(
                                      'UPI ID: $_effectiveUpiId',
                                      style: GoogleFonts.poppins(
                                        color: const Color(0xFF0F172A),
                                        fontSize: 12,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    GestureDetector(
                                      onTap: () {
                                        Clipboard.setData(ClipboardData(text: _effectiveUpiId));
                                        _showSnack('UPI ID copied!');
                                      },
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFFEEF2FF),
                                          borderRadius: BorderRadius.circular(6),
                                        ),
                                        child: Text(
                                          'COPY',
                                          style: GoogleFonts.outfit(
                                            color: const Color(0xFF4F46E5),
                                            fontSize: 10.5,
                                            fontWeight: FontWeight.w800,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 14),
                        _buildInput(
                          controller: _utrCtrl,
                          label: 'UPI Transaction / UTR Reference No',
                          hint: '12-DIGIT UTR NUMBER',
                          icon: Icons.receipt_long_rounded,
                          forceUppercase: true,
                        ),
                        const SizedBox(height: 12),
                        if (!_upiPaymentInitiated &&
                            _uploadedScreenshotUrl.isEmpty &&
                            !_isUploadingScreenshot) ...[
                          Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF8FAFC),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(color: const Color(0xFFE2E8F0)),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    const Icon(Icons.info_outline_rounded, color: Color(0xFF4F46E5), size: 18),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Text(
                                        'Tap "Pay ₹$_eventFee Directly via UPI App" below. After payment, the screenshot upload option will appear here automatically.',
                                        style: GoogleFonts.poppins(
                                          color: const Color(0xFF475569),
                                          fontSize: 11.5,
                                          fontWeight: FontWeight.w500,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                Align(
                                  alignment: Alignment.centerRight,
                                  child: TextButton.icon(
                                    onPressed: () => setState(() => _upiPaymentInitiated = true),
                                    icon: const Icon(Icons.upload_file_rounded, size: 16),
                                    label: Text(
                                      'Already Paid via QR? Upload Screenshot',
                                      style: GoogleFonts.poppins(
                                        fontSize: 11.5,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ] else ...[
                          Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: _uploadedScreenshotUrl.isNotEmpty
                                  ? const Color(0xFFECFDF5)
                                  : const Color(0xFFF8FAFF),
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: _uploadedScreenshotUrl.isNotEmpty
                                    ? const Color(0xFF10B981)
                                    : const Color(0xFFC7D2FE),
                                width: 1.4,
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                Row(
                                  children: [
                                    if (_localScreenshotBytes != null)
                                      ClipRRect(
                                        borderRadius: BorderRadius.circular(10),
                                        child: Image.memory(
                                          _localScreenshotBytes!,
                                          width: 50,
                                          height: 50,
                                          fit: BoxFit.cover,
                                        ),
                                      )
                                    else
                                      Container(
                                        width: 48,
                                        height: 48,
                                        decoration: BoxDecoration(
                                          color: const Color(0xFFEEF2FF),
                                          borderRadius: BorderRadius.circular(12),
                                        ),
                                        child: const Icon(Icons.cloud_upload_rounded, color: Color(0xFF4F46E5), size: 24),
                                      ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            _isUploadingScreenshot
                                                ? 'Uploading Payment Screenshot...'
                                                : (_uploadedScreenshotUrl.isNotEmpty
                                                    ? 'Payment Screenshot Uploaded Successfully!'
                                                    : 'Upload Payment Screenshot'),
                                            style: GoogleFonts.outfit(
                                              color: _uploadedScreenshotUrl.isNotEmpty
                                                  ? const Color(0xFF065F46)
                                                  : const Color(0xFF0F172A),
                                              fontSize: 13.5,
                                              fontWeight: FontWeight.w800,
                                            ),
                                          ),
                                          const SizedBox(height: 2),
                                          Text(
                                            _uploadedScreenshotUrl.isNotEmpty && _uploadedFileName.isNotEmpty
                                                ? '$_uploadedFileName (${(_uploadedFileSize / 1024).toStringAsFixed(0)} KB) • Saved securely'
                                                : 'JPG or PNG format only • Maximum size 5 MB',
                                            maxLines: 2,
                                            overflow: TextOverflow.ellipsis,
                                            style: GoogleFonts.poppins(
                                              color: _uploadedScreenshotUrl.isNotEmpty
                                                  ? const Color(0xFF047857)
                                                  : const Color(0xFF64748B),
                                              fontSize: 11,
                                              fontWeight: FontWeight.w500,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    if (_uploadedScreenshotUrl.isNotEmpty)
                                      const Icon(Icons.verified_rounded, color: Color(0xFF059669), size: 24),
                                  ],
                                ),
                                if (_isUploadingScreenshot) ...[
                                  const SizedBox(height: 12),
                                  ClipRRect(
                                    borderRadius: BorderRadius.circular(8),
                                    child: LinearProgressIndicator(
                                      value: _uploadProgress,
                                      minHeight: 8,
                                      backgroundColor: const Color(0xFFE2E8F0),
                                      valueColor: const AlwaysStoppedAnimation<Color>(Color(0xFF4F46E5)),
                                    ),
                                  ),
                                  const SizedBox(height: 5),
                                  Text(
                                    'Uploading: ${(_uploadProgress * 100).round()}%',
                                    textAlign: TextAlign.right,
                                    style: GoogleFonts.poppins(
                                      color: const Color(0xFF4F46E5),
                                      fontSize: 11,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ],
                                const SizedBox(height: 12),
                                Row(
                                  children: [
                                    Expanded(
                                      child: ElevatedButton.icon(
                                        onPressed: _isUploadingScreenshot ? null : _pickAndUploadScreenshot,
                                        style: ElevatedButton.styleFrom(
                                          backgroundColor: _uploadedScreenshotUrl.isNotEmpty
                                              ? Colors.white
                                              : const Color(0xFF4F46E5),
                                          foregroundColor: _uploadedScreenshotUrl.isNotEmpty
                                              ? const Color(0xFF4F46E5)
                                              : Colors.white,
                                          side: _uploadedScreenshotUrl.isNotEmpty
                                              ? const BorderSide(color: Color(0xFFC7D2FE))
                                              : BorderSide.none,
                                          elevation: 0,
                                          padding: const EdgeInsets.symmetric(vertical: 11),
                                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                                        ),
                                        icon: const Icon(Icons.add_photo_alternate_rounded, size: 18),
                                        label: Text(
                                          _uploadedScreenshotUrl.isNotEmpty
                                              ? 'Change Screenshot'
                                              : 'Select Screenshot File (JPG / PNG)',
                                          style: GoogleFonts.outfit(fontSize: 13, fontWeight: FontWeight.w800),
                                        ),
                                      ),
                                    ),
                                    if (_uploadedScreenshotUrl.isNotEmpty) ...[
                                      const SizedBox(width: 8),
                                      IconButton(
                                        onPressed: () {
                                          setState(() {
                                            _uploadedScreenshotUrl = '';
                                            _localScreenshotBytes = null;
                                            _uploadedFileName = '';
                                            _uploadedFileSize = 0;
                                            _uploadProgress = 0.0;
                                          });
                                        },
                                        tooltip: 'Remove screenshot',
                                        icon: const Icon(Icons.delete_outline_rounded, color: Color(0xFFE11D48)),
                                      ),
                                    ],
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],
                      ] else ...[
                        const SizedBox(height: 16),
                        Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: const Color(0xFFECFDF5),
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: const Color(0xFFA7F3D0)),
                          ),
                          child: Row(
                            children: [
                              const Icon(Icons.verified_rounded, color: Color(0xFF059669), size: 22),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Text(
                                  'Cash ₹$_eventFee collected in person. Candidate will be verified immediately.',
                                  style: GoogleFonts.poppins(
                                    color: const Color(0xFF065F46),
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        SafeArea(
          bottom: true,
          child: Container(
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
            decoration: const BoxDecoration(
              color: Colors.white,
              border: Border(top: BorderSide(color: Color(0xFFE2E8F0))),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (_selectedPaymentMethod == 'UPI') ...[
                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: ElevatedButton.icon(
                      onPressed: _launchDirectUpiPayment,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF059669),
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        elevation: 0,
                      ),
                      icon: const Icon(Icons.account_balance_wallet_rounded, size: 20),
                      label: Text(
                        'Pay ₹$_eventFee Directly via UPI App',
                        style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                ],
                SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: ElevatedButton.icon(
                    onPressed: _isSubmitting ? null : _submitRegistration,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF4F46E5),
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      elevation: 0,
                    ),
                    icon: _isSubmitting
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                          )
                        : const Icon(Icons.check_circle_outline_rounded, size: 20),
                    label: Text(
                      _isSubmitting
                          ? 'Completing Registration...'
                          : (_selectedPaymentMethod == 'CASH'
                              ? 'Collect Cash & Issue Hall Ticket'
                              : 'Confirm UPI Payment & Submit'),
                      style: GoogleFonts.outfit(fontSize: 14.5, fontWeight: FontWeight.w800),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildPaymentModeCard({
    required String mode,
    required String title,
    required String subtitle,
    required IconData icon,
    required Color accentColor,
  }) {
    final selected = _selectedPaymentMethod == mode;
    return GestureDetector(
      onTap: () => setState(() => _selectedPaymentMethod = mode),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: selected ? accentColor.withOpacity(0.08) : const Color(0xFFF8FAFC),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: selected ? accentColor : const Color(0xFFE2E8F0),
            width: selected ? 1.6 : 1.0,
          ),
        ),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: selected ? accentColor : Colors.white,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(icon, size: 18, color: selected ? Colors.white : const Color(0xFF64748B)),
            ),
            const SizedBox(width: 9),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                      color: const Color(0xFF0F172A),
                      fontSize: 12.5,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  Text(
                    subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.poppins(
                      color: selected ? accentColor : const Color(0xFF64748B),
                      fontSize: 10.5,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRegisteredList() {
    final items = _filteredRegistrations;
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Role Access Scope Banner
              Container(
                width: double.infinity,
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: _isAdminUser ? const Color(0xFFFEFCE8) : const Color(0xFFEEF2FF),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: _isAdminUser ? const Color(0xFFFDE68A) : const Color(0xFFC7D2FE),
                  ),
                ),
                child: Row(
                  children: [
                    Icon(
                      _isAdminUser ? Icons.admin_panel_settings_rounded : Icons.verified_user_rounded,
                      size: 16,
                      color: _isAdminUser ? const Color(0xFFB45309) : const Color(0xFF4338CA),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        _isAdminUser
                            ? 'Admin Full View: Displaying all ${items.length} registrations.'
                            : 'Teacher View: Showing only entries registered by you (${items.length}).',
                        style: GoogleFonts.poppins(
                          color: _isAdminUser ? const Color(0xFF92400E) : const Color(0xFF3730A3),
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              TextField(
                onChanged: (v) => setState(() => _searchQuery = v),
                decoration: InputDecoration(
                  hintText: 'Search student, Hall Ticket No, mobile, village...',
                  hintStyle: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF94A3B8)),
                  prefixIcon: const Icon(Icons.search_rounded, color: Color(0xFF4F46E5), size: 20),
                  filled: true,
                  fillColor: Colors.white,
                  contentPadding: const EdgeInsets.symmetric(vertical: 10, horizontal: 14),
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
              const SizedBox(height: 8),
              Row(
                children: [
                  _buildStatusChip('ALL', 'All (${items.length})'),
                  const SizedBox(width: 6),
                  _buildStatusChip('VERIFIED', 'Verified'),
                  const SizedBox(width: 6),
                  _buildStatusChip('PENDING', 'Pending'),
                ],
              ),
            ],
          ),
        ),
        Expanded(
          child: items.isEmpty
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.inbox_rounded, size: 46, color: Color(0xFFCBD5E1)),
                      const SizedBox(height: 8),
                      Text(
                        _isAdminUser
                            ? 'No registrations found'
                            : 'You have not registered any students yet',
                        style: GoogleFonts.poppins(
                          color: const Color(0xFF64748B),
                          fontSize: 13,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: () => _loadEventDetails(_selectedEventId),
                  child: ListView.builder(
                    padding: EdgeInsets.fromLTRB(
                      16,
                      4,
                      16,
                      16 + MediaQuery.of(context).padding.bottom,
                    ),
                    itemCount: items.length,
                    itemBuilder: (_, idx) {
                      final r = items[idx] as Map<String, dynamic>;
                      final isVerified = r['paymentStatus'] == 'VERIFIED';
                      return Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withOpacity(0.02),
                              blurRadius: 6,
                              offset: const Offset(0, 2),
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
                                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFEEF2FF),
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: Text(
                                    (r['hallTicketNo'] ?? '-').toString(),
                                    style: GoogleFonts.outfit(
                                      color: const Color(0xFF3730A3),
                                      fontSize: 12,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                                Row(
                                  children: [
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                      decoration: BoxDecoration(
                                        color: isVerified ? const Color(0xFFDCFCE7) : const Color(0xFFFEF3C7),
                                        borderRadius: BorderRadius.circular(20),
                                      ),
                                      child: Text(
                                        isVerified ? 'Verified' : 'Pending',
                                        style: GoogleFonts.poppins(
                                          color: isVerified ? const Color(0xFF15803D) : const Color(0xFFB45309),
                                          fontSize: 10.5,
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                    ),
                                    if (_isAdminUser && !isVerified) ...[
                                      const SizedBox(width: 6),
                                      GestureDetector(
                                        onTap: () => _verifyPendingRegistration(r),
                                        child: Container(
                                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                          decoration: BoxDecoration(
                                            color: const Color(0xFF059669),
                                            borderRadius: BorderRadius.circular(20),
                                          ),
                                          child: Text(
                                            'Verify',
                                            style: GoogleFonts.poppins(
                                              color: Colors.white,
                                              fontSize: 10.5,
                                              fontWeight: FontWeight.w700,
                                            ),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ],
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Text(
                              (r['studentName'] ?? '-').toString(),
                              style: GoogleFonts.outfit(
                                color: const Color(0xFF0F172A),
                                fontSize: 15,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            Text(
                              '${r['classStudying'] ?? ''} • ${r['schoolName'] ?? ''}',
                              style: GoogleFonts.poppins(
                                color: const Color(0xFF475569),
                                fontSize: 11.5,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Wrap(
                              spacing: 12,
                              runSpacing: 4,
                              children: [
                                Text(
                                  'Mobile: ${r['phone'] ?? '-'}',
                                  style: GoogleFonts.poppins(
                                    color: const Color(0xFF334155),
                                    fontSize: 11,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                if ((r['village'] ?? '').toString().isNotEmpty)
                                  Text(
                                    'Village: ${r['village']}',
                                    style: GoogleFonts.poppins(
                                      color: const Color(0xFFBE123C),
                                      fontSize: 11,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                if ((r['referenceTeacher'] ?? '').toString().isNotEmpty)
                                  Text(
                                    'Ref: ${r['referenceTeacher']}',
                                    style: GoogleFonts.poppins(
                                      color: const Color(0xFF4F46E5),
                                      fontSize: 11,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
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

  Widget _buildStatusChip(String key, String label) {
    final active = _statusFilter == key;
    return ChoiceChip(
      label: Text(
        label,
        style: GoogleFonts.poppins(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          color: active ? Colors.white : const Color(0xFF334155),
        ),
      ),
      selected: active,
      selectedColor: const Color(0xFF4F46E5),
      backgroundColor: Colors.white,
      side: BorderSide(color: active ? const Color(0xFF4F46E5) : const Color(0xFFE2E8F0)),
      onSelected: (_) => setState(() => _statusFilter = key),
    );
  }

  Widget _buildInput({
    required TextEditingController controller,
    required String label,
    required String hint,
    required IconData icon,
    TextInputType keyboardType = TextInputType.text,
    bool forceUppercase = false,
    bool digitsOnly = false,
    int? maxLength,
    String? Function(String?)? validator,
  }) {
    final formatters = <TextInputFormatter>[
      if (digitsOnly) FilteringTextInputFormatter.digitsOnly,
      if (forceUppercase) _UpperCaseTextFormatter(),
    ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: GoogleFonts.poppins(
            color: const Color(0xFF475569),
            fontSize: 11.5,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 5),
        TextFormField(
          controller: controller,
          keyboardType: keyboardType,
          textCapitalization: forceUppercase ? TextCapitalization.characters : TextCapitalization.none,
          inputFormatters: formatters,
          maxLength: maxLength,
          validator: validator,
          style: GoogleFonts.poppins(fontSize: 13.5, fontWeight: FontWeight.w600, color: const Color(0xFF0F172A)),
          decoration: InputDecoration(
            counterText: '',
            hintText: hint,
            hintStyle: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF94A3B8)),
            prefixIcon: Icon(icon, size: 18, color: const Color(0xFF6366F1)),
            filled: true,
            fillColor: const Color(0xFFF8FAFC),
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 13),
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
              borderSide: const BorderSide(color: Color(0xFF4F46E5), width: 1.5),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildDropdown({
    required String label,
    required String value,
    required List<String> items,
    required void Function(String?) onChanged,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: GoogleFonts.poppins(
            color: const Color(0xFF475569),
            fontSize: 11.5,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 5),
        DropdownButtonFormField<String>(
          value: items.contains(value) ? value : items.first,
          isExpanded: true,
          decoration: InputDecoration(
            filled: true,
            fillColor: const Color(0xFFF8FAFC),
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 13),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
          ),
          items: items.map((e) => DropdownMenuItem(value: e, child: Text(e))).toList(),
          onChanged: onChanged,
        ),
      ],
    );
  }
}
