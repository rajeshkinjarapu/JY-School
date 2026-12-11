import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../config/branding.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';

// ------------------------------------------- palette (central design system)
const Color _bg = AppColors.bg;
const Color _ink = AppColors.ink;
const Color _muted = AppColors.muted;
const Color _navy = AppColors.navy;
const Color _navyBorder = AppColors.navyDeep;
const Color _indigo = AppColors.indigo;
const Color _amber = AppColors.amber;
const Color _emerald = AppColors.emerald;
const Color _rose = AppColors.rose;

Color _statusColor(String status) {
  switch (status) {
    case 'APPROVED':
      return _emerald;
    case 'REJECTED':
      return _rose;
    default:
      return _amber;
  }
}

IconData _typeIcon(String type) {
  switch (type.toUpperCase()) {
    case 'SICK':
      return Icons.sick_rounded;
    case 'CASUAL':
      return Icons.wb_sunny_rounded;
    case 'EARNED':
      return Icons.workspace_premium_rounded;
    default:
      return Icons.event_note_rounded;
  }
}

String _prettyType(String? raw) {
  final t = (raw ?? 'Leave').toString().trim();
  if (t.isEmpty) return 'Leave';
  if (t.toLowerCase().contains('leave')) {
    return t[0].toUpperCase() + t.substring(1);
  }
  return '${t[0].toUpperCase()}${t.substring(1).toLowerCase()} Leave';
}

String _fmtDate(dynamic v) {
  if (v == null) return '';
  return v.toString().split('T').first;
}

/// Leave Requests screen for the Security app.
/// Dashboard & History always show the signed-in officer's own leaves;
/// the Approvals tab (admin only) lists everyone's pending requests.
class LeaveScreen extends StatefulWidget {
  const LeaveScreen({super.key});

  @override
  State<LeaveScreen> createState() => _LeaveScreenState();
}

class _LeaveScreenState extends State<LeaveScreen> {
  int _tab = 0;
  bool _isLoading = true;

  List<dynamic> _allLeaves = [];
  List<dynamic> _myLeaves = [];
  Map<String, dynamic>? _currentUser;

  @override
  void initState() {
    super.initState();
    _fetchData();
  }

  bool get _isAdmin {
    final role = _currentUser?['role'];
    return role == 'ADMIN' || role == 'SUPER_ADMIN';
  }

  int get _pendingCount =>
      _allLeaves.where((l) => l['status'] == 'PENDING').length;

