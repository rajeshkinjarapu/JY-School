import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../services/api_service.dart';
import 'gate_pass_view_screen.dart';

const List<String> _kTeacherPresetReasons = [
  'Medical Checkup / Fever',
  'Family Emergency',
  'Parent Escort Early Leave',
  'Official School Duty',
  'Personal Urgent Work',
];

class TeacherGatePassScreen extends StatefulWidget {
  const TeacherGatePassScreen({super.key});

  @override
  State<TeacherGatePassScreen> createState() => _TeacherGatePassScreenState();
}

class _TeacherGatePassScreenState extends State<TeacherGatePassScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;
  String? _userRole;
  Map<String, dynamic>? _userData;
  int _historyRefreshKey = 0;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
    _initUser();
  }

  Future<void> _initUser() async {
    final prefs = await SharedPreferences.getInstance();
    final userStr = prefs.getString('user');
    if (userStr != null && mounted) {
      setState(() {
        _userData = jsonDecode(userStr);
        _userRole = _userData!['role'];
      });
    }
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  void _onPassIssued() {
    setState(() => _historyRefreshKey++);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FC),
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded, color: Color(0xFF0F172A), size: 20),
          onPressed: () => Navigator.pop(context),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Gate Pass Desk',
              style: GoogleFonts.outfit(
                fontWeight: FontWeight.w800,
                color: const Color(0xFF0F172A),
                fontSize: 18,
              ),
            ),
            Text(
              'Teacher Portal · QR & Pass Number Generator',
              style: GoogleFonts.poppins(
                color: const Color(0xFF64748B),
                fontSize: 11,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(54),
          child: Container(
            decoration: const BoxDecoration(
              color: Colors.white,
              border: Border(
                top: BorderSide(color: Color(0xFFF1F5F9)),
                bottom: BorderSide(color: Color(0xFFE2E8F0)),
              ),
            ),
            child: TabBar(
              controller: _tabController,
              indicatorColor: const Color(0xFF4F46E5),
              indicatorWeight: 3,
              labelColor: const Color(0xFF4F46E5),
              unselectedLabelColor: const Color(0xFF64748B),
              labelStyle: GoogleFonts.poppins(fontWeight: FontWeight.w700, fontSize: 12),
              unselectedLabelStyle: GoogleFonts.poppins(fontWeight: FontWeight.w500, fontSize: 12),
              tabs: const [
                Tab(text: 'For Student', icon: Icon(Icons.school_rounded, size: 18)),
                Tab(text: 'My Request', icon: Icon(Icons.badge_rounded, size: 18)),
                Tab(text: 'Issued History', icon: Icon(Icons.history_rounded, size: 18)),
              ],
            ),
          ),
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _IssueStudentPassTab(userRole: _userRole, onIssued: _onPassIssued),
          _TeacherRequestPassTab(userData: _userData, onIssued: _onPassIssued),
          _HistoryTab(key: ValueKey(_historyRefreshKey), userData: _userData, userRole: _userRole),
        ],
      ),
    );
  }
}

// ---------------------------------------------------------
// TAB 1: Issue Gate Pass For Student
// ---------------------------------------------------------
class _IssueStudentPassTab extends StatefulWidget {
  final String? userRole;
  final VoidCallback onIssued;
  const _IssueStudentPassTab({this.userRole, required this.onIssued});

  @override
  State<_IssueStudentPassTab> createState() => _IssueStudentPassTabState();
}

class _IssueStudentPassTabState extends State<_IssueStudentPassTab> {
  bool _isLoading = false;
  bool _isFetchingStudents = true;
  List<Map<String, dynamic>> _students = [];

  String? _selectedFilterClass;
  String? _selectedFilterSection;
  String? _selectedStudentId;
  String _searchQuery = '';

  final _reasonController = TextEditingController();
  final _destController = TextEditingController();
  TimeOfDay? _exitTime = TimeOfDay.now();
  TimeOfDay? _returnTime;

  @override
  void initState() {
    super.initState();
    _fetchStudents();
  }

  @override
  void dispose() {
    _reasonController.dispose();
    _destController.dispose();
    super.dispose();
  }

