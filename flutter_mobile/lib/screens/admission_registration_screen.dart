import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:http/http.dart' as http;
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';

import '../config/branding.dart';
import '../services/admission_pdf_service.dart';
import '../services/api_service.dart';
import '../widgets/app_drawer.dart';

class AdmissionRegistrationScreen extends StatefulWidget {
  const AdmissionRegistrationScreen({super.key});

  @override
  State<AdmissionRegistrationScreen> createState() => _AdmissionRegistrationScreenState();
}

class _AdmissionRegistrationScreenState extends State<AdmissionRegistrationScreen> {
  static const Color _navy = Color(0xFF00114F);
  static const Color _navyDark = Color(0xFF000A30);
  static const Color _bg = Color(0xFFF4F7FC);
  static const Color _border = Color(0xFFE2E8F0);
  static const Color _textPrimary = Color(0xFF0F172A);
  static const Color _textMuted = Color(0xFF64748B);
  static const Color _emerald = Color(0xFF059669);

  int _currentStep = 0;
  bool _isLoading = false;
  bool _isUploadingPhoto = false;
  bool _isUploadingReceipt = false;

  final ScrollController _bodyScrollCtrl = ScrollController();
  final ScrollController _stepScrollCtrl = ScrollController();

  // Form Controllers
  final TextEditingController _studentNameController = TextEditingController();
  final TextEditingController _dobController = TextEditingController();
  final TextEditingController _aadharController = TextEditingController();
  final TextEditingController _fatherNameController = TextEditingController();
  final TextEditingController _fatherOccupationController = TextEditingController();
  final TextEditingController _fatherAadharController = TextEditingController();
  final TextEditingController _fatherPhoneController = TextEditingController();
  final TextEditingController _motherNameController = TextEditingController();
  final TextEditingController _motherOccupationController = TextEditingController();
  final TextEditingController _motherAadharController = TextEditingController();
  final TextEditingController _motherPhoneController = TextEditingController();
  final TextEditingController _nationalityController = TextEditingController(text: 'Indian');
  final TextEditingController _previousSchoolController = TextEditingController();
  final TextEditingController _doorNoController = TextEditingController();
  final TextEditingController _customVillageController = TextEditingController();
  final TextEditingController _customSubCasteController = TextEditingController();
  final TextEditingController _feeController = TextEditingController();

  // Dropdown / Selection State
  String _selectedClass = 'Class 1';
  String _academicYear = '2026-2027';
  String _gender = 'MALE';
  String _motherTongue = 'Telugu';
  String _religion = 'Hindu';
  String _caste = 'BC-A';
  String _subCaste = 'Other Sub-Caste';
  String _selectedState = 'Andhra Pradesh';
  String _selectedDistrict = 'Srikakulam';
  String _selectedMandal = 'Narasannapeta';
  String _selectedVillage = 'Narasannapeta Main (Ward 1)';
  String _paymentMethod = 'CASH';

  // Teachers for cash payment
  List<dynamic> _teachers = [];
  String? _selectedTeacherName;
  String? _selectedTeacherId;

  // Cross-platform File Upload State (Web + Mobile safe)
  Uint8List? _studentImageBytes;
  String? _studentImageUrl;
  Uint8List? _receiptBytes;
  String? _receiptUrl;

  // Siblings
  bool _hasSiblings = false;
  List<Map<String, dynamic>> _siblings = [
    {'name': '', 'className': 'Class 1', 'schoolName': ''},
  ];

  bool _termsAccepted = false;
  Map<String, dynamic>? _submittedAdmission;

  static const List<Map<String, dynamic>> _stepMeta = [
    {'label': 'Student', 'icon': Icons.person_outline_rounded},
    {'label': 'Parents', 'icon': Icons.family_restroom_rounded},
    {'label': 'Details', 'icon': Icons.menu_book_outlined},
    {'label': 'Address', 'icon': Icons.location_on_outlined},
    {'label': 'Siblings', 'icon': Icons.groups_outlined},
    {'label': 'Payment', 'icon': Icons.payments_outlined},
    {'label': 'Review', 'icon': Icons.verified_user_outlined},
  ];

  static const List<String> _classes = [
    'Nursery',
    'LKG',
    'UKG',
    'Class 1',
    'Class 2',
    'Class 3',
    'Class 4',
    'Class 5',
    'Class 6',
    'Class 7',
    'Class 8',
    'Class 9',
    'Class 10',
  ];

  static const List<String> _districts = ['Srikakulam', 'Vizianagaram', 'Visakhapatnam', 'Other District'];
  static const List<String> _mandals = ['Narasannapeta', 'Srikakulam', 'Amadalavalasa', 'Other Mandal'];
  static const List<String> _villages = ['Narasannapeta Main (Ward 1)', 'Makhvalasa', 'Other Village/Sachivalayam'];
  static const List<String> _categories = ['OC', 'BC-A', 'BC-B', 'BC-C', 'BC-D', 'SC', 'ST'];
  static const List<String> _subCastesList = ['Kapu', 'Telaga', 'Other Sub-Caste'];

  @override
  void initState() {
    super.initState();
    _fetchTeachers();
  }

  @override
  void dispose() {
    _bodyScrollCtrl.dispose();
    _stepScrollCtrl.dispose();
    _studentNameController.dispose();
    _dobController.dispose();
    _aadharController.dispose();
    _fatherNameController.dispose();
    _fatherOccupationController.dispose();
    _fatherAadharController.dispose();
    _fatherPhoneController.dispose();
    _motherNameController.dispose();
    _motherOccupationController.dispose();
    _motherAadharController.dispose();
    _motherPhoneController.dispose();
    _nationalityController.dispose();
    _previousSchoolController.dispose();
    _doorNoController.dispose();
    _customVillageController.dispose();
    _customSubCasteController.dispose();
    _feeController.dispose();
    super.dispose();
  }

  Future<void> _fetchTeachers() async {
    try {
      final response = await ApiService.get('/api/teachers?limit=100');
      if (mounted && response is Map && response['data'] is List) {
        setState(() {
          _teachers = response['data'] as List;
        });
      }
    } catch (e) {
      debugPrint('Error fetching teachers: $e');
    }
  }

  void _showSnack(String message, {bool isError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message, style: GoogleFonts.poppins(fontSize: 12.5, fontWeight: FontWeight.w500)),
        backgroundColor: isError ? const Color(0xFFDC2626) : _emerald,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }

