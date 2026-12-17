import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../services/api_service.dart';

class MarkStaffAttendanceScreen extends StatefulWidget {
  const MarkStaffAttendanceScreen({super.key});

  @override
  State<MarkStaffAttendanceScreen> createState() =>
      _MarkStaffAttendanceScreenState();
}

class _MarkStaffAttendanceScreenState extends State<MarkStaffAttendanceScreen> {
  DateTime _selectedDate = DateTime.now();
  bool _isLoading = true;
  bool _isSaving = false;
  bool _hasExistingRecords = false;
  String? _errorMessage;
  String _searchQuery = '';
  final TextEditingController _searchController = TextEditingController();

  List<dynamic> _teachers = [];
  // Map of teacherId -> Status String (PRESENT / ABSENT / LEAVE / HALF_DAY)
  final Map<String, String> _attendanceMap = {};
  // Map of teacherId -> Notes TextEditingController
  final Map<String, TextEditingController> _notesControllers = {};

  @override
  void initState() {
    super.initState();
    _fetchData();
  }

  @override
  void dispose() {
    _searchController.dispose();
    for (var ctrl in _notesControllers.values) {
      ctrl.dispose();
    }
    super.dispose();
  }

  String _extractYmd(dynamic rawDate) {
    if (rawDate == null) return '';
    final str = rawDate.toString();
    if (str.contains('T00:00:00')) {
      return str.split('T').first;
    }
    final parsed = DateTime.tryParse(str);
    if (parsed != null) {
      return DateFormat('yyyy-MM-dd').format(parsed.toLocal());
    }
    return str.split('T').first;
  }

  String _normalizeStatus(dynamic rawStatus) {
    final upper = (rawStatus ?? 'PRESENT').toString().toUpperCase().trim();
    if (upper == 'LATE') return 'LEAVE';
    if (upper == 'PRESENT' ||
        upper == 'ABSENT' ||
        upper == 'LEAVE' ||
        upper == 'HALF_DAY') {
      return upper;
    }
    return 'PRESENT';
  }

