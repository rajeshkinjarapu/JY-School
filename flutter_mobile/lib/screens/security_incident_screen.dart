import 'dart:io';

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:uuid/uuid.dart';

import '../services/security_ops_service.dart';
import '../theme/app_theme.dart';

/// Incident Report — log campus incidents (photo + severity) for admin review.
/// Security_Officer_App_Plan.md §4.4 (Incident Report).
class SecurityIncidentScreen extends StatefulWidget {
  const SecurityIncidentScreen({super.key});

  @override
  State<SecurityIncidentScreen> createState() => _SecurityIncidentScreenState();
}

class _SecurityIncidentScreenState extends State<SecurityIncidentScreen> {
  bool _loading = true;
  List<IncidentEntry> _incidents = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final list = await SecurityOpsService.loadIncidents();
    if (!mounted) return;
    setState(() {
      _incidents = list;
      _loading = false;
    });
  }

  int get _highCount =>
      _incidents.where((i) => i.severity == IncidentSeverity.high).length;

  int get _weekCount {
    final since = DateTime.now().subtract(const Duration(days: 7));
    return _incidents.where((i) => i.createdAt.isAfter(since)).length;
  }

  Future<void> _openForm() async {
    final created = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const _IncidentFormSheet(),
    );
    if (created == true) {
      await _load();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Incident report submitted')),
        );
      }
    }
  }

  Color _severityColor(IncidentSeverity s) => switch (s) {
        IncidentSeverity.high => AppColors.rose,
        IncidentSeverity.medium => AppColors.amber,
        IncidentSeverity.low => AppColors.sky,
      };

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Incident Report',
        subtitle: 'Log & escalate campus incidents',
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _openForm,
        backgroundColor: AppColors.rose,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.report_rounded),
        label: Text('New Report',
            style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : Column(
              children: [
                _buildStats(),
                Expanded(child: _buildList()),
              ],
            ),
    );
  }

  Widget _buildStats() {
    final tiles = [
      _IncStat('Total', _incidents.length, Icons.receipt_long_rounded, AppColors.indigo),
      _IncStat('High', _highCount, Icons.priority_high_rounded, AppColors.rose),
      _IncStat('Last 7 days', _weekCount, Icons.date_range_rounded, AppColors.emerald),
    ];
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 8),
      child: Row(
        children: [
          for (var i = 0; i < tiles.length; i++) ...[
            if (i > 0) const SizedBox(width: 10),
            Expanded(
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(AppRadius.md),
                  border: Border.all(color: AppColors.border),
                  boxShadow: AppShadow.tinted(tiles[i].color),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(tiles[i].icon, color: tiles[i].color, size: 20),
                    const SizedBox(height: 8),
                    Text('${tiles[i].value}',
                        style: GoogleFonts.outfit(
                            fontSize: 20,
                            fontWeight: FontWeight.w800,
                            color: AppColors.ink)),
                    Text(tiles[i].label,
                        style: GoogleFonts.outfit(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                            color: AppColors.muted)),
                  ],
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildList() {
    if (_incidents.isEmpty) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.verified_user_rounded,
                size: 42, color: AppColors.emerald),
            const SizedBox(height: 10),
            Text('No incidents reported',
                style: GoogleFonts.outfit(
                    fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.ink)),
            const SizedBox(height: 4),
            Text('Campus is clear. Report anything unusual here.',
                style: GoogleFonts.poppins(fontSize: 12, color: AppColors.muted)),
          ],
        ),
      );
    }
    return ListView.builder(
      padding: EdgeInsets.fromLTRB(
          14, 4, 14, 90 + MediaQuery.of(context).padding.bottom),
      itemCount: _incidents.length,
      itemBuilder: (_, i) => _incidentCard(_incidents[i]),
    );
  }

  Widget _incidentCard(IncidentEntry e) {
    final color = _severityColor(e.severity);
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadow.card,
      ),
      child: Row(
        children: [
          Container(
            width: 5,
            height: 96,
            decoration: BoxDecoration(
              color: color,
              borderRadius: const BorderRadius.horizontal(
                  left: Radius.circular(AppRadius.md)),
            ),
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 12, 12, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(e.title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.outfit(
                                fontSize: 14,
                                fontWeight: FontWeight.w700,
                                color: AppColors.ink)),
                      ),
                      _pill(e.severity.label, color),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text('${e.category}  •  ${e.location}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.poppins(
                          fontSize: 11.5,
                          color: AppColors.muted,
                          fontWeight: FontWeight.w500)),
                  if (e.description.isNotEmpty) ...[
                    const SizedBox(height: 6),
                    Text(e.description,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.poppins(
                            fontSize: 12, color: AppColors.ink, height: 1.35)),
                  ],
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      const Icon(Icons.schedule_rounded,
                          size: 13, color: AppColors.faded),
                      const SizedBox(width: 4),
                      Text(_fmt(e.createdAt),
                          style: GoogleFonts.outfit(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w600,
                              color: AppColors.faded)),
                      const Spacer(),
                      if (e.photoPath != null && e.photoPath!.isNotEmpty && !kIsWeb)
                        ClipRRect(
                          borderRadius: BorderRadius.circular(8),
                          child: Image.file(File(e.photoPath!),
                              width: 34,
                              height: 34,
                              fit: BoxFit.cover,
                              errorBuilder: (_, __, ___) => const SizedBox.shrink()),
                        ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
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

  String _fmt(DateTime d) {
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    final l = d.toLocal();
    final h = l.hour % 12 == 0 ? 12 : l.hour % 12;
    final m = l.minute.toString().padLeft(2, '0');
    return '${l.day} ${months[l.month - 1]}, $h:$m ${l.hour < 12 ? 'AM' : 'PM'}';
  }
}

class _IncStat {
  final String label;
  final int value;
  final IconData icon;
  final Color color;
  const _IncStat(this.label, this.value, this.icon, this.color);
}

class _IncidentFormSheet extends StatefulWidget {
  const _IncidentFormSheet();

  @override
  State<_IncidentFormSheet> createState() => _IncidentFormSheetState();
}

class _IncidentFormSheetState extends State<_IncidentFormSheet> {
  final _formKey = GlobalKey<FormState>();
  final _title = TextEditingController();
  final _description = TextEditingController();
  final _location = TextEditingController();
  String _category = 'Security';
  IncidentSeverity _severity = IncidentSeverity.medium;
  String? _photoPath;
  bool _saving = false;

  static const List<String> _categories = [
    'Security',
    'Medical',
    'Maintenance',
    'Discipline',
    'Theft',
    'Fire',
    'Other',
  ];

  @override
  void dispose() {
    _title.dispose();
    _description.dispose();
    _location.dispose();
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
    await SecurityOpsService.addIncident(
      IncidentEntry(
        id: const Uuid().v4(),
        title: _title.text.trim(),
        category: _category,
        severity: _severity,
        description: _description.text.trim(),
        location: _location.text.trim().isEmpty ? 'Campus' : _location.text.trim(),
        photoPath: _photoPath,
        createdAt: DateTime.now(),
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
          child: SingleChildScrollView(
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
                  Text('Report an Incident',
                      style: GoogleFonts.outfit(
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: AppColors.ink)),
                  const SizedBox(height: 2),
                  Text('Submitted reports are sent to the admin.',
                      style: GoogleFonts.poppins(
                          fontSize: 12, color: AppColors.muted)),
                  const SizedBox(height: 16),
                  _severitySelector(),
                  const SizedBox(height: 12),
                  _field(_title, 'Incident title', Icons.title_rounded,
                      required: true),
                  _categoryDropdown(),
                  const SizedBox(height: 12),
                  _field(_location, 'Location / gate', Icons.location_on_rounded),
                  _field(_description, 'Description', Icons.notes_rounded,
                      maxLines: 4, required: true),
                  const SizedBox(height: 4),
                  _photoRow(),
                  const SizedBox(height: 18),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: AppColors.rose,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape:
                            RoundedRectangleBorder(borderRadius: AppRadius.rMd),
                      ),
                      onPressed: _saving ? null : _submit,
                      icon: _saving
                          ? const SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(
                                  strokeWidth: 2, color: Colors.white),
                            )
                          : const Icon(Icons.send_rounded),
                      label: Text(_saving ? 'Submitting…' : 'Submit Report',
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

  Widget _severitySelector() {
    final opts = IncidentSeverity.values;
    return Row(
      children: [
        for (final s in opts) ...[
          if (s != opts.first) const SizedBox(width: 8),
          Expanded(
            child: GestureDetector(
              onTap: () => setState(() => _severity = s),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 150),
                padding: const EdgeInsets.symmetric(vertical: 10),
                decoration: BoxDecoration(
                  color: _severity == s
                      ? _sevColor(s).withValues(alpha: 0.14)
                      : const Color(0xFFF7F9FC),
                  borderRadius: AppRadius.rSm,
                  border: Border.all(
                    color: _severity == s ? _sevColor(s) : AppColors.border,
                    width: 1.4,
                  ),
                ),
                child: Text(s.label,
                    textAlign: TextAlign.center,
                    style: GoogleFonts.outfit(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                        color: _severity == s ? _sevColor(s) : AppColors.muted)),
              ),
            ),
          ),
        ],
      ],
    );
  }

  Color _sevColor(IncidentSeverity s) => switch (s) {
        IncidentSeverity.high => AppColors.rose,
        IncidentSeverity.medium => AppColors.amber,
        IncidentSeverity.low => AppColors.sky,
      };

  Widget _photoRow() {
    return Row(
      children: [
        GestureDetector(
          onTap: _capture,
          child: Container(
            width: 64,
            height: 64,
            decoration: BoxDecoration(
              color: AppColors.indigoTint,
              borderRadius: AppRadius.rSm,
              border: Border.all(
                  color: AppColors.indigo.withValues(alpha: 0.4), width: 1.4),
            ),
            clipBehavior: Clip.antiAlias,
            child: _photoPath != null && !kIsWeb
                ? Image.file(File(_photoPath!), fit: BoxFit.cover)
                : const Icon(Icons.add_a_photo_rounded,
                    color: AppColors.indigo, size: 24),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Text(
            _photoPath == null
                ? 'Attach a photo (optional)'
                : 'Photo attached',
            style: GoogleFonts.poppins(
                fontSize: 12,
                color: AppColors.muted,
                fontWeight: FontWeight.w500),
          ),
        ),
      ],
    );
  }

  Widget _field(
    TextEditingController controller,
    String label,
    IconData icon, {
    bool required = false,
    int maxLines = 1,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextFormField(
        controller: controller,
        maxLines: maxLines,
        textCapitalization: TextCapitalization.sentences,
        style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
        validator: required
            ? (v) => (v == null || v.trim().isEmpty) ? '$label is required' : null
            : null,
        decoration: InputDecoration(
          labelText: label,
          alignLabelWithHint: maxLines > 1,
          labelStyle: GoogleFonts.poppins(fontSize: 12.5, color: AppColors.muted),
          prefixIcon: Icon(icon, size: 19, color: AppColors.rose),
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
            borderSide: const BorderSide(color: AppColors.rose, width: 1.6),
          ),
        ),
      ),
    );
  }

  Widget _categoryDropdown() {
    return DropdownButtonFormField<String>(
      initialValue: _category,
      onChanged: (v) => setState(() => _category = v ?? _category),
      style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
      decoration: InputDecoration(
        labelText: 'Category',
        labelStyle: GoogleFonts.poppins(fontSize: 12.5, color: AppColors.muted),
        prefixIcon:
            const Icon(Icons.category_rounded, size: 19, color: AppColors.rose),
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
          borderSide: const BorderSide(color: AppColors.rose, width: 1.6),
        ),
      ),
      items: _categories
          .map((c) => DropdownMenuItem(value: c, child: Text(c)))
          .toList(),
    );
  }
}