  Future<void> _pickAndUploadImage(bool isStudentImage) async {
    final picker = ImagePicker();
    final pickedFile = await picker.pickImage(source: ImageSource.gallery, imageQuality: 75);
    if (pickedFile == null) return;

    final bytes = await pickedFile.readAsBytes();
    if (mounted) {
      setState(() {
        if (isStudentImage) {
          _studentImageBytes = bytes;
          _isUploadingPhoto = true;
        } else {
          _receiptBytes = bytes;
          _isUploadingReceipt = true;
        }
      });
    }

    try {
      final endpoint = isStudentImage ? '/api/uploads/image' : '/api/uploads/share';
      final token = await ApiService.getToken();
      final request = http.MultipartRequest('POST', Uri.parse('${ApiService.baseUrl}$endpoint'));
      request.headers['ngrok-skip-browser-warning'] = '69420';
      if (token != null) {
        request.headers['Authorization'] = 'Bearer $token';
      } else if (Branding.activeSchoolCode != null && Branding.activeSchoolCode!.isNotEmpty) {
        request.headers['X-Tenant-Code'] = Branding.activeSchoolCode!;
      }

      final filename = pickedFile.name.isNotEmpty
          ? pickedFile.name
          : (isStudentImage ? 'student_photo.jpg' : 'payment_receipt.jpg');
      request.files.add(http.MultipartFile.fromBytes('file', bytes, filename: filename));

      final streamRes = await request.send();
      final response = await http.Response.fromStream(streamRes);
      final res = jsonDecode(response.body);

      if (response.statusCode >= 200 && response.statusCode < 300) {
        final uploadedUrl = res is Map ? (res['url'] ?? res['data']?['url']) : null;
        if (uploadedUrl != null && uploadedUrl.toString().isNotEmpty) {
          if (mounted) {
            setState(() {
              if (isStudentImage) {
                _studentImageUrl = uploadedUrl.toString();
              } else {
                _receiptUrl = uploadedUrl.toString();
              }
            });
          }
          _showSnack(isStudentImage ? 'Student photo uploaded successfully.' : 'Payment receipt uploaded successfully.');
        } else {
          throw Exception('Upload succeeded but no URL was returned');
        }
      } else {
        throw Exception(res is Map ? (res['message'] ?? 'Upload failed') : 'Upload failed');
      }
    } catch (e) {
      _showSnack('Upload failed: ${e.toString().replaceAll('Exception: ', '')}', isError: true);
    } finally {
      if (mounted) {
        setState(() {
          if (isStudentImage) {
            _isUploadingPhoto = false;
          } else {
            _isUploadingReceipt = false;
          }
        });
      }
    }
  }

