import 'dart:io';

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:uuid/uuid.dart';

import '../services/security_ops_service.dart';
import '../theme/app_theme.dart';
import 'security_badge_screen.dart';

/// Visitor Management — offline-first check-in / badge / check-out for the
/// Security gate officer (Security_Officer_App_Plan.md §4.3).
class SecurityVisitorScreen extends StatefulWidget {
  const SecurityVisitorScreen({super.key});

  @override
  State<SecurityVisitorScreen> createState() => _SecurityVisitorScreenState();
}

class _SecurityVisitorScreenState extends State<SecurityVisitorScreen> {
  bool _loading = true;
  bool _showInsideOnly = true;
  List<VisitorEntry> _visitors = [];
  String _gate = SecurityOpsService.gates.first;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final visitors = await SecurityOpsService.loadVisitors();
    final gate = await SecurityOpsService.loadActiveGate();
    if (!mounted) return;
    setState(() {
      _visitors = visitors;
      _gate = gate;
      _loading = false;
    });
  }

  List<VisitorEntry> get _visible =>
      _showInsideOnly ? _visitors.where((v) => v.isInside).toList() : _visitors;

  int get _insideCount => _visitors.where((v) => v.isInside).length;

  int get _todayCount {
    final now = DateTime.now();
    return _visitors
        .where((v) =>
            v.checkedInAt.year == now.year &&
            v.checkedInAt.month == now.month &&
            v.checkedInAt.day == now.day)
        .length;
  }

  Future<void> _openForm() async {
    final created = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _VisitorFormSheet(gate: _gate),
    );
    if (created == true) {
      await _load();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Visitor checked in · Host notified')),
        );
      }
    }
  }

  Future<void> _checkOut(VisitorEntry v) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: AppRadius.rMd),
        title: Text('Check out visitor?',
            style: GoogleFonts.outfit(fontWeight: FontWeight.w800)),
        content: Text(
          '${v.name} will be marked as left campus.',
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
    await SecurityOpsService.checkOutVisitor(v.id);
    await _load();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('${v.name} checked out')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Visitor Management',
        subtitle: 'Check-in · Badge · Check-out',
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: _gateChip(),
          ),
        ],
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

  Widget _gateChip() {
    return PopupMenuButton<String>(
      initialValue: _gate,
      onSelected: (g) async {
        await SecurityOpsService.saveActiveGate(g);
        if (mounted) setState(() => _gate = g);
      },
      itemBuilder: (_) => SecurityOpsService.gates
          .map((g) => PopupMenuItem(value: g, child: Text(g)))
          .toList(),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.14),
          borderRadius: BorderRadius.circular(AppRadius.pill),
          border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.sensor_door_rounded, color: Colors.white, size: 15),
            const SizedBox(width: 5),
            Text(
              _gate,
              style: GoogleFonts.poppins(
                color: Colors.white,
                fontSize: 11.5,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStats() {
    final tiles = [
      _VisitorStat('Inside', _insideCount, Icons.groups_rounded, AppColors.emerald),
      _VisitorStat('Today', _todayCount, Icons.today_rounded, AppColors.indigo),
      _VisitorStat('Total', _visitors.length, Icons.history_rounded, AppColors.amber),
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

  Widget _statTile(_VisitorStat d) {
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
              style: GoogleFonts.outfit(
                  fontSize: 11.5, fontWeight: FontWeight.w600, color: AppColors.muted)),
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
            _segment('Inside (${_insideCount})', true),
            _segment('All (${_visitors.length})', false),
          ],
        ),
      ),
    );
  }

  Widget _segment(String label, bool insideOnly) {
    final selected = _showInsideOnly == insideOnly;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _showInsideOnly = insideOnly),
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
    final list = _visible;
    if (list.isEmpty) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.how_to_reg_rounded, size: 42, color: AppColors.teal),
            const SizedBox(height: 10),
            Text(
              _showInsideOnly ? 'No visitors inside' : 'No visitor records yet',
              style: GoogleFonts.outfit(
                  fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.ink),
            ),
            const SizedBox(height: 4),
            Text('Tap “New Visitor” to record a check-in.',
                style: GoogleFonts.poppins(fontSize: 12, color: AppColors.muted)),
          ],
        ),
      );
    }
    return ListView.builder(
      padding: EdgeInsets.fromLTRB(
          14, 4, 14, 90 + MediaQuery.of(context).padding.bottom),
      itemCount: list.length,
      itemBuilder: (_, i) => _visitorCard(list[i]),
    );
  }

  Widget _visitorCard(VisitorEntry v) {
    final inside = v.isInside;
    final color = inside ? AppColors.emerald : AppColors.muted;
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
          _avatar(v),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(v.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                        fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.ink)),
                const SizedBox(height: 3),
                Text('${v.purpose}  •  Host: ${v.host}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.poppins(
                        fontSize: 11.5, color: AppColors.muted, fontWeight: FontWeight.w500)),
                const SizedBox(height: 6),
                Row(
                  children: [
                    _pill(v.gate, AppColors.indigo),
                    const SizedBox(width: 6),
                    _pill(inside ? 'Inside' : 'Left', color),
                    const SizedBox(width: 6),
                    Flexible(
                      child: Text(
                        '${_fmtTime(v.checkedInAt)}${inside ? '' : ' → ${_fmtTime(v.checkedOutAt!)}'}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.outfit(
                            fontSize: 10.5, fontWeight: FontWeight.w600, color: AppColors.faded),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          IconButton(
            tooltip: 'Digital badge',
            onPressed: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => SecurityBadgeScreen(visitor: v)),
            ),
            icon: const Icon(Icons.badge_rounded, color: AppColors.indigo),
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

  Widget _avatar(VisitorEntry v) {
    final hasPhoto = v.photoPath != null && v.photoPath!.isNotEmpty;
    return Container(
      width: 46,
      height: 46,
      decoration: BoxDecoration(
        color: AppColors.indigoTint,
        borderRadius: BorderRadius.circular(14),
      ),
      clipBehavior: Clip.antiAlias,
      child: hasPhoto && !kIsWeb
          ? Image.file(File(v.photoPath!), fit: BoxFit.cover,
              errorBuilder: (_, __, ___) => _initials(v.name))
          : _initials(v.name),
    );
  }

  Widget _initials(String name) {
    final parts = name.trim().split(RegExp(r'\s+'));
    final initials = parts.take(2).map((p) => p.isEmpty ? '' : p[0]).join();
    return Center(
      child: Text(
        initials.toUpperCase(),
        style: GoogleFonts.outfit(
            fontSize: 16, fontWeight: FontWeight.w800, color: AppColors.indigo),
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

  String _fmtTime(DateTime d) {
    final local = d.toLocal();
    final h = local.hour % 12 == 0 ? 12 : local.hour % 12;
    final m = local.minute.toString().padLeft(2, '0');
    return '$h:$m ${local.hour < 12 ? 'AM' : 'PM'}';
  }
}

class _VisitorStat {
  final String label;
  final int value;
  final IconData icon;
  final Color color;
  const _VisitorStat(this.label, this.value, this.icon, this.color);
}

/// Bottom-sheet form used to register a new visitor.
class _VisitorFormSheet extends StatefulWidget {
  const _VisitorFormSheet({required this.gate});

  final String gate;

  @override
  State<_VisitorFormSheet> createState() => _VisitorFormSheetState();
}

class _VisitorFormSheetState extends State<_VisitorFormSheet> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _purpose = TextEditingController();
  final _host = TextEditingController();
  late String _gate = widget.gate;
  String? _photoPath;
  bool _saving = false;

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _purpose.dispose();
    _host.dispose();
    super.dispose();
  }

  Future<void> _capture() async {
    try {
      final picker = ImagePicker();
      XFile? img;
      try {
        img = await picker.pickImage(source: ImageSource.camera, imageQuality: 55);
      } catch (_) {
        img = await picker.pickImage(source: ImageSource.gallery, imageQuality: 55);
      }
      if (img != null && mounted) {
        setState(() => _photoPath = img!.path);
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Camera unavailable on this device')),
        );
      }
    }
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    await SecurityOpsService.addVisitor(
      VisitorEntry(
        id: const Uuid().v4(),
        name: _name.text.trim(),
        phone: _phone.text.trim(),
        purpose: _purpose.text.trim().isEmpty ? 'General visit' : _purpose.text.trim(),
        host: _host.text.trim().isEmpty ? '—' : _host.text.trim(),
        gate: _gate,
        photoPath: _photoPath,
        checkedInAt: DateTime.now(),
      ),
    );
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
                        fontSize: 17, fontWeight: FontWeight.w800, color: AppColors.ink)),
                const SizedBox(height: 2),
                Text('Record the visitor and issue a badge.',
                    style: GoogleFonts.poppins(fontSize: 12, color: AppColors.muted)),
                const SizedBox(height: 16),
                Center(child: _photoPicker()),
                const SizedBox(height: 14),
                _field(_name, 'Full name', Icons.person_rounded, required: true),
                _field(_phone, 'Phone number', Icons.phone_rounded,
                    keyboard: TextInputType.phone),
                _field(_purpose, 'Purpose of visit', Icons.flag_rounded),
                _field(_host, 'Person to meet (host)', Icons.badge_rounded),
                const SizedBox(height: 4),
                _gateDropdown(),
                const SizedBox(height: 18),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.indigo,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: AppRadius.rMd),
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
    );
  }

  Widget _photoPicker() {
    return GestureDetector(
      onTap: _capture,
      child: Container(
        width: 84,
        height: 84,
        decoration: BoxDecoration(
          color: AppColors.indigoTint,
          shape: BoxShape.circle,
          border: Border.all(color: AppColors.indigo.withValues(alpha: 0.4), width: 2),
        ),
        clipBehavior: Clip.antiAlias,
        child: _photoPath != null && !kIsWeb
            ? Image.file(File(_photoPath!), fit: BoxFit.cover)
            : Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(Icons.photo_camera_rounded,
                      color: AppColors.indigo, size: 26),
                  const SizedBox(height: 2),
                  Text('Photo',
                      style: GoogleFonts.outfit(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          color: AppColors.indigo)),
                ],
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
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextFormField(
        controller: controller,
        keyboardType: keyboard,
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
          border: OutlineInputBorder(
            borderRadius: AppRadius.rMd,
            borderSide: const BorderSide(color: AppColors.border),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: AppRadius.rMd,
            borderSide: const BorderSide(color: AppColors.border),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: AppRadius.rMd,
            borderSide: const BorderSide(color: AppColors.indigo, width: 1.6),
          ),
        ),
      ),
    );
  }

  Widget _gateDropdown() {
    return DropdownButtonFormField<String>(
      initialValue: _gate,
      onChanged: (g) => setState(() => _gate = g ?? _gate),
      style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
      decoration: InputDecoration(
        labelText: 'Gate',
        labelStyle: GoogleFonts.poppins(fontSize: 12.5, color: AppColors.muted),
        prefixIcon: const Icon(Icons.sensor_door_rounded,
            size: 19, color: AppColors.indigo),
        filled: true,
        fillColor: const Color(0xFFF7F9FC),
        border: OutlineInputBorder(
          borderRadius: AppRadius.rMd,
          borderSide: const BorderSide(color: AppColors.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: AppRadius.rMd,
          borderSide: const BorderSide(color: AppColors.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: AppRadius.rMd,
          borderSide: const BorderSide(color: AppColors.indigo, width: 1.6),
        ),
      ),
      items: SecurityOpsService.gates
          .map((g) => DropdownMenuItem(value: g, child: Text(g)))
          .toList(),
    );
  }
}