  Future<void> _fetchData() async {
    setState(() => _isLoading = true);
    try {
      final user = await ApiService.getUserDetails();
      final isAdmin = user?['role'] == 'ADMIN' || user?['role'] == 'SUPER_ADMIN';

      final results = await Future.wait([
        if (isAdmin) ApiService.getAllLeaves(),
        ApiService.getMyLeaves(),
      ]);

      if (!mounted) return;
      setState(() {
        _currentUser = user;
        if (isAdmin) {
          final all = results[0];
          _allLeaves = (all['success'] == true && all['data'] is List)
              ? (all['data'] as List)
              : [];
          _myLeaves = _extractMyLeaves(results[1]);
        } else {
          _myLeaves = _extractMyLeaves(results[0]);
          _allLeaves = _myLeaves;
        }
        _isLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _isLoading = false);
    }
  }

  List<dynamic> _extractMyLeaves(dynamic res) {
    if (res is Map && res['success'] == true && res['data'] != null) {
      final data = res['data'];
      if (data is List) return data;
      if (data is Map && data['leaves'] is List) return data['leaves'] as List;
    }
    return [];
  }

  /// Leaves shown in the History tab — own leaves only for non-admins.
  List<dynamic> get _historyLeaves => _isAdmin ? _allLeaves : _myLeaves;

  void _showApplyLeaveBottomSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => _ApplyLeaveSheet(user: _currentUser),
    ).then((value) {
      if (value == true) _fetchData();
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
              'Leave Requests',
              style: GoogleFonts.outfit(
                color: Colors.white,
                fontWeight: FontWeight.w800,
                fontSize: 18,
              ),
            ),
            Text(
              '${Branding.schoolShortName} · Leave Management',
              style: GoogleFonts.poppins(
                color: const Color(0xFFB6C2DE),
                fontSize: 11,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: _fetchData,
            icon: const Icon(Icons.refresh_rounded, color: Colors.white, size: 21),
            tooltip: 'Refresh',
          ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(height: 1, color: _navyBorder),
        ),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: _indigo))
          : Column(
              children: [
                Padding(
                  padding: EdgeInsets.fromLTRB(14 * s, 14 * s, 14 * s, 8 * s),
                  child: _segment(),
                ),
                Expanded(child: _buildTabBody()),
              ],
            ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _showApplyLeaveBottomSheet,
        backgroundColor: _indigo,
        foregroundColor: Colors.white,
        elevation: 3,
        icon: const Icon(Icons.add_rounded, color: Colors.white, size: 22),
        label: Text(
          'Apply Leave',
          style: GoogleFonts.outfit(
            color: Colors.white,
            fontWeight: FontWeight.w700,
            fontSize: 14,
          ),
        ),
      ),
    );
  }

  Widget _buildTabBody() {
    switch (_tab) {
      case 1:
        return _LeaveListTab(
          leaves: _allLeaves,
          statusFilter: 'PENDING',
          isAdmin: _isAdmin,
          onRefresh: _fetchData,
        );
      case 2:
        return _LeaveListTab(
          leaves: _historyLeaves,
          statusFilter: 'HISTORY',
          isAdmin: _isAdmin,
          onRefresh: _fetchData,
        );
      default:
        return _DashboardTab(
          leaves: _myLeaves,
          officerName: _currentUser?['name']?.toString(),
          onRefresh: _fetchData,
        );
    }
  }

  // ------------------------------------------------------- segmented ------
  Widget _segment() {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: const Color(0xFFE9EEF7),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        children: [
          _segButton('Dashboard', null, 0),
          _segButton('Approvals', _isAdmin ? _pendingCount : null, 1),
          _segButton('History', null, 2),
        ],
      ),
    );
  }

  Widget _segButton(String label, int? badge, int index) {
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
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.outfit(
                    color: selected ? _ink : _muted,
                    fontSize: 12.5,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              if (badge != null && badge > 0) ...[
                const SizedBox(width: 5),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                  decoration: BoxDecoration(
                    color: selected ? _amber.withOpacity(0.16) : const Color(0xFFD3DCEA),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    '$badge',
                    style: GoogleFonts.outfit(
                      color: selected ? _amber : _muted,
                      fontSize: 10.5,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

// ============================================================ DASHBOARD =====
class _DashboardTab extends StatelessWidget {
  final List<dynamic> leaves;
  final String? officerName;
  final VoidCallback onRefresh;

  const _DashboardTab({
    required this.leaves,
    required this.onRefresh,
    this.officerName,
  });

  @override
  Widget build(BuildContext context) {
    final int pending = leaves.where((l) => l['status'] == 'PENDING').length;
    final int approved = leaves.where((l) => l['status'] == 'APPROVED').length;
    final int rejected = leaves.where((l) => l['status'] == 'REJECTED').length;

    return RefreshIndicator(
      onRefresh: () async => onRefresh(),
      color: _navy,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(14, 4, 14, 96),
        children: [
          _summaryHero(
            total: leaves.length,
            pending: pending,
            approved: approved,
            rejected: rejected,
          ),
          const SizedBox(height: 16),
          _sectionTitle('Leave Overview'),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: _statTile('Pending', pending, _amber,
                    Icons.hourglass_top_rounded, 'Awaiting approval'),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _statTile('Approved', approved, _emerald,
                    Icons.check_circle_rounded, 'Granted leaves'),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: _statTile('Rejected', rejected, _rose,
                    Icons.cancel_rounded, 'Declined leaves'),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _statTile('Total', leaves.length, _indigo,
                    Icons.receipt_long_rounded, 'All my requests'),
              ),
            ],
          ),
          const SizedBox(height: 22),
          _sectionTitle('Recent Activity'),
          const SizedBox(height: 10),
          if (leaves.isEmpty)
            _emptyState()
          else
            ...leaves.take(6).map((l) => _activityTile(l)),
        ],
      ),
    );
  }

  Widget _sectionTitle(String text) {
    return Text(
      text,
      style: GoogleFonts.outfit(
        fontSize: 16,
        fontWeight: FontWeight.w800,
        color: _ink,
      ),
    );
  }

  Widget _summaryHero({
    required int total,
    required int pending,
    required int approved,
    required int rejected,
  }) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF132A54), Color(0xFF2C4A8A)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: _navy.withOpacity(0.22),
            blurRadius: 16,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.14),
                  borderRadius: BorderRadius.circular(13),
                ),
                child: const Icon(Icons.event_available_rounded,
                    color: Colors.white, size: 21),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      (officerName == null || officerName!.isEmpty)
                          ? 'My Leave Summary'
                          : officerName!,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.outfit(
                        color: Colors.white,
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      '$total total request${total == 1 ? '' : 's'}',
                      style: GoogleFonts.poppins(
                        color: const Color(0xFFB6C2DE),
                        fontSize: 11,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: SizedBox(
              height: 7,
              child: Row(
                children: [
                  if (approved > 0)
                    Expanded(flex: approved, child: Container(color: _emerald)),
                  if (pending > 0)
                    Expanded(flex: pending, child: Container(color: _amber)),
                  if (rejected > 0)
                    Expanded(flex: rejected, child: Container(color: _rose)),
                  if (total == 0)
                    Expanded(child: Container(color: Colors.white.withOpacity(0.2))),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              _legend('Approved', approved, _emerald),
              const SizedBox(width: 16),
              _legend('Pending', pending, _amber),
              const SizedBox(width: 16),
              _legend('Rejected', rejected, _rose),
            ],
          ),
        ],
      ),
    );
  }

  Widget _legend(String label, int value, Color color) {
    return Row(
      children: [
        Container(
          width: 8,
          height: 8,
          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        ),
        const SizedBox(width: 6),
        Text(
          '$label $value',
          style: GoogleFonts.outfit(
            color: Colors.white,
            fontSize: 11,
            fontWeight: FontWeight.w600,
          ),
        ),
      ],
    );
  }

  Widget _statTile(
    String label,
    int count,
    Color color,
    IconData icon,
    String hint,
  ) {
    return Container(
      padding: const EdgeInsets.all(13),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              color: color.withOpacity(0.12),
              borderRadius: BorderRadius.circular(11),
            ),
            child: Icon(icon, color: color, size: 19),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$count',
                  style: GoogleFonts.outfit(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    color: _ink,
                    height: 1.0,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.outfit(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: _ink,
                  ),
                ),
                Text(
                  hint,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.outfit(
                    fontSize: 9.5,
                    fontWeight: FontWeight.w500,
                    color: const Color(0xFF94A3B8),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _activityTile(dynamic leave) {
    final String status = (leave['status'] ?? 'PENDING').toString();
    final String type = _prettyType(leave['type']?.toString());
    final Color sc = _statusColor(status);
    final String start = _fmtDate(leave['startDate']);
    final String end = _fmtDate(leave['endDate']);
    final String range = (end.isEmpty || end == start) ? start : '$start → $end';
    final String reason = (leave['reason'] ?? '').toString();

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: sc.withOpacity(0.12),
              shape: BoxShape.circle,
            ),
            child: Icon(_typeIcon(leave['type']?.toString() ?? ''), color: sc, size: 19),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  type,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.outfit(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                    color: _ink,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  range.isEmpty ? 'Date not set' : range,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.outfit(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: _muted,
                  ),
                ),
                if (reason.isNotEmpty) ...[
                  const SizedBox(height: 1),
                  Text(
                    reason,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w500,
                      color: const Color(0xFF94A3B8),
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 8),
          _statusChip(status, sc),
        ],
      ),
    );
  }

  Widget _emptyState() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(vertical: 34),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        children: [
          const Icon(Icons.beach_access_rounded, size: 40, color: Color(0xFFCBD5E1)),
          const SizedBox(height: 10),
          Text(
            'No leave requests yet',
            style: GoogleFonts.outfit(
              color: _ink,
              fontSize: 14,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            'Your applied leaves will appear here.',
            style: GoogleFonts.outfit(
              color: _muted,
              fontSize: 12,
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }
}

Widget _statusChip(String status, Color color) {
  return Container(
    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
    decoration: BoxDecoration(
      color: color.withOpacity(0.10),
      borderRadius: BorderRadius.circular(20),
    ),
    child: Text(
      status,
      style: GoogleFonts.outfit(
        color: color,
        fontSize: 9.5,
        fontWeight: FontWeight.w800,
      ),
    ),
  );
}

// ============================================================ LIST TABS =====
class _LeaveListTab extends StatefulWidget {
  final List<dynamic> leaves;
  final String statusFilter;
  final bool isAdmin;
  final VoidCallback onRefresh;

  const _LeaveListTab({
    required this.leaves,
    required this.statusFilter,
    required this.isAdmin,
    required this.onRefresh,
  });

  @override
  State<_LeaveListTab> createState() => _LeaveListTabState();
}

class _LeaveListTabState extends State<_LeaveListTab>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.isAdmin) return _buildList(isStudent: null);

    return Column(
      children: [
        Container(
          decoration: const BoxDecoration(
            border: Border(bottom: BorderSide(color: Color(0xFFE2E8F0))),
          ),
          child: TabBar(
            controller: _tabController,
            labelColor: _navy,
            unselectedLabelColor: const Color(0xFF94A3B8),
            indicatorColor: _navy,
            indicatorWeight: 3,
            labelStyle: GoogleFonts.outfit(fontWeight: FontWeight.w800, fontSize: 14),
            tabs: const [Tab(text: 'Students'), Tab(text: 'Teachers')],
          ),
        ),
        Expanded(
          child: TabBarView(
            controller: _tabController,
            children: [
              _buildList(isStudent: true),
              _buildList(isStudent: false),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildList({required bool? isStudent}) {
    final filtered = widget.leaves.where((l) {
      if (widget.statusFilter == 'PENDING' && l['status'] != 'PENDING') {
        return false;
      }
      if (widget.statusFilter == 'HISTORY' && l['status'] == 'PENDING') {
        return false;
      }
      if (widget.isAdmin && isStudent != null) {
        final role = l['requester']?['role'] ?? 'STUDENT';
        if ((role == 'STUDENT') != isStudent) return false;
      }
      return true;
    }).toList();

    if (filtered.isEmpty) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.inbox_rounded, size: 40, color: Color(0xFFCBD5E1)),
            const SizedBox(height: 10),
            Text(
              widget.statusFilter == 'PENDING'
                  ? 'No pending requests'
                  : 'No leave history found',
              style: GoogleFonts.outfit(
                color: _muted,
                fontSize: 13.5,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: () async => widget.onRefresh(),
      color: _navy,
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(14, 12, 14, 96),
        itemCount: filtered.length,
        itemBuilder: (context, index) => _leaveCard(filtered[index]),
      ),
    );
  }

  Widget _leaveCard(dynamic leave) {
    final String status = (leave['status'] ?? 'PENDING').toString();
    final String type = _prettyType(leave['type']?.toString());
    final String name = (leave['requester']?['name'])?.toString() ?? 'You';
    final String? role = leave['requester']?['role']?.toString();
    final String id = (leave['id'] ?? '').toString();
    final Color sc = _statusColor(status);

    final String start = _fmtDate(leave['startDate']);
    final String end = _fmtDate(leave['endDate']);
    final String range = (end.isEmpty || end == start) ? start : '$start → $end';

    int days = 0;
    final s = DateTime.tryParse(leave['startDate']?.toString() ?? '');
    final e = DateTime.tryParse(leave['endDate']?.toString() ?? '');
    if (s != null && e != null && !e.isBefore(s)) {
      days = e.difference(s).inDays + 1;
    }

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: sc.withOpacity(0.12),
                  shape: BoxShape.circle,
                ),
                child: Icon(_typeIcon(leave['type']?.toString() ?? ''),
                    color: sc, size: 19),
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
                        fontWeight: FontWeight.w700,
                        fontSize: 14,
                        color: _ink,
                      ),
                    ),
                    const SizedBox(height: 1),
                    Text(
                      role == null ? type : '${role[0]}${role.substring(1).toLowerCase()} · $type',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.outfit(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: _muted,
                      ),
                    ),
                  ],
                ),
              ),
              _statusChip(status, sc),
            ],
          ),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 9),
            decoration: BoxDecoration(
              color: const Color(0xFFF1F5FB),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Row(
              children: [
                const Icon(Icons.calendar_month_rounded,
                    color: Color(0xFF94A3B8), size: 16),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    range.isEmpty ? 'Date not set' : range,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                      color: const Color(0xFF475569),
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
                if (days > 0)
                  Text(
                    '$days day${days == 1 ? '' : 's'}',
                    style: GoogleFonts.outfit(
                      color: _navy,
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Text(
            'REASON',
            style: GoogleFonts.outfit(
              color: const Color(0xFF94A3B8),
              fontSize: 9.5,
              fontWeight: FontWeight.w800,
              letterSpacing: 0.6,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            (leave['reason'] ?? 'No reason provided').toString(),
            style: GoogleFonts.outfit(
              color: const Color(0xFF334155),
              fontSize: 12.5,
              fontWeight: FontWeight.w500,
              height: 1.4,
            ),
          ),
          if (widget.isAdmin) ...[
            const SizedBox(height: 12),
            Row(
              children: [
                IconButton(
                  onPressed: id.isEmpty ? null : () => _showEditLeaveDialog(leave),
                  icon: const Icon(Icons.edit_outlined, color: _indigo, size: 19),
                  constraints: const BoxConstraints(),
                  padding: const EdgeInsets.only(right: 12),
                  tooltip: 'Edit',
                ),
                IconButton(
                  onPressed: id.isEmpty ? null : () => _deleteLeave(id),
                  icon: const Icon(Icons.delete_outline, color: _rose, size: 19),
                  constraints: const BoxConstraints(),
                  padding: EdgeInsets.zero,
                  tooltip: 'Delete',
                ),
                const Spacer(),
                if (status == 'PENDING') ...[
                  _actionButton(
                    label: 'Reject',
                    bg: const Color(0xFFFEF2F2),
                    fg: _rose,
                    onTap: () => _updateStatus(id, 'REJECTED'),
                  ),
                  const SizedBox(width: 8),
                  _actionButton(
                    label: 'Approve',
                    bg: _emerald,
                    fg: Colors.white,
                    onTap: () => _updateStatus(id, 'APPROVED'),
                  ),
                ],
              ],
            ),
          ],
        ],
      ),
    );
  }

  Widget _actionButton({
    required String label,
    required Color bg,
    required Color fg,
    required VoidCallback onTap,
  }) {
    return ElevatedButton(
      onPressed: onTap,
      style: ElevatedButton.styleFrom(
        backgroundColor: bg,
        foregroundColor: fg,
        elevation: 0,
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
      child: Text(
        label,
        style: GoogleFonts.outfit(fontWeight: FontWeight.w800, fontSize: 12.5),
      ),
    );
  }

  Future<void> _updateStatus(String id, String newStatus) async {
    final res = await ApiService.updateLeaveStatus(id, newStatus);
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          res['success']
              ? 'Leave $newStatus successfully'
              : (res['message'] ?? 'Failed to update leave'),
        ),
        backgroundColor: res['success']
            ? (newStatus == 'APPROVED' ? _emerald : _rose)
            : _rose,
      ),
    );
    if (res['success']) widget.onRefresh();
  }

  Future<void> _deleteLeave(String id) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: Text('Delete Leave',
            style: GoogleFonts.outfit(fontWeight: FontWeight.w800)),
        content: Text('Are you sure you want to delete this leave request?',
            style: GoogleFonts.outfit(color: _muted)),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: Text('Cancel',
                style: GoogleFonts.outfit(
                    color: _muted, fontWeight: FontWeight.w600)),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(
              backgroundColor: _rose,
              elevation: 0,
              shape:
                  RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            child: Text('Delete',
                style: GoogleFonts.outfit(
                    color: Colors.white, fontWeight: FontWeight.w700)),
          ),
        ],
      ),
    );

    if (confirm != true) return;

    final res = await ApiService.deleteLeave(id);
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(res['success']
            ? 'Leave deleted successfully'
            : (res['message'] ?? 'Failed to delete leave')),
        backgroundColor: res['success'] ? _emerald : _rose,
      ),
    );
    if (res['success']) widget.onRefresh();
  }

  Future<void> _showEditLeaveDialog(dynamic leave) async {
    final typeController =
        TextEditingController(text: leave['type'] ?? 'CASUAL');
    final reasonController =
        TextEditingController(text: leave['reason'] ?? '');
    String status = leave['status'] ?? 'PENDING';

    await showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: Text('Edit Leave',
              style: GoogleFonts.outfit(fontWeight: FontWeight.w800)),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                DropdownButtonFormField<String>(
                  value: ['SICK', 'CASUAL', 'EARNED', 'General Leave']
                          .contains(typeController.text)
                      ? typeController.text
                      : 'General Leave',
                  decoration: const InputDecoration(labelText: 'Leave Type'),
                  items: ['SICK', 'CASUAL', 'EARNED', 'General Leave']
                      .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                      .toList(),
                  onChanged: (val) {
                    if (val != null) setDialogState(() => typeController.text = val);
                  },
                ),
                const SizedBox(height: 16),
                DropdownButtonFormField<String>(
                  value: status,
                  decoration: const InputDecoration(labelText: 'Status'),
                  items: ['PENDING', 'APPROVED', 'REJECTED']
                      .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                      .toList(),
                  onChanged: (val) {
                    if (val != null) setDialogState(() => status = val);
                  },
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: reasonController,
                  decoration: const InputDecoration(labelText: 'Reason'),
                  maxLines: 3,
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: Text('Cancel',
                  style: GoogleFonts.outfit(
                      color: _muted, fontWeight: FontWeight.w600)),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: _indigo,
                elevation: 0,
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12)),
              ),
              onPressed: () async {
                final res = await ApiService.performPut(
                  '/api/leave/${leave['id']}',
                  {
                    'type': typeController.text,
                    'reason': reasonController.text,
                    'status': status,
                  },
                  'Failed to update leave',
                );

                if (!mounted) return;
                Navigator.pop(ctx);
                ScaffoldMessenger.of(this.context).showSnackBar(
                  SnackBar(
                    content: Text(res['success']
                        ? 'Leave updated successfully'
                        : (res['message'] ?? 'Failed to update')),
                  ),
                );
                if (res['success']) widget.onRefresh();
              },
              child: Text('Save',
                  style: GoogleFonts.outfit(
                      color: Colors.white, fontWeight: FontWeight.w700)),
            ),
          ],
        ),
      ),
    );
  }
}

