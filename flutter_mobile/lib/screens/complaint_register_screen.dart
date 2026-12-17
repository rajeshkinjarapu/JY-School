import 'dart:async';

import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/api_service.dart';
import '../theme/app_theme.dart';

/// Complaint lifecycle states.
const List<String> _complaintStatuses = [
  'OPEN',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
];

/// Suggested complaint categories.
const List<String> _complaintTypes = [
  'ACADEMIC',
  'TRANSPORT',
  'FEE',
  'HOSTEL',
  'DISCIPLINE',
  'STAFF',
  'INFRASTRUCTURE',
  'OTHER',
];

Color _complaintStatusColor(String status) {
  switch (status.toUpperCase()) {
    case 'OPEN':
      return AppColors.rose;
    case 'IN_PROGRESS':
      return AppColors.amber;
    case 'RESOLVED':
      return AppColors.emerald;
    case 'CLOSED':
      return AppColors.muted;
    default:
      return AppColors.muted;
  }
}

String _titleCase(String value) {
  return value
      .split('_')
      .where((w) => w.isNotEmpty)
      .map((w) => '${w[0].toUpperCase()}${w.substring(1).toLowerCase()}')
      .join(' ');
}

String _formatDate(String? iso) {
  if (iso == null || iso.isEmpty) return '';
  final d = DateTime.tryParse(iso);
  if (d == null) return '';
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  final day = d.day.toString().padLeft(2, '0');
  return '$day ${months[d.month - 1]} ${d.year}';
}

String _toDateOnly(DateTime d) {
  final m = d.month.toString().padLeft(2, '0');
  final day = d.day.toString().padLeft(2, '0');
  return '${d.year}-$m-$day';
}

/// Complaint Register — front-office grievance logging with follow-up.
class ComplaintRegisterScreen extends StatefulWidget {
  const ComplaintRegisterScreen({super.key});

  @override
  State<ComplaintRegisterScreen> createState() => _ComplaintRegisterScreenState();
}

class _ComplaintRegisterScreenState extends State<ComplaintRegisterScreen> {
  static const int _pageSize = 20;

  final TextEditingController _searchCtrl = TextEditingController();
  Timer? _debounce;

  bool _loading = true;
  bool _loadingMore = false;
  List<dynamic> _items = [];
  int _page = 1;
  int _total = 0;
  String _status = 'ALL';

  @override
  void initState() {
    super.initState();
    _load(reset: true);
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _searchCtrl.dispose();
    super.dispose();
  }

  bool get _hasMore => _items.length < _total;

  String _endpoint(int page) {
    final params = <String, String>{
      'page': '$page',
      'limit': '$_pageSize',
    };
    final search = _searchCtrl.text.trim();
    if (search.isNotEmpty) params['search'] = search;
    if (_status != 'ALL') params['status'] = _status;
    final qs = params.entries
        .map((e) => '${e.key}=${Uri.encodeQueryComponent(e.value)}')
        .join('&');
    return '/api/front-office/complaints?$qs';
  }

  Future<void> _load({required bool reset}) async {
    if (reset) {
      setState(() {
        _loading = _items.isEmpty;
        _page = 1;
      });
    } else {
      if (_loadingMore || !_hasMore) return;
      setState(() => _loadingMore = true);
    }

    final page = reset ? 1 : _page + 1;
    dynamic res;
    try {
      res = await ApiService.get(_endpoint(page));
    } catch (_) {
      res = null;
    }
    if (!mounted) return;

    final list = (res is Map && res['data'] is List)
        ? (res['data'] as List)
        : <dynamic>[];

    int total;
    final pagination = (res is Map) ? res['pagination'] : null;
    if (pagination is Map && pagination['total'] is num) {
      total = (pagination['total'] as num).toInt();
    } else {
      total = reset ? list.length : _items.length + list.length;
    }

    setState(() {
      _loading = false;
      _loadingMore = false;
      _page = page;
      _total = total;
      _items = reset ? list : [..._items, ...list];
    });
  }