  Future<void> _fetchStudents() async {
    try {
      final res = await ApiService.getStudents(limit: 1000);
      if (res['success'] == true && mounted) {
        final raw = res['data'];
        final list = raw is List ? raw : (raw is Map && raw['students'] is List ? raw['students'] : []);
        setState(() {
          _students = List<Map<String, dynamic>>.from(list);
          _isFetchingStudents = false;
        });
      } else if (mounted) {
        setState(() => _isFetchingStudents = false);
      }
    } catch (_) {
      if (mounted) setState(() => _isFetchingStudents = false);
    }
  }

  Future<void> _selectTime(BuildContext context, bool isExit) async {
    final TimeOfDay? picked = await showTimePicker(
      context: context,
      initialTime: isExit ? (_exitTime ?? TimeOfDay.now()) : (_returnTime ?? TimeOfDay.now()),
    );
    if (picked != null) {
      setState(() {
        if (isExit) {
          _exitTime = picked;
        } else {
          _returnTime = picked;
        }
      });
    }
  }

  Future<void> _submitPass() async {
    if (_selectedStudentId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please select a student')),
      );
      return;
    }
    if (_reasonController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter or select a reason')),
      );
      return;
    }

    setState(() => _isLoading = true);
    try {
      final exit = _exitTime ?? TimeOfDay.now();
      final outTimeStr =
          '${exit.hour.toString().padLeft(2, '0')}:${exit.minute.toString().padLeft(2, '0')}';
      String? returnTimeStr;
      if (_returnTime != null) {
        returnTimeStr =
            '${_returnTime!.hour.toString().padLeft(2, '0')}:${_returnTime!.minute.toString().padLeft(2, '0')}';
      }

      final res = await ApiService.applyGatePass(
        studentId: _selectedStudentId,
        staffId: null,
        reason: _reasonController.text.trim(),
        destination: _destController.text.trim(),
        outTime: outTimeStr,
        expectedReturnTime: returnTimeStr,
        isReturnable: _returnTime != null,
        requestType: 'STUDENT',
      );

      if (!mounted) return;
      if (res['success'] == true) {
        final createdPass = res['data'];
        widget.onIssued();
        setState(() {
          _selectedStudentId = null;
          _reasonController.clear();
          _destController.clear();
          _returnTime = null;
        });

        if (createdPass is Map) {
          final statusStr = (createdPass['status'] ?? 'PENDING').toString().toUpperCase();
          final meta = getGatePassStatusMeta(statusStr);
          await Navigator.push(
            context,
            MaterialPageRoute(
              builder: (_) => GatePassViewScreen(
                pass: createdPass,
                isStudentTab: true,
                statusColor: meta.color,
                userRole: widget.userRole,
                justIssued: true,
              ),
            ),
          );
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Gate Pass Issued Successfully!'),
              backgroundColor: Color(0xFF10B981),
            ),
          );
        }
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(res['message'] ?? 'Failed to issue pass'),
            backgroundColor: const Color(0xFFE11D48),
          ),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Error issuing gate pass'),
            backgroundColor: Color(0xFFE11D48),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isFetchingStudents) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF4F46E5)));
    }

    final uniqueClasses = _students
        .map((s) => s['class']?['name']?.toString() ?? '')
        .where((c) => c.isNotEmpty)
        .toSet()
        .toList()
      ..sort();
    final uniqueSections = _students
        .map((s) => s['class']?['section']?.toString() ?? '')
        .where((s) => s.isNotEmpty)
        .toSet()
        .toList()
      ..sort();

    final filteredStudents = _students.where((s) {
      final name = (s['user']?['name'] ?? '').toString().toLowerCase();
      final roll = (s['rollNo'] ?? '').toString().toLowerCase();
      final className = (s['class']?['name'] ?? '').toString().toLowerCase();
      final section = (s['class']?['section'] ?? '').toString().toLowerCase();
      final q = _searchQuery.toLowerCase();

      final matchQuery = name.contains(q) || roll.contains(q) || className.contains(q) || section.contains(q);
      final matchClass = _selectedFilterClass == null || (s['class']?['name']?.toString() == _selectedFilterClass);
      final matchSection = _selectedFilterSection == null || (s['class']?['section']?.toString() == _selectedFilterSection);

      return matchQuery && matchClass && matchSection;
    }).toList();

    return SafeArea(
      bottom: true,
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        child: Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFEEF2FF),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFC7D2FE)),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.qr_code_2_rounded, color: Color(0xFF4F46E5), size: 22),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Issuing generates a unique Pass Number & QR code ready for Security check.',
                        style: GoogleFonts.poppins(
                          color: const Color(0xFF312E81),
                          fontSize: 12,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),
              Text(
                '1. Select Student',
                style: GoogleFonts.outfit(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                onChanged: (v) => setState(() => _searchQuery = v),
                decoration: _inputDeco('Search by name, roll no, class...').copyWith(
                  prefixIcon: const Icon(Icons.search_rounded, color: Color(0xFF64748B)),
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: DropdownButtonFormField<String>(
                      value: _selectedFilterClass,
                      hint: Text('All Classes', style: GoogleFonts.poppins(fontSize: 13)),
                      decoration: _dropdownDeco(),
                      items: [
                        const DropdownMenuItem<String>(value: null, child: Text('All Classes')),
                        ...uniqueClasses.map((c) => DropdownMenuItem(value: c, child: Text(c))),
                      ],
                      onChanged: (v) => setState(() {
                        _selectedFilterClass = v;
                        _selectedStudentId = null;
                      }),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: DropdownButtonFormField<String>(
                      value: _selectedFilterSection,
                      hint: Text('All Sections', style: GoogleFonts.poppins(fontSize: 13)),
                      decoration: _dropdownDeco(),
                      items: [
                        const DropdownMenuItem<String>(value: null, child: Text('All Sections')),
                        ...uniqueSections.map((s) => DropdownMenuItem(value: s, child: Text(s))),
                      ],
                      onChanged: (v) => setState(() {
                        _selectedFilterSection = v;
                        _selectedStudentId = null;
                      }),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                value: _selectedStudentId,
                hint: Text(
                  'Choose Student (${filteredStudents.length}) *',
                  style: GoogleFonts.poppins(fontSize: 13),
                ),
                decoration: _dropdownDeco(),
                isExpanded: true,
                items: filteredStudents.take(200).map((s) {
                  final name = s['user']?['name'] ?? 'Unknown';
                  final cls = s['class']?['name'] ?? '-';
                  final sec = s['class']?['section'] ?? '-';
                  return DropdownMenuItem<String>(
                    value: s['id']?.toString(),
                    child: Text('$name ($cls-$sec)', style: GoogleFonts.poppins(fontSize: 13.5)),
                  );
                }).toList(),
                onChanged: (v) => setState(() => _selectedStudentId = v),
              ),
              const SizedBox(height: 20),
              Text(
                '2. Reason & Destination',
                style: GoogleFonts.outfit(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: _kTeacherPresetReasons.map((preset) {
                  final selected = _reasonController.text.trim() == preset;
                  return GestureDetector(
                    onTap: () => setState(() => _reasonController.text = preset),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
                      decoration: BoxDecoration(
                        color: selected ? const Color(0xFF4F46E5) : const Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(
                          color: selected ? const Color(0xFF4F46E5) : const Color(0xFFE2E8F0),
                        ),
                      ),
                      child: Text(
                        preset,
                        style: GoogleFonts.poppins(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: selected ? Colors.white : const Color(0xFF475569),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _reasonController,
                decoration: _inputDeco('Reason *'),
                maxLines: 2,
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _destController,
                decoration: _inputDeco('Destination / Guardian Name (Optional)'),
              ),
              const SizedBox(height: 20),
              Text(
                '3. Timings',
                style: GoogleFonts.outfit(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: _buildTimePicker(
                      label: 'Exit Time *',
                      time: _exitTime,
                      onTap: () => _selectTime(context, true),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _buildTimePicker(
                      label: 'Return Time (Optional)',
                      time: _returnTime,
                      onTap: () => _selectTime(context, false),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                height: 52,
                child: ElevatedButton.icon(
                  onPressed: _isLoading ? null : _submitPass,
                  icon: _isLoading
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                        )
                      : const Icon(Icons.qr_code_2_rounded, color: Colors.white),
                  label: Text(
                    _isLoading ? 'Generating Pass...' : 'ISSUE GATE PASS & GENERATE QR',
                    style: GoogleFonts.outfit(
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                      fontSize: 14,
                    ),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF4F46E5),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    elevation: 0,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  InputDecoration _dropdownDeco() {
    return InputDecoration(
      filled: true,
      fillColor: const Color(0xFFF8FAFC),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Color(0xFF4F46E5)),
      ),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
    );
  }

  InputDecoration _inputDeco(String hint) {
    return InputDecoration(
      hintText: hint,
      hintStyle: GoogleFonts.poppins(color: const Color(0xFF94A3B8), fontSize: 13),
      filled: true,
      fillColor: const Color(0xFFF8FAFC),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Color(0xFF4F46E5)),
      ),
    );
  }

  Widget _buildTimePicker({
    required String label,
    required TimeOfDay? time,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: const Color(0xFFF8FAFC),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: GoogleFonts.poppins(fontSize: 10.5, color: const Color(0xFF64748B))),
                const SizedBox(height: 2),
                Text(
                  time != null ? time.format(context) : '--:--',
                  style: GoogleFonts.outfit(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
              ],
            ),
            const Icon(Icons.access_time_rounded, color: Color(0xFF4F46E5), size: 20),
          ],
        ),
      ),
    );
  }
}

// ---------------------------------------------------------
// TAB 2: Request Gate Pass For Teacher (Self)
// ---------------------------------------------------------
class _TeacherRequestPassTab extends StatefulWidget {
  final Map<String, dynamic>? userData;
  final VoidCallback onIssued;
  const _TeacherRequestPassTab({this.userData, required this.onIssued});

  @override
  State<_TeacherRequestPassTab> createState() => _TeacherRequestPassTabState();
}

class _TeacherRequestPassTabState extends State<_TeacherRequestPassTab> {
  bool _isLoading = false;
  final _reasonController = TextEditingController();
  final _destController = TextEditingController();
  TimeOfDay? _exitTime = TimeOfDay.now();
  TimeOfDay? _returnTime;

  @override
  void dispose() {
    _reasonController.dispose();
    _destController.dispose();
    super.dispose();
  }

  Future<void> _selectTime(BuildContext context, bool isExit) async {
    final TimeOfDay? picked = await showTimePicker(
      context: context,
      initialTime: isExit ? (_exitTime ?? TimeOfDay.now()) : (_returnTime ?? TimeOfDay.now()),
    );
    if (picked != null) {
      setState(() {
        if (isExit) {
          _exitTime = picked;
        } else {
          _returnTime = picked;
        }
      });
    }
  }

  Future<void> _submitRequest() async {
    if (_reasonController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter a reason')),
      );
      return;
    }

    setState(() => _isLoading = true);
    try {
      final exit = _exitTime ?? TimeOfDay.now();
      final outTimeStr =
          '${exit.hour.toString().padLeft(2, '0')}:${exit.minute.toString().padLeft(2, '0')}';
      String? returnTimeStr;
      if (_returnTime != null) {
        returnTimeStr =
            '${_returnTime!.hour.toString().padLeft(2, '0')}:${_returnTime!.minute.toString().padLeft(2, '0')}';
      }

      final res = await ApiService.applyGatePass(
        studentId: null,
        staffId: null,
        reason: _reasonController.text.trim(),
        destination: _destController.text.trim(),
        outTime: outTimeStr,
        expectedReturnTime: returnTimeStr,
        isReturnable: _returnTime != null,
        requestType: 'TEACHER',
      );

      if (!mounted) return;
      if (res['success'] == true) {
        final createdPass = res['data'];
        widget.onIssued();
        setState(() {
          _reasonController.clear();
          _destController.clear();
          _returnTime = null;
        });
        if (createdPass is Map) {
          final statusStr = (createdPass['status'] ?? 'PENDING').toString().toUpperCase();
          final meta = getGatePassStatusMeta(statusStr);
          await Navigator.push(
            context,
            MaterialPageRoute(
              builder: (_) => GatePassViewScreen(
                pass: createdPass,
                isStudentTab: false,
                statusColor: meta.color,
                userRole: 'TEACHER',
                justIssued: true,
              ),
            ),
          );
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Gate Pass Request Submitted!'),
              backgroundColor: Color(0xFF10B981),
            ),
          );
        }
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(res['message'] ?? 'Failed to submit request')),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Error submitting request')),
        );
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      bottom: true,
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        child: Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFFECFDF5),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFA7F3D0)),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.info_outline_rounded, color: Color(0xFF059669)),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        'Request a personal gate pass. It is routed to Principal / Admin for quick approval.',
                        style: GoogleFonts.poppins(
                          color: const Color(0xFF065F46),
                          fontSize: 12,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),
              Text(
                'Request Details',
                style: GoogleFonts.outfit(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _reasonController,
                decoration: _inputDeco('Reason for leaving *'),
                maxLines: 3,
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _destController,
                decoration: _inputDeco('Destination (Optional)'),
              ),
              const SizedBox(height: 20),
              Text(
                'Timings',
                style: GoogleFonts.outfit(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF0F172A),
                ),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: _buildTimePicker(
                      label: 'Exit Time *',
                      time: _exitTime,
                      onTap: () => _selectTime(context, true),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _buildTimePicker(
                      label: 'Return Time (Optional)',
                      time: _returnTime,
                      onTap: () => _selectTime(context, false),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                height: 52,
                child: ElevatedButton.icon(
                  onPressed: _isLoading ? null : _submitRequest,
                  icon: _isLoading
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                        )
                      : const Icon(Icons.send_rounded, color: Colors.white, size: 18),
                  label: Text(
                    _isLoading ? 'Submitting...' : 'SUBMIT GATE PASS REQUEST',
                    style: GoogleFonts.outfit(
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                      fontSize: 14,
                    ),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF10B981),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    elevation: 0,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  InputDecoration _inputDeco(String hint) {
    return InputDecoration(
      hintText: hint,
      hintStyle: GoogleFonts.poppins(color: const Color(0xFF94A3B8), fontSize: 13),
      filled: true,
      fillColor: const Color(0xFFF8FAFC),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Color(0xFF10B981)),
      ),
    );
  }

  Widget _buildTimePicker({
    required String label,
    required TimeOfDay? time,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: const Color(0xFFF8FAFC),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: GoogleFonts.poppins(fontSize: 10.5, color: const Color(0xFF64748B))),
                const SizedBox(height: 2),
                Text(
                  time != null ? time.format(context) : '--:--',
                  style: GoogleFonts.outfit(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF0F172A),
                  ),
                ),
              ],
            ),
            const Icon(Icons.access_time_rounded, color: Color(0xFF10B981), size: 20),
          ],
        ),
      ),
    );
  }
}

