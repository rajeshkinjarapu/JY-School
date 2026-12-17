import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/api_service.dart';
import '../theme/app_theme.dart';

/// Front Office — Visitor Book.
/// Check-in / check-out log with live inside-camera stats.
class VisitorBookScreen extends StatefulWidget {
  const VisitorBookScreen({super.key});

  @override
  State<VisitorBookScreen> createState() => _VisitorBookScreenState();
}

class _VisitorBookScreenState extends State<VisitorBookScreen> {
  bool _loading = true;
  bool _insideOnly = true;
  List<dynamic> _visitors = [];
  Map<String, dynamic> _stats = {};

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final results = await Future.wait<dynamic>([
      ApiService.get('/api/front-office/visitors/stats'),
      ApiService.get(_listEndpoint()),
    ]);
    if (!mounted) return;
    final statsRes = results[0];
    final listRes = results[1];
    setState(() {
      _stats = (statsRes is Map && statsRes['data'] is Map)
          ? Map<String, dynamic>.from(statsRes['data'] as Map)
          : {};
      _visitors = (listRes is Map && listRes['data'] is List)
          ? (listRes['data'] as List)
          : [];
      _loading = false;
    });
  }

  String _listEndpoint() {
    final status = _insideOnly ? '&status=INSIDE' : '';
    return '/api/front-office/visitors?page=1&limit=20$status';
  }

  Future<void> _refresh() => _load();

  int _stat(String key) {
    final v = _stats[key];
    if (v is int) return v;
    if (v is num) return v.toInt();
    return int.tryParse('${v ?? ''}') ?? 0;
  }

  Future<void> _openForm() async {
    final created = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const _VisitorFormSheet(),
    );
    if (created == true) {
      await _load();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Visitor checked in')),
        );
      }
    }
  }

  Future<void> _checkOut(dynamic raw) async {
    final v = Map<String, dynamic>.from(raw as Map);
    final name = '${v['name'] ?? 'Visitor'}';
    final id = '${v['id'] ?? v['_id'] ?? ''}';
    if (id.isEmpty) return;
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
        title: Text('Check out visitor?',
            style: GoogleFonts.outfit(fontWeight: FontWeight.w800)),
        content: Text(
          '$name will be marked as left campus.',
          style: GoogleFonts.poppins(fontSize: 13),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppColors.emerald),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Check Out'),
          ),
        ],
      ),
    );
    if (confirm != true) return;
    await ApiService.patch('/api/front-office/visitors/$id/checkout', {});
    await _load();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('$name checked out')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Visitor Book',
        subtitle: 'Check-in & check-out',
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _openForm,
        backgroundColor: AppColors.indigo,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.person_add_alt_1_rounded),
        label: Text('New Visitor',
            style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : Column(
              children: [
                _buildStats(),
                _buildSegmented(),
                Expanded(child: _buildList()),
              ],
            ),
    );
  }

  Widget _buildStats() {
    final tiles = [
      _StatTile('Inside', _stat('inside'), Icons.groups_rounded, AppColors.emerald),
      _StatTile('Checked out today', _stat('checkedOutToday'),
          Icons.logout_rounded, AppColors.indigo),
      _StatTile('Total today', _stat('totalToday'), Icons.today_rounded,
          AppColors.amber),
    ];
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 6),
      child: Row(
        children: [
          for (var i = 0; i < tiles.length; i++) ...[
            if (i > 0) const SizedBox(width: 10),
            Expanded(child: _statTile(tiles[i])),
          ],
        ],
      ),
    );
  }

  Widget _statTile(_StatTile d) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadow.tinted(d.color),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(d.icon, color: d.color, size: 20),
          const SizedBox(height: 8),
          Text('${d.value}',
              style: GoogleFonts.outfit(
                  fontSize: 20, fontWeight: FontWeight.w800, color: AppColors.ink)),
          Text(d.label,
              maxLines: 2,
              style: GoogleFonts.outfit(
                  fontSize: 11, fontWeight: FontWeight.w600, color: AppColors.muted)),
        ],
      ),
    );
  }

  Widget _buildSegmented() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 8, 14, 6),
      child: Container(
        padding: const EdgeInsets.all(4),
        decoration: BoxDecoration(
          color: const Color(0xFFE7EDF7),
          borderRadius: BorderRadius.circular(AppRadius.pill),
        ),
        child: Row(
          children: [
            _segment('Inside', true),
            _segment('All', false),
          ],
        ),
      ),
    );
  }

  Widget _segment(String label, bool insideOnly) {
    final selected = _insideOnly == insideOnly;
    return Expanded(
      child: GestureDetector(
        onTap: () {
          if (_insideOnly == insideOnly) return;
          setState(() => _insideOnly = insideOnly);
          _load();
        },
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          padding: const EdgeInsets.symmetric(vertical: 9),
          decoration: BoxDecoration(
            color: selected ? Colors.white : Colors.transparent,
            borderRadius: BorderRadius.circular(AppRadius.pill),
            boxShadow: selected ? AppShadow.card : null,
          ),
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: GoogleFonts.outfit(
              fontSize: 12.5,
              fontWeight: FontWeight.w700,
              color: selected ? AppColors.navy : AppColors.muted,
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildList() {
    if (_visitors.isEmpty) {
      return RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          children: [
            SizedBox(height: MediaQuery.of(context).size.height * 0.18),
            Column(
              children: [
                const Icon(Icons.how_to_reg_rounded, size: 42, color: AppColors.teal),
                const SizedBox(height: 10),
                Text(
                  _insideOnly ? 'No visitors inside' : 'No visitor records yet',
                  style: GoogleFonts.outfit(
                      fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.ink),
                ),
                const SizedBox(height: 4),
                Text('Tap "New Visitor" to record a check-in.',
                    style: GoogleFonts.poppins(fontSize: 12, color: AppColors.muted)),
              ],
            ),
          ],
        ),
      );
    }
    return RefreshIndicator(
      onRefresh: _refresh,
      child: ListView.builder(
        padding: EdgeInsets.fromLTRB(
            14, 4, 14, 90 + MediaQuery.of(context).padding.bottom),
        itemCount: _visitors.length,
        itemBuilder: (_, i) => _visitorCard(_visitors[i]),
      ),
    );
  }

  Widget _visitorCard(dynamic raw) {
    final v = Map<String, dynamic>.from(raw as Map);
    final status = '${v['status'] ?? ''}'.toUpperCase();
    final inside = status == 'INSIDE';
    final color = inside ? AppColors.emerald : AppColors.muted;
    final gate = '${v['gate'] ?? ''}';
    final purpose = '${v['purpose'] ?? ''}';
    final host = '${v['host'] ?? ''}';
    final checkedInAt = v['checkedInAt'];
    final checkedOutAt = v['checkedOutAt'];
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadow.card,
      ),
      child: Row(
        children: [
          _initialsAvatar('${v['name'] ?? ''}'),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('${v['name'] ?? '—'}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: AppColors.ink)),
                const SizedBox(height: 3),
                Text(
                    [purpose, host].where((s) => s.isNotEmpty).join('  •  '),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.poppins(
                        fontSize: 11.5,
                        color: AppColors.muted,
                        fontWeight: FontWeight.w500)),
                const SizedBox(height: 6),
                Row(
                  children: [
                    if (gate.isNotEmpty) ...[
                      _pill(gate, AppColors.indigo),
                      const SizedBox(width: 6),
                    ],
                    _pill(inside ? 'Inside' : 'Checked out', color),
                    const SizedBox(width: 6),
                    Flexible(
                      child: Text(
                        '${_fmtTime(checkedInAt)}'
                        '${checkedOutAt != null && '$checkedOutAt'.isNotEmpty ? '  →  ${_fmtTime(checkedOutAt)}' : ''}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.outfit(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w600,
                            color: AppColors.faded),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          if (inside)
            IconButton(
              tooltip: 'Check out',
              onPressed: () => _checkOut(v),
              icon: const Icon(Icons.logout_rounded, color: AppColors.emerald),
            ),
        ],
      ),
    );
  }

  Widget _initialsAvatar(String name) {
    final parts = name.trim().split(RegExp(r'\s+'));
    final initials =
        parts.where((p) => p.isNotEmpty).take(2).map((p) => p[0]).join();
    return Container(
      width: 46,
      height: 46,
      decoration: BoxDecoration(
        color: AppColors.indigoTint,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Center(
        child: Text(
          initials.toUpperCase(),
          style: GoogleFonts.outfit(
              fontSize: 16, fontWeight: FontWeight.w800, color: AppColors.indigo),
        ),
      ),
    );
  }

  Widget _pill(String text, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Text(text,
          style: GoogleFonts.outfit(
              fontSize: 10, fontWeight: FontWeight.w800, color: color)),
    );
  }
}

class _StatTile {
  final String label;
  final int value;
  final IconData icon;
  final Color color;
  const _StatTile(this.label, this.value, this.icon, this.color);
}

/// Bottom-sheet form used to register a new visitor.
class _VisitorFormSheet extends StatefulWidget {
  const _VisitorFormSheet();

  @override
  State<_VisitorFormSheet> createState() => _VisitorFormSheetState();
}

class _VisitorFormSheetState extends State<_VisitorFormSheet> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _purpose = TextEditingController();
  final _host = TextEditingController();
  final _gate = TextEditingController(text: 'Main Gate');
  final _notes = TextEditingController();
  bool _saving = false;

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _purpose.dispose();
    _host.dispose();
    _gate.dispose();
    _notes.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    await ApiService.post('/api/front-office/visitors', {
      'name': _name.text.trim(),
      'phone': _phone.text.trim(),
      'purpose': _purpose.text.trim(),
      'host': _host.text.trim(),
      'gate': _gate.text.trim().isEmpty ? 'Main Gate' : _gate.text.trim(),
      'notes': _notes.text.trim(),
    });
    if (mounted) Navigator.pop(context, true);
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    return Padding(
      padding: EdgeInsets.only(bottom: bottomInset),
      child: Container(
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        padding: const EdgeInsets.fromLTRB(18, 12, 18, 18),
        child: SafeArea(
          top: false,
          child: Form(
            key: _formKey,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: AppColors.chipMuted,
                        borderRadius: BorderRadius.circular(AppRadius.pill),
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Text('New Visitor Check-in',
                      style: GoogleFonts.outfit(
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: AppColors.ink)),
                  const SizedBox(height: 2),
                  Text('Record the visitor details.',
                      style:
                          GoogleFonts.poppins(fontSize: 12, color: AppColors.muted)),
                  const SizedBox(height: 16),
                  _field(_name, 'Full name', Icons.person_rounded, required: true),
                  _field(_phone, 'Phone number', Icons.phone_rounded,
                      keyboard: TextInputType.phone),
                  _field(_purpose, 'Purpose of visit', Icons.flag_rounded),
                  _field(_host, 'Person to meet (host)', Icons.badge_rounded),
                  _field(_gate, 'Gate', Icons.sensor_door_rounded),
                  _field(_notes, 'Notes', Icons.notes_rounded, maxLines: 2),
                  const SizedBox(height: 8),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: AppColors.indigo,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: const RoundedRectangleBorder(
                            borderRadius: AppRadius.rMd),
                      ),
                      onPressed: _saving ? null : _submit,
                      icon: _saving
                          ? const SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(
                                  strokeWidth: 2, color: Colors.white),
                            )
                          : const Icon(Icons.how_to_reg_rounded),
                      label: Text(_saving ? 'Saving…' : 'Check In Visitor',
                          style: GoogleFonts.outfit(
                              fontSize: 14, fontWeight: FontWeight.w700)),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _field(
    TextEditingController controller,
    String label,
    IconData icon, {
    bool required = false,
    TextInputType? keyboard,
    int maxLines = 1,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextFormField(
        controller: controller,
        keyboardType: keyboard,
        maxLines: maxLines,
        textCapitalization: TextCapitalization.words,
        style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
        validator: required
            ? (v) => (v == null || v.trim().isEmpty) ? '$label is required' : null
            : null,
        decoration: InputDecoration(
          labelText: label,
          labelStyle: GoogleFonts.poppins(fontSize: 12.5, color: AppColors.muted),
          prefixIcon: Icon(icon, size: 19, color: AppColors.indigo),
          filled: true,
          fillColor: const Color(0xFFF7F9FC),
          border: const OutlineInputBorder(
            borderRadius: AppRadius.rMd,
            borderSide: BorderSide(color: AppColors.border),
          ),
          enabledBorder: const OutlineInputBorder(
            borderRadius: AppRadius.rMd,
            borderSide: BorderSide(color: AppColors.border),
          ),
          focusedBorder: const OutlineInputBorder(
            borderRadius: AppRadius.rMd,
            borderSide: BorderSide(color: AppColors.indigo, width: 1.6),
          ),
        ),
      ),
    );
  }
}

String _fmtDate(dynamic raw) {
  final d = DateTime.tryParse('${raw ?? ''}');
  if (d == null) return '—';
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];
  return '${d.day.toString().padLeft(2, '0')} ${months[d.month - 1]} ${d.year}';
}

String _fmtTime(dynamic raw) {
  final d = DateTime.tryParse('${raw ?? ''}');
  if (d == null) return '';
  final local = d.toLocal();
  final h = local.hour % 12 == 0 ? 12 : local.hour % 12;
  final m = local.minute.toString().padLeft(2, '0');
  return '$h:$m ${local.hour < 12 ? 'AM' : 'PM'}';
}

// ignore: unused_element
String _fmtDateTime(dynamic raw) {
  final d = DateTime.tryParse('${raw ?? ''}');
  if (d == null) return '—';
  return '${_fmtDate(d)}, ${_fmtTime(d)}';
}
