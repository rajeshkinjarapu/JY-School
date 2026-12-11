import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../config/branding.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';
import '../widgets/custom_network_image.dart';

// Palette sourced from the central design system (theme/app_theme.dart).
const Color _bg = AppColors.bg;
const Color _ink = AppColors.ink;
const Color _muted = AppColors.muted;
const Color _navy = AppColors.navy;
const Color _navyBorder = AppColors.navyDeep;
const Color _teal = AppColors.teal;
const Color _indigo = AppColors.indigo;

List<Map<String, dynamic>> _parseList(dynamic res) {
  if (res is Map && res['success'] == true && res['data'] is List) {
    return (res['data'] as List)
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();
  }
  return <Map<String, dynamic>>[];
}

/// Campus Members — dedicated tab for the Security app.
/// Students are browsed class-wise (class list → students of that class),
/// Staff are shown as a flat list. Only a minimal set of fields is shown.
class CampusDirectoryScreen extends StatefulWidget {
  const CampusDirectoryScreen({super.key});

  @override
  State<CampusDirectoryScreen> createState() => _CampusDirectoryScreenState();
}

class _CampusDirectoryScreenState extends State<CampusDirectoryScreen> {
  bool _loading = true;
  int _tab = 0;
  List<Map<String, dynamic>> _classes = [];
  List<Map<String, dynamic>> _staff = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final results = await Future.wait([
      ApiService.getClasses(),
      ApiService.getTeachers(limit: 500),
    ]);
    if (!mounted) return;