// ============================================================ APPLY FORM ====
class _ApplyLeaveSheet extends StatefulWidget {
  final Map<String, dynamic>? user;
  const _ApplyLeaveSheet({super.key, this.user});

  @override
  State<_ApplyLeaveSheet> createState() => _ApplyLeaveSheetState();
}

class _ApplyLeaveSheetState extends State<_ApplyLeaveSheet> {
  final _reasonController = TextEditingController();
  DateTime? _startDate;
  DateTime? _endDate;
  String _selectedType = 'SICK';
  final List<String> _leaveTypes = ['SICK', 'CASUAL', 'EARNED'];
  bool _isSubmitting = false;

  bool _isAdmin = false;
  List<dynamic> _usersList = [];
  String? _selectedUserId;
  bool _isLoadingUsers = false;

  @override
  void initState() {
    super.initState();
    _isAdmin = widget.user != null &&
        (widget.user!['role'] == 'ADMIN' || widget.user!['role'] == 'SUPER_ADMIN');
    if (_isAdmin) _fetchUsers();
  }

  Future<void> _fetchUsers() async {
    setState(() => _isLoadingUsers = true);
    final res = await ApiService.getUsers(limit: 1000);
    if (!mounted) return;
    setState(() {
      _isLoadingUsers = false;
      if (res['success'] && res['data'] != null) {
        final items = res['data']['users'] ?? res['data'];
        if (items is List) {
          _usersList = items
              .where((u) => u['role'] == 'STUDENT' || u['role'] == 'TEACHER')
              .toList();
          if (_usersList.isNotEmpty) _selectedUserId = _usersList.first['id'];
        }
      }
    });
  }

