import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../services/api_service.dart';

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

  late int _activeTab;
  bool _isLoading = true;
  bool _isSubmitting = false;

  List<dynamic> _events = [];
  String _selectedEventId = '1';
  Map<String, dynamic> _config = {};
  List<dynamic> _registrations = [];
  List<dynamic> _referenceTeachers = [];

  String _loggedInTeacherName = '';
  String _searchQuery = '';
  bool _onlyMyReferences = false;
  Map<String, dynamic>? _lastCreatedReg;

  // Form controllers
  final _studentNameCtrl = TextEditingController();
  final _fatherNameCtrl = TextEditingController();
  final _motherNameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _schoolNameCtrl = TextEditingController();
  final _villageCtrl = TextEditingController();
  final _dobCtrl = TextEditingController();
  final _utrCtrl = TextEditingController();

  String _selectedGender = 'MALE';
  String _selectedClass = 'Class 6';
  String _selectedMedium = 'English';
  String _selectedRefTeacher = '';
  String _selectedPaymentMethod = 'CASH';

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
          _loggedInTeacherName = (decoded['name'] ?? '').toString().trim();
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
      final regs = (data['registrations'] is List) ? List<dynamic>.from(data['registrations']) : [];
      final teachers = (data['referenceTeachers'] is List)
          ? List<dynamic>.from(data['referenceTeachers'])
          : [];

      final classOpts = _getClassOptions(cfg);
      final defaultSchool =
          (cfg['formConfig']?['defaultSchoolName'] ?? 'Sri Venkateswara JY School').toString().trim();

      String defaultRef = _selectedRefTeacher;
      if (defaultRef.isEmpty && _loggedInTeacherName.isNotEmpty) {
        final exact = teachers.firstWhere(
          (t) => (t['name'] ?? '').toString().trim().toLowerCase() == _loggedInTeacherName.toLowerCase(),
          orElse: () => null,
        );
        defaultRef = exact != null ? (exact['name'] ?? '').toString() : _loggedInTeacherName;
      }

      final bool isFree = cfg['isFreeEvent'] == true ||
          (int.tryParse(cfg['registrationFee']?.toString() ?? '50') ?? 50) <= 0;

      setState(() {
        _config = cfg;
        _registrations = regs;
        _referenceTeachers = teachers;
        _selectedClass = classOpts.contains(_selectedClass) ? _selectedClass : classOpts.first;
        _selectedRefTeacher = defaultRef;
        if (isFree) {
          _selectedPaymentMethod = 'FREE';
        } else if (_selectedPaymentMethod == 'FREE') {
          _selectedPaymentMethod = 'CASH';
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

  Future<void> _submitRegistration() async {
    if (!_formKey.currentState!.validate()) return;

    final bool isFree = _config['isFreeEvent'] == true ||
        (int.tryParse(_config['registrationFee']?.toString() ?? '50') ?? 50) <= 0;

    setState(() => _isSubmitting = true);
    final payload = <String, dynamic>{
      'studentName': _studentNameCtrl.text.trim(),
      'gender': _selectedGender,
      'dob': _dobCtrl.text.trim(),
      'fatherName': _fatherNameCtrl.text.trim(),
      'motherName': _motherNameCtrl.text.trim(),
      'phone': _phoneCtrl.text.trim(),
      'schoolName': _schoolNameCtrl.text.trim(),
      'classStudying': _selectedClass,
      'medium': _selectedMedium,
      'village': _villageCtrl.text.trim(),
      'referenceTeacher': _selectedRefTeacher.trim(),
      'paymentMethod': isFree ? 'FREE' : _selectedPaymentMethod,
      'paymentStatus': isFree
          ? 'VERIFIED'
          : (_selectedPaymentMethod == 'CASH' ? 'VERIFIED' : 'PENDING_VERIFICATION'),
      'utrNumber': _selectedPaymentMethod == 'UPI' ? _utrCtrl.text.trim() : null,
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
        _studentNameCtrl.clear();
        _fatherNameCtrl.clear();
        _motherNameCtrl.clear();
        _phoneCtrl.clear();
        _schoolNameCtrl.clear();
        _villageCtrl.clear();
        _dobCtrl.clear();
        _utrCtrl.clear();
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: const Color(0xFF059669),
          content: Text(
            'Registered! Hall Ticket No: ${created['hallTicketNo'] ?? 'Issued'}',
            style: GoogleFonts.poppins(fontWeight: FontWeight.w600, color: Colors.white),
          ),
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: const Color(0xFFE11D48),
          content: Text(res['message']?.toString() ?? 'Registration failed'),
        ),
      );
    }
  }

  List<dynamic> get _filteredRegistrations {
    final q = _searchQuery.trim().toLowerCase();
    return _registrations.where((r) {
      if (_onlyMyReferences && _loggedInTeacherName.isNotEmpty) {
        final refT = (r['referenceTeacher'] ?? '').toString().trim().toLowerCase();
        if (!refT.contains(_loggedInTeacherName.toLowerCase())) return false;
      }
      if (q.isEmpty) return true;
      return (r['studentName'] ?? '').toString().toLowerCase().contains(q) ||
          (r['hallTicketNo'] ?? '').toString().toLowerCase().contains(q) ||
          (r['phone'] ?? '').toString().toLowerCase().contains(q) ||
          (r['village'] ?? '').toString().toLowerCase().contains(q) ||
          (r['referenceTeacher'] ?? '').toString().toLowerCase().contains(q);
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final eventTitle = (_config['title'] ?? 'Srinivasa Ramanujan Talent Test').toString();
    final examDate = (_config['examDate'] ?? 'Upcoming').toString();
    final examTime = (_config['examTime'] ?? '10:00 AM - 12:00 PM').toString();
    final fee = int.tryParse(_config['registrationFee']?.toString() ?? '50') ?? 50;
    final bool isFree = _config['isFreeEvent'] == true || fee <= 0;

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FE),
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded, color: Color(0xFF1E293B), size: 20),
          onPressed: () => Navigator.pop(context),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Talent Test Registration',
              style: GoogleFonts.outfit(
                color: const Color(0xFF0F172A),
                fontSize: 17,
                fontWeight: FontWeight.w800,
              ),
            ),
            Text(
              'Teacher Direct Entry Portal',
              style: GoogleFonts.poppins(
                color: const Color(0xFF64748B),
                fontSize: 11,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded, color: Color(0xFF4F46E5)),
            onPressed: () => _loadEventDetails(_selectedEventId),
          ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(height: 1, color: const Color(0xFFE2E8F0)),
        ),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: Color(0xFF4F46E5)))
          : Column(
              children: [
                // Top Event Summary Strip + Segmented Switch
                Container(
                  color: Colors.white,
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (_events.length > 1) ...[
                        SizedBox(
                          height: 36,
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
                                  });
                                  _loadEventDetails(id);
                                },
                              );
                            },
                          ),
                        ),
                        const SizedBox(height: 10),
                      ],
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF8FAFF),
                          borderRadius: BorderRadius.circular(14),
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
                              child: const Icon(Icons.emoji_events_rounded, color: Color(0xFF4F46E5), size: 22),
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
                                      fontSize: 14,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    '$examDate • $examTime',
                                    style: GoogleFonts.poppins(
                                      color: const Color(0xFF475569),
                                      fontSize: 11,
                                      fontWeight: FontWeight.w500,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                              decoration: BoxDecoration(
                                color: isFree ? const Color(0xFFDCFCE7) : const Color(0xFFFEF3C7),
                                borderRadius: BorderRadius.circular(20),
                              ),
                              child: Text(
                                isFree ? 'FREE' : '₹$fee',
                                style: GoogleFonts.outfit(
                                  color: isFree ? const Color(0xFF15803D) : const Color(0xFFB45309),
                                  fontSize: 12,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 12),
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
                                index: 0,
                                label: 'Register Student',
                                icon: Icons.person_add_alt_1_rounded,
                              ),
                            ),
                            Expanded(
                              child: _buildTabPill(
                                index: 1,
                                label: 'Registered (${_registrations.length})',
                                icon: Icons.list_alt_rounded,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),

                // Main Content
                Expanded(
                  child: _activeTab == 0 ? _buildRegistrationForm(isFree, fee) : _buildRegisteredList(),
                ),
              ],
            ),
    );
  }

  Widget _buildTabPill({required int index, required String label, required IconData icon}) {
    final active = _activeTab == index;
    return GestureDetector(
      onTap: () => setState(() => _activeTab = index),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 9),
        decoration: BoxDecoration(
          color: active ? Colors.white : Colors.transparent,
          borderRadius: BorderRadius.circular(10),
          boxShadow: active
              ? [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 6, offset: const Offset(0, 2))]
              : null,
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 16, color: active ? const Color(0xFF4F46E5) : const Color(0xFF64748B)),
            const SizedBox(width: 6),
            Text(
              label,
              style: GoogleFonts.poppins(
                fontSize: 12,
                fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                color: active ? const Color(0xFF4F46E5) : const Color(0xFF64748B),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRegistrationForm(bool isFree, int fee) {
    final classOpts = _getClassOptions(_config);
    final teacherNames = _referenceTeachers
        .map((t) => (t['name'] ?? '').toString().trim())
        .where((n) => n.isNotEmpty)
        .toSet()
        .toList();
    if (_loggedInTeacherName.isNotEmpty &&
        !teacherNames.any((n) => n.toLowerCase() == _loggedInTeacherName.toLowerCase())) {
      teacherNames.insert(0, _loggedInTeacherName);
    }

    return Column(
      children: [
        Expanded(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
            child: Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (_lastCreatedReg != null) ...[
                    Container(
                      margin: const EdgeInsets.only(bottom: 14),
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: const Color(0xFFECFDF5),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: const Color(0xFF6EE7B7)),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.check_circle_rounded, color: Color(0xFF059669), size: 30),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Registration Confirmed!',
                                  style: GoogleFonts.outfit(
                                    color: const Color(0xFF065F46),
                                    fontSize: 15,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                Text(
                                  '${_lastCreatedReg!['studentName']} • Hall Ticket: ${_lastCreatedReg!['hallTicketNo']}',
                                  style: GoogleFonts.poppins(
                                    color: const Color(0xFF047857),
                                    fontSize: 12,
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
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],

                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '1. Candidate Identity',
                          style: GoogleFonts.outfit(
                            color: const Color(0xFF4F46E5),
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 12),
                        _buildInput(
                          controller: _studentNameCtrl,
                          label: 'Student Full Name *',
                          hint: 'Enter student full name',
                          icon: Icons.person_outline_rounded,
                          textCapitalization: TextCapitalization.characters,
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
                                    hint: 'YYYY-MM-DD',
                                    icon: Icons.cake_outlined,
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
                          hint: 'Enter father full name',
                          icon: Icons.family_restroom_rounded,
                          textCapitalization: TextCapitalization.characters,
                          validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter father name' : null,
                        ),
                        const SizedBox(height: 12),
                        _buildInput(
                          controller: _motherNameCtrl,
                          label: 'Mother Name',
                          hint: 'Enter mother full name',
                          icon: Icons.person_2_outlined,
                          textCapitalization: TextCapitalization.characters,
                        ),
                        const SizedBox(height: 12),
                        _buildInput(
                          controller: _phoneCtrl,
                          label: 'Parent Mobile / WhatsApp *',
                          hint: '10-digit WhatsApp number',
                          icon: Icons.phone_android_rounded,
                          keyboardType: TextInputType.phone,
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
                        const SizedBox(height: 16),
                        Text(
                          '2. School, Village & Reference',
                          style: GoogleFonts.outfit(
                            color: const Color(0xFF4F46E5),
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 12),
                        _buildInput(
                          controller: _schoolNameCtrl,
                          label: 'Current School Name *',
                          hint: 'Enter current school name',
                          icon: Icons.school_outlined,
                          textCapitalization: TextCapitalization.characters,
                          validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter school name' : null,
                        ),
                        const SizedBox(height: 12),
                        _buildInput(
                          controller: _villageCtrl,
                          label: 'Village / Town *',
                          hint: 'Enter Village / Town name',
                          icon: Icons.location_on_outlined,
                          textCapitalization: TextCapitalization.characters,
                          validator: (v) => (v == null || v.trim().isEmpty) ? 'Village / Town is required' : null,
                        ),
                        const SizedBox(height: 12),
                        Text(
                          'Reference Teacher Name',
                          style: GoogleFonts.poppins(
                            color: const Color(0xFF475569),
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 6),
                        DropdownButtonFormField<String>(
                          value: teacherNames.contains(_selectedRefTeacher) ? _selectedRefTeacher : '',
                          isExpanded: true,
                          decoration: InputDecoration(
                            filled: true,
                            fillColor: const Color(0xFFF8FAFC),
                            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                              borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                            ),
                            enabledBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                              borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                            ),
                          ),
                          items: [
                            const DropdownMenuItem(value: '', child: Text('Direct / No Reference Teacher')),
                            ...teacherNames.map(
                              (name) => DropdownMenuItem(value: name, child: Text(name)),
                            ),
                          ],
                          onChanged: (v) => setState(() => _selectedRefTeacher = v ?? ''),
                        ),
                        if (!isFree) ...[
                          const SizedBox(height: 16),
                          Text(
                            '3. Payment Collection (₹$fee)',
                            style: GoogleFonts.outfit(
                              color: const Color(0xFF059669),
                              fontSize: 14,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const SizedBox(height: 10),
                          DropdownButtonFormField<String>(
                            value: _selectedPaymentMethod,
                            decoration: InputDecoration(
                              filled: true,
                              fillColor: const Color(0xFFF8FAFC),
                              contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(12),
                                borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                              ),
                              enabledBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(12),
                                borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                              ),
                            ),
                            items: const [
                              DropdownMenuItem(
                                value: 'CASH',
                                child: Text('Cash Collected (Instant Verify)'),
                              ),
                              DropdownMenuItem(
                                value: 'UPI',
                                child: Text('UPI Transfer (Needs Office Check)'),
                              ),
                            ],
                            onChanged: (v) {
                              if (v != null) setState(() => _selectedPaymentMethod = v);
                            },
                          ),
                          if (_selectedPaymentMethod == 'UPI') ...[
                            const SizedBox(height: 12),
                            _buildInput(
                              controller: _utrCtrl,
                              label: 'UPI Transaction / UTR Number',
                              hint: '12-digit UTR reference',
                              icon: Icons.receipt_long_rounded,
                            ),
                          ],
                        ],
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
                  _isSubmitting ? 'Registering Candidate...' : 'Submit & Issue Hall Ticket',
                  style: GoogleFonts.outfit(fontSize: 15, fontWeight: FontWeight.w800),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildRegisteredList() {
    final items = _filteredRegistrations;
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(
            children: [
              TextField(
                onChanged: (v) => setState(() => _searchQuery = v),
                decoration: InputDecoration(
                  hintText: 'Search student, Hall Ticket No, village, or teacher...',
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
              if (_loggedInTeacherName.isNotEmpty) ...[
                const SizedBox(height: 8),
                Row(
                  children: [
                    FilterChip(
                      label: Text(
                        'My Reference Only ($_loggedInTeacherName)',
                        style: GoogleFonts.poppins(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: _onlyMyReferences ? Colors.white : const Color(0xFF334155),
                        ),
                      ),
                      selected: _onlyMyReferences,
                      selectedColor: const Color(0xFF4F46E5),
                      backgroundColor: Colors.white,
                      onSelected: (v) => setState(() => _onlyMyReferences = v),
                    ),
                    const Spacer(),
                    Text(
                      '${items.length} shown',
                      style: GoogleFonts.poppins(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: const Color(0xFF64748B),
                      ),
                    ),
                  ],
                ),
              ],
            ],
          ),
        ),
        Expanded(
          child: items.isEmpty
              ? Center(
                  child: Text(
                    'No registrations found',
                    style: GoogleFonts.poppins(color: const Color(0xFF64748B), fontSize: 13),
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
                      final r = items[idx];
                      final isVerified = r['paymentStatus'] == 'VERIFIED';
                      return Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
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

  Widget _buildInput({
    required TextEditingController controller,
    required String label,
    required String hint,
    required IconData icon,
    TextInputType keyboardType = TextInputType.text,
    TextCapitalization textCapitalization = TextCapitalization.none,
    int? maxLength,
    String? Function(String?)? validator,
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
        TextFormField(
          controller: controller,
          keyboardType: keyboardType,
          textCapitalization: textCapitalization,
          maxLength: maxLength,
          validator: validator,
          style: GoogleFonts.poppins(fontSize: 13, fontWeight: FontWeight.w600, color: const Color(0xFF0F172A)),
          decoration: InputDecoration(
            counterText: '',
            hintText: hint,
            hintStyle: GoogleFonts.poppins(fontSize: 12, color: const Color(0xFF94A3B8)),
            prefixIcon: Icon(icon, size: 18, color: const Color(0xFF6366F1)),
            filled: true,
            fillColor: const Color(0xFFF8FAFC),
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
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
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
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