    setState(() {
      _classes = _parseList(results[0]);
      _staff = _parseList(results[1]);
      _loading = false;
    });
  }

  int get _studentCount {
    var total = 0;
    for (final c in _classes) {
      final cnt = (c['_count'] ?? const {}) as Map;
      total += int.tryParse('${cnt['students'] ?? 0}') ?? 0;
    }
    return total;
  }

  @override
  Widget build(BuildContext context) {
    final double s = (MediaQuery.of(context).size.width / 392.0).clamp(0.82, 1.04);

    return Scaffold(
      backgroundColor: _bg,
      appBar: AppBar(
        backgroundColor: _navy,
        surfaceTintColor: _navy,
        elevation: 0,
        iconTheme: const IconThemeData(color: Colors.white),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Campus Members',
              style: GoogleFonts.outfit(
                color: Colors.white,
                fontWeight: FontWeight.w800,
                fontSize: 18,
              ),
            ),
            Text(
              'Students & Staff · ${Branding.schoolShortName}',
              style: GoogleFonts.poppins(
                color: const Color(0xFFB6C2DE),
                fontSize: 11,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(height: 1, color: _navyBorder),
        ),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: () async {
                setState(() => _loading = true);
                await _load();
              },
              color: _navy,
              child: Column(
                children: [
                  Padding(
                    padding: EdgeInsets.fromLTRB(14 * s, 14 * s, 14 * s, 6 * s),
                    child: _buildSegment(s),
                  ),
                  Expanded(
                    child: Padding(
                      padding: EdgeInsets.fromLTRB(14 * s, 4 * s, 14 * s, 10),
                      child: _tab == 0 ? _buildClassList() : _buildStaffList(),
                    ),
                  ),
                ],
              ),
            ),
    );
  }

  Widget _buildSegment(double s) {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: const Color(0xFFE9EEF7),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        children: [
          _segButton('Students', _studentCount, 0),
          _segButton('Staff', _staff.length, 1),
        ],
      ),
    );
  }

  Widget _segButton(String label, int count, int index) {
    final bool selected = _tab == index;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _tab = index),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          padding: const EdgeInsets.symmetric(vertical: 9),
          decoration: BoxDecoration(
            color: selected ? Colors.white : Colors.transparent,
            borderRadius: BorderRadius.circular(11),
            boxShadow: selected
                ? [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.06),
                      blurRadius: 6,
                      offset: const Offset(0, 2),
                    ),
                  ]
                : null,
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                label,
                style: GoogleFonts.outfit(
                  color: selected ? _ink : _muted,
                  fontSize: 13,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(width: 6),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                decoration: BoxDecoration(
                  color: selected ? _navy.withOpacity(0.10) : const Color(0xFFD3DCEA),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  '$count',
                  style: GoogleFonts.outfit(
                    color: selected ? _navy : _muted,
                    fontSize: 10.5,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  /// Students tab — class wise list. Tapping a class opens its students.
  Widget _buildClassList() {
    if (_classes.isEmpty) {
      return _emptyBox('No classes found', Icons.meeting_room_rounded, _indigo);
    }
    return ListView.separated(
      padding: const EdgeInsets.only(top: 4, bottom: 12),
      itemCount: _classes.length,
      separatorBuilder: (_, __) => const SizedBox(height: 8),
      itemBuilder: (context, i) {
        final c = _classes[i];
        final String id = (c['id'] ?? '').toString();
        final String name = (c['name'] ?? 'Class').toString();
        final String section = (c['section'] ?? '').toString();
        final String label = section.isEmpty ? name : '$name - $section';
        final cnt = (c['_count'] ?? const {}) as Map;
        final int count = int.tryParse('${cnt['students'] ?? 0}') ?? 0;

        return Material(
          color: Colors.white,
          borderRadius: BorderRadius.circular(14),
          child: InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: id.isEmpty
                ? null
                : () => Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => ClassStudentsScreen(
                          classId: id,
                          classLabel: label,
                        ),
                      ),
                    ),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Row(
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      color: _indigo.withOpacity(0.10),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: _indigo.withOpacity(0.25)),
                    ),
                    child: const Icon(Icons.groups_rounded, color: _indigo, size: 21),
                  ),
                  const SizedBox(width: 11),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          label,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.outfit(
                            color: _ink,
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '$count ${count == 1 ? 'student' : 'students'}',
                          style: GoogleFonts.outfit(
                            color: _muted,
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  const Icon(Icons.chevron_right_rounded, color: Color(0xFF94A3B8), size: 22),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildStaffList() {
    if (_staff.isEmpty) {
      return _emptyBox('No staff found', Icons.badge_rounded, _teal);
    }
    return ListView.separated(
      padding: const EdgeInsets.only(top: 4, bottom: 12),
      itemCount: _staff.length,
      separatorBuilder: (_, __) => const SizedBox(height: 8),
      itemBuilder: (context, i) {
        final t = _staff[i];
        final user = (t['user'] ?? const {}) as Map;
        final String name = (user['name'] ?? 'Staff').toString();
        final String photo = (user['photoUrl'] ?? '').toString();
        final String empId = (t['employeeId'] ?? '—').toString();
        final String designation =
            (t['designation'] ?? t['specialization'] ?? 'Teacher').toString();
        return _memberRow(
          name: name,
          photo: photo,
          idLabel: 'ID: $empId',
          rightChip: designation,
          accent: _teal,
          subText: Branding.schoolShortName,
        );
      },
    );
  }
}

/// Students of a single class, opened from the class list.
class ClassStudentsScreen extends StatefulWidget {
  const ClassStudentsScreen({
    super.key,
    required this.classId,
    required this.classLabel,
  });

  final String classId;
  final String classLabel;

  @override
  State<ClassStudentsScreen> createState() => _ClassStudentsScreenState();
}

class _ClassStudentsScreenState extends State<ClassStudentsScreen> {
  bool _loading = true;
  List<Map<String, dynamic>> _students = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final res = await ApiService.getStudents(classId: widget.classId, limit: 500);
    if (!mounted) return;
    setState(() {
      _students = _parseList(res);
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _bg,
      appBar: AppBar(
        backgroundColor: _navy,
        surfaceTintColor: _navy,
        elevation: 0,
        iconTheme: const IconThemeData(color: Colors.white),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              widget.classLabel,
              style: GoogleFonts.outfit(
                color: Colors.white,
                fontWeight: FontWeight.w800,
                fontSize: 18,
              ),
            ),
            Text(
              _loading ? 'Students' : '${_students.length} students',
              style: GoogleFonts.poppins(
                color: const Color(0xFFB6C2DE),
                fontSize: 11,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(height: 1, color: _navyBorder),
        ),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: () async {
                setState(() => _loading = true);
                await _load();
              },
              color: _navy,
              child: _students.isEmpty
                  ? Padding(
                      padding: const EdgeInsets.fromLTRB(14, 10, 14, 10),
                      child: _emptyBox('No students in this class',
                          Icons.person_search_rounded, _indigo),
                    )
                  : ListView.separated(
                      padding: const EdgeInsets.fromLTRB(14, 10, 14, 16),
                      itemCount: _students.length,
                      separatorBuilder: (_, __) => const SizedBox(height: 8),
                      itemBuilder: (context, i) {
                        final st = _students[i];
                        final user = (st['user'] ?? const {}) as Map;
                        final String name = (user['name'] ?? 'Student').toString();
                        final String photo = (user['photoUrl'] ?? '').toString();
                        final String rollNo = (st['rollNo'] ?? '—').toString();
                        return _memberRow(
                          name: name,
                          photo: photo,
                          idLabel: 'ID: $rollNo',
                          accent: _indigo,
                        );
                      },
                    ),
            ),
    );
  }
}

Widget _memberRow({
  required String name,
  required String photo,
  required String idLabel,
  required Color accent,
  String? rightChip,
  String? subText,
}) {
  return Container(
    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(14),
      border: Border.all(color: const Color(0xFFE2E8F0)),
    ),
    child: Row(
      children: [
        Container(
          width: 42,
          height: 42,
          decoration: BoxDecoration(
            color: accent.withOpacity(0.10),
            shape: BoxShape.circle,
            border: Border.all(color: accent.withOpacity(0.30)),
          ),
          child: ClipOval(
            child: _avatar(photo, 22, accent.withOpacity(0.10), accent),
          ),
        ),
        const SizedBox(width: 11),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                name,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.outfit(
                  color: _ink,
                  fontSize: 13.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                idLabel,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.outfit(
                  color: _muted,
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                ),
              ),
              if (subText != null) ...[
                const SizedBox(height: 1),
                Text(
                  subText,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.outfit(
                    color: const Color(0xFF94A3B8),
                    fontSize: 10.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ],
          ),
        ),
        if (rightChip != null) ...[
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
            decoration: BoxDecoration(
              color: accent.withOpacity(0.10),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Text(
              rightChip,
              style: GoogleFonts.outfit(
                color: accent,
                fontSize: 10.5,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
        ],
      ],
    ),
  );
}

Widget _avatar(String url, double iconSize, Color bg, Color fg) {
  if (url.isNotEmpty && url != 'null' && url != 'undefined') {
    return CustomNetworkImage(
      ApiService.getImageUrl(url),
      fit: BoxFit.cover,
      headers: const {'ngrok-skip-browser-warning': '69420'},
      errorBuilder: (c, e, st) => Container(
        color: bg,
        child: Icon(Icons.person_rounded, color: fg, size: iconSize),
      ),
    );
  }
  return Container(
    color: bg,
    child: Icon(Icons.person_rounded, color: fg, size: iconSize),
  );
}

Widget _emptyBox(String text, IconData icon, Color color) {
  return Container(
    width: double.infinity,
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      border: Border.all(color: const Color(0xFFE2E8F0)),
    ),
    child: Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Icon(icon, color: color, size: 34),
        const SizedBox(height: 8),
        Text(
          text,
          style: GoogleFonts.outfit(
            color: _muted,
            fontSize: 13,
            fontWeight: FontWeight.w600,
          ),
        ),
      ],
    ),
  );
}
