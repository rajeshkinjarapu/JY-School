import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/api_service.dart';
import '../theme/app_theme.dart';

/// Front Office Setup — master data for enquiry types and visitor purposes.
class FrontOfficeSetupScreen extends StatefulWidget {
  const FrontOfficeSetupScreen({super.key, this.initialTab = 'ENQUIRY_TYPES'});

  /// 'ENQUIRY_TYPES' | 'VISITOR_PURPOSES'
  final String initialTab;

  @override
  State<FrontOfficeSetupScreen> createState() => _FrontOfficeSetupScreenState();
}

class _FrontOfficeSetupScreenState extends State<FrontOfficeSetupScreen> {
  late String _tab = widget.initialTab == 'VISITOR_PURPOSES'
      ? 'VISITOR_PURPOSES'
      : 'ENQUIRY_TYPES';
  bool _loading = true;
  List<Map<String, dynamic>> _items = [];

  String get _basePath => _tab == 'VISITOR_PURPOSES'
      ? '/api/front-office/visitor-purposes'
      : '/api/front-office/enquiry-types';

  String get _noun =>
      _tab == 'VISITOR_PURPOSES' ? 'visitor purpose' : 'enquiry type';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final res = await ApiService.get(_basePath);
    if (!mounted) return;
    final list = (res is Map && res['data'] is List) ? (res['data'] as List) : const [];
    setState(() {
      _items = list
          .whereType<Map>()
          .map((e) => Map<String, dynamic>.from(e))
          .toList();
      _loading = false;
    });
  }

  void _switchTab(String tab) {
    if (tab == _tab) return;
    setState(() {
      _tab = tab;
      _loading = true;
    });
    _load();
  }

  String _message(dynamic res, String fallback) {
    if (res is Map && res['message'] != null) {
      final msg = res['message'].toString().trim();
      if (msg.isNotEmpty) return msg;
    }
    return fallback;
  }

  Future<void> _openForm({Map<String, dynamic>? item}) async {
    final payload = await showModalBottomSheet<Map<String, dynamic>>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _SetupFormSheet(item: item, noun: _noun),
    );
    if (payload == null) return;

    final res = item == null
        ? await ApiService.post(_basePath, payload)
        : await ApiService.put('$_basePath/${item['id']}', payload);

    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(_message(res, item == null ? 'Created' : 'Updated'))),
    );
    await _load();
  }

  Future<void> _delete(Map<String, dynamic> item) async {
    final name = (item['name'] ?? 'this item').toString();
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
        title: Text('Delete item?',
            style: GoogleFonts.outfit(fontWeight: FontWeight.w800)),
        content: Text(
          '$name will be permanently removed.',
          style: GoogleFonts.poppins(fontSize: 13),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppColors.rose),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirm != true) return;

    final res = await ApiService.delete('$_basePath/${item['id']}');
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(_message(res, 'Deleted'))),
    );
    await _load();
  }

  Future<void> _toggle(Map<String, dynamic> item, bool value) async {
    final res = await ApiService.put(
      '$_basePath/${item['id']}',
      {...item, 'isActive': value},
    );
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(_message(res, value ? 'Activated' : 'Deactivated'))),
    );
    await _load();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Front Office Setup',
        subtitle: 'Master data',
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openForm(),
        backgroundColor: AppColors.indigo,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_rounded),
        label: Text('Add',
            style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
      ),
      body: Column(
        children: [
          _buildSegmented(),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _buildList(),
          ),
        ],
      ),
    );
  }

  Widget _buildSegmented() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 6),
      child: Container(
        padding: const EdgeInsets.all(4),
        decoration: BoxDecoration(
          color: const Color(0xFFE7EDF7),
          borderRadius: BorderRadius.circular(AppRadius.pill),
        ),
        child: Row(
          children: [
            _segment('Enquiry Types', 'ENQUIRY_TYPES'),
            _segment('Visitor Purposes', 'VISITOR_PURPOSES'),
          ],
        ),
      ),
    );
  }

  Widget _segment(String label, String tab) {
    final selected = _tab == tab;
    return Expanded(
      child: GestureDetector(
        onTap: () => _switchTab(tab),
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
    if (_items.isEmpty) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.list_alt_rounded, size: 42, color: AppColors.indigo),
            const SizedBox(height: 10),
            Text(
              'No ${_noun}s yet',
              style: GoogleFonts.outfit(
                  fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.ink),
            ),
            const SizedBox(height: 4),
            Text('Tap “Add” to create one.',
                style: GoogleFonts.poppins(fontSize: 12, color: AppColors.muted)),
          ],
        ),
      );
    }
    return ListView.builder(
      padding: EdgeInsets.fromLTRB(
          14, 8, 14, 90 + MediaQuery.of(context).padding.bottom),
      itemCount: _items.length,
      itemBuilder: (_, i) => _itemCard(_items[i]),
    );
  }

  Widget _itemCard(Map<String, dynamic> item) {
    final name = (item['name'] ?? '—').toString();
    final description = (item['description'] ?? '').toString().trim();
    final active = item['isActive'] == true;
    final color = active ? AppColors.emerald : AppColors.muted;

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: AppRadius.rMd,
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadow.card,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.outfit(
                      fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.ink),
                ),
              ),
              const SizedBox(width: 8),
              _pill(active ? 'Active' : 'Inactive', color),
            ],
          ),
          if (description.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(
              description,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.poppins(
                  fontSize: 11.5, color: AppColors.muted, fontWeight: FontWeight.w500),
            ),
          ],
          const SizedBox(height: 6),
          Row(
            children: [
              Switch(
                value: active,
                activeThumbColor: AppColors.emerald,
                onChanged: (v) => _toggle(item, v),
              ),
              const SizedBox(width: 2),
              Text(
                active ? 'Enabled' : 'Disabled',
                style: GoogleFonts.outfit(
                    fontSize: 11.5, fontWeight: FontWeight.w600, color: AppColors.muted),
              ),
              const Spacer(),
              IconButton(
                tooltip: 'Edit',
                onPressed: () => _openForm(item: item),
                icon: const Icon(Icons.edit_rounded, color: AppColors.indigo),
              ),
              IconButton(
                tooltip: 'Delete',
                onPressed: () => _delete(item),
                icon: const Icon(Icons.delete_outline_rounded, color: AppColors.rose),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _pill(String text, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Text(
        text,
        style: GoogleFonts.outfit(
            fontSize: 10, fontWeight: FontWeight.w800, color: color),
      ),
    );
  }
}

/// Bottom-sheet form used to create / edit a master-data entry.
class _SetupFormSheet extends StatefulWidget {
  const _SetupFormSheet({this.item, required this.noun});

  final Map<String, dynamic>? item;
  final String noun;

  @override
  State<_SetupFormSheet> createState() => _SetupFormSheetState();
}

class _SetupFormSheetState extends State<_SetupFormSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _name;
  late final TextEditingController _description;
  late bool _active;

  bool get _editing => widget.item != null;

  @override
  void initState() {
    super.initState();
    final item = widget.item;
    _name = TextEditingController(text: item?['name']?.toString() ?? '');
    _description =
        TextEditingController(text: item?['description']?.toString() ?? '');
    _active = item == null ? true : item['isActive'] == true;
  }

  @override
  void dispose() {
    _name.dispose();
    _description.dispose();
    super.dispose();
  }

  void _submit() {
    if (!_formKey.currentState!.validate()) return;
    Navigator.pop(context, {
      'name': _name.text.trim(),
      'description': _description.text.trim(),
      'isActive': _active,
    });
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
                Text(
                  '${_editing ? 'Edit' : 'Add'} ${widget.noun}',
                  style: GoogleFonts.outfit(
                      fontSize: 17, fontWeight: FontWeight.w800, color: AppColors.ink),
                ),
                const SizedBox(height: 2),
                Text(
                  'Master data used across the Front Office modules.',
                  style: GoogleFonts.poppins(fontSize: 12, color: AppColors.muted),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _name,
                  textCapitalization: TextCapitalization.words,
                  style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
                  validator: (v) => (v == null || v.trim().isEmpty)
                      ? 'Name is required'
                      : null,
                  decoration: _inputDecoration('Name', Icons.label_rounded),
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _description,
                  maxLines: 2,
                  style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
                  decoration: _inputDecoration('Description (optional)',
                      Icons.notes_rounded, alignLabelTop: true),
                ),
                const SizedBox(height: 8),
                SwitchListTile.adaptive(
                  value: _active,
                  activeThumbColor: AppColors.emerald,
                  contentPadding: EdgeInsets.zero,
                  title: Text(
                    'Active',
                    style: GoogleFonts.outfit(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w700,
                        color: AppColors.ink),
                  ),
                  subtitle: Text(
                    _active ? 'Visible and selectable' : 'Hidden from selection',
                    style: GoogleFonts.poppins(
                        fontSize: 11.5, color: AppColors.muted),
                  ),
                  onChanged: (v) => setState(() => _active = v),
                ),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.indigo,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: const RoundedRectangleBorder(
                          borderRadius: AppRadius.rMd),
                    ),
                    onPressed: _submit,
                    icon: const Icon(Icons.check_rounded),
                    label: Text(
                      _editing ? 'Update' : 'Create',
                      style: GoogleFonts.outfit(
                          fontSize: 14, fontWeight: FontWeight.w700),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  InputDecoration _inputDecoration(
    String label,
    IconData icon, {
    bool alignLabelTop = false,
  }) {
    return InputDecoration(
      labelText: label,
      alignLabelWithHint: alignLabelTop,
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
    );
  }
}
