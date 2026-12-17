import 'dart:async';

import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/api_service.dart';
import '../theme/app_theme.dart';

/// Front Office — Phone Call Log.
/// Reception calls with type filters, add / edit / delete.
class PhoneCallLogScreen extends StatefulWidget {
  const PhoneCallLogScreen({super.key});

  @override
  State<PhoneCallLogScreen> createState() => _PhoneCallLogScreenState();
}

class _PhoneCallLogScreenState extends State<PhoneCallLogScreen> {
  final TextEditingController _searchCtrl = TextEditingController();
  Timer? _debounce;

  bool _loading = true;
  bool _loadingMore = false;
  List<dynamic> _calls = [];
  int _page = 1;
  int _totalPages = 1;
  String _callType = 'ALL';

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
    final buf = StringBuffer('/api/front-office/calls?page=$_page&limit=20');
    final q = _searchCtrl.text.trim();
    if (q.isNotEmpty) {
      buf.write('&search=${Uri.encodeQueryComponent(q)}');
    }
    if (_callType != 'ALL') {
      buf.write('&callType=$_callType');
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
      _calls = reset ? items : [..._calls, ...items];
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
    if (_callType == type) return;
    setState(() => _callType = type);
    _fetch(reset: true);
  }

  Future<void> _openForm([Map<String, dynamic>? existing]) async {
    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _CallFormSheet(existing: existing),
    );
    if (saved == true) {
      await _fetch(reset: true);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(existing == null ? 'Call logged' : 'Call updated')),
        );
      }
    }
  }

  Future<void> _delete(Map<String, dynamic> call) async {
    final id = '${call['id'] ?? call['_id'] ?? ''}';
    if (id.isEmpty) return;
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
        title: Text('Delete call log?',
            style: GoogleFonts.outfit(fontWeight: FontWeight.w800)),
        content: Text('This call record will be removed permanently.',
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
    await ApiService.delete('/api/front-office/calls/$id');
    await _fetch(reset: true);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Call log deleted')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Phone Call Log',
        subtitle: 'Reception calls',
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openForm(),
        backgroundColor: AppColors.indigo,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_ic_call_rounded),
        label: Text('Log Call',
            style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
      ),
      body: Column(
        children: [
          _buildSearch(),
          _buildFilters(),
          Expanded(child: _buildBody()),
        ],
      ),
    );
  }

  Widget _buildSearch() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 6),
      child: TextField(
        controller: _searchCtrl,
        onChanged: _onSearchChanged,
        style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
        decoration: InputDecoration(
          hintText: 'Search by name or phone',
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

  Widget _buildFilters() {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.fromLTRB(14, 6, 14, 8),
      child: Row(
        children: [
          _filterChip('All', 'ALL', AppColors.indigo),
          const SizedBox(width: 8),
          _filterChip('Incoming', 'INCOMING', AppColors.emerald),
          const SizedBox(width: 8),
          _filterChip('Outgoing', 'OUTGOING', AppColors.sky),
          const SizedBox(width: 8),
          _filterChip('Missed', 'MISSED', AppColors.rose),
        ],
      ),
    );
  }

  Widget _filterChip(String label, String value, Color color) {
    final selected = _callType == value;
    return GestureDetector(
      onTap: () => _selectType(value),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        decoration: BoxDecoration(
          color: selected ? color : Colors.white,
          borderRadius: BorderRadius.circular(AppRadius.pill),
          border: Border.all(
              color: selected ? color : AppColors.border),
          boxShadow: selected ? AppShadow.tinted(color) : null,
        ),
        child: Text(
          label,
          style: GoogleFonts.outfit(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: selected ? Colors.white : AppColors.muted,
          ),
        ),
      ),
    );
  }

  Widget _buildBody() {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_calls.isEmpty) {
      return RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          children: [
            SizedBox(height: MediaQuery.of(context).size.height * 0.18),
            Column(
              children: [
                const Icon(Icons.call_rounded, size: 42, color: AppColors.teal),
                const SizedBox(height: 10),
                Text('No call logs yet',
                    style: GoogleFonts.outfit(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: AppColors.ink)),
                const SizedBox(height: 4),
                Text('Tap "Log Call" to record a call.',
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
        itemCount: _calls.length + (_hasMore ? 1 : 0),
        itemBuilder: (_, i) {
          if (i >= _calls.length) return _loadMoreButton();
          return _callCard(Map<String, dynamic>.from(_calls[i] as Map));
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

  Widget _callCard(Map<String, dynamic> c) {
    final type = '${c['callType'] ?? ''}'.toUpperCase();
    final color = _typeColor(type);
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
            child: Icon(_typeIcon(type), color: color, size: 20),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('${c['name'] ?? '—'}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: AppColors.ink)),
                if ('${c['phone'] ?? ''}'.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text('${c['phone']}',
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
                    _pill(_typeLabel(type), color),
                    if ('${c['purpose'] ?? ''}'.isNotEmpty) ...[
                      const SizedBox(width: 6),
                      Flexible(
                        child: Text('${c['purpose']}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.poppins(
                                fontSize: 11,
                                color: AppColors.muted,
                                fontWeight: FontWeight.w500)),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 4),
                Text(_fmtDateTime(c['callDate']),
                    style: GoogleFonts.outfit(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w600,
                        color: AppColors.faded)),
              ],
            ),
          ),
          PopupMenuButton<String>(
            icon: const Icon(Icons.more_vert_rounded, color: AppColors.muted),
            onSelected: (v) {
              if (v == 'edit') {
                _openForm(c);
              } else if (v == 'delete') {
                _delete(c);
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

  Color _typeColor(String type) {
    switch (type) {
      case 'INCOMING':
        return AppColors.emerald;
      case 'OUTGOING':
        return AppColors.sky;
      case 'MISSED':
        return AppColors.rose;
      default:
        return AppColors.indigo;
    }
  }

  IconData _typeIcon(String type) {
    switch (type) {
      case 'INCOMING':
        return Icons.call_received_rounded;
      case 'OUTGOING':
        return Icons.call_made_rounded;
      case 'MISSED':
        return Icons.call_missed_rounded;
      default:
        return Icons.call_rounded;
    }
  }

  String _typeLabel(String type) {
    switch (type) {
      case 'INCOMING':
        return 'Incoming';
      case 'OUTGOING':
        return 'Outgoing';
      case 'MISSED':
        return 'Missed';
      default:
        return 'Call';
    }
  }
}

/// Bottom-sheet form used to add or edit a call log.
class _CallFormSheet extends StatefulWidget {
  const _CallFormSheet({this.existing});

  final Map<String, dynamic>? existing;

  @override
  State<_CallFormSheet> createState() => _CallFormSheetState();
}

class _CallFormSheetState extends State<_CallFormSheet> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _purpose = TextEditingController();
  final _duration = TextEditingController();
  final _note = TextEditingController();
  String _callType = 'INCOMING';
  DateTime? _callDate;
  DateTime? _followUpDate;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final e = widget.existing;
    if (e != null) {
      _name.text = '${e['name'] ?? ''}';
      _phone.text = '${e['phone'] ?? ''}';
      _purpose.text = '${e['purpose'] ?? ''}';
      _duration.text = '${e['callDuration'] ?? ''}';
      _note.text = '${e['note'] ?? ''}';
      final t = '${e['callType'] ?? ''}'.toUpperCase();
      if (t == 'INCOMING' || t == 'OUTGOING' || t == 'MISSED') _callType = t;
      _callDate = DateTime.tryParse('${e['callDate'] ?? ''}');
      _followUpDate = DateTime.tryParse('${e['followUpDate'] ?? ''}');
    }
  }

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _purpose.dispose();
    _duration.dispose();
    _note.dispose();
    super.dispose();
  }

  Future<void> _pickCallDate() async {
    final now = DateTime.now();
    final base = _callDate ?? now;
    final date = await showDatePicker(
      context: context,
      initialDate: base,
      firstDate: DateTime(2015),
      lastDate: DateTime(2100),
    );
    if (date == null || !mounted) return;
    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(base),
    );
    setState(() {
      _callDate = DateTime(date.year, date.month, date.day,
          time?.hour ?? base.hour, time?.minute ?? base.minute);
    });
  }

  Future<void> _pickFollowUpDate() async {
    final now = DateTime.now();
    final date = await showDatePicker(
      context: context,
      initialDate: _followUpDate ?? now,
      firstDate: DateTime(2015),
      lastDate: DateTime(2100),
    );
    if (date == null) return;
    setState(() => _followUpDate = date);
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    final body = <String, dynamic>{
      'name': _name.text.trim(),
      'phone': _phone.text.trim(),
      'callType': _callType,
      'purpose': _purpose.text.trim(),
      'callDuration': _duration.text.trim(),
      'callDate': _callDate?.toIso8601String(),
      'followUpDate': _followUpDate?.toIso8601String(),
      'note': _note.text.trim(),
    };
    final id = '${widget.existing?['id'] ?? widget.existing?['_id'] ?? ''}';
    if (widget.existing != null && id.isNotEmpty) {
      await ApiService.put('/api/front-office/calls/$id', body);
    } else {
      await ApiService.post('/api/front-office/calls', body);
    }
    if (mounted) Navigator.pop(context, true);
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    final isEdit = widget.existing != null;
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
                  Text(isEdit ? 'Edit Call Log' : 'Log a Call',
                      style: GoogleFonts.outfit(
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: AppColors.ink)),
                  const SizedBox(height: 2),
                  Text('Record the caller and call details.',
                      style:
                          GoogleFonts.poppins(fontSize: 12, color: AppColors.muted)),
                  const SizedBox(height: 16),
                  _field(_name, 'Name', Icons.person_rounded, required: true),
                  _field(_phone, 'Phone number', Icons.phone_rounded,
                      keyboard: TextInputType.phone),
                  _callTypeDropdown(),
                  const SizedBox(height: 12),
                  _field(_purpose, 'Purpose', Icons.flag_rounded),
                  _field(_duration, 'Call duration', Icons.timer_rounded),
                  _dateField('Call date', _callDate, _pickCallDate,
                      Icons.event_rounded),
                  const SizedBox(height: 12),
                  _dateField('Follow-up date', _followUpDate, _pickFollowUpDate,
                      Icons.event_available_rounded),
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

  Widget _callTypeDropdown() {
    return DropdownButtonFormField<String>(
      initialValue: _callType,
      onChanged: (v) => setState(() => _callType = v ?? _callType),
      style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
      decoration: _inputDecor('Call type', Icons.category_rounded),
      items: const [
        DropdownMenuItem(value: 'INCOMING', child: Text('Incoming')),
        DropdownMenuItem(value: 'OUTGOING', child: Text('Outgoing')),
        DropdownMenuItem(value: 'MISSED', child: Text('Missed')),
      ],
    );
  }

  Widget _dateField(
    String label,
    DateTime? value,
    VoidCallback onTap,
    IconData icon,
  ) {
    return GestureDetector(
      onTap: onTap,
      child: InputDecorator(
        decoration: _inputDecor(label, icon),
        child: Text(
          value == null
              ? 'Select date'
              : (label == 'Call date'
                  ? _fmtDateTime(value)
                  : _fmtDate(value)),
          style: GoogleFonts.poppins(
            fontSize: 13.5,
            color: value == null ? AppColors.faded : AppColors.ink,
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

String _fmtTime(dynamic raw) {
  final d = raw is DateTime ? raw : DateTime.tryParse('${raw ?? ''}');
  if (d == null) return '';
  final local = d.toLocal();
  final h = local.hour % 12 == 0 ? 12 : local.hour % 12;
  final m = local.minute.toString().padLeft(2, '0');
  return '$h:$m ${local.hour < 12 ? 'AM' : 'PM'}';
}

String _fmtDateTime(dynamic raw) {
  final d = raw is DateTime ? raw : DateTime.tryParse('${raw ?? ''}');
  if (d == null) return '—';
  return '${_fmtDate(d)}, ${_fmtTime(d)}';
}