  Future<void> _selectDate() async {
    DateTime initial = DateTime(2016);
    if (_dobController.text.isNotEmpty) {
      try {
        initial = DateTime.parse(_dobController.text);
      } catch (_) {}
    }

    final DateTime? picked = await showDatePicker(
      context: context,
      initialDate: initial,
      firstDate: DateTime(2000),
      lastDate: DateTime.now(),
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: _navy,
              onPrimary: Colors.white,
              onSurface: _textPrimary,
            ),
          ),
          child: child!,
        );
      },
    );
    if (picked != null && mounted) {
      setState(() {
        _dobController.text = DateFormat('yyyy-MM-dd').format(picked);
      });
    }
  }

  String _formatDobDisplay(String raw) {
    if (raw.isEmpty) return 'Select Date of Birth';
    try {
      return DateFormat('dd MMM yyyy').format(DateTime.parse(raw));
    } catch (_) {
      return raw;
    }
  }

  void _goToStep(int step) {
    setState(() => _currentStep = step);
    if (_bodyScrollCtrl.hasClients) {
      _bodyScrollCtrl.animateTo(0, duration: const Duration(milliseconds: 220), curve: Curves.easeOut);
    }
    if (_stepScrollCtrl.hasClients) {
      final target = (step * 94.0 - 80.0).clamp(0.0, _stepScrollCtrl.position.maxScrollExtent);
      _stepScrollCtrl.animateTo(target, duration: const Duration(milliseconds: 240), curve: Curves.easeOut);
    }
  }

  void _handleContinue() {
    if (_currentStep == 0 && _studentNameController.text.trim().isEmpty) {
      _showSnack('Please enter the student full name.', isError: true);
      return;
    }
    if (_currentStep == 1) {
      final phone = _fatherPhoneController.text.trim().isNotEmpty
          ? _fatherPhoneController.text.trim()
          : _motherPhoneController.text.trim();
      if (phone.length < 10) {
        _showSnack('Please enter a valid 10-digit mobile number for Father or Mother.', isError: true);
        return;
      }
    }
    if (_currentStep < _stepMeta.length - 1) {
      _goToStep(_currentStep + 1);
    } else {
      _submitRegistration();
    }
  }

  Future<void> _submitRegistration() async {
    if (_studentNameController.text.trim().isEmpty) {
      _showSnack('Student full name is required.', isError: true);
      _goToStep(0);
      return;
    }

    final contactMobile = _fatherPhoneController.text.trim().isNotEmpty
        ? _fatherPhoneController.text.trim()
        : _motherPhoneController.text.trim();
    if (contactMobile.length < 10) {
      _showSnack('Please enter a valid 10-digit mobile number for Father or Mother.', isError: true);
      _goToStep(1);
      return;
    }

    if (_paymentMethod == 'UPI' && _receiptUrl == null) {
      _showSnack('Payment receipt screenshot is required for UPI payments.', isError: true);
      _goToStep(5);
      return;
    }

    if (_paymentMethod == 'CASH' && _feeController.text.trim().isNotEmpty && _selectedTeacherName == null) {
      _showSnack('Please select the teacher who received the cash payment.', isError: true);
      _goToStep(5);
      return;
    }

    if (!_termsAccepted) {
      _showSnack('Please accept the Terms and Conditions to submit.', isError: true);
      return;
    }

    setState(() => _isLoading = true);

    try {
      final finalVillage = _selectedVillage == 'Other Village/Sachivalayam'
          ? _customVillageController.text.trim()
          : _selectedVillage;
      final finalSubCaste = _subCaste == 'Other Sub-Caste'
          ? _customSubCasteController.text.trim()
          : _subCaste;

      final addressParts = [
        _doorNoController.text.trim(),
        finalVillage,
        _selectedMandal,
        _selectedDistrict,
        _selectedState,
      ];
      final fullAddress = addressParts.where((part) => part.isNotEmpty).join(', ');

      final validSiblings = _hasSiblings
          ? _siblings.where((s) => s['name'].toString().trim().isNotEmpty).toList()
          : <Map<String, dynamic>>[];

      final payload = {
        'studentName': _studentNameController.text.trim().toUpperCase(),
        'classApplied': _selectedClass,
        'academicYear': _academicYear,
        'gender': _gender,
        'dob': _dobController.text.trim(),
        'aadharNo': _aadharController.text.trim(),
        'motherTongue': _motherTongue,
        'studentImage': _studentImageUrl,
        'fatherName': _fatherNameController.text.trim().toUpperCase(),
        'fatherOccupation': _fatherOccupationController.text.trim(),
        'fatherAadhar': _fatherAadharController.text.trim(),
        'fatherPhone': _fatherPhoneController.text.trim(),
        'motherName': _motherNameController.text.trim().toUpperCase(),
        'motherOccupation': _motherOccupationController.text.trim(),
        'motherAadhar': _motherAadharController.text.trim(),
        'motherPhone': _motherPhoneController.text.trim(),
        'phone': contactMobile,
        'nationality': _nationalityController.text.trim(),
        'religion': _religion,
        'caste': _caste,
        'subCaste': finalSubCaste,
        'previousSchool': _previousSchoolController.text.trim(),
        'state': _selectedState,
        'district': _selectedDistrict,
        'mandal': _selectedMandal,
        'village': finalVillage,
        'doorNo': _doorNoController.text.trim(),
        'address': fullAddress,
        'hasSiblings': _hasSiblings,
        'siblingsData': _hasSiblings ? jsonEncode(validSiblings) : 'NA',
        'admissionFee': _feeController.text.trim(),
        'paymentMethod': _paymentMethod,
        'paymentReceipt': _paymentMethod == 'UPI' ? _receiptUrl : null,
        'cashReceivedByName': _paymentMethod == 'CASH' ? _selectedTeacherName : null,
        'cashReceivedById': _paymentMethod == 'CASH' ? _selectedTeacherId : null,
        'paymentStatus': (_paymentMethod == 'CASH' || (_paymentMethod == 'UPI' && _receiptUrl != null)) &&
                _feeController.text.trim().isNotEmpty
            ? 'COMPLETED'
            : 'PENDING',
        'termsAccepted': true,
      };

      final response = await ApiService.post('/api/admissions/apply', payload);

      if (response != null && (response['data'] != null || response['id'] != null)) {
        if (mounted) {
          setState(() {
            _submittedAdmission = (response['data'] ?? response) as Map<String, dynamic>;
          });
        }
      } else {
        throw Exception('Registration failed to return data');
      }
    } catch (e) {
      _showSnack(e.toString().replaceAll('Exception: ', ''), isError: true);
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _confirmReset() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        title: Text('Reset Form?', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
        content: Text(
          'All entered registration details will be cleared.',
          style: GoogleFonts.poppins(fontSize: 13, color: _textMuted),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: Text('Cancel', style: GoogleFonts.poppins(color: _textMuted, fontWeight: FontWeight.w600)),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFFDC2626),
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            ),
            child: Text('Reset', style: GoogleFonts.poppins(fontWeight: FontWeight.w600)),
          ),
        ],
      ),
    );
    if (confirmed == true) _resetForm();
  }

  void _resetForm() {
    setState(() {
      _currentStep = 0;
      _submittedAdmission = null;
      _studentNameController.clear();
      _dobController.clear();
      _aadharController.clear();
      _fatherNameController.clear();
      _fatherOccupationController.clear();
      _fatherAadharController.clear();
      _fatherPhoneController.clear();
      _motherNameController.clear();
      _motherOccupationController.clear();
      _motherAadharController.clear();
      _motherPhoneController.clear();
      _nationalityController.text = 'Indian';
      _previousSchoolController.clear();
      _doorNoController.clear();
      _customVillageController.clear();
      _customSubCasteController.clear();
      _feeController.clear();
      _selectedClass = 'Class 1';
      _academicYear = '2026-2027';
      _gender = 'MALE';
      _motherTongue = 'Telugu';
      _religion = 'Hindu';
      _caste = 'BC-A';
      _subCaste = 'Other Sub-Caste';
      _selectedState = 'Andhra Pradesh';
      _selectedDistrict = 'Srikakulam';
      _selectedMandal = 'Narasannapeta';
      _selectedVillage = 'Narasannapeta Main (Ward 1)';
      _paymentMethod = 'CASH';
      _selectedTeacherName = null;
      _selectedTeacherId = null;
      _studentImageBytes = null;
      _studentImageUrl = null;
      _receiptBytes = null;
      _receiptUrl = null;
      _hasSiblings = false;
      _siblings = [
        {'name': '', 'className': 'Class 1', 'schoolName': ''},
      ];
      _termsAccepted = false;
    });
  }

  PreferredSizeWidget _buildUnifiedAppBar({List<Widget>? actions}) {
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
        'Student Registration',
        style: GoogleFonts.outfit(
          color: Colors.white,
          fontWeight: FontWeight.w700,
          fontSize: 19,
        ),
      ),
      iconTheme: const IconThemeData(color: Colors.white),
      foregroundColor: Colors.white,
      actions: actions,
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_submittedAdmission != null) {
      return _buildSuccessView();
    }

    final progress = (_currentStep + 1) / _stepMeta.length;

    return Scaffold(
      backgroundColor: _bg,
      appBar: _buildUnifiedAppBar(
        actions: [
          IconButton(
            tooltip: 'Reset Form',
            icon: const Icon(Icons.restart_alt_rounded, color: Colors.white),
            onPressed: _isLoading ? null : _confirmReset,
          ),
        ],
      ),
      drawer: Navigator.of(context).canPop()
          ? null
          : const AppDrawer(currentRoute: 'admissions_register'),
      body: Column(
        children: [
          // Sleek Horizontal Step Progress Bar
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(
                      'STEP ${_currentStep + 1} OF ${_stepMeta.length}',
                      style: GoogleFonts.poppins(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w700,
                        color: _navy,
                        letterSpacing: 0.6,
                      ),
                    ),
                    const Spacer(),
                    Text(
                      '${(progress * 100).round()}% Complete',
                      style: GoogleFonts.poppins(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: _textMuted,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                ClipRRect(
                  borderRadius: BorderRadius.circular(99),
                  child: LinearProgressIndicator(
                    value: progress,
                    minHeight: 5,
                    backgroundColor: const Color(0xFFE2E8F0),
                    valueColor: const AlwaysStoppedAnimation<Color>(_navy),
                  ),
                ),
                const SizedBox(height: 12),
                SizedBox(
                  height: 36,
                  child: ListView.separated(
                    controller: _stepScrollCtrl,
                    scrollDirection: Axis.horizontal,
                    itemCount: _stepMeta.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 8),
                    itemBuilder: (ctx, idx) {
                      final meta = _stepMeta[idx];
                      final isActive = idx == _currentStep;
                      final isDone = idx < _currentStep;
                      return GestureDetector(
                        onTap: () => _goToStep(idx),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 180),
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          decoration: BoxDecoration(
                            color: isActive
                                ? _navy
                                : isDone
                                    ? const Color(0xFFECFDF5)
                                    : const Color(0xFFF1F5F9),
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: isActive
                                  ? _navy
                                  : isDone
                                      ? const Color(0xFFA7F3D0)
                                      : const Color(0xFFE2E8F0),
                            ),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                isDone ? Icons.check_circle_rounded : meta['icon'] as IconData,
                                size: 14,
                                color: isActive
                                    ? Colors.white
                                    : isDone
                                        ? _emerald
                                        : _textMuted,
                              ),
                              const SizedBox(width: 5),
                              Text(
                                meta['label'] as String,
                                style: GoogleFonts.poppins(
                                  fontSize: 11.5,
                                  fontWeight: isActive || isDone ? FontWeight.w600 : FontWeight.w500,
                                  color: isActive
                                      ? Colors.white
                                      : isDone
                                          ? const Color(0xFF065F46)
                                          : const Color(0xFF475569),
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
          const Divider(height: 1, color: _border),

          // Scrollable Step Content
          Expanded(
            child: SingleChildScrollView(
              controller: _bodyScrollCtrl,
              physics: const BouncingScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 220),
                switchInCurve: Curves.easeOut,
                child: KeyedSubtree(
                  key: ValueKey<int>(_currentStep),
                  child: _buildCurrentStepContent(),
                ),
              ),
            ),
          ),
        ],
      ),
      bottomNavigationBar: _buildBottomBar(),
    );
  }

  Widget _buildBottomBar() {
    final isLast = _currentStep == _stepMeta.length - 1;
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        border: const Border(top: BorderSide(color: _border)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 12,
            offset: const Offset(0, -3),
          ),
        ],
      ),
      child: SafeArea(
        bottom: true,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
          child: Row(
            children: [
              if (_currentStep > 0) ...[
                Expanded(
                  flex: 2,
                  child: OutlinedButton.icon(
                    onPressed: _isLoading ? null : () => _goToStep(_currentStep - 1),
                    icon: const Icon(Icons.arrow_back_rounded, size: 18),
                    label: Text(
                      'Back',
                      style: GoogleFonts.outfit(fontSize: 14.5, fontWeight: FontWeight.w700),
                    ),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: const Color(0xFF334155),
                      side: const BorderSide(color: Color(0xFFCBD5E1)),
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
              ],
              Expanded(
                flex: 3,
                child: ElevatedButton(
                  onPressed: _isLoading ? null : _handleContinue,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: isLast ? _emerald : _navy,
                    foregroundColor: Colors.white,
                    disabledBackgroundColor: _navy.withOpacity(0.55),
                    elevation: 0,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  child: _isLoading && isLast
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.2),
                        )
                      : Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              isLast ? 'Submit Registration' : 'Continue',
                              style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w700),
                            ),
                            const SizedBox(width: 6),
                            Icon(
                              isLast ? Icons.check_circle_outline_rounded : Icons.arrow_forward_rounded,
                              size: 18,
                            ),
                          ],
                        ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildCurrentStepContent() {
    switch (_currentStep) {
      case 0:
        return _buildStudentStep();
      case 1:
        return _buildParentsStep();
      case 2:
        return _buildDemographicsStep();
      case 3:
        return _buildAddressStep();
      case 4:
        return _buildSiblingsStep();
      case 5:
        return _buildPaymentStep();
      case 6:
        return _buildReviewAndTermsStep();
      default:
        return _buildStudentStep();
    }
  }

  // Reusable Section Card
  Widget _buildSectionCard({
    required IconData icon,
    required Color accentColor,
    required String title,
    required String subtitle,
    required Widget child,
  }) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: _border),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0F172A).withOpacity(0.03),
            blurRadius: 14,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 14),
            child: Row(
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: accentColor.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(icon, color: accentColor, size: 21),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: GoogleFonts.outfit(
                          fontSize: 16.5,
                          fontWeight: FontWeight.w700,
                          color: _textPrimary,
                        ),
                      ),
                      const SizedBox(height: 1),
                      Text(
                        subtitle,
                        style: GoogleFonts.poppins(fontSize: 11.5, color: _textMuted),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const Divider(height: 1, color: Color(0xFFF1F5F9)),
          Padding(
            padding: const EdgeInsets.all(16),
            child: child,
          ),
        ],
      ),
    );
  }

  Widget _label(String text, {bool required = false, double top = 14}) {
    return Padding(
      padding: EdgeInsets.only(bottom: 7, top: top),
      child: Row(
        children: [
          Text(
            text.toUpperCase(),
            style: GoogleFonts.poppins(
              fontSize: 10.5,
              fontWeight: FontWeight.w700,
              color: const Color(0xFF475569),
              letterSpacing: 0.45,
            ),
          ),
          if (required)
            const Text(
              ' *',
              style: TextStyle(color: Color(0xFFDC2626), fontWeight: FontWeight.bold, fontSize: 12),
            ),
        ],
      ),
    );
  }

  Widget _buildTextField({
    required TextEditingController controller,
    required String hint,
    IconData? prefixIcon,
    TextInputType keyboardType = TextInputType.text,
    int? maxLength,
    TextCapitalization textCapitalization = TextCapitalization.none,
    List<TextInputFormatter>? inputFormatters,
    void Function(String)? onChanged,
  }) {
    return TextField(
      controller: controller,
      keyboardType: keyboardType,
      maxLength: maxLength,
      textCapitalization: textCapitalization,
      inputFormatters: inputFormatters,
      onChanged: onChanged,
      style: GoogleFonts.poppins(fontSize: 13.5, fontWeight: FontWeight.w500, color: _textPrimary),
      decoration: InputDecoration(
        hintText: hint,
        hintStyle: GoogleFonts.poppins(fontSize: 13, color: const Color(0xFF94A3B8), fontWeight: FontWeight.w400),
        counterText: '',
        prefixIcon: prefixIcon != null ? Icon(prefixIcon, size: 18, color: _textMuted) : null,
        filled: true,
        fillColor: const Color(0xFFF8FAFC),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _border)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _border)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: _navy, width: 1.5)),
      ),
    );
  }

  Widget _buildDropdown(List<String> items, String value, void Function(String?) onChanged, {IconData? prefixIcon}) {
    final safeValue = items.contains(value) ? value : items.first;
    return Container(
      padding: EdgeInsets.only(left: prefixIcon != null ? 10 : 14, right: 10),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: _border),
      ),
      child: Row(
        children: [
          if (prefixIcon != null) ...[
            Icon(prefixIcon, size: 18, color: _textMuted),
            const SizedBox(width: 8),
          ],
          Expanded(
            child: DropdownButtonHideUnderline(
              child: DropdownButton<String>(
                isExpanded: true,
                value: safeValue,
                icon: const Icon(Icons.keyboard_arrow_down_rounded, color: _textMuted),
                style: GoogleFonts.poppins(fontSize: 13.5, fontWeight: FontWeight.w500, color: _textPrimary),
                items: items
                    .map((val) => DropdownMenuItem<String>(
                          value: val,
                          child: Text(val, overflow: TextOverflow.ellipsis),
                        ))
                    .toList(),
                onChanged: onChanged,
              ),
            ),
          ),
        ],
      ),
    );
  }

  // STEP 1: STUDENT
  Widget _buildStudentStep() {
    return _buildSectionCard(
      icon: Icons.person_outline_rounded,
      accentColor: _navy,
      title: 'Student Details',
      subtitle: 'Passport photo and core academic profile',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Photo Upload Portrait Card
          Center(
            child: Column(
              children: [
                GestureDetector(
                  onTap: _isUploadingPhoto ? null : () => _pickAndUploadImage(true),
                  child: Stack(
                    clipBehavior: Clip.none,
                    children: [
                      Container(
                        width: 118,
                        height: 142,
                        decoration: BoxDecoration(
                          color: const Color(0xFFEEF2FF),
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(
                            color: _studentImageBytes != null || _studentImageUrl != null
                                ? _navy
                                : const Color(0xFFCBD5E1),
                            width: 1.8,
                          ),
                        ),
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(16),
                          child: _studentImageBytes != null
                              ? Image.memory(_studentImageBytes!, fit: BoxFit.cover)
                              : (_studentImageUrl != null && _studentImageUrl!.isNotEmpty)
                                  ? Image.network(ApiService.getImageUrl(_studentImageUrl), fit: BoxFit.cover)
                                  : Column(
                                      mainAxisAlignment: MainAxisAlignment.center,
                                      children: [
                                        Container(
                                          padding: const EdgeInsets.all(10),
                                          decoration: const BoxDecoration(
                                            color: Colors.white,
                                            shape: BoxShape.circle,
                                          ),
                                          child: const Icon(Icons.add_a_photo_outlined, color: _navy, size: 24),
                                        ),
                                        const SizedBox(height: 8),
                                        Text(
                                          'Upload Photo',
                                          style: GoogleFonts.outfit(
                                            fontSize: 12.5,
                                            fontWeight: FontWeight.w700,
                                            color: _navy,
                                          ),
                                        ),
                                        Text(
                                          'Passport Size',
                                          style: GoogleFonts.poppins(fontSize: 10, color: _textMuted),
                                        ),
                                      ],
                                    ),
                        ),
                      ),
                      if (_isUploadingPhoto)
                        Positioned.fill(
                          child: Container(
                            decoration: BoxDecoration(
                              color: Colors.black.withOpacity(0.45),
                              borderRadius: BorderRadius.circular(18),
                            ),
                            child: const Center(
                              child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.5),
                            ),
                          ),
                        ),
                      if ((_studentImageBytes != null || _studentImageUrl != null) && !_isUploadingPhoto)
                        Positioned(
                          right: -8,
                          top: -8,
                          child: GestureDetector(
                            onTap: () => setState(() {
                              _studentImageBytes = null;
                              _studentImageUrl = null;
                            }),
                            child: Container(
                              padding: const EdgeInsets.all(5),
                              decoration: const BoxDecoration(
                                color: Color(0xFFDC2626),
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(Icons.close_rounded, color: Colors.white, size: 15),
                            ),
                          ),
                        ),
                      if ((_studentImageBytes != null || _studentImageUrl != null) && !_isUploadingPhoto)
                        Positioned(
                          right: -8,
                          bottom: -8,
                          child: Container(
                            padding: const EdgeInsets.all(6),
                            decoration: BoxDecoration(
                              color: _navy,
                              shape: BoxShape.circle,
                              border: Border.all(color: Colors.white, width: 2),
                            ),
                            child: const Icon(Icons.camera_alt_rounded, color: Colors.white, size: 14),
                          ),
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  _studentImageUrl != null ? 'Tap photo to change' : 'JPG or PNG • Max 5 MB',
                  style: GoogleFonts.poppins(fontSize: 10.5, color: _textMuted),
                ),
              ],
            ),
          ),

          _label('Student Full Name', required: true, top: 18),
          _buildTextField(
            controller: _studentNameController,
            hint: 'e.g. RAHUL KUMAR',
            prefixIcon: Icons.badge_outlined,
            textCapitalization: TextCapitalization.characters,
          ),

          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _label('Class Applied', required: true),
                    _buildDropdown(
                      _classes,
                      _selectedClass,
                      (val) => setState(() => _selectedClass = val!),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _label('Academic Year', required: true),
                    _buildDropdown(
                      const ['2026-2027', '2027-2028'],
                      _academicYear,
                      (val) => setState(() => _academicYear = val!),
                    ),
                  ],
                ),
              ),
            ],
          ),

          _label('Gender', required: true),
          Row(
            children: [
              Expanded(child: _buildGenderTile('MALE', 'Male', Icons.male_rounded, _navy)),
              const SizedBox(width: 12),
              Expanded(child: _buildGenderTile('FEMALE', 'Female', Icons.female_rounded, const Color(0xFFBE185D))),
            ],
          ),

          _label('Date of Birth'),
          GestureDetector(
            onTap: _selectDate,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
              decoration: BoxDecoration(
                color: const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: _border),
              ),
              child: Row(
                children: [
                  const Icon(Icons.calendar_today_outlined, size: 18, color: _textMuted),
                  const SizedBox(width: 10),
                  Text(
                    _formatDobDisplay(_dobController.text),
                    style: GoogleFonts.poppins(
                      fontSize: 13.5,
                      fontWeight: _dobController.text.isEmpty ? FontWeight.w400 : FontWeight.w500,
                      color: _dobController.text.isEmpty ? const Color(0xFF94A3B8) : _textPrimary,
                    ),
                  ),
                ],
              ),
            ),
          ),

          _label('Student Aadhaar Number'),
          _buildTextField(
            controller: _aadharController,
            hint: '12-digit Aadhaar number',
            prefixIcon: Icons.credit_card_outlined,
            keyboardType: TextInputType.number,
            maxLength: 12,
            inputFormatters: [FilteringTextInputFormatter.digitsOnly],
          ),

          _label('Mother Tongue'),
          _buildDropdown(
            const ['Telugu', 'English', 'Hindi', 'Odia', 'Tamil', 'Other'],
            _motherTongue,
            (val) => setState(() => _motherTongue = val!),
            prefixIcon: Icons.translate_rounded,
          ),
        ],
      ),
    );
  }

  Widget _buildGenderTile(String value, String label, IconData icon, Color activeColor) {
    final isSelected = _gender == value;
    return GestureDetector(
      onTap: () => setState(() => _gender = value),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.symmetric(vertical: 12),
        decoration: BoxDecoration(
          color: isSelected ? activeColor : const Color(0xFFF8FAFC),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: isSelected ? activeColor : _border),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 19, color: isSelected ? Colors.white : _textMuted),
            const SizedBox(width: 6),
            Text(
              label,
              style: GoogleFonts.outfit(
                fontSize: 14,
                fontWeight: FontWeight.w700,
                color: isSelected ? Colors.white : const Color(0xFF475569),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // STEP 2: PARENTS
  Widget _buildParentsStep() {
    return Column(
      children: [
        Container(
          margin: const EdgeInsets.only(bottom: 14),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
          decoration: BoxDecoration(
            color: const Color(0xFFEEF2FF),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: const Color(0xFFC7D2FE)),
          ),
          child: Row(
            children: [
              const Icon(Icons.info_outline_rounded, size: 18, color: _navy),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  'At least one valid 10-digit mobile number (Father or Mother) is required.',
                  style: GoogleFonts.poppins(fontSize: 11.5, color: _navy, fontWeight: FontWeight.w500),
                ),
              ),
            ],
          ),
        ),
        _buildSectionCard(
          icon: Icons.man_rounded,
          accentColor: _emerald,
          title: "Father's Information",
          subtitle: 'Primary guardian & contact details',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _label('Father Name', top: 0),
              _buildTextField(
                controller: _fatherNameController,
                hint: 'Enter Father Name',
                prefixIcon: Icons.person_outline_rounded,
                textCapitalization: TextCapitalization.characters,
              ),
              _label('Occupation'),
              _buildTextField(
                controller: _fatherOccupationController,
                hint: 'e.g. Farmer, Business, Employee',
                prefixIcon: Icons.work_outline_rounded,
                textCapitalization: TextCapitalization.words,
              ),
              _label('Aadhaar Number'),
              _buildTextField(
                controller: _fatherAadharController,
                hint: '12-digit Aadhaar number',
                prefixIcon: Icons.credit_card_outlined,
                keyboardType: TextInputType.number,
                maxLength: 12,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              ),
              _label('Mobile Number', required: true),
              _buildTextField(
                controller: _fatherPhoneController,
                hint: '10-digit mobile number',
                prefixIcon: Icons.phone_outlined,
                keyboardType: TextInputType.phone,
                maxLength: 10,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        _buildSectionCard(
          icon: Icons.woman_rounded,
          accentColor: const Color(0xFFE11D48),
          title: "Mother's Information",
          subtitle: 'Mother & secondary contact details',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _label('Mother Name', top: 0),
              _buildTextField(
                controller: _motherNameController,
                hint: 'Enter Mother Name',
                prefixIcon: Icons.person_outline_rounded,
                textCapitalization: TextCapitalization.characters,
              ),
              _label('Occupation'),
              _buildTextField(
                controller: _motherOccupationController,
                hint: 'e.g. Homemaker, Teacher',
                prefixIcon: Icons.work_outline_rounded,
                textCapitalization: TextCapitalization.words,
              ),
              _label('Aadhaar Number'),
              _buildTextField(
                controller: _motherAadharController,
                hint: '12-digit Aadhaar number',
                prefixIcon: Icons.credit_card_outlined,
                keyboardType: TextInputType.number,
                maxLength: 12,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              ),
              _label('Mobile Number'),
              _buildTextField(
                controller: _motherPhoneController,
                hint: '10-digit mobile number',
                prefixIcon: Icons.phone_outlined,
                keyboardType: TextInputType.phone,
                maxLength: 10,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              ),
            ],
          ),
        ),
      ],
    );
  }

  // STEP 3: DEMOGRAPHICS
  Widget _buildDemographicsStep() {
    return _buildSectionCard(
      icon: Icons.menu_book_outlined,
      accentColor: const Color(0xFF0284C7),
      title: 'Demographics & History',
      subtitle: 'Community details and previous school info',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _label('Nationality', top: 0),
          _buildTextField(
            controller: _nationalityController,
            hint: 'Indian',
            prefixIcon: Icons.public_rounded,
            textCapitalization: TextCapitalization.words,
          ),
          _label('Religion'),
          _buildDropdown(
            const ['Hindu', 'Muslim', 'Christian', 'Jain', 'Sikh', 'Other'],
            _religion,
            (val) => setState(() => _religion = val!),
          ),
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _label('Category', required: true),
                    _buildDropdown(
                      _categories,
                      _caste,
                      (val) => setState(() => _caste = val!),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _label('Sub-Caste', required: true),
                    _buildDropdown(
                      _subCastesList,
                      _subCaste,
                      (val) => setState(() => _subCaste = val!),
                    ),
                  ],
                ),
              ),
            ],
          ),
          if (_subCaste == 'Other Sub-Caste') ...[
            _label('Specify Sub-Caste', required: true),
            _buildTextField(
              controller: _customSubCasteController,
              hint: 'Enter sub-caste name',
              textCapitalization: TextCapitalization.characters,
            ),
          ],
          _label('Previous School'),
          _buildTextField(
            controller: _previousSchoolController,
            hint: 'School name & town (leave blank if fresher)',
            prefixIcon: Icons.school_outlined,
            textCapitalization: TextCapitalization.words,
          ),
        ],
      ),
    );
  }

  // STEP 4: ADDRESS
  Widget _buildAddressStep() {
    final finalVillage = _selectedVillage == 'Other Village/Sachivalayam'
        ? _customVillageController.text.trim()
        : _selectedVillage;
    final previewParts = [
      _doorNoController.text.trim(),
      finalVillage,
      _selectedMandal,
      _selectedDistrict,
      _selectedState,
    ].where((p) => p.isNotEmpty).toList();

    return _buildSectionCard(
      icon: Icons.location_on_outlined,
      accentColor: const Color(0xFF0D9488),
      title: 'Residential Address',
      subtitle: 'Complete postal address for records & transport',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _label('State', required: true, top: 0),
                    _buildDropdown(
                      const ['Andhra Pradesh', 'Telangana'],
                      _selectedState,
                      (val) => setState(() => _selectedState = val!),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _label('District', required: true, top: 0),
                    _buildDropdown(
                      _districts,
                      _selectedDistrict,
                      (val) => setState(() => _selectedDistrict = val!),
                    ),
                  ],
                ),
              ),
            ],
          ),
          _label('Mandal', required: true),
          _buildDropdown(
            _mandals,
            _selectedMandal,
            (val) => setState(() => _selectedMandal = val!),
          ),
          _label('Village / Sachivalayam', required: true),
          _buildDropdown(
            _villages,
            _selectedVillage,
            (val) => setState(() => _selectedVillage = val!),
          ),
          if (_selectedVillage == 'Other Village/Sachivalayam') ...[
            _label('Specify Village', required: true),
            _buildTextField(
              controller: _customVillageController,
              hint: 'Enter village name',
              textCapitalization: TextCapitalization.words,
              onChanged: (_) => setState(() {}),
            ),
          ],
          _label('Door No / Street / Landmark'),
          _buildTextField(
            controller: _doorNoController,
            hint: 'e.g. 4-12, Main Road',
            prefixIcon: Icons.home_outlined,
            textCapitalization: TextCapitalization.words,
            onChanged: (_) => setState(() {}),
          ),
          if (previewParts.isNotEmpty) ...[
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: const Color(0xFFF0FDFA),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: const Color(0xFF99F6E4)),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(Icons.pin_drop_outlined, size: 17, color: Color(0xFF0D9488)),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      previewParts.join(', '),
                      style: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF115E59), height: 1.4),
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

  // STEP 5: SIBLINGS
  Widget _buildSiblingsStep() {
    return _buildSectionCard(
      icon: Icons.groups_outlined,
      accentColor: const Color(0xFFD97706),
      title: 'Sibling Details',
      subtitle: 'Optional details for family concession tracking',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
            decoration: BoxDecoration(
              color: const Color(0xFFFFFBEB),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: const Color(0xFFFDE68A)),
            ),
            child: SwitchListTile(
              contentPadding: EdgeInsets.zero,
              activeColor: const Color(0xFFD97706),
              title: Text(
                'Applicant has siblings?',
                style: GoogleFonts.outfit(fontSize: 14.5, fontWeight: FontWeight.w700, color: _textPrimary),
              ),
              subtitle: Text(
                'Toggle on if brother or sister is studying.',
                style: GoogleFonts.poppins(fontSize: 11.5, color: _textMuted),
              ),
              value: _hasSiblings,
              onChanged: (val) => setState(() => _hasSiblings = val),
            ),
          ),
          if (_hasSiblings) ...[
            const SizedBox(height: 14),
            ...List.generate(_siblings.length, (index) {
              return Container(
                margin: const EdgeInsets.only(bottom: 12),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: _border),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFEF3C7),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            'Sibling ${index + 1}',
                            style: GoogleFonts.outfit(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: const Color(0xFF92400E),
                            ),
                          ),
                        ),
                        const Spacer(),
                        if (_siblings.length > 1)
                          IconButton(
                            onPressed: () => setState(() => _siblings.removeAt(index)),
                            icon: const Icon(Icons.delete_outline_rounded, color: Color(0xFFDC2626), size: 20),
                            visualDensity: VisualDensity.compact,
                            padding: EdgeInsets.zero,
                          ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    TextFormField(
                      initialValue: _siblings[index]['name']?.toString() ?? '',
                      textCapitalization: TextCapitalization.characters,
                      style: GoogleFonts.poppins(fontSize: 13.5, color: _textPrimary),
                      decoration: InputDecoration(
                        hintText: 'Sibling Full Name',
                        hintStyle: GoogleFonts.poppins(fontSize: 12.5, color: const Color(0xFF94A3B8)),
                        filled: true,
                        fillColor: Colors.white,
                        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: _border)),
                        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: _border)),
                      ),
                      onChanged: (val) => _siblings[index]['name'] = val,
                    ),
                    const SizedBox(height: 10),
                    _buildDropdown(
                      const [..._classes, 'College', 'Other'],
                      _siblings[index]['className']?.toString() ?? 'Class 1',
                      (val) => setState(() => _siblings[index]['className'] = val!),
                    ),
                    const SizedBox(height: 10),
                    TextFormField(
                      initialValue: _siblings[index]['schoolName']?.toString() ?? '',
                      textCapitalization: TextCapitalization.words,
                      style: GoogleFonts.poppins(fontSize: 13.5, color: _textPrimary),
                      decoration: InputDecoration(
                        hintText: 'School / College Name',
                        hintStyle: GoogleFonts.poppins(fontSize: 12.5, color: const Color(0xFF94A3B8)),
                        filled: true,
                        fillColor: Colors.white,
                        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: _border)),
                        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: _border)),
                      ),
                      onChanged: (val) => _siblings[index]['schoolName'] = val,
                    ),
                  ],
                ),
              );
            }),
            OutlinedButton.icon(
              onPressed: () => setState(() {
                _siblings.add({'name': '', 'className': 'Class 1', 'schoolName': ''});
              }),
              icon: const Icon(Icons.add_rounded, size: 18),
              label: Text('Add Another Sibling', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
              style: OutlinedButton.styleFrom(
                foregroundColor: const Color(0xFFB45309),
                side: const BorderSide(color: Color(0xFFFCD34D)),
                padding: const EdgeInsets.symmetric(vertical: 12),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
          ] else ...[
            const SizedBox(height: 20),
            Center(
              child: Text(
                'No siblings added. You can continue to Payment.',
                style: GoogleFonts.poppins(fontSize: 12, color: _textMuted),
              ),
            ),
          ],
        ],
      ),
    );
  }

  // STEP 6: PAYMENT
  Widget _buildPaymentStep() {
    return _buildSectionCard(
      icon: Icons.payments_outlined,
      accentColor: const Color(0xFF7C3AED),
      title: 'Fee & Payment Mode',
      subtitle: 'Record application fee and payment confirmation',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _label('Application Fee (₹)', top: 0),
          _buildTextField(
            controller: _feeController,
            hint: '0',
            prefixIcon: Icons.currency_rupee_rounded,
            keyboardType: TextInputType.number,
            inputFormatters: [FilteringTextInputFormatter.digitsOnly],
          ),

          _label('Payment Method', required: true),
          Row(
            children: [
              Expanded(child: _buildPaymentModeTile('CASH', 'Cash', Icons.payments_rounded)),
              const SizedBox(width: 8),
              Expanded(child: _buildPaymentModeTile('UPI', 'UPI / QR', Icons.qr_code_2_rounded)),
              const SizedBox(width: 8),
              Expanded(child: _buildPaymentModeTile('LATER', 'Pay Later', Icons.schedule_rounded)),
            ],
          ),

          if (_paymentMethod == 'CASH') ...[
            _label('Cash Received By (Staff)', required: _feeController.text.trim().isNotEmpty),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              decoration: BoxDecoration(
                color: const Color(0xFFFFFBEB),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: const Color(0xFFFDE68A)),
              ),
              child: DropdownButtonHideUnderline(
                child: DropdownButton<String>(
                  isExpanded: true,
                  hint: Text('Select Teacher / Staff', style: GoogleFonts.poppins(fontSize: 13, color: const Color(0xFF92400E))),
                  value: _selectedTeacherName,
                  icon: const Icon(Icons.keyboard_arrow_down_rounded, color: Color(0xFFB45309)),
                  items: _teachers.map<DropdownMenuItem<String>>((t) {
                    final tName = (t['user']?['name'] ?? t['name'] ?? 'Teacher').toString();
                    return DropdownMenuItem<String>(
                      value: tName,
                      child: Text(tName, style: GoogleFonts.poppins(fontSize: 13, color: _textPrimary)),
                    );
                  }).toList(),
                  onChanged: (val) {
                    setState(() {
                      _selectedTeacherName = val;
                      final match = _teachers.firstWhere(
                        (e) => (e['user']?['name'] ?? e['name'])?.toString() == val,
                        orElse: () => {},
                      );
                      _selectedTeacherId = match is Map ? match['id']?.toString() : null;
                    });
                  },
                ),
              ),
            ),
          ],

          if (_paymentMethod == 'UPI') ...[
            _label('Upload Payment Screenshot', required: true),
            GestureDetector(
              onTap: _isUploadingReceipt ? null : () => _pickAndUploadImage(false),
              child: Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFFF5F3FF),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: _receiptUrl != null ? _emerald : const Color(0xFFDDD6FE), width: 1.4),
                ),
                child: Row(
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(10),
                      child: Container(
                        width: 54,
                        height: 54,
                        color: Colors.white,
                        child: _receiptBytes != null
                            ? Image.memory(_receiptBytes!, fit: BoxFit.cover)
                            : (_receiptUrl != null && _receiptUrl!.isNotEmpty)
                                ? Image.network(ApiService.getImageUrl(_receiptUrl), fit: BoxFit.cover)
                                : Icon(
                                    _isUploadingReceipt ? Icons.hourglass_top_rounded : Icons.upload_file_rounded,
                                    color: const Color(0xFF7C3AED),
                                  ),
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _isUploadingReceipt
                                ? 'Uploading Receipt...'
                                : _receiptUrl != null
                                    ? 'Receipt Attached'
                                    : 'Upload UPI Screenshot',
                            style: GoogleFonts.outfit(
                              fontWeight: FontWeight.w700,
                              fontSize: 14,
                              color: _receiptUrl != null ? _emerald : const Color(0xFF4C1D95),
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            _receiptUrl != null ? 'Tap to replace screenshot' : 'JPG or PNG up to 10 MB',
                            style: GoogleFonts.poppins(fontSize: 11, color: _textMuted),
                          ),
                        ],
                      ),
                    ),
                    if (_isUploadingReceipt)
                      const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Color(0xFF7C3AED)),
                      )
                    else if (_receiptUrl != null)
                      const Icon(Icons.check_circle_rounded, color: _emerald, size: 22),
                  ],
                ),
              ),
            ),
          ],

          if (_paymentMethod == 'LATER') ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: const Color(0xFFF1F5F9),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                children: [
                  const Icon(Icons.info_outline_rounded, size: 18, color: _textMuted),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Application will be saved with PENDING payment status.',
                      style: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF475569)),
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

  Widget _buildPaymentModeTile(String value, String label, IconData icon) {
    final isSelected = _paymentMethod == value;
    return GestureDetector(
      onTap: () => setState(() {
        _paymentMethod = value;
        if (value != 'UPI') {
          _receiptBytes = null;
          _receiptUrl = null;
        }
      }),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 6),
        decoration: BoxDecoration(
          color: isSelected ? _navy : const Color(0xFFF8FAFC),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: isSelected ? _navy : _border),
        ),
        child: Column(
          children: [
            Icon(icon, size: 20, color: isSelected ? Colors.white : _textMuted),
            const SizedBox(height: 4),
            Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.poppins(
                fontSize: 11.5,
                fontWeight: FontWeight.w600,
                color: isSelected ? Colors.white : const Color(0xFF475569),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // STEP 7: REVIEW & TERMS
  Widget _buildReviewAndTermsStep() {
    final contactPhone = _fatherPhoneController.text.trim().isNotEmpty
        ? _fatherPhoneController.text.trim()
        : _motherPhoneController.text.trim();
    final village = _selectedVillage == 'Other Village/Sachivalayam'
        ? _customVillageController.text.trim()
        : _selectedVillage;
    final feeText = _feeController.text.trim().isNotEmpty ? '₹${_feeController.text.trim()}' : 'Not Entered';
    final siblingsCount = _hasSiblings
        ? _siblings.where((s) => s['name'].toString().trim().isNotEmpty).length
        : 0;

    return Column(
      children: [
        _buildSectionCard(
          icon: Icons.fact_check_outlined,
          accentColor: _navy,
          title: 'Application Summary',
          subtitle: 'Verify details before final submission',
          child: Column(
            children: [
              _summaryRow('Student Name', _studentNameController.text.trim().isEmpty ? '—' : _studentNameController.text.trim().toUpperCase(), onEdit: () => _goToStep(0)),
              _summaryRow('Class / Year', '$_selectedClass • $_academicYear', onEdit: () => _goToStep(0)),
              _summaryRow('Gender / DOB', '$_gender • ${_dobController.text.isEmpty ? '—' : _formatDobDisplay(_dobController.text)}', onEdit: () => _goToStep(0)),
              _summaryRow('Contact Phone', contactPhone.isEmpty ? '—' : contactPhone, onEdit: () => _goToStep(1)),
              _summaryRow('Category', '$_caste ($_religion)', onEdit: () => _goToStep(2)),
              _summaryRow('Address', '$village, $_selectedMandal', onEdit: () => _goToStep(3)),
              _summaryRow('Siblings', siblingsCount > 0 ? '$siblingsCount added' : 'None', onEdit: () => _goToStep(4)),
              _summaryRow('Fee & Mode', '$feeText • $_paymentMethod', onEdit: () => _goToStep(5), isLast: true),
            ],
          ),
        ),
        const SizedBox(height: 14),
        _buildSectionCard(
          icon: Icons.verified_user_outlined,
          accentColor: const Color(0xFFE11D48),
          title: 'Terms & Conditions',
          subtitle: 'Declaration prior to submitting admission',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFF1F2),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFFFECDD3)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _termLine('1.', 'Student must follow all school discipline and attendance rules.'),
                    _termLine('2.', 'Prescribed school uniform is mandatory on all working days.'),
                    _termLine('3.', 'Application / admission fee once paid is non-refundable.'),
                    _termLine('4.', 'Management reserves the final decision on admission approval.'),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              InkWell(
                onTap: () => setState(() => _termsAccepted = !_termsAccepted),
                borderRadius: BorderRadius.circular(12),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                  decoration: BoxDecoration(
                    color: _termsAccepted ? const Color(0xFFECFDF5) : const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: _termsAccepted ? _emerald : _border),
                  ),
                  child: Row(
                    children: [
                      Checkbox(
                        value: _termsAccepted,
                        onChanged: (v) => setState(() => _termsAccepted = v ?? false),
                        activeColor: _emerald,
                        materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      ),
                      const SizedBox(width: 4),
                      Expanded(
                        child: Text(
                          'I confirm all details are accurate and agree to the Terms & Conditions.',
                          style: GoogleFonts.poppins(
                            fontSize: 12.2,
                            fontWeight: FontWeight.w600,
                            color: _textPrimary,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _summaryRow(String label, String value, {required VoidCallback onEdit, bool isLast = false}) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 9),
      decoration: BoxDecoration(
        border: isLast ? null : const Border(bottom: BorderSide(color: Color(0xFFF1F5F9))),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          SizedBox(
            width: 102,
            child: Text(label, style: GoogleFonts.poppins(fontSize: 11.5, color: _textMuted, fontWeight: FontWeight.w500)),
          ),
          Expanded(
            child: Text(
              value,
              style: GoogleFonts.outfit(fontSize: 13.5, fontWeight: FontWeight.w700, color: _textPrimary),
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          GestureDetector(
            onTap: onEdit,
            child: Padding(
              padding: const EdgeInsets.only(left: 8),
              child: Text(
                'Edit',
                style: GoogleFonts.poppins(fontSize: 11, fontWeight: FontWeight.w700, color: _navy),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _termLine(String number, String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('$number ', style: GoogleFonts.poppins(fontSize: 12, fontWeight: FontWeight.w700, color: const Color(0xFF9F1239))),
          Expanded(
            child: Text(text, style: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF9F1239), height: 1.4)),
          ),
        ],
      ),
    );
  }

  // SUCCESS VIEW
  Widget _buildSuccessView() {
    final adm = _submittedAdmission ?? {};
    final studentName = adm['studentName']?.toString() ?? _studentNameController.text.trim().toUpperCase();
    final classApplied = adm['classApplied']?.toString() ?? _selectedClass;
    final id = adm['id']?.toString() ?? '';
    final regNo = adm['regNo']?.toString() ??
        (id.isNotEmpty
            ? 'ADM-${DateTime.now().year}-${id.length >= 6 ? id.substring(0, 6).toUpperCase() : id.toUpperCase()}'
            : 'SUBMITTED');

    return Scaffold(
      backgroundColor: _bg,
      appBar: _buildUnifiedAppBar(),
      body: SafeArea(
        bottom: true,
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: _border),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.04),
                  blurRadius: 18,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: Column(
              children: [
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: const BoxDecoration(color: Color(0xFFD1FAE5), shape: BoxShape.circle),
                  child: const Icon(Icons.check_rounded, color: _emerald, size: 52),
                ),
                const SizedBox(height: 18),
                Text(
                  'Registration Successful',
                  style: GoogleFonts.outfit(fontSize: 22, fontWeight: FontWeight.w800, color: _textPrimary),
                ),
                const SizedBox(height: 6),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                  decoration: BoxDecoration(
                    color: const Color(0xFFEEF2FF),
                    borderRadius: BorderRadius.circular(99),
                  ),
                  child: Text(
                    regNo,
                    style: GoogleFonts.firaCode(fontSize: 12, fontWeight: FontWeight.w700, color: _navy),
                  ),
                ),
                const SizedBox(height: 18),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: _border),
                  ),
                  child: Column(
                    children: [
                      Text(
                        studentName,
                        textAlign: TextAlign.center,
                        style: GoogleFonts.outfit(fontSize: 17, fontWeight: FontWeight.w700, color: _navy),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '$classApplied • $_academicYear',
                        style: GoogleFonts.poppins(fontSize: 12.5, color: _textMuted, fontWeight: FontWeight.w500),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 22),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => AdmissionPdfService.printAdmissionForm(context, adm),
                        icon: const Icon(Icons.print_rounded, size: 18),
                        label: Text('Print Form', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: _navy,
                          side: const BorderSide(color: Color(0xFFC7D2FE)),
                          padding: const EdgeInsets.symmetric(vertical: 13),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => AdmissionPdfService.shareAdmissionPdf(adm),
                        icon: const Icon(Icons.share_rounded, size: 18),
                        label: Text('Share PDF', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: _emerald,
                          side: const BorderSide(color: Color(0xFFA7F3D0)),
                          padding: const EdgeInsets.symmetric(vertical: 13),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: _resetForm,
                    icon: const Icon(Icons.person_add_alt_1_rounded, size: 19),
                    label: Text('Register Another Student', style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w700)),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: _navy,
                      foregroundColor: Colors.white,
                      elevation: 0,
                      padding: const EdgeInsets.symmetric(vertical: 15),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                  ),
                ),
                if (Navigator.of(context).canPop()) ...[
                  const SizedBox(height: 8),
                  TextButton(
                    onPressed: () => Navigator.of(context).pop(true),
                    child: Text(
                      'Back to Admissions List',
                      style: GoogleFonts.poppins(fontSize: 13, fontWeight: FontWeight.w600, color: _textMuted),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
