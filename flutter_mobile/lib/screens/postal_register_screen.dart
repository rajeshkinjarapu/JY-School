import 'dart:async';

import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/api_service.dart';
import '../theme/app_theme.dart';

/// Front Office — Postal Register.
/// Inward (received) and outward (dispatched) postal entries.
class PostalRegisterScreen extends StatefulWidget {
  const PostalRegisterScreen({super.key, this.initialTab = 'RECEIVE'});
  final String initialTab; // 'RECEIVE' | 'DISPATCH'

  @override
  State<PostalRegisterScreen> createState() => _PostalRegisterScreenState();
}

class _PostalRegisterScreenState extends State<PostalRegisterScreen> {
  final TextEditingController _searchCtrl = TextEditingController();
  Timer? _debounce;

  late String _activeType =
      widget.initialTab == 'DISPATCH' ? 'DISPATCH' : 'RECEIVE';
  bool _loading = true;
  bool _loadingMore = false;
  List<dynamic> _items = [];
  int _page = 1;
  int _totalPages = 1;

  @override
  void initState() {
    super.initState();
    _fetch(reset: true);
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _searchCtrl.dispose();
    super.dispose();
  }

  bool get _hasMore => _page < _totalPages;

  String _endpoint() {
    final buf = StringBuffer(
        '/api/front-office/postal?page=$_page&limit=20&type=$_activeType');
    final q = _searchCtrl.text.trim();
    if (q.isNotEmpty) {
      buf.write('&search=${Uri.encodeQueryComponent(q)}');
    }
    return buf.toString();
  }

  Future<void> _fetch({bool reset = false}) async {
    if (reset) {
      setState(() {
        _loading = true;
        _page = 1;
      });
    } else {
      setState(() => _loadingMore = true);
    }
    final res = await ApiService.get(_endpoint());
    if (!mounted) return;
    final items =
        (res is Map && res['data'] is List) ? (res['data'] as List) : [];
    var totalPages = 1;
    if (res is Map && res['pagination'] is Map) {
      final p = res['pagination'] as Map;
      totalPages = int.tryParse('${p['totalPages'] ?? 1}') ?? 1;
    }
    setState(() {
      _items = reset ? items : [..._items, ...items];
      _totalPages = totalPages;
      _loading = false;
      _loadingMore = false;
    });
  }

  Future<void> _refresh() => _fetch(reset: true);

  Future<void> _loadMore() async {
    if (_loadingMore || !_hasMore) return;
    setState(() => _page += 1);
    await _fetch();
  }