  void _onSearchChanged(String value) {
    setState(() {});
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 400), () => _load(reset: true));
  }

  Future<void> _openForm({Map? existing}) async {
    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _ComplaintFormSheet(existing: existing),
    );
    if (saved == true) {
      _snack(existing == null ? 'Complaint registered' : 'Complaint updated');
      await _load(reset: true);
    }
  }

  Future<void> _changeStatus(Map item) async {
    final id = item['id']?.toString();
    if (id == null || id.isEmpty) return;
    final current = (item['status'] ?? 'OPEN').toString().toUpperCase();
    final picked = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (_) => _StatusPickerSheet(
        title: 'Update status',
        current: current,
        options: _complaintStatuses,
        colorOf: _complaintStatusColor,
      ),
    );
    if (picked == null || picked == current) return;
    dynamic res;
    try {
      res = await ApiService.patch(
        '/api/front-office/complaints/$id/status',
        {'status': picked},
      );
    } catch (_) {
      res = null;
    }
    if (!mounted) return;
    if (!(res is Map && res['success'] != false)) {
      _snack('Failed to update status', error: true);
      return;
    }
    _snack('Status updated to ${_titleCase(picked)}');
    await _load(reset: true);
  }

  Future<void> _delete(Map item) async {
    final id = item['id']?.toString();
    if (id == null || id.isEmpty) return;
    final by = (item['complaintBy'] ?? 'this complaint').toString();
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: AppRadius.rMd),
        title: Text('Delete complaint?',
            style: GoogleFonts.outfit(fontWeight: FontWeight.w800)),
        content: Text(
          'The complaint by "$by" will be permanently removed.',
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
    dynamic res;
    try {
      res = await ApiService.delete('/api/front-office/complaints/$id');
    } catch (_) {
      res = null;
    }
    if (!mounted) return;
    if (!(res is Map && res['success'] != false)) {
      _snack('Failed to delete complaint', error: true);
      return;
    }
    _snack('Complaint deleted');
    await _load(reset: true);
  }

  void _snack(String message, {bool error = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: error ? AppColors.rose : AppColors.emerald,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Complaint Register',
        subtitle: 'Grievances & follow-up',
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openForm(),
        backgroundColor: AppColors.indigo,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.report_problem_rounded),
        label: Text('New Complaint',
            style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
      ),
      body: Column(
        children: [
          _buildSearch(),
          _buildStatusChips(),
          Expanded(child: _buildList()),
        ],
      ),
    );
  }

  Widget _buildSearch() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 6),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppRadius.md),
          border: Border.all(color: AppColors.border),
          boxShadow: AppShadow.card,
        ),
        child: TextField(
          controller: _searchCtrl,
          onChanged: _onSearchChanged,
          textInputAction: TextInputAction.search,
          onSubmitted: (_) => _load(reset: true),
          style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
          decoration: InputDecoration(
            hintText: 'Search complaints',
            hintStyle: GoogleFonts.poppins(fontSize: 13, color: AppColors.faded),
            prefixIcon: const Icon(Icons.search_rounded,
                color: AppColors.indigo, size: 20),
            suffixIcon: _searchCtrl.text.isEmpty
                ? null
                : IconButton(
                    icon: const Icon(Icons.close_rounded,
                        size: 18, color: AppColors.muted),
                    onPressed: () {
                      _searchCtrl.clear();
                      setState(() {});
                      _load(reset: true);
                    },
                  ),
            border: InputBorder.none,
            contentPadding:
                const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
          ),
        ),
      ),
    );
  }

  Widget _buildStatusChips() {
    final statuses = ['ALL', ..._complaintStatuses];
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 4, 14, 8),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: [
            for (var i = 0; i < statuses.length; i++) ...[
              if (i > 0) const SizedBox(width: 8),
              _statusChip(statuses[i]),
            ],
          ],
        ),
      ),
    );
  }

  Widget _statusChip(String value) {
    final selected = _status == value;
    final color =
        value == 'ALL' ? AppColors.indigo : _complaintStatusColor(value);
    final label = value == 'ALL' ? 'All' : _titleCase(value);
    return GestureDetector(
      onTap: () {
        if (_status == value) return;
        setState(() => _status = value);
        _load(reset: true);
      },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        decoration: BoxDecoration(
          color: selected ? color : Colors.white,
          borderRadius: BorderRadius.circular(AppRadius.pill),
          border: Border.all(color: selected ? color : AppColors.border),
          boxShadow: selected ? null : AppShadow.card,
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

  Widget _buildList() {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_items.isEmpty) {
      return _emptyState();
    }
    return RefreshIndicator(
      onRefresh: () => _load(reset: true),
      color: AppColors.indigo,
      child: ListView.builder(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: EdgeInsets.fromLTRB(
            14, 4, 14, 100 + MediaQuery.of(context).padding.bottom),
        itemCount: _items.length + (_hasMore ? 1 : 0),
        itemBuilder: (_, i) {
          if (i >= _items.length) return _loadMoreButton();
          final raw = _items[i];
          return _complaintCard(raw is Map ? raw : <String, dynamic>{});
        },
      ),
    );
  }

  Widget _emptyState() {
    return RefreshIndicator(
      onRefresh: () => _load(reset: true),
      color: AppColors.indigo,
      child: LayoutBuilder(
        builder: (context, constraints) => ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          children: [
            SizedBox(height: constraints.maxHeight * 0.22),
            const Icon(Icons.report_gmailerrorred_rounded,
                size: 42, color: AppColors.rose),
            const SizedBox(height: 10),
            Center(
              child: Text(
                'No complaints recorded',
                style: GoogleFonts.outfit(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: AppColors.ink),
              ),
            ),
            const SizedBox(height: 4),
            Center(
              child: Text(
                'Tap "New Complaint" to log a grievance.',
                style: GoogleFonts.poppins(fontSize: 12, color: AppColors.muted),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _loadMoreButton() {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 14),
      child: Center(
        child: _loadingMore
            ? const Padding(
                padding: EdgeInsets.all(8),
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            : FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.indigo,
                  foregroundColor: Colors.white,
                ),
                onPressed: () => _load(reset: false),
                icon: const Icon(Icons.expand_more_rounded, size: 18),
                label: Text('Load more',
                    style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
              ),
      ),
    );
  }

  Widget _complaintCard(Map item) {
    final by = (item['complaintBy'] ?? 'Unknown').toString();
    final phone = (item['phone'] ?? '').toString();
    final against = (item['against'] ?? '').toString();
    final type = (item['complaintType'] ?? '').toString();
    final status = (item['status'] ?? 'OPEN').toString().toUpperCase();
    final date = _formatDate(item['complaintDate']?.toString());

    final parts = <String>[];
    if (phone.isNotEmpty) parts.add(phone);
    if (against.isNotEmpty) parts.add('Against: $against');
    final subtitle = parts.join('  •  ');

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadow.card,
      ),
      child: InkWell(
        borderRadius: AppRadius.rMd,
        onTap: () => _openForm(existing: item),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _avatar(by),
                  const SizedBox(width: 11),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          by,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.outfit(
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                              color: AppColors.ink),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          subtitle.isEmpty ? '—' : subtitle,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.poppins(
                              fontSize: 11.5,
                              color: AppColors.muted,
                              fontWeight: FontWeight.w500),
                        ),
                      ],
                    ),
                  ),
                  PopupMenuButton<String>(
                    tooltip: 'More',
                    icon: const Icon(Icons.more_vert_rounded,
                        color: AppColors.muted, size: 20),
                    onSelected: (v) {
                      if (v == 'edit') {
                        _openForm(existing: item);
                      } else if (v == 'delete') {
                        _delete(item);
                      }
                    },
                    itemBuilder: (_) => const [
                      PopupMenuItem(value: 'edit', child: Text('Edit')),
                      PopupMenuItem(
                        value: 'delete',
                        child: Text('Delete',
                            style: TextStyle(color: AppColors.rose)),
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  _statusPill(status, () => _changeStatus(item)),
                  if (type.isNotEmpty) ...[
                    const SizedBox(width: 6),
                    _pill(_titleCase(type), AppColors.teal),
                  ],
                  const Spacer(),
                  if (date.isNotEmpty) ...[
                    const Icon(Icons.event_rounded,
                        size: 13, color: AppColors.faded),
                    const SizedBox(width: 4),
                    Text(
                      date,
                      style: GoogleFonts.outfit(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w600,
                          color: AppColors.faded),
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _avatar(String name) {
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

  Widget _statusPill(String status, VoidCallback onTap) {
    final color = _complaintStatusColor(status);
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppRadius.pill),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.12),
          borderRadius: BorderRadius.circular(AppRadius.pill),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              _titleCase(status),
              style: GoogleFonts.outfit(
                  fontSize: 10, fontWeight: FontWeight.w800, color: color),
            ),
            const SizedBox(width: 1),
            Icon(Icons.arrow_drop_down_rounded, size: 14, color: color),
          ],
        ),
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

/// Bottom-sheet form used to create or edit a complaint.
class _ComplaintFormSheet extends StatefulWidget {
  const _ComplaintFormSheet({this.existing});

  final Map? existing;

  @override
  State<_ComplaintFormSheet> createState() => _ComplaintFormSheetState();
}

class _ComplaintFormSheetState extends State<_ComplaintFormSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _complaintBy;
  late final TextEditingController _phone;
  late final TextEditingController _against;
  late final TextEditingController _description;
  late final TextEditingController _actionTaken;
  late final TextEditingController _assignedTo;

  String? _complaintType;
  String _status = 'OPEN';
  DateTime? _complaintDate;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final e = widget.existing;
    _complaintBy =
        TextEditingController(text: e?['complaintBy']?.toString() ?? '');
    _phone = TextEditingController(text: e?['phone']?.toString() ?? '');
    _against = TextEditingController(text: e?['against']?.toString() ?? '');
    _description =
        TextEditingController(text: e?['description']?.toString() ?? '');
    _actionTaken =
        TextEditingController(text: e?['actionTaken']?.toString() ?? '');
    _assignedTo =
        TextEditingController(text: e?['assignedTo']?.toString() ?? '');

    final type = e?['complaintType']?.toString();
    _complaintType =
        (type != null && _complaintTypes.contains(type)) ? type : null;
    final st = e?['status']?.toString().toUpperCase();
    _status = (st != null && _complaintStatuses.contains(st)) ? st : 'OPEN';
    _complaintDate = DateTime.tryParse(e?['complaintDate']?.toString() ?? '');
  }

  @override
  void dispose() {
    _complaintBy.dispose();
    _phone.dispose();
    _against.dispose();
    _description.dispose();
    _actionTaken.dispose();
    _assignedTo.dispose();
    super.dispose();
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _complaintDate ?? now,
      firstDate: DateTime(now.year - 3),
      lastDate: DateTime(now.year + 1),
    );
    if (picked != null) setState(() => _complaintDate = picked);
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);

    final body = <String, dynamic>{
      'complaintBy': _complaintBy.text.trim(),
      'phone': _phone.text.trim(),
      'against': _against.text.trim(),
      'description': _description.text.trim(),
      'actionTaken': _actionTaken.text.trim(),
      'assignedTo': _assignedTo.text.trim(),
      'status': _status,
    };
    if (_complaintType != null) body['complaintType'] = _complaintType;
    if (_complaintDate != null) {
      body['complaintDate'] = _toDateOnly(_complaintDate!);
    }

    final id = widget.existing?['id']?.toString();
    dynamic res;
    try {
      res = (id == null || id.isEmpty)
          ? await ApiService.post('/api/front-office/complaints', body)
          : await ApiService.put('/api/front-office/complaints/$id', body);
    } catch (_) {
      res = null;
    }
    if (!mounted) return;

    if (!(res is Map && res['success'] != false)) {
      setState(() => _saving = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
              (res is Map ? res['message']?.toString() : null) ??
                  'Failed to save complaint'),
          backgroundColor: AppColors.rose,
        ),
      );
      return;
    }
    Navigator.pop(context, true);
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    final editing = widget.existing != null;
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
                  Text(editing ? 'Edit Complaint' : 'New Complaint',
                      style: GoogleFonts.outfit(
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: AppColors.ink)),
                  const SizedBox(height: 2),
                  Text(
                    editing
                        ? 'Update the complaint details.'
                        : 'Log a new grievance for follow-up.',
                    style: GoogleFonts.poppins(fontSize: 12, color: AppColors.muted),
                  ),
                  const SizedBox(height: 16),
                  _field(_complaintBy, 'Complaint by', Icons.person_rounded,
                      required: true),
                  _field(_phone, 'Phone', Icons.phone_rounded,
                      keyboard: TextInputType.phone),
                  _field(_against, 'Against', Icons.gavel_rounded),
                  _typeDropdown(),
                  const SizedBox(height: 12),
                  _dateField(),
                  _statusDropdown(),
                  _field(_assignedTo, 'Assigned to', Icons.badge_rounded),
                  _field(_description, 'Description', Icons.notes_rounded,
                      maxLines: 3),
                  _field(_actionTaken, 'Action taken',
                      Icons.task_alt_rounded, maxLines: 3),
                  const SizedBox(height: 6),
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
                          : const Icon(Icons.check_rounded),
                      label: Text(_saving ? 'Saving…' : 'Save Complaint',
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

  InputDecoration _decoration(String label, IconData icon) {
    return InputDecoration(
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
        decoration: _decoration(label, icon),
      ),
    );
  }

  Widget _typeDropdown() {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: DropdownButtonFormField<String>(
        initialValue: _complaintType,
        isExpanded: true,
        onChanged: (v) => setState(() => _complaintType = v),
        style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
        decoration: _decoration('Complaint type', Icons.category_rounded),
        hint: Text('Select type',
            style: GoogleFonts.poppins(fontSize: 13, color: AppColors.faded)),
        items: _complaintTypes
            .map((t) => DropdownMenuItem(value: t, child: Text(_titleCase(t))))
            .toList(),
      ),
    );
  }

  Widget _statusDropdown() {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: DropdownButtonFormField<String>(
        initialValue: _status,
        isExpanded: true,
        onChanged: (v) => setState(() => _status = v ?? _status),
        style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
        decoration: _decoration('Status', Icons.flag_rounded),
        items: _complaintStatuses
            .map((s) => DropdownMenuItem(value: s, child: Text(_titleCase(s))))
            .toList(),
      ),
    );
  }

  Widget _dateField() {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        onTap: _pickDate,
        borderRadius: AppRadius.rMd,
        child: InputDecorator(
          decoration: _decoration('Complaint date', Icons.event_rounded),
          child: Text(
            _complaintDate == null ? 'Select date' : _toDateOnly(_complaintDate!),
            style: GoogleFonts.poppins(
              fontSize: 13.5,
              color: _complaintDate == null ? AppColors.faded : AppColors.ink,
            ),
          ),
        ),
      ),
    );
  }
}