  Future<void> _selectDateRange() async {
    final range = await showDateRangePicker(
      context: context,
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(const Duration(days: 365)),
      builder: (context, child) => Theme(
        data: ThemeData.light().copyWith(
          colorScheme: const ColorScheme.light(primary: _indigo),
        ),
        child: child!,
      ),
    );

    if (range != null) {
      setState(() {
        _startDate = range.start;
        _endDate = range.end;
      });
    }
  }

  Future<void> _submit() async {
    if (_isAdmin && _selectedUserId == null) {
      _snack('Please select an applicant');
      return;
    }
    if (_startDate == null || _endDate == null) {
      _snack('Please select a date range');
      return;
    }
    if (_reasonController.text.trim().isEmpty) {
      _snack('Please enter a reason');
      return;
    }

    setState(() => _isSubmitting = true);

    final res = await ApiService.applyLeave(
      userId: _isAdmin ? _selectedUserId : null,
      type: _selectedType,
      startDate: _startDate!.toIso8601String(),
      endDate: _endDate!.toIso8601String(),
      reason: _reasonController.text.trim(),
    );

    if (!mounted) return;
    setState(() => _isSubmitting = false);

    if (res['success']) {
      Navigator.of(context).pop(true);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Leave request submitted successfully'),
          backgroundColor: _emerald,
        ),
      );
    } else {
      _snack(res['message'] ?? 'Failed to submit request');
    }
  }

  void _snack(String msg) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
  }

  InputDecoration _fieldDecoration() {
    return InputDecoration(
      filled: true,
      fillColor: const Color(0xFFF1F5FB),
      contentPadding:
          const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: _indigo, width: 1.4),
      ),
    );
  }

  Widget _label(String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6, top: 2),
      child: Text(
        text,
        style: GoogleFonts.outfit(
          color: const Color(0xFF94A3B8),
          fontSize: 10,
          fontWeight: FontWeight.w800,
          letterSpacing: 0.6,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).viewInsets.bottom,
        left: 20,
        right: 20,
        top: 14,
      ),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 42,
                height: 4,
                decoration: BoxDecoration(
                  color: const Color(0xFFE2E8F0),
                  borderRadius: BorderRadius.circular(10),
                ),
              ),
            ),
            const SizedBox(height: 18),
            Row(
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: _indigo.withOpacity(0.12),
                    borderRadius: BorderRadius.circular(13),
                  ),
                  child: const Icon(Icons.edit_calendar_rounded,
                      color: _indigo, size: 20),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Request Leave',
                        style: GoogleFonts.outfit(
                          color: _ink,
                          fontSize: 18,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      Text(
                        'Submit a new leave request',
                        style: GoogleFonts.poppins(
                          color: _muted,
                          fontSize: 11,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 18),
            if (_isAdmin) ...[
              _label('APPLICANT'),
              if (_isLoadingUsers)
                const Center(child: CircularProgressIndicator())
              else
                DropdownButtonFormField<String>(
                  value: _selectedUserId,
                  isExpanded: true,
                  decoration: _fieldDecoration(),
                  hint: Text('Select applicant',
                      style: GoogleFonts.outfit(
                          fontSize: 13, color: const Color(0xFF94A3B8))),
                  items: _usersList
                      .map((u) => DropdownMenuItem<String>(
                            value: u['id'],
                            child: Text('${u['name']} (${u['role']})',
                                style: GoogleFonts.outfit(fontSize: 13)),
                          ))
                      .toList(),
                  onChanged: (val) {
                    if (val != null) setState(() => _selectedUserId = val);
                  },
                ),
              const SizedBox(height: 14),
            ],
            _label('LEAVE TYPE'),
            DropdownButtonFormField<String>(
              value: _selectedType,
              isExpanded: true,
              decoration: _fieldDecoration(),
              items: _leaveTypes
                  .map((t) => DropdownMenuItem(
                        value: t,
                        child: Text(_prettyType(t),
                            style: GoogleFonts.outfit(fontSize: 13)),
                      ))
                  .toList(),
              onChanged: (val) {
                if (val != null) setState(() => _selectedType = val);
              },
            ),
            const SizedBox(height: 14),
            _label('DATE RANGE'),
            GestureDetector(
              onTap: _selectDateRange,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 15),
                decoration: BoxDecoration(
                  color: const Color(0xFFF1F5FB),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.calendar_month_rounded,
                        color: _indigo, size: 19),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        _startDate == null
                            ? 'Select date range'
                            : '${_fmtDate(_startDate!.toIso8601String())}  →  ${_fmtDate(_endDate!.toIso8601String())}',
                        style: GoogleFonts.outfit(
                          color: _startDate == null
                              ? const Color(0xFF94A3B8)
                              : _ink,
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    const Icon(Icons.keyboard_arrow_right_rounded,
                        color: Color(0xFF94A3B8), size: 20),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 14),
            _label('REASON'),
            TextField(
              controller: _reasonController,
              maxLines: 4,
              style: GoogleFonts.outfit(color: _ink, fontSize: 13),
              decoration: _fieldDecoration().copyWith(
                hintText: 'Reason for leave...',
                hintStyle: GoogleFonts.outfit(
                    color: const Color(0xFF94A3B8), fontSize: 13),
              ),
            ),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              height: 52,
              child: ElevatedButton(
                onPressed: _isSubmitting ? null : _submit,
                style: ElevatedButton.styleFrom(
                  backgroundColor: _indigo,
                  elevation: 0,
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14)),
                ),
                child: _isSubmitting
                    ? const SizedBox(
                        height: 22,
                        width: 22,
                        child: CircularProgressIndicator(
                            color: Colors.white, strokeWidth: 2),
                      )
                    : Text(
                        'Submit Request',
                        style: GoogleFonts.outfit(
                          color: Colors.white,
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
              ),
            ),
            const SizedBox(height: 20),
          ],
        ),
      ),
    );
  }
}