  void _onSearchChanged(String _) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 400), () {
      _fetch(reset: true);
    });
  }

  void _selectType(String type) {
    if (_activeType == type) return;
    setState(() => _activeType = type);
    _fetch(reset: true);
  }

  Future<void> _openForm([Map<String, dynamic>? existing]) async {
    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _PostalFormSheet(type: _activeType, existing: existing),
    );
    if (saved == true) {
      await _fetch(reset: true);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
              content: Text(existing == null
                  ? 'Postal entry added'
                  : 'Postal entry updated')),
        );
      }
    }
  }

  Future<void> _delete(Map<String, dynamic> entry) async {
    final id = '${entry['id'] ?? entry['_id'] ?? ''}';
    if (id.isEmpty) return;
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
        title: Text('Delete postal entry?',
            style: GoogleFonts.outfit(fontWeight: FontWeight.w800)),
        content: Text('This entry will be removed permanently.',
            style: GoogleFonts.poppins(fontSize: 13)),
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
    await ApiService.delete('/api/front-office/postal/$id');
    await _fetch(reset: true);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Postal entry deleted')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Postal Register',
        subtitle: 'Inward & outward',
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openForm(),
        backgroundColor: AppColors.indigo,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.markunread_mailbox_rounded),
        label: Text(
            _activeType == 'RECEIVE' ? 'New Inward' : 'New Outward',
            style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
      ),
      body: Column(
        children: [
          _buildSegmented(),
          _buildSearch(),
          Expanded(child: _buildBody()),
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
            _segment('Received', 'RECEIVE'),
            _segment('Dispatched', 'DISPATCH'),
          ],
        ),
      ),
    );
  }

  Widget _segment(String label, String type) {
    final selected = _activeType == type;
    return Expanded(
      child: GestureDetector(
        onTap: () => _selectType(type),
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

  Widget _buildSearch() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 6, 14, 8),
      child: TextField(
        controller: _searchCtrl,
        onChanged: _onSearchChanged,
        style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
        decoration: InputDecoration(
          hintText: 'Search by reference or name',
          hintStyle: GoogleFonts.poppins(fontSize: 13, color: AppColors.faded),
          prefixIcon: const Icon(Icons.search_rounded,
              size: 20, color: AppColors.indigo),
          filled: true,
          fillColor: Colors.white,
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

  Widget _buildBody() {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_items.isEmpty) {
      return RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          children: [
            SizedBox(height: MediaQuery.of(context).size.height * 0.18),
            Column(
              children: [
                const Icon(Icons.local_post_office_rounded,
                    size: 42, color: AppColors.teal),
                const SizedBox(height: 10),
                Text(
                    _activeType == 'RECEIVE'
                        ? 'No received post yet'
                        : 'No dispatched post yet',
                    style: GoogleFonts.outfit(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: AppColors.ink)),
                const SizedBox(height: 4),
                Text('Tap the button to add an entry.',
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
        itemCount: _items.length + (_hasMore ? 1 : 0),
        itemBuilder: (_, i) {
          if (i >= _items.length) return _loadMoreButton();
          return _postalCard(Map<String, dynamic>.from(_items[i] as Map));
        },
      ),
    );
  }

  Widget _loadMoreButton() {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Center(
        child: _loadingMore
            ? const SizedBox(
                width: 22,
                height: 22,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            : OutlinedButton.icon(
                onPressed: _loadMore,
                icon: const Icon(Icons.expand_more_rounded, size: 18),
                label: Text('Load more',
                    style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
              ),
      ),
    );
  }

  Widget _postalCard(Map<String, dynamic> p) {
    final type = '${p['type'] ?? _activeType}'.toUpperCase();
    final isReceive = type == 'RECEIVE';
    final color = isReceive ? AppColors.emerald : AppColors.amber;
    final referenceNo = '${p['referenceNo'] ?? ''}';
    final documentType = '${p['documentType'] ?? ''}';
    final fromTitle = '${p['fromTitle'] ?? ''}';
    final toTitle = '${p['toTitle'] ?? ''}';
    final title = documentType.isNotEmpty
        ? documentType
        : (referenceNo.isNotEmpty ? referenceNo : 'Postal entry');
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
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(
                isReceive
                    ? Icons.move_to_inbox_rounded
                    : Icons.outbox_rounded,
                color: color,
                size: 20),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: AppColors.ink)),
                if (referenceNo.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text('Ref: $referenceNo',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.poppins(
                          fontSize: 11.5,
                          color: AppColors.muted,
                          fontWeight: FontWeight.w500)),
                ],
                if (fromTitle.isNotEmpty || toTitle.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                      '${fromTitle.isEmpty ? '—' : fromTitle}  →  ${toTitle.isEmpty ? '—' : toTitle}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.poppins(
                          fontSize: 11.5,
                          color: AppColors.muted,
                          fontWeight: FontWeight.w500)),
                ],
                const SizedBox(height: 6),
                Row(
                  children: [
                    _pill(isReceive ? 'Inward' : 'Outward', color),
                    const SizedBox(width: 6),
                    Flexible(
                      child: Text(_fmtDate(p['postalDate']),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.outfit(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w600,
                              color: AppColors.faded)),
                    ),
                  ],
                ),
              ],
            ),
          ),
          PopupMenuButton<String>(
            icon: const Icon(Icons.more_vert_rounded, color: AppColors.muted),
            onSelected: (v) {
              if (v == 'edit') {
                _openForm(p);
              } else if (v == 'delete') {
                _delete(p);
              }
            },
            itemBuilder: (_) => const [
              PopupMenuItem(value: 'edit', child: Text('Edit')),
              PopupMenuItem(value: 'delete', child: Text('Delete')),
            ],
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
}

/// Bottom-sheet form used to add or edit a postal entry.
class _PostalFormSheet extends StatefulWidget {
  const _PostalFormSheet({required this.type, this.existing});

  final String type;
  final Map<String, dynamic>? existing;

  @override
  State<_PostalFormSheet> createState() => _PostalFormSheetState();
}

class _PostalFormSheetState extends State<_PostalFormSheet> {
  final _formKey = GlobalKey<FormState>();
  final _referenceNo = TextEditingController();
  final _fromTitle = TextEditingController();
  final _toTitle = TextEditingController();
  final _address = TextEditingController();
  final _documentType = TextEditingController();
  final _note = TextEditingController();
  DateTime? _postalDate;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final e = widget.existing;
    if (e != null) {
      _referenceNo.text = '${e['referenceNo'] ?? ''}';
      _fromTitle.text = '${e['fromTitle'] ?? ''}';
      _toTitle.text = '${e['toTitle'] ?? ''}';
      _address.text = '${e['address'] ?? ''}';
      _documentType.text = '${e['documentType'] ?? ''}';
      _note.text = '${e['note'] ?? ''}';
      _postalDate = DateTime.tryParse('${e['postalDate'] ?? ''}');
    }
  }

  @override
  void dispose() {
    _referenceNo.dispose();
    _fromTitle.dispose();
    _toTitle.dispose();
    _address.dispose();
    _documentType.dispose();
    _note.dispose();
    super.dispose();
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final date = await showDatePicker(
      context: context,
      initialDate: _postalDate ?? now,
      firstDate: DateTime(2015),
      lastDate: DateTime(2100),
    );
    if (date == null) return;
    setState(() => _postalDate = date);
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    final body = <String, dynamic>{
      'type': widget.type,
      'referenceNo': _referenceNo.text.trim(),
      'fromTitle': _fromTitle.text.trim(),
      'toTitle': _toTitle.text.trim(),
      'address': _address.text.trim(),
      'documentType': _documentType.text.trim(),
      'postalDate': _postalDate?.toIso8601String(),
      'note': _note.text.trim(),
    };
    final id = '${widget.existing?['id'] ?? widget.existing?['_id'] ?? ''}';
    if (widget.existing != null && id.isNotEmpty) {
      await ApiService.put('/api/front-office/postal/$id', body);
    } else {
      await ApiService.post('/api/front-office/postal', body);
    }
    if (mounted) Navigator.pop(context, true);
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    final isEdit = widget.existing != null;
    final isReceive = widget.type == 'RECEIVE';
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
                  Text(
                      isEdit
                          ? 'Edit Postal Entry'
                          : (isReceive ? 'New Inward Post' : 'New Outward Post'),
                      style: GoogleFonts.outfit(
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: AppColors.ink)),
                  const SizedBox(height: 2),
                  Text('Record the postal details.',
                      style:
                          GoogleFonts.poppins(fontSize: 12, color: AppColors.muted)),
                  const SizedBox(height: 16),
                  _field(_referenceNo, 'Reference no', Icons.tag_rounded,
                      required: true),
                  _field(_documentType, 'Document type', Icons.description_rounded),
                  _field(_fromTitle, 'From (title)', Icons.person_rounded),
                  _field(_toTitle, 'To (title)', Icons.person_outline_rounded),
                  _field(_address, 'Address', Icons.location_on_rounded,
                      maxLines: 2),
                  _dateField(),
                  const SizedBox(height: 12),
                  _field(_note, 'Note', Icons.notes_rounded, maxLines: 2),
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
                          : const Icon(Icons.save_rounded),
                      label: Text(_saving ? 'Saving…' : 'Save',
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
    int maxLines = 1,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextFormField(
        controller: controller,
        maxLines: maxLines,
        textCapitalization: TextCapitalization.words,
        style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
        validator: required
            ? (v) => (v == null || v.trim().isEmpty) ? '$label is required' : null
            : null,
        decoration: _inputDecor(label, icon),
      ),
    );
  }

  Widget _dateField() {
    return GestureDetector(
      onTap: _pickDate,
      child: InputDecorator(
        decoration: _inputDecor('Postal date', Icons.event_rounded),
        child: Text(
          _postalDate == null ? 'Select date' : _fmtDate(_postalDate),
          style: GoogleFonts.poppins(
            fontSize: 13.5,
            color: _postalDate == null ? AppColors.faded : AppColors.ink,
          ),
        ),
      ),
    );
  }

  InputDecoration _inputDecor(String label, IconData icon) {
    return InputDecoration(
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
    );
  }
}

String _fmtDate(dynamic raw) {
  final d = raw is DateTime ? raw : DateTime.tryParse('${raw ?? ''}');
  if (d == null) return '—';
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];
  return '${d.day.toString().padLeft(2, '0')} ${months[d.month - 1]} ${d.year}';
}

// ignore: unused_element
String _fmtTime(dynamic raw) {
  final d = raw is DateTime ? raw : DateTime.tryParse('${raw ?? ''}');
  if (d == null) return '';
  final local = d.toLocal();
  final h = local.hour % 12 == 0 ? 12 : local.hour % 12;
  final m = local.minute.toString().padLeft(2, '0');
  return '$h:$m ${local.hour < 12 ? 'AM' : 'PM'}';
}