// ---------------------------------------------------------
// TAB 3: History
// ---------------------------------------------------------
class _HistoryTab extends StatefulWidget {
  final Map<String, dynamic>? userData;
  final String? userRole;
  const _HistoryTab({super.key, this.userData, this.userRole});

  @override
  State<_HistoryTab> createState() => _HistoryTabState();
}

class _HistoryTabState extends State<_HistoryTab> {
  bool _isLoading = true;
  List<dynamic> _history = [];
  String _search = '';

  @override
  void initState() {
    super.initState();
    _fetchHistory();
  }

  Future<void> _fetchHistory() async {
    setState(() => _isLoading = true);
    try {
      final res = await ApiService.getGatePasses(limit: 250);
      if (res['success'] == true && mounted) {
        final allPasses = (res['data'] as List<dynamic>?) ?? [];
        final userId = widget.userData?['id'];
        final teacherPasses = userId != null
            ? allPasses.where((p) => p['requesterId'] == userId).toList()
            : allPasses;
        setState(() {
          _history = teacherPasses;
          _isLoading = false;
        });
      } else if (mounted) {
        setState(() => _isLoading = false);
      }
    } catch (_) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF4F46E5)));
    }

    final q = _search.trim().toLowerCase();
    final filtered = _history.where((p) {
      if (q.isEmpty) return true;
      final isStudent = p['student'] != null;
      final name = (isStudent ? (p['student']?['user']?['name'] ?? '') : (p['requester']?['name'] ?? '')).toString().toLowerCase();
      final slip = (p['slipNumber'] ?? '').toString().toLowerCase();
      final reason = (p['reason'] ?? '').toString().toLowerCase();
      return name.contains(q) || slip.contains(q) || reason.contains(q);
    }).toList();

    return SafeArea(
      bottom: true,
      child: Column(
        children: [
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
            child: TextField(
              onChanged: (v) => setState(() => _search = v),
              decoration: InputDecoration(
                hintText: 'Search by student name, Pass No (GP-...), reason...',
                hintStyle: GoogleFonts.poppins(color: const Color(0xFF94A3B8), fontSize: 12.5),
                prefixIcon: const Icon(Icons.search_rounded, color: Color(0xFF64748B)),
                filled: true,
                fillColor: const Color(0xFFF8FAFC),
                contentPadding: const EdgeInsets.symmetric(vertical: 12),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                  borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                ),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                  borderSide: const BorderSide(color: Color(0xFF4F46E5)),
                ),
              ),
            ),
          ),
          Expanded(
            child: filtered.isEmpty
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.history_rounded, size: 56, color: Colors.grey[350]),
                        const SizedBox(height: 12),
                        Text(
                          'No Gate Passes Found',
                          style: GoogleFonts.outfit(
                            color: const Color(0xFF475569),
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  )
                : RefreshIndicator(
                    onRefresh: _fetchHistory,
                    color: const Color(0xFF4F46E5),
                    child: ListView.builder(
                      padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
                      itemCount: filtered.length,
                      itemBuilder: (context, index) {
                        final pass = filtered[index];
                        final isStudentPass = pass['student'] != null;
                        final personName = isStudentPass
                            ? (pass['student']?['user']?['name'] ?? 'Student')
                            : 'My Request';
                        final slipNum = (pass['slipNumber'] ?? '-').toString();
                        final status = (pass['status'] ?? 'PENDING').toString().toUpperCase();
                        final meta = getGatePassStatusMeta(status);
                        final date = pass['requestedDate'] != null
                            ? DateFormat('dd MMM yyyy').format(DateTime.parse(pass['requestedDate']).toLocal())
                            : '';

                        return Container(
                          margin: const EdgeInsets.only(bottom: 12),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(18),
                            border: Border.all(color: const Color(0xFFE2E8F0)),
                          ),
                          child: InkWell(
                            borderRadius: BorderRadius.circular(18),
                            onTap: () {
                              Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (_) => GatePassViewScreen(
                                    pass: pass,
                                    isStudentTab: isStudentPass,
                                    statusColor: meta.color,
                                    userRole: widget.userRole,
                                  ),
                                ),
                              ).then((_) => _fetchHistory());
                            },
                            child: Padding(
                              padding: const EdgeInsets.all(14),
                              child: Row(
                                children: [
                                  Container(
                                    padding: const EdgeInsets.all(11),
                                    decoration: BoxDecoration(
                                      color: isStudentPass
                                          ? const Color(0xFFEEF2FF)
                                          : const Color(0xFFECFDF5),
                                      borderRadius: BorderRadius.circular(14),
                                    ),
                                    child: Icon(
                                      isStudentPass ? Icons.qr_code_2_rounded : Icons.badge_rounded,
                                      color: isStudentPass
                                          ? const Color(0xFF4F46E5)
                                          : const Color(0xFF10B981),
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            Expanded(
                                              child: Text(
                                                personName.toString(),
                                                style: GoogleFonts.outfit(
                                                  fontWeight: FontWeight.w800,
                                                  fontSize: 15,
                                                  color: const Color(0xFF0F172A),
                                                ),
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                              ),
                                            ),
                                            Container(
                                              padding: const EdgeInsets.symmetric(
                                                  horizontal: 8, vertical: 3),
                                              decoration: BoxDecoration(
                                                color: meta.bgColor,
                                                borderRadius: BorderRadius.circular(20),
                                                border: Border.all(color: meta.borderColor),
                                              ),
                                              child: Text(
                                                status,
                                                style: GoogleFonts.poppins(
                                                  color: meta.color,
                                                  fontSize: 9.5,
                                                  fontWeight: FontWeight.w700,
                                                ),
                                              ),
                                            ),
                                          ],
                                        ),
                                        const SizedBox(height: 4),
                                        Row(
                                          children: [
                                            Container(
                                              padding: const EdgeInsets.symmetric(
                                                  horizontal: 7, vertical: 2),
                                              decoration: BoxDecoration(
                                                color: const Color(0xFFEEF2FF),
                                                borderRadius: BorderRadius.circular(6),
                                              ),
                                              child: Text(
                                                slipNum,
                                                style: GoogleFonts.outfit(
                                                  color: const Color(0xFF4F46E5),
                                                  fontWeight: FontWeight.w800,
                                                  fontSize: 11,
                                                ),
                                              ),
                                            ),
                                            if (date.isNotEmpty) ...[
                                              const SizedBox(width: 8),
                                              Text(
                                                date,
                                                style: GoogleFonts.poppins(
                                                  color: const Color(0xFF64748B),
                                                  fontSize: 11,
                                                ),
                                              ),
                                            ],
                                          ],
                                        ),
                                        if ((pass['reason'] ?? '').toString().isNotEmpty) ...[
                                          const SizedBox(height: 4),
                                          Text(
                                            pass['reason'].toString(),
                                            style: GoogleFonts.poppins(
                                              color: const Color(0xFF475569),
                                              fontSize: 11.5,
                                            ),
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        ],
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}