  Future<void> _fetchData() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
      _hasExistingRecords = false;
    });

    try {
      final dateStr = DateFormat('yyyy-MM-dd').format(_selectedDate);

      final results = await Future.wait([
        ApiService.getTeachers(),
        ApiService.getTeacherAttendance(
          month: _selectedDate.month,
          year: _selectedDate.year,
        ),
      ]);

      final teachersRes = results[0];
      final attendanceRes = results[1];

      if (teachersRes['success']) {
        _teachers = teachersRes['data'] is List
            ? List<dynamic>.from(teachersRes['data'])
            : <dynamic>[];

        // Initialize all to PRESENT by default
        for (var t in _teachers) {
          final tId = t['id'].toString();
          _attendanceMap[tId] = 'PRESENT';
          if (!_notesControllers.containsKey(tId)) {
            _notesControllers[tId] = TextEditingController();
          } else {
            _notesControllers[tId]!.text = '';
          }
        }

        // Apply only attendance records matching the selected calendar date
        bool foundForDate = false;
        if (attendanceRes['success']) {
          final List<dynamic> records = attendanceRes['data'] ?? [];
          for (var r in records) {
            if (r is! Map) continue;
            if (_extractYmd(r['date']) != dateStr) continue;
            final tId = r['teacherId']?.toString();
            if (tId != null && _attendanceMap.containsKey(tId)) {
              foundForDate = true;
              _attendanceMap[tId] = _normalizeStatus(r['status']);
              _notesControllers[tId]!.text = r['note']?.toString() ?? '';
            }
          }
        }

        setState(() {
          _hasExistingRecords = foundForDate;
          _isLoading = false;
        });
      } else {
        setState(() {
          _errorMessage = teachersRes['message'] ?? 'Failed to load staff list';
          _isLoading = false;
        });
      }
    } catch (e) {
      setState(() {
        _errorMessage = 'An error occurred: $e';
        _isLoading = false;
      });
    }
  }

  Future<void> _selectDate(BuildContext context) async {
    final DateTime? picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime(2020),
      lastDate: DateTime.now(),
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: Color(0xFF6366F1), // header background color
              onPrimary: Colors.white, // header text color
              onSurface: Colors.black, // body text color
            ),
          ),
          child: child!,
        );
      },
    );
    if (picked != null && picked != _selectedDate) {
      setState(() {
        _selectedDate = picked;
      });
      _fetchData();
    }
  }

  Future<void> _saveAttendance() async {
    setState(() => _isSaving = true);

    final records = _teachers.map((t) {
      final tId = t['id'].toString();
      return {
        'teacherId': tId,
        'status': _attendanceMap[tId],
        'note': _notesControllers[tId]!.text.trim()
      };
    }).toList();

    final payload = {
      'date': DateFormat('yyyy-MM-dd').format(_selectedDate),
      'records': records,
    };

    final res = await ApiService.bulkMarkTeacherAttendance(payload);

    setState(() => _isSaving = false);

    if (mounted) {
      if (res['success']) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Staff attendance saved successfully!'), backgroundColor: Colors.green),
        );
        Navigator.pop(context);
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(res['message'] ?? 'Failed to save'), backgroundColor: Colors.red),
        );
      }
    }
  }

  Widget _buildStatusToggle(String tId, String status, String label, Color color) {
    final isSelected = _attendanceMap[tId] == status;
    return Expanded(
      child: GestureDetector(
        onTap: () {
          setState(() {
            _attendanceMap[tId] = status;
          });
        },
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          padding: const EdgeInsets.symmetric(vertical: 10),
          margin: const EdgeInsets.symmetric(horizontal: 4),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: isSelected ? color : Colors.white,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: isSelected ? color : Colors.grey.shade300, width: 1.5),
            boxShadow: isSelected 
                ? [BoxShadow(color: color.withOpacity(0.35), blurRadius: 8, offset: const Offset(0, 4))] 
                : [],
          ),
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              label,
              style: GoogleFonts.outfit(
                fontSize: 13,
                fontWeight: isSelected ? FontWeight.bold : FontWeight.w600,
                color: isSelected ? Colors.white : Colors.grey.shade500,
              ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final dateStr = DateFormat('EEE, MMM d, yyyy').format(_selectedDate);
    final q = _searchQuery.trim().toLowerCase();
    final filteredTeachers = q.isEmpty
        ? _teachers
        : _teachers.where((t) {
            final name = (t['user']?['name'] ?? '').toString().toLowerCase();
            final empId = (t['employeeId'] ?? '').toString().toLowerCase();
            return name.contains(q) || empId.contains(q);
          }).toList();

    int presentCount = 0;
    int absentCount = 0;
    int leaveCount = 0;
    int halfDayCount = 0;
    for (final t in _teachers) {
      final st = _attendanceMap[t['id'].toString()] ?? 'PRESENT';
      if (st == 'PRESENT') {
        presentCount++;
      } else if (st == 'ABSENT') {
        absentCount++;
      } else if (st == 'LEAVE') {
        leaveCount++;
      } else if (st == 'HALF_DAY') {
        halfDayCount++;
      }
    }

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FE),
      appBar: AppBar(
        title: Text(
          'Mark Staff Attendance',
          style: GoogleFonts.outfit(
            fontWeight: FontWeight.bold,
            fontSize: 20,
            color: Colors.white,
          ),
        ),
        iconTheme: const IconThemeData(color: Colors.white),
        backgroundColor: Colors.transparent,
        elevation: 0,
        actions: [
          if (!_isLoading && _teachers.isNotEmpty)
            TextButton.icon(
              onPressed: () {
                setState(() {
                  for (final t in _teachers) {
                    _attendanceMap[t['id'].toString()] = 'PRESENT';
                  }
                });
              },
              icon: const Icon(Icons.done_all_rounded, color: Colors.white, size: 18),
              label: Text(
                'All Present',
                style: GoogleFonts.poppins(
                  color: Colors.white,
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
        ],
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF0E2666), Color(0xFF0B1F54), Color(0xFF081742)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
        ),
      ),
      body: Column(
        children: [
          // Date selector & quick search bar
          Container(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
            decoration: BoxDecoration(
              color: Colors.white,
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF0E2666).withOpacity(0.06),
                  blurRadius: 12,
                  offset: const Offset(0, 5),
                )
              ],
              borderRadius: const BorderRadius.only(
                bottomLeft: Radius.circular(20),
                bottomRight: Radius.circular(20),
              ),
            ),
            child: Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Text(
                              'Selected Date',
                              style: GoogleFonts.poppins(
                                color: const Color(0xFF64748B),
                                fontSize: 11,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                            const SizedBox(width: 8),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 2,
                              ),
                              decoration: BoxDecoration(
                                color: _hasExistingRecords
                                    ? const Color(0xFFDCFCE7)
                                    : const Color(0xFFFEF3C7),
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Text(
                                _hasExistingRecords ? 'Saved' : 'Not Saved',
                                style: GoogleFonts.poppins(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w600,
                                  color: _hasExistingRecords
                                      ? const Color(0xFF15803D)
                                      : const Color(0xFFB45309),
                                ),
                              ),
                            ),
                          ],
                        ),
                        Text(
                          dateStr,
                          style: GoogleFonts.outfit(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                            color: const Color(0xFF1E293B),
                          ),
                        ),
                      ],
                    ),
                    ElevatedButton.icon(
                      onPressed: () => _selectDate(context),
                      icon: const Icon(Icons.calendar_month_rounded, size: 17),
                      label: Text(
                        'Change',
                        style: GoogleFonts.poppins(
                          fontWeight: FontWeight.w600,
                          fontSize: 12,
                        ),
                      ),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFFEEF2FF),
                        foregroundColor: const Color(0xFF0E2666),
                        elevation: 0,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 10,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _searchController,
                  onChanged: (v) => setState(() => _searchQuery = v),
                  decoration: InputDecoration(
                    hintText: 'Search staff by name or ID...',
                    hintStyle: GoogleFonts.poppins(
                      fontSize: 12,
                      color: const Color(0xFF94A3B8),
                    ),
                    prefixIcon: const Icon(
                      Icons.search_rounded,
                      size: 18,
                      color: Color(0xFF64748B),
                    ),
                    suffixIcon: _searchQuery.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.close_rounded, size: 18),
                            onPressed: () {
                              _searchController.clear();
                              setState(() => _searchQuery = '');
                            },
                          )
                        : null,
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 10,
                    ),
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                    ),
                  ),
                  style: GoogleFonts.poppins(fontSize: 13),
                ),
                if (!_isLoading && _teachers.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      _buildCountChip('Present: $presentCount', const Color(0xFF10B981)),
                      _buildCountChip('Absent: $absentCount', const Color(0xFFF43F5E)),
                      _buildCountChip('Leave: $leaveCount', const Color(0xFFF59E0B)),
                      _buildCountChip('Half: $halfDayCount', const Color(0xFF3B82F6)),
                    ],
                  ),
                ],
              ],
            ),
          ),

          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : _errorMessage != null
                    ? Center(
                        child: Text(
                          _errorMessage!,
                          style: const TextStyle(color: Colors.red),
                        ),
                      )
                    : filteredTeachers.isEmpty
                        ? Center(
                            child: Text(
                              'No staff found',
                              style: GoogleFonts.poppins(),
                            ),
                          )
                        : ListView.builder(
                            padding: const EdgeInsets.all(14),
                            itemCount: filteredTeachers.length,
                            itemBuilder: (context, index) {
                              final t = filteredTeachers[index];
                              final tId = t['id'].toString();
                              final name =
                                  t['user'] != null ? t['user']['name'] : 'Unknown';
                              final empId = t['employeeId'] ?? 'N/A';
                              final isAbsentOrLeave =
                                  _attendanceMap[tId] != 'PRESENT';

                              return Container(
                                margin: const EdgeInsets.only(bottom: 12),
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  borderRadius: BorderRadius.circular(18),
                                  border: Border.all(
                                    color: const Color(0xFFE2E8F0),
                                  ),
                                  boxShadow: [
                                    BoxShadow(
                                      color: const Color(0xFF0E2666)
                                          .withOpacity(0.04),
                                      blurRadius: 10,
                                      offset: const Offset(0, 4),
                                    )
                                  ],
                                ),
                                child: Padding(
                                  padding: const EdgeInsets.all(14),
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        children: [
                                          Container(
                                            width: 44,
                                            height: 44,
                                            decoration: BoxDecoration(
                                              gradient: const LinearGradient(
                                                colors: [
                                                  Color(0xFF0E2666),
                                                  Color(0xFF2563EB)
                                                ],
                                                begin: Alignment.topLeft,
                                                end: Alignment.bottomRight,
                                              ),
                                              borderRadius:
                                                  BorderRadius.circular(12),
                                            ),
                                            alignment: Alignment.center,
                                            child: Text(
                                              name.isNotEmpty
                                                  ? name[0].toUpperCase()
                                                  : 'S',
                                              style: GoogleFonts.outfit(
                                                color: Colors.white,
                                                fontSize: 18,
                                                fontWeight: FontWeight.bold,
                                              ),
                                            ),
                                          ),
                                          const SizedBox(width: 12),
                                          Expanded(
                                            child: Column(
                                              crossAxisAlignment:
                                                  CrossAxisAlignment.start,
                                              children: [
                                                Text(
                                                  name,
                                                  style: GoogleFonts.outfit(
                                                    fontWeight: FontWeight.bold,
                                                    fontSize: 16,
                                                    color: const Color(
                                                        0xFF1E293B),
                                                  ),
                                                ),
                                                const SizedBox(height: 2),
                                                Text(
                                                  'EMP ID: $empId',
                                                  style: GoogleFonts.poppins(
                                                    color: const Color(
                                                        0xFF64748B),
                                                    fontSize: 11.5,
                                                    fontWeight: FontWeight.w500,
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 14),
                                      Row(
                                        mainAxisAlignment:
                                            MainAxisAlignment.spaceBetween,
                                        children: [
                                          _buildStatusToggle(
                                            tId,
                                            'PRESENT',
                                            'Present',
                                            const Color(0xFF10B981),
                                          ),
                                          _buildStatusToggle(
                                            tId,
                                            'ABSENT',
                                            'Absent',
                                            const Color(0xFFF43F5E),
                                          ),
                                          _buildStatusToggle(
                                            tId,
                                            'LEAVE',
                                            'Leave',
                                            const Color(0xFFF59E0B),
                                          ),
                                          _buildStatusToggle(
                                            tId,
                                            'HALF_DAY',
                                            'Half Day',
                                            const Color(0xFF3B82F6),
                                          ),
                                        ],
                                      ),
                                      if (isAbsentOrLeave) ...[
                                        const SizedBox(height: 10),
                                        TextField(
                                          controller: _notesControllers[tId],
                                          decoration: InputDecoration(
                                            hintText: 'Reason / Note (Optional)',
                                            hintStyle:
                                                GoogleFonts.poppins(fontSize: 12),
                                            isDense: true,
                                            contentPadding:
                                                const EdgeInsets.symmetric(
                                              horizontal: 12,
                                              vertical: 10,
                                            ),
                                            filled: true,
                                            fillColor: const Color(0xFFF8FAFC),
                                            border: OutlineInputBorder(
                                              borderRadius:
                                                  BorderRadius.circular(10),
                                              borderSide: BorderSide.none,
                                            ),
                                          ),
                                          style:
                                              GoogleFonts.poppins(fontSize: 13),
                                        ),
                                      ]
                                    ],
                                  ),
                                ),
                              );
                            },
                          ),
          ),

          if (!_isLoading && _teachers.isNotEmpty)
            Container(
              decoration: BoxDecoration(
                color: Colors.white,
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.06),
                    blurRadius: 12,
                    offset: const Offset(0, -4),
                  )
                ],
              ),
              child: SafeArea(
                bottom: true,
                top: false,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
                  child: Container(
                    width: double.infinity,
                    height: 52,
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFF0E2666), Color(0xFF2563EB)],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                      borderRadius: BorderRadius.circular(16),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF0E2666).withOpacity(0.32),
                          blurRadius: 12,
                          offset: const Offset(0, 6),
                        )
                      ],
                    ),
                    child: ElevatedButton.icon(
                      onPressed: _isSaving ? null : _saveAttendance,
                      icon: _isSaving
                          ? const SizedBox()
                          : const Icon(
                              Icons.check_circle_rounded,
                              color: Colors.white,
                              size: 20,
                            ),
                      label: _isSaving
                          ? const SizedBox(
                              width: 22,
                              height: 22,
                              child: CircularProgressIndicator(
                                color: Colors.white,
                                strokeWidth: 2,
                              ),
                            )
                          : Text(
                              'Save Staff Attendance',
                              style: GoogleFonts.outfit(
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                                color: Colors.white,
                              ),
                            ),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.transparent,
                        shadowColor: Colors.transparent,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildCountChip(String label, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: color.withOpacity(0.25)),
      ),
      child: Text(
        label,
        style: GoogleFonts.poppins(
          fontSize: 10.5,
          fontWeight: FontWeight.w600,
          color: color,
        ),
      ),
    );
  }
}
