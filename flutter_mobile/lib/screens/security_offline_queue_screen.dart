import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/security_ops_service.dart';
import '../theme/app_theme.dart';

/// Offline Queue — the local log of gate actions waiting to sync to the
/// backend, with manual sync and cleanup controls
/// (Security_Officer_App_Plan.md §4.6 Offline & Field Reliability).
class SecurityOfflineQueueScreen extends StatefulWidget {
  const SecurityOfflineQueueScreen({super.key});

  @override
  State<SecurityOfflineQueueScreen> createState() =>
      _SecurityOfflineQueueScreenState();
}

class _SecurityOfflineQueueScreenState
    extends State<SecurityOfflineQueueScreen> {
  bool _loading = true;
  List<QueuedAction> _queue = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final queue = await SecurityOpsService.loadQueue();
    if (!mounted) return;
    setState(() {
      _queue = queue;
      _loading = false;
    });
  }

  int get _pendingCount => _queue.where((q) => !q.synced).length;
  int get _syncedCount => _queue.where((q) => q.synced).length;

  Future<void> _syncNow() async {
    final pending = _pendingCount;
    await SecurityOpsService.markAllSynced();
    await _load();
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Synced $pending actions')),
    );
  }

  Future<void> _clearSynced() async {
    await SecurityOpsService.clearSynced();
    await _load();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Offline Queue',
        subtitle: 'Pending gate actions',
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : Column(
              children: [
                _buildStats(),
                _buildActions(),
                Expanded(child: _buildList()),
              ],
            ),
    );
  }

  Widget _buildStats() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 6),
      child: Row(
        children: [
          Expanded(
            child: _statTile('Pending', _pendingCount, Icons.hourglass_top_rounded,
                AppColors.amber),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: _statTile('Synced', _syncedCount, Icons.cloud_done_rounded,
                AppColors.emerald),
          ),
        ],
      ),
    );
  }

  Widget _statTile(String label, int value, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadow.tinted(color),
      ),
      child: Row(
        children: [
          Icon(icon, color: color, size: 22),
          const SizedBox(width: 12),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('$value',
                  style: GoogleFonts.outfit(
                      fontSize: 20,
                      fontWeight: FontWeight.w800,
                      color: AppColors.ink)),
              Text(label,
                  style: GoogleFonts.outfit(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                      color: AppColors.muted)),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildActions() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 8, 14, 6),
      child: Row(
        children: [
          Expanded(
            child: FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor: AppColors.indigo,
                padding: const EdgeInsets.symmetric(vertical: 13),
                shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
              ),
              onPressed: _pendingCount == 0 ? null : _syncNow,
              icon: const Icon(Icons.sync_rounded, size: 18),
              label: Text('Sync Now',
                  style: GoogleFonts.outfit(
                      fontSize: 13.5, fontWeight: FontWeight.w700)),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                foregroundColor: AppColors.navy,
                backgroundColor: Colors.white,
                side: const BorderSide(color: AppColors.border),
                padding: const EdgeInsets.symmetric(vertical: 13),
                shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
              ),
              onPressed: _syncedCount == 0 ? null : _clearSynced,
              icon: const Icon(Icons.cleaning_services_rounded, size: 17),
              label: Text('Clear Synced',
                  style: GoogleFonts.outfit(
                      fontSize: 13.5, fontWeight: FontWeight.w700)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildList() {
    if (_queue.isEmpty) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.cloud_done_rounded,
                size: 42, color: AppColors.emerald),
            const SizedBox(height: 10),
            Text('No pending actions',
                style: GoogleFonts.outfit(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: AppColors.ink)),
            const SizedBox(height: 4),
            Text('All gate actions are synced.',
                style:
                    GoogleFonts.poppins(fontSize: 12, color: AppColors.muted)),
          ],
        ),
      );
    }
    return ListView.builder(
      padding: EdgeInsets.fromLTRB(
          14, 4, 14, 24 + MediaQuery.of(context).padding.bottom),
      itemCount: _queue.length,
      itemBuilder: (_, i) => _actionCard(_queue[i]),
    );
  }

  Widget _actionCard(QueuedAction q) {
    final color = _typeColor(q.type);
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: AppDecor.card(),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(_typeIcon(q.type), color: color, size: 20),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(q.label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w700,
                        color: AppColors.ink)),
                const SizedBox(height: 5),
                Row(
                  children: [
                    _typeChip(q.type, color),
                    const SizedBox(width: 8),
                    Flexible(
                      child: Text(_fmt(q.createdAt),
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
          const SizedBox(width: 8),
          Icon(
            q.synced ? Icons.check_circle_rounded : Icons.schedule_rounded,
            color: q.synced ? AppColors.emerald : AppColors.amber,
            size: 22,
          ),
        ],
      ),
    );
  }

  Widget _typeChip(String type, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Text(type,
          style: GoogleFonts.outfit(
              fontSize: 10, fontWeight: FontWeight.w800, color: color)),
    );
  }

  Color _typeColor(String type) {
    switch (type) {
      case 'SCAN_IN':
        return AppColors.emerald;
      case 'SCAN_OUT':
        return AppColors.indigo;
      case 'VISITOR':
        return AppColors.teal;
      case 'INCIDENT':
        return AppColors.rose;
      default:
        return AppColors.sky;
    }
  }

  IconData _typeIcon(String type) {
    switch (type) {
      case 'SCAN_IN':
        return Icons.login_rounded;
      case 'SCAN_OUT':
        return Icons.logout_rounded;
      case 'VISITOR':
        return Icons.person_add_alt_1_rounded;
      case 'INCIDENT':
        return Icons.report_problem_rounded;
      default:
        return Icons.sync_rounded;
    }
  }

  String _fmt(DateTime d) {
    final l = d.toLocal();
    final h = l.hour % 12 == 0 ? 12 : l.hour % 12;
    final m = l.minute.toString().padLeft(2, '0');
    return '${l.day}/${l.month} $h:$m ${l.hour < 12 ? 'AM' : 'PM'}';
  }
}
