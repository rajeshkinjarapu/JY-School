import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_service.dart';
import 'gate_pass_view_screen.dart';

const List<String> _kPresetGatePassReasons = [
  'Medical Checkup / Fever',
  'Family Emergency',
  'Parent Escort Early Leave',
  'Official School Duty',
  'Personal Urgent Work',
];

class CreateGatePassScreen extends StatefulWidget {
  final String? userRole;

  const CreateGatePassScreen({super.key, this.userRole});

  @override
  State<CreateGatePassScreen> createState() => _CreateGatePassScreenState();
}

class _CreateGatePassScreenState extends State<CreateGatePassScreen> {
  bool _isLoading = false;
  List<dynamic> _students = [];
  List<dynamic> _teachers = [];
  String? _selectedStudentId;
  String? _selectedStaffUserId;
  final _reasonController = TextEditingController();
  final _destController = TextEditingController();
  TimeOfDay? _exitTime = TimeOfDay.now();
  TimeOfDay? _returnTime;
  bool _isReturnable = false;
  String _searchQuery = '';
  bool _isFetchingData = true;
  String _requestType = 'STUDENT'; // 'STUDENT' or 'TEACHER'

  String? _selectedFilterClass;
  String? _selectedFilterSection;

  @override
  void initState() {
    super.initState();
    if (widget.userRole == 'STUDENT') {
      _requestType = 'STUDENT';
      _isFetchingData = false;
    } else {
      _requestType = 'STUDENT';
      _fetchData();
    }
  }

  @override
  void dispose() {
    _reasonController.dispose();
    _destController.dispose();
    super.dispose();
  }

  Future<void> _fetchData() async {
    setState(() => _isFetchingData = true);
    try {
      final results = await Future.wait([
        ApiService.getStudents(limit: 1000),
        ApiService.getTeachers(),
      ]);
      final resStudents = results[0];
      final resTeachers = results[1];
      if (!mounted) return;
      setState(() {
        if (resStudents['success'] == true) {
          final data = resStudents['data'];
          if (data is List) {
            _students = data;
          } else if (data is Map && data['students'] != null) {
            _students = data['students'];
          } else {
            _students = [];
          }
        }
        if (resTeachers['success'] == true) {
          final data = resTeachers['data'];
          if (data is List) {
            _teachers = data;
          } else if (data is Map && data['teachers'] != null) {
            _teachers = data['teachers'];
          } else {
            _teachers = [];
          }
        }
        _isFetchingData = false;
      });
    } catch (_) {
      if (mounted) setState(() => _isFetchingData = false);
    }
  }

