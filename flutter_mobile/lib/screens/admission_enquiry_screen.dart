import 'dart:async';

import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/api_service.dart';
import '../theme/app_theme.dart';

/// Status values accepted by the enquiry desk.
const List<String> _enquiryStatuses = [
  'NEW',
  'CONTACTED',
  'VISITED',
  'CONVERTED',
  'CLOSED',
];

/// Suggested acquisition sources for an enquiry.
const List<String> _enquirySources = [
  'WALK_IN',
  'PHONE',
  'WEBSITE',
  'REFERRAL',
  'SOCIAL_MEDIA',
  'ADVERTISEMENT',
  'OTHER',
];

Color _enquiryStatusColor(String status) {
  switch (status.toUpperCase()) {
    case 'NEW':
      return AppColors.indigo;
    case 'CONTACTED':
      return AppColors.sky;
    case 'VISITED':
      return AppColors.amber;
    case 'CONVERTED':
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

/// Admission Enquiry — front-office enquiry desk for capturing and following
/// up on prospective-student enquiries.
class AdmissionEnquiryScreen extends StatefulWidget {
  const AdmissionEnquiryScreen({super.key});

  @override
  State<AdmissionEnquiryScreen> createState() => _AdmissionEnquiryScreenState();
}

class _AdmissionEnquiryScreenState extends State<AdmissionEnquiryScreen> {
  static const int _pageSize = 20;

  final TextEditingController _searchCtrl = TextEditingController();
  Timer? _debounce;

  bool _loading = true;
  bool _loadingMore = false;
  List<dynamic> _items = [];
  int _page = 1;
  int _total = 0;
  String _status = 'ALL';
  _EnquiryFilters _filters = const _EnquiryFilters();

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
  bool get _hasFilters =>
      _filters.source != null || _filters.from != null || _filters.to != null;

  String _endpoint(int page) {
    final params = <String, String>{
      'page': '$page',
      'limit': '$_pageSize',
    };
    final search = _searchCtrl.text.trim();
    if (search.isNotEmpty) params['search'] = search;
    if (_status != 'ALL') params['status'] = _status;
    if (_filters.source != null) params['source'] = _filters.source!;
    if (_filters.from != null) params['from'] = _toDateOnly(_filters.from!);
    if (_filters.to != null) params['to'] = _toDateOnly(_filters.to!);
    final qs = params.entries
        .map((e) => '${e.key}=${Uri.encodeQueryComponent(e.value)}')
        .join('&');
    return '/api/front-office/enquiries?$qs';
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
      builder: (_) => _EnquiryFormSheet(existing: existing),
    );
    if (saved == true) {
      _snack(existing == null ? 'Enquiry created' : 'Enquiry updated');
      await _load(reset: true);
    }
  }

  Future<void> _changeStatus(Map item) async {
    final id = item['id']?.toString();
    if (id == null || id.isEmpty) return;
    final current = (item['status'] ?? 'NEW').toString().toUpperCase();
    final picked = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (_) => _StatusPickerSheet(
        title: 'Update status',
        current: current,
        options: _enquiryStatuses,
        colorOf: _enquiryStatusColor,
      ),
    );
    if (picked == null || picked == current) return;
    dynamic res;
    try {
      res = await ApiService.patch(
        '/api/front-office/enquiries/$id/status',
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
    final name = (item['studentName'] ?? 'this enquiry').toString();
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: AppRadius.rMd),
        title: Text('Delete enquiry?',
            style: GoogleFonts.outfit(fontWeight: FontWeight.w800)),
        content: Text(
          'The enquiry for "$name" will be permanently removed.',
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
      res = await ApiService.delete('/api/front-office/enquiries/$id');
    } catch (_) {
      res = null;
    }
    if (!mounted) return;
    if (!(res is Map && res['success'] != false)) {
      _snack('Failed to delete enquiry', error: true);
      return;
    }
    _snack('Enquiry deleted');
    await _load(reset: true);
  }

  Future<void> _openFilters() async {
    final result = await showModalBottomSheet<_EnquiryFilters>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _EnquiryFilterSheet(initial: _filters),
    );
    if (result == null) return;
    setState(() => _filters = result);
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
        title: 'Admission Enquiry',
        subtitle: 'Enquiry desk',
        actions: [
          IconButton(
            tooltip: 'Filters',
            onPressed: _openFilters,
            icon: Icon(
              _hasFilters ? Icons.filter_alt_rounded : Icons.tune_rounded,
            ),
          ),
          const SizedBox(width: 4),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openForm(),
        backgroundColor: AppColors.indigo,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.person_add_alt_1_rounded),
        label: Text('New Enquiry',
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
            hintText: 'Search by name or phone',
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
    final statuses = ['ALL', ..._enquiryStatuses];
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
    final color = value == 'ALL' ? AppColors.indigo : _enquiryStatusColor(value);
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
          return _enquiryCard(raw is Map ? raw : <String, dynamic>{});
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
            const Icon(Icons.support_agent_rounded,
                size: 42, color: AppColors.teal),
            const SizedBox(height: 10),
            Center(
              child: Text(
                'No enquiries found',
                style: GoogleFonts.outfit(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: AppColors.ink),
              ),
            ),
            const SizedBox(height: 4),
            Center(
              child: Text(
                'Tap "New Enquiry" to add one.',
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

  Widget _enquiryCard(Map item) {
    final name = (item['studentName'] ?? 'Unnamed').toString();
    final parent = (item['parentName'] ?? '').toString();
    final phone = (item['phone'] ?? '').toString();
    final type = (item['enquiryType'] ?? '').toString();
    final status = (item['status'] ?? 'NEW').toString().toUpperCase();
    final followUp = _formatDate(item['nextFollowUpDate']?.toString());

    final contact = [parent, phone].where((s) => s.isNotEmpty).join('  •  ');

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
                  _avatar(name),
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
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                              color: AppColors.ink),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          contact.isEmpty ? '—' : contact,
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
                  if (followUp.isNotEmpty) ...[
                    const Icon(Icons.event_rounded,
                        size: 13, color: AppColors.faded),
                    const SizedBox(width: 4),
                    Text(
                      'Follow-up $followUp',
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
    final color = _enquiryStatusColor(status);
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

/// Filter options carried to the enquiries list endpoint.
class _EnquiryFilters {
  const _EnquiryFilters({this.source, this.from, this.to});

  final String? source;
  final DateTime? from;
  final DateTime? to;
}

/// Bottom-sheet form used to create or edit an enquiry.
class _EnquiryFormSheet extends StatefulWidget {
  const _EnquiryFormSheet({this.existing});

  final Map? existing;

  @override
  State<_EnquiryFormSheet> createState() => _EnquiryFormSheetState();
}

class _EnquiryFormSheetState extends State<_EnquiryFormSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _studentName;
  late final TextEditingController _parentName;
  late final TextEditingController _phone;
  late final TextEditingController _email;
  late final TextEditingController _className;
  late final TextEditingController _classId;
  late final TextEditingController _enquiryType;
  late final TextEditingController _enquiryTypeId;
  late final TextEditingController _assignedTo;
  late final TextEditingController _description;
  late final TextEditingController _note;

  String? _source;
  String _status = 'NEW';
  DateTime? _followUp;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final e = widget.existing;
    _studentName =
        TextEditingController(text: e?['studentName']?.toString() ?? '');
    _parentName =
        TextEditingController(text: e?['parentName']?.toString() ?? '');
    _phone = TextEditingController(text: e?['phone']?.toString() ?? '');
    _email = TextEditingController(text: e?['email']?.toString() ?? '');
    _className = TextEditingController(text: e?['className']?.toString() ?? '');
    _classId = TextEditingController(text: e?['classId']?.toString() ?? '');
    _enquiryType =
        TextEditingController(text: e?['enquiryType']?.toString() ?? '');
    _enquiryTypeId =
        TextEditingController(text: e?['enquiryTypeId']?.toString() ?? '');
    _assignedTo =
        TextEditingController(text: e?['assignedTo']?.toString() ?? '');
    _description =
        TextEditingController(text: e?['description']?.toString() ?? '');
    _note = TextEditingController(text: e?['note']?.toString() ?? '');

    final src = e?['source']?.toString();
    _source = (src != null && _enquirySources.contains(src)) ? src : null;
    final st = e?['status']?.toString().toUpperCase();
    _status = (st != null && _enquiryStatuses.contains(st)) ? st : 'NEW';
    _followUp = DateTime.tryParse(e?['nextFollowUpDate']?.toString() ?? '');
  }

  @override
  void dispose() {
    _studentName.dispose();
    _parentName.dispose();
    _phone.dispose();
    _email.dispose();
    _className.dispose();
    _classId.dispose();
    _enquiryType.dispose();
    _enquiryTypeId.dispose();
    _assignedTo.dispose();
    _description.dispose();
    _note.dispose();
    super.dispose();
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _followUp ?? now,
      firstDate: DateTime(now.year - 1),
      lastDate: DateTime(now.year + 3),
    );
    if (picked != null) setState(() => _followUp = picked);
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);

    final body = <String, dynamic>{
      'studentName': _studentName.text.trim(),
      'parentName': _parentName.text.trim(),
      'phone': _phone.text.trim(),
      'email': _email.text.trim(),
      'className': _className.text.trim(),
      'enquiryType': _enquiryType.text.trim(),
      'assignedTo': _assignedTo.text.trim(),
      'status': _status,
      'description': _description.text.trim(),
      'note': _note.text.trim(),
    };
    if (_source != null) body['source'] = _source;
    final classId = int.tryParse(_classId.text.trim());
    if (classId != null) body['classId'] = classId;
    final typeId = int.tryParse(_enquiryTypeId.text.trim());
    if (typeId != null) body['enquiryTypeId'] = typeId;
    if (_followUp != null) body['nextFollowUpDate'] = _toDateOnly(_followUp!);

    final id = widget.existing?['id']?.toString();
    dynamic res;
    try {
      res = (id == null || id.isEmpty)
          ? await ApiService.post('/api/front-office/enquiries', body)
          : await ApiService.put('/api/front-office/enquiries/$id', body);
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
                  'Failed to save enquiry'),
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
                  Text(editing ? 'Edit Enquiry' : 'New Enquiry',
                      style: GoogleFonts.outfit(
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: AppColors.ink)),
                  const SizedBox(height: 2),
                  Text(
                    editing
                        ? 'Update the enquiry details.'
                        : 'Capture a prospective-student enquiry.',
                    style: GoogleFonts.poppins(fontSize: 12, color: AppColors.muted),
                  ),
                  const SizedBox(height: 16),
                  _field(_studentName, 'Student name', Icons.person_rounded,
                      required: true),
                  _field(_parentName, 'Parent name', Icons.family_restroom_rounded),
                  _field(_phone, 'Phone', Icons.phone_rounded,
                      keyboard: TextInputType.phone),
                  _field(_email, 'Email', Icons.email_rounded,
                      keyboard: TextInputType.emailAddress),
                  Row(
                    children: [
                      Expanded(
                        child: _field(_className, 'Class', Icons.class_rounded),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _field(_classId, 'Class ID', Icons.tag_rounded,
                            keyboard: TextInputType.number),
                      ),
                    ],
                  ),
                  Row(
                    children: [
                      Expanded(
                        child: _field(
                            _enquiryType, 'Enquiry type', Icons.category_rounded),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _field(
                            _enquiryTypeId, 'Type ID', Icons.tag_rounded,
                            keyboard: TextInputType.number),
                      ),
                    ],
                  ),
                  _sourceDropdown(),
                  const SizedBox(height: 12),
                  _statusDropdown(),
                  const SizedBox(height: 12),
                  _field(_assignedTo, 'Assigned to', Icons.badge_rounded),
                  _dateField(),
                  _field(_description, 'Description', Icons.notes_rounded,
                      maxLines: 3),
                  _field(_note, 'Note', Icons.sticky_note_2_rounded,
                      maxLines: 2),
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
                      label: Text(_saving ? 'Saving…' : 'Save Enquiry',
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

  Widget _sourceDropdown() {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: DropdownButtonFormField<String>(
        initialValue: _source,
        isExpanded: true,
        onChanged: (v) => setState(() => _source = v),
        style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
        decoration: _decoration('Source', Icons.campaign_rounded),
        hint: Text('Select source',
            style: GoogleFonts.poppins(fontSize: 13, color: AppColors.faded)),
        items: _enquirySources
            .map((s) => DropdownMenuItem(value: s, child: Text(_titleCase(s))))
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
        items: _enquiryStatuses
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
          decoration: _decoration('Next follow-up date', Icons.event_rounded),
          child: Text(
            _followUp == null ? 'Select date' : _toDateOnly(_followUp!),
            style: GoogleFonts.poppins(
              fontSize: 13.5,
              color: _followUp == null ? AppColors.faded : AppColors.ink,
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

/// Bottom sheet for optional source / date-range filters.
class _EnquiryFilterSheet extends StatefulWidget {
  const _EnquiryFilterSheet({required this.initial});

  final _EnquiryFilters initial;

  @override
  State<_EnquiryFilterSheet> createState() => _EnquiryFilterSheetState();
}

class _EnquiryFilterSheetState extends State<_EnquiryFilterSheet> {
  String? _source;
  DateTime? _from;
  DateTime? _to;

  @override
  void initState() {
    super.initState();
    _source = widget.initial.source;
    _from = widget.initial.from;
    _to = widget.initial.to;
  }

  Future<void> _pickDate(bool isFrom) async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: (isFrom ? _from : _to) ?? now,
      firstDate: DateTime(now.year - 2),
      lastDate: DateTime(now.year + 2),
    );
    if (picked == null) return;
    setState(() {
      if (isFrom) {
        _from = picked;
      } else {
        _to = picked;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      padding: const EdgeInsets.fromLTRB(18, 12, 18, 18),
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
            Text('Filters',
                style: GoogleFonts.outfit(
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                    color: AppColors.ink)),
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              initialValue: _source,
              isExpanded: true,
              onChanged: (v) => setState(() => _source = v),
              style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
              decoration: InputDecoration(
                labelText: 'Source',
                labelStyle:
                    GoogleFonts.poppins(fontSize: 12.5, color: AppColors.muted),
                prefixIcon: const Icon(Icons.campaign_rounded,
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
              ),
              hint: Text('All sources',
                  style: GoogleFonts.poppins(fontSize: 13, color: AppColors.faded)),
              items: _enquirySources
                  .map((s) => DropdownMenuItem(value: s, child: Text(_titleCase(s))))
                  .toList(),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(child: _dateTile('From', _from, () => _pickDate(true))),
                const SizedBox(width: 12),
                Expanded(child: _dateTile('To', _to, () => _pickDate(false))),
              ],
            ),
            const SizedBox(height: 18),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed: () => setState(() {
                      _source = null;
                      _from = null;
                      _to = null;
                    }),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.muted,
                      side: const BorderSide(color: AppColors.border),
                      padding: const EdgeInsets.symmetric(vertical: 13),
                      shape: RoundedRectangleBorder(borderRadius: AppRadius.rMd),
                    ),
                    child: Text('Clear',
                        style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: FilledButton(
                    onPressed: () => Navigator.pop(
                      context,
                      _EnquiryFilters(source: _source, from: _from, to: _to),
                    ),
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.indigo,
                      padding: const EdgeInsets.symmetric(vertical: 13),
                      shape: RoundedRectangleBorder(borderRadius: AppRadius.rMd),
                    ),
                    child: Text('Apply',
                        style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _dateTile(String label, DateTime? value, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: AppRadius.rMd,
      child: InputDecorator(
        decoration: InputDecoration(
          labelText: label,
          labelStyle: GoogleFonts.poppins(fontSize: 12.5, color: AppColors.muted),
          prefixIcon:
              const Icon(Icons.event_rounded, size: 19, color: AppColors.indigo),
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
        ),
        child: Text(
          value == null ? 'Any' : _toDateOnly(value),
          style: GoogleFonts.poppins(
            fontSize: 13.5,
            color: value == null ? AppColors.faded : AppColors.ink,
          ),
        ),
      ),
    );
  }
}