/// Reusable bottom sheet for picking a new status value.
class _StatusPickerSheet extends StatelessWidget {
  const _StatusPickerSheet({
    required this.title,
    required this.current,
    required this.options,
    required this.colorOf,
  });

  final String title;
  final String current;
  final List<String> options;
  final Color Function(String) colorOf;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
      child: SafeArea(
        top: false,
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
            Text(title,
                style: GoogleFonts.outfit(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                    color: AppColors.ink)),
            const SizedBox(height: 6),
            for (final option in options)
              ListTile(
                contentPadding: EdgeInsets.zero,
                onTap: () => Navigator.pop(context, option),
                leading: Container(
                  width: 22,
                  height: 22,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: colorOf(option).withValues(alpha: 0.14),
                    shape: BoxShape.circle,
                  ),
                  child: Container(
                    width: 8,
                    height: 8,
                    decoration: BoxDecoration(
                      color: colorOf(option),
                      shape: BoxShape.circle,
                    ),
                  ),
                ),
                title: Text(_titleCase(option),
                    style: GoogleFonts.outfit(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: AppColors.ink)),
                trailing: option == current
                    ? Icon(Icons.check_circle_rounded,
                        color: colorOf(option), size: 20)
                    : null,
              ),
          ],
        ),
      ),
    );
  }
}
