import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/api_service.dart';
import '../widgets/custom_network_image.dart';

/// Campus Members — dedicated tab for the Security app.
/// Shows the full Students / Staff list with a minimal set of fields.
class CampusDirectoryScreen extends StatefulWidget {
  const CampusDirectoryScreen({super.key});

  @override
  State<CampusDirectoryScreen> createState() => _CampusDirectoryScreenState();
}

class _CampusDirectoryScreenState extends State<CampusDirectoryScreen> {
  static const Color _bg = Color(0xFFF1F5FB);
  static const Color _ink = Color(0xFF0F172A);
  static const Color _muted = Color(0xFF64748B);
  static const Color _navy = Color(0xFF132A54);
  static const Color _navyBorder = Color(0xFF0B1F42);
  static const Color _teal = Color(0xFF0F766E);
  static const Color _indigo = Color(0xFF4F46E5);

  bool _loading = true;
  int _tab = 0;
  List<Map<String, dynamic>> _students = [];
  List<Map<String, dynamic>> _staff = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final results = await Future.wait([
      ApiService.getStudents(limit: 500),
      ApiService.getTeachers(limit: 500),
    ]);
    if (!mounted) return;

    final studentsRes = results[0];
    final staffRes = results[1];

    List<Map<String, dynamic>> parse(dynamic res) {
      if (res is Map && res['success'] == true && res['data'] is List) {
        return (res['data'] as List)
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .toList();
      }
      return <Map<String, dynamic>>[];
    }

    setState(() {
      _students = parse(studentsRes);
      _staff = parse(staffRes);
      _loading = false;
    });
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
              'Students & Staff · JY School',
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
                      child: _tab == 0 ? _buildStudentList() : _buildStaffList(),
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
          _segButton('Students', _students.length, 0),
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

  Widget _buildStudentList() {
    if (_students.isEmpty) {
      return _emptyBox('No students found', Icons.groups_rounded, _indigo);
    }
    return ListView.separated(
      padding: const EdgeInsets.only(top: 4, bottom: 12),
      itemCount: _students.length,
      separatorBuilder: (_, __) => const SizedBox(height: 8),
      itemBuilder: (context, i) {
        final st = _students[i];
        final user = (st['user'] ?? const {}) as Map;
        final cls = (st['class'] ?? const {}) as Map;
        final String name = (user['name'] ?? 'Student').toString();
        final String photo = (user['photoUrl'] ?? '').toString();
        final String rollNo = (st['rollNo'] ?? '—').toString();
        final String classLabel = cls.isEmpty
            ? 'No Class'
            : '${cls['name'] ?? ''} - ${cls['section'] ?? ''}';
        return _directoryRow(
          name: name,
          photo: photo,
          idLabel: 'ID: $rollNo',
          rightChip: classLabel,
          accent: _indigo,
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
        return _directoryRow(
          name: name,
          photo: photo,
          idLabel: 'ID: $empId',
          rightChip: designation,
          accent: _teal,
          subText: 'JY School',
        );
      },
    );
  }

  Widget _directoryRow({
    required String name,
    required String photo,
    required String idLabel,
    required String rightChip,
    required Color accent,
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
}