  Future<void> _submit() async {
    final canIssueForOthers = widget.userRole == 'ADMIN' ||
        widget.userRole == 'SUPER_ADMIN' ||
        widget.userRole == 'GROUP_CHAIRMAN' ||
        widget.userRole == 'SECURITY' ||
        widget.userRole == 'TEACHER';

    final isAdminOrSecurity = widget.userRole == 'ADMIN' ||
        widget.userRole == 'SUPER_ADMIN' ||
        widget.userRole == 'GROUP_CHAIRMAN' ||
        widget.userRole == 'SECURITY';

    if (canIssueForOthers) {
      if (_requestType == 'STUDENT' && _selectedStudentId == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Please select a student')),
        );
        return;
      }
      if (_requestType == 'TEACHER' && isAdminOrSecurity && _selectedStaffUserId == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Please select a staff member')),
        );
        return;
      }
    }

    if (_reasonController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter or pick a reason')),
      );
      return;
    }

    setState(() => _isLoading = true);
    try {
      final exit = _exitTime ?? TimeOfDay.now();
      final outTimeStr =
          '${exit.hour.toString().padLeft(2, '0')}:${exit.minute.toString().padLeft(2, '0')}';
      String? returnTimeStr;
      if (_isReturnable && _returnTime != null) {
        returnTimeStr =
            '${_returnTime!.hour.toString().padLeft(2, '0')}:${_returnTime!.minute.toString().padLeft(2, '0')}';
      }

      final res = await ApiService.applyGatePass(
        studentId: _requestType == 'STUDENT' ? _selectedStudentId : null,
        staffId: (_requestType == 'TEACHER' && isAdminOrSecurity) ? _selectedStaffUserId : null,
        reason: _reasonController.text.trim(),
        destination: _destController.text.trim(),
        outTime: outTimeStr,
        expectedReturnTime: returnTimeStr,
        isReturnable: _isReturnable,
        requestType: _requestType,
      );

      if (!mounted) return;
      if (res['success'] == true) {
        final createdPass = res['data'];
        if (createdPass is Map) {
          final statusStr = (createdPass['status'] ?? 'APPROVED').toString().toUpperCase();
          final meta = getGatePassStatusMeta(statusStr);
          Navigator.pushReplacement(
            context,
            MaterialPageRoute(
              builder: (_) => GatePassViewScreen(
                pass: createdPass,
                isStudentTab: _requestType == 'STUDENT',
                statusColor: meta.color,
                userRole: widget.userRole,
                justIssued: true,
              ),
            ),
            result: true,
          );
        } else {
          Navigator.pop(context, true);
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
            content: Text(res['message'] ?? 'Failed to issue gate pass'),
            backgroundColor: const Color(0xFFE11D48),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Error issuing gate pass: $e'),
            backgroundColor: const Color(0xFFE11D48),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final canIssueForOthers = widget.userRole == 'ADMIN' ||
        widget.userRole == 'SUPER_ADMIN' ||
        widget.userRole == 'GROUP_CHAIRMAN' ||
        widget.userRole == 'SECURITY' ||
        widget.userRole == 'TEACHER';

    final isAdminOrSecurity = widget.userRole == 'ADMIN' ||
        widget.userRole == 'SUPER_ADMIN' ||
        widget.userRole == 'GROUP_CHAIRMAN' ||
        widget.userRole == 'SECURITY';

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

    final filteredTeachers = _teachers.where((t) {
      final name = (t['user']?['name'] ?? '').toString().toLowerCase();
      return name.contains(_searchQuery.toLowerCase());
    }).toList();

    final selectedStudentObj = _selectedStudentId != null
        ? _students.cast<Map?>().firstWhere((s) => s?['id'] == _selectedStudentId, orElse: () => null)
        : null;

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
              widget.userRole == 'STUDENT' ? 'Request Gate Pass' : 'Issue Gate Pass',
              style: GoogleFonts.outfit(
                color: const Color(0xFF0F172A),
                fontWeight: FontWeight.w800,
                fontSize: 18,
              ),
            ),
            Text(
              'Generates QR Code & Unique Pass Number',
              style: GoogleFonts.poppins(
                color: const Color(0xFF64748B),
                fontSize: 11,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(height: 1, color: const Color(0xFFE2E8F0)),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (canIssueForOthers) ...[
              Container(
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: GestureDetector(
                        onTap: () => setState(() {
                          _requestType = 'STUDENT';
                          _searchQuery = '';
                        }),
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          decoration: BoxDecoration(
                            color: _requestType == 'STUDENT'
                                ? const Color(0xFF4F46E5)
                                : Colors.transparent,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(
                                Icons.school_rounded,
                                size: 17,
                                color: _requestType == 'STUDENT'
                                    ? Colors.white
                                    : const Color(0xFF64748B),
                              ),
                              const SizedBox(width: 8),
                              Text(
                                'Student Pass',
                                style: GoogleFonts.outfit(
                                  color: _requestType == 'STUDENT'
                                      ? Colors.white
                                      : const Color(0xFF64748B),
                                  fontWeight: FontWeight.w700,
                                  fontSize: 14,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    Expanded(
                      child: GestureDetector(
                        onTap: () => setState(() {
                          _requestType = 'TEACHER';
                          _searchQuery = '';
                        }),
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          decoration: BoxDecoration(
                            color: _requestType == 'TEACHER'
                                ? const Color(0xFF10B981)
                                : Colors.transparent,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(
                                Icons.badge_rounded,
                                size: 17,
                                color: _requestType == 'TEACHER'
                                    ? Colors.white
                                    : const Color(0xFF64748B),
                              ),
                              const SizedBox(width: 8),
                              Text(
                                widget.userRole == 'TEACHER' ? 'My Request' : 'Staff Pass',
                                style: GoogleFonts.outfit(
                                  color: _requestType == 'TEACHER'
                                      ? Colors.white
                                      : const Color(0xFF64748B),
                                  fontWeight: FontWeight.w700,
                                  fontSize: 14,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
            ],

            Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(22),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (canIssueForOthers) ...[
                    if (_isFetchingData)
                      const Center(
                        child: Padding(
                          padding: EdgeInsets.all(24.0),
                          child: CircularProgressIndicator(color: Color(0xFF4F46E5)),
                        ),
                      )
                    else
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _requestType == 'STUDENT'
                                ? '1. Select Student'
                                : (widget.userRole == 'TEACHER'
                                    ? '1. Self Request'
                                    : '1. Select Staff Member'),
                            style: GoogleFonts.outfit(
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                              color: const Color(0xFF0F172A),
                            ),
                          ),
                          const SizedBox(height: 12),
                          if (_requestType == 'TEACHER' && !isAdminOrSecurity)
                            Container(
                              padding: const EdgeInsets.all(14),
                              decoration: BoxDecoration(
                                color: const Color(0xFFEEF2FF),
                                borderRadius: BorderRadius.circular(14),
                                border: Border.all(color: const Color(0xFFC7D2FE)),
                              ),
                              child: Row(
                                children: [
                                  const Icon(Icons.info_outline_rounded, color: Color(0xFF4F46E5)),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Text(
                                      'You are requesting a gate pass for yourself. Admin approval will be notified immediately.',
                                      style: GoogleFonts.poppins(
                                        color: const Color(0xFF312E81),
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w500,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            )
                          else ...[
                            TextField(
                              onChanged: (v) => setState(() => _searchQuery = v),
                              decoration: InputDecoration(
                                hintText: _requestType == 'STUDENT'
                                    ? 'Search student name, roll no, class...'
                                    : 'Search staff by name...',
                                hintStyle: GoogleFonts.poppins(
                                  color: const Color(0xFF94A3B8),
                                  fontSize: 13,
                                ),
                                prefixIcon: const Icon(Icons.search_rounded, color: Color(0xFF64748B)),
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
                              ),
                            ),
                            if (_requestType == 'STUDENT') ...[
                              const SizedBox(height: 12),
                              Row(
                                children: [
                                  Expanded(
                                    child: DropdownButtonFormField<String>(
                                      value: _selectedFilterClass,
                                      hint: const Text('All Classes'),
                                      decoration: _fieldDeco(),
                                      items: [
                                        const DropdownMenuItem<String>(
                                          value: null,
                                          child: Text('All Classes'),
                                        ),
                                        ...uniqueClasses.map(
                                          (c) => DropdownMenuItem(value: c, child: Text(c)),
                                        ),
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
                                      hint: const Text('All Sections'),
                                      decoration: _fieldDeco(),
                                      items: [
                                        const DropdownMenuItem<String>(
                                          value: null,
                                          child: Text('All Sections'),
                                        ),
                                        ...uniqueSections.map(
                                          (s) => DropdownMenuItem(value: s, child: Text(s)),
                                        ),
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
                              filteredStudents.isEmpty
                                  ? Text(
                                      'No matching students found.',
                                      style: GoogleFonts.poppins(color: const Color(0xFFE11D48), fontSize: 12.5),
                                    )
                                  : DropdownButtonFormField<String>(
                                      isExpanded: true,
                                      value: _selectedStudentId,
                                      hint: Text(
                                        'Choose Student (${filteredStudents.length}) *',
                                        style: GoogleFonts.poppins(fontSize: 13),
                                      ),
                                      decoration: _fieldDeco(),
                                      items: filteredStudents.take(200).map((s) {
                                        final name = s['user']?['name'] ?? 'Unknown';
                                        final className = s['class']?['name'] ?? '';
                                        final section = s['class']?['section'] ?? '';
                                        return DropdownMenuItem<String>(
                                          value: s['id']?.toString(),
                                          child: Text('$name — $className $section'),
                                        );
                                      }).toList(),
                                      onChanged: (v) => setState(() => _selectedStudentId = v),
                                    ),
                              if (selectedStudentObj != null) ...[
                                const SizedBox(height: 12),
                                Container(
                                  padding: const EdgeInsets.all(12),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFEEF2FF),
                                    borderRadius: BorderRadius.circular(14),
                                    border: Border.all(color: const Color(0xFFC7D2FE)),
                                  ),
                                  child: Row(
                                    children: [
                                      CircleAvatar(
                                        radius: 20,
                                        backgroundColor: const Color(0xFF4F46E5),
                                        child: Text(
                                          (selectedStudentObj['user']?['name'] ?? 'S')
                                              .toString()
                                              .substring(0, 1)
                                              .toUpperCase(),
                                          style: const TextStyle(
                                              color: Colors.white, fontWeight: FontWeight.bold),
                                        ),
                                      ),
                                      const SizedBox(width: 12),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              selectedStudentObj['user']?['name'] ?? '',
                                              style: GoogleFonts.outfit(
                                                fontWeight: FontWeight.w800,
                                                fontSize: 14,
                                                color: const Color(0xFF1E1B4B),
                                              ),
                                            ),
                                            Text(
                                              'Father: ${selectedStudentObj['fatherName'] ?? 'N/A'}  •  Roll: ${selectedStudentObj['rollNo'] ?? 'N/A'}',
                                              style: GoogleFonts.poppins(
                                                fontSize: 11,
                                                color: const Color(0xFF4338CA),
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ] else ...[
                              const SizedBox(height: 12),
                              filteredTeachers.isEmpty
                                  ? Text(
                                      'No matching staff found.',
                                      style: GoogleFonts.poppins(color: const Color(0xFFE11D48), fontSize: 12.5),
                                    )
                                  : DropdownButtonFormField<String>(
                                      isExpanded: true,
                                      value: _selectedStaffUserId,
                                      hint: const Text('Select Staff Member *'),
                                      decoration: _fieldDeco(),
                                      items: filteredTeachers.map((t) {
                                        final name = t['user']?['name'] ?? 'Unknown';
                                        final uid = (t['user']?['id'] ?? t['userId'] ?? t['id']).toString();
                                        return DropdownMenuItem<String>(
                                          value: uid,
                                          child: Text(name.toString()),
                                        );
                                      }).toList(),
                                      onChanged: (v) => setState(() => _selectedStaffUserId = v),
                                    ),
                            ],
                          ],
                        ],
                      ),
                    const SizedBox(height: 22),
                  ] else ...[
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: const Color(0xFFEEF2FF),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: const Color(0xFFC7D2FE)),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.person_outline_rounded, color: Color(0xFF4F46E5)),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              'You are requesting a gate pass for yourself. Your Pass Number & QR will be generated instantly.',
                              style: GoogleFonts.poppins(
                                color: const Color(0xFF312E81),
                                fontSize: 12.5,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),
                  ],

                  Text(
                    canIssueForOthers ? '2. Reason & Destination' : 'Pass Details',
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
                    children: _kPresetGatePassReasons.map((preset) {
                      final isSelected = _reasonController.text.trim() == preset;
                      return GestureDetector(
                        onTap: () => setState(() => _reasonController.text = preset),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                          decoration: BoxDecoration(
                            color: isSelected ? const Color(0xFF4F46E5) : const Color(0xFFF8FAFC),
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(
                              color: isSelected
                                  ? const Color(0xFF4F46E5)
                                  : const Color(0xFFE2E8F0),
                            ),
                          ),
                          child: Text(
                            preset,
                            style: GoogleFonts.poppins(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w600,
                              color: isSelected ? Colors.white : const Color(0xFF475569),
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: _reasonController,
                    maxLines: 2,
                    decoration: InputDecoration(
                      labelText: 'Reason for Leaving *',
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
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: _destController,
                    decoration: InputDecoration(
                      labelText: 'Destination / Escort Name (Optional)',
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
                    ),
                  ),
                  const SizedBox(height: 20),

                  Text(
                    canIssueForOthers ? '3. Schedule Timings' : 'Timings',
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
                        child: InkWell(
                          onTap: () async {
                            final time = await showTimePicker(
                              context: context,
                              initialTime: _exitTime ?? TimeOfDay.now(),
                            );
                            if (time != null) setState(() => _exitTime = time);
                          },
                          borderRadius: BorderRadius.circular(14),
                          child: Container(
                            padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 14),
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
                                    Text(
                                      'Exit Time',
                                      style: GoogleFonts.poppins(
                                        fontSize: 10.5,
                                        color: const Color(0xFF64748B),
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      _exitTime?.format(context) ?? '--',
                                      style: GoogleFonts.outfit(
                                        fontWeight: FontWeight.w800,
                                        fontSize: 15,
                                        color: const Color(0xFF0F172A),
                                      ),
                                    ),
                                  ],
                                ),
                                const Icon(Icons.access_time_rounded,
                                    size: 20, color: Color(0xFF4F46E5)),
                              ],
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: InkWell(
                          onTap: () async {
                            final time = await showTimePicker(
                              context: context,
                              initialTime: _returnTime ?? TimeOfDay.now(),
                            );
                            if (time != null) {
                              setState(() {
                                _returnTime = time;
                                _isReturnable = true;
                              });
                            }
                          },
                          borderRadius: BorderRadius.circular(14),
                          child: Container(
                            padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 14),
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
                                    Text(
                                      'Return Time',
                                      style: GoogleFonts.poppins(
                                        fontSize: 10.5,
                                        color: const Color(0xFF64748B),
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      _returnTime?.format(context) ?? 'Optional',
                                      style: GoogleFonts.outfit(
                                        fontWeight: FontWeight.w800,
                                        fontSize: 15,
                                        color: _returnTime != null
                                            ? const Color(0xFF0F172A)
                                            : const Color(0xFF94A3B8),
                                      ),
                                    ),
                                  ],
                                ),
                                const Icon(Icons.history_toggle_off_rounded,
                                    size: 20, color: Color(0xFF10B981)),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: SafeArea(
        bottom: true,
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
          decoration: const BoxDecoration(
            color: Colors.white,
            border: Border(top: BorderSide(color: Color(0xFFE2E8F0))),
          ),
          child: SizedBox(
            width: double.infinity,
            height: 54,
            child: ElevatedButton.icon(
              onPressed: _isLoading ? null : _submit,
              icon: _isLoading
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                    )
                  : const Icon(Icons.qr_code_2_rounded, color: Colors.white),
              label: Text(
                _isLoading
                    ? 'Generating Pass & QR...'
                    : (isAdminOrSecurity
                        ? 'ISSUE GATE PASS & GENERATE QR'
                        : 'SUBMIT & GENERATE GATE PASS QR'),
                style: GoogleFonts.outfit(
                  color: Colors.white,
                  fontSize: 14.5,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 0.6,
                ),
              ),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF4F46E5),
                elevation: 0,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
            ),
          ),
        ),
      ),
    );
  }

  InputDecoration _fieldDeco() {
    return InputDecoration(
      filled: true,
      fillColor: const Color(0xFFF8FAFC),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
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
}
