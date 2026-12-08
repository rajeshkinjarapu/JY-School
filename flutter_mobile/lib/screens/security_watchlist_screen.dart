import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:uuid/uuid.dart';

import '../services/security_ops_service.dart';
import '../theme/app_theme.dart';

/// Watch-list — monitor or block individuals at the gate. Entries are stored
/// locally for offline gate checks (Security_Officer_App_Plan.md §4.4).
class SecurityWatchlistScreen extends StatefulWidget {
  const SecurityWatchlistScreen({super.key});

  @override
  State<SecurityWatchlistScreen> createState() =>
      _SecurityWatchlistScreenState();
}

class _SecurityWatchlistScreenState extends State<SecurityWatchlistScreen> {
  bool _loading = true;
  List<WatchlistEntry> _watchlist = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final list = await SecurityOpsService.loadWatchlist();
    if (!mounted) return;
    setState(() {
      _watchlist = list;
      _loading = false;
    });
  }

  int get _blockedCount => _watchlist.where((w) => w.isBlocked).length;

  Future<void> _openForm() async {
    final created = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const _WatchlistFormSheet(),
    );
    if (created == true) {
      await _load();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Added to watch-list')),
        );
      }
    }
  }

  Future<void> _remove(WatchlistEntry w) async {
    await SecurityOpsService.removeWatchlist(w.id);
    await _load();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('${w.name} removed')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Watch-list',
        subtitle: 'Monitor & block entries',
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _openForm,
        backgroundColor: AppColors.indigo,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_rounded),
        label: Text('Add',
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
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 6),
      child: Row(
        children: [
          Expanded(
            child: _statTile('Total', _watchlist.length, Icons.visibility_rounded,
                AppColors.indigo),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: _statTile('Blocked', _blockedCount, Icons.block_rounded,
                AppColors.rose),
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

  Widget _buildList() {
    if (_watchlist.isEmpty) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.shield_rounded,
                size: 42, color: AppColors.indigo),
            const SizedBox(height: 10),
            Text('Watch-list is empty',
                style: GoogleFonts.outfit(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: AppColors.ink)),
            const SizedBox(height: 4),
            Text('Tap “Add” to monitor or block an individual.',
                style:
                    GoogleFonts.poppins(fontSize: 12, color: AppColors.muted)),
          ],
        ),
      );
    }
    return ListView.builder(
      padding: EdgeInsets.fromLTRB(
          14, 4, 14, 90 + MediaQuery.of(context).padding.bottom),
      itemCount: _watchlist.length,
      itemBuilder: (_, i) => _entryCard(_watchlist[i]),
    );
  }

  Widget _entryCard(WatchlistEntry w) {
    final blocked = w.isBlocked;
    final color = blocked ? AppColors.rose : AppColors.amber;
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: AppDecor.card(),
      child: Row(
        children: [
          Container(
            width: 46,
            height: 46,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Icon(
              blocked ? Icons.block_rounded : Icons.visibility_rounded,
              color: color,
              size: 21,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Flexible(
                      child: Text(w.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.outfit(
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                              color: AppColors.ink)),
                    ),
                    const SizedBox(width: 8),
                    _levelPill(blocked, color),
                  ],
                ),
                const SizedBox(height: 3),
                Text(w.reason,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.poppins(
                        fontSize: 11.5,
                        color: AppColors.muted,
                        fontWeight: FontWeight.w500)),
                const SizedBox(height: 6),
                Text('Added ${_fmtDate(w.addedAt)}',
                    style: GoogleFonts.outfit(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w600,
                        color: AppColors.faded)),
              ],
            ),
          ),
          IconButton(
            tooltip: 'Remove',
            onPressed: () => _remove(w),
            icon: const Icon(Icons.delete_outline_rounded,
                color: AppColors.rose),
          ),
        ],
      ),
    );
  }

  Widget _levelPill(bool blocked, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Text(blocked ? 'Block' : 'Watch',
          style: GoogleFonts.outfit(
              fontSize: 10, fontWeight: FontWeight.w800, color: color)),
    );
  }

  String _fmtDate(DateTime d) {
    final l = d.toLocal();
    return '${l.day}/${l.month}/${l.year}';
  }
}

/// Bottom-sheet form used to add a watch-list entry.
class _WatchlistFormSheet extends StatefulWidget {
  const _WatchlistFormSheet();

  @override
  State<_WatchlistFormSheet> createState() => _WatchlistFormSheetState();
}

class _WatchlistFormSheetState extends State<_WatchlistFormSheet> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _reason = TextEditingController();
  bool _block = false;
  bool _saving = false;

  @override
  void dispose() {
    _name.dispose();
    _reason.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    await SecurityOpsService.addWatchlist(
      WatchlistEntry(
        id: const Uuid().v4(),
        name: _name.text.trim(),
        level: _block ? 'block' : 'watch',
        reason: _reason.text.trim(),
        addedAt: DateTime.now(),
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
                Text('Add to Watch-list',
                    style: GoogleFonts.outfit(
                        fontSize: 17,
                        fontWeight: FontWeight.w800,
                        color: AppColors.ink)),
                const SizedBox(height: 2),
                Text('Flag an individual for monitoring or entry block.',
                    style:
                        GoogleFonts.poppins(fontSize: 12, color: AppColors.muted)),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _name,
                  textCapitalization: TextCapitalization.words,
                  style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
                  validator: (v) => (v == null || v.trim().isEmpty)
                      ? 'Name is required'
                      : null,
                  decoration: _inputDecoration(
                      'Name', Icons.person_rounded),
                ),
                const SizedBox(height: 12),
                _levelToggle(),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _reason,
                  textCapitalization: TextCapitalization.sentences,
                  maxLines: 2,
                  style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
                  validator: (v) => (v == null || v.trim().isEmpty)
                      ? 'Reason is required'
                      : null,
                  decoration:
                      _inputDecoration('Reason', Icons.notes_rounded),
                ),
                const SizedBox(height: 18),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.indigo,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
                    ),
                    onPressed: _saving ? null : _submit,
                    icon: _saving
                        ? const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(
                                strokeWidth: 2, color: Colors.white),
                          )
                        : const Icon(Icons.add_rounded),
                    label: Text(_saving ? 'Saving…' : 'Save Entry',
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

  Widget _levelToggle() {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: const Color(0xFFE7EDF7),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Row(
        children: [
          _segment('Watch', false),
          _segment('Block', true),
        ],
      ),
    );
  }

  Widget _segment(String label, bool block) {
    final selected = _block == block;
    final color = block ? AppColors.rose : AppColors.amber;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _block = block),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          padding: const EdgeInsets.symmetric(vertical: 11),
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
              fontWeight: FontWeight.w800,
              color: selected ? color : AppColors.muted,
            ),
          ),
        ),
      ),
    );
  }

  InputDecoration _inputDecoration(String label, IconData icon) {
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
