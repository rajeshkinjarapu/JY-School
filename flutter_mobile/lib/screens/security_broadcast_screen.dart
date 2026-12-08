import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:uuid/uuid.dart';

import '../services/security_ops_service.dart';
import '../theme/app_theme.dart';

/// Broadcast Inbox — admin announcements pushed down to the Security Officer
/// (Security_Officer_App_Plan.md §4.6 Emergency Inbox).
class SecurityBroadcastScreen extends StatefulWidget {
  const SecurityBroadcastScreen({super.key});

  @override
  State<SecurityBroadcastScreen> createState() =>
      _SecurityBroadcastScreenState();
}

class _SecurityBroadcastScreenState extends State<SecurityBroadcastScreen> {
  bool _loading = true;
  List<BroadcastMessage> _messages = [];
  int _unread = 0;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final messages = await SecurityOpsService.loadBroadcasts();
    final unread = await SecurityOpsService.unreadBroadcastCount();
    if (!mounted) return;
    setState(() {
      _messages = messages;
      _unread = unread;
      _loading = false;
    });
  }

  Color _priorityColor(String p) => switch (p) {
        'critical' => AppColors.rose,
        'warning' => AppColors.amber,
        _ => AppColors.sky,
      };

  String _priorityLabel(String p) => switch (p) {
        'critical' => 'Critical',
        'warning' => 'Warning',
        _ => 'Info',
      };

  Future<void> _open(BroadcastMessage m) async {
    if (!m.read) {
      await SecurityOpsService.markBroadcastRead(m.id);
      await _load();
    }
    if (!mounted) return;
    final color = _priorityColor(m.priority);
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
        titlePadding: const EdgeInsets.fromLTRB(20, 20, 20, 8),
        contentPadding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
              decoration: AppDecor.pill(color),
              child: Text(_priorityLabel(m.priority),
                  style: GoogleFonts.outfit(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w800,
                      color: color)),
            ),
            const SizedBox(height: 10),
            Text(m.title,
                style: GoogleFonts.outfit(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                    color: AppColors.ink)),
            const SizedBox(height: 2),
            Text(_stamp(m.createdAt),
                style: GoogleFonts.outfit(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w600,
                    color: AppColors.faded)),
          ],
        ),
        content: SingleChildScrollView(
          child: Text(m.body,
              style: GoogleFonts.poppins(
                  fontSize: 13, color: AppColors.ink, height: 1.45)),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Close'),
          ),
        ],
      ),
    );
  }

  Future<void> _compose() async {
    final created = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const _BroadcastFormSheet(),
    );
    if (created == true) {
      await _load();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Announcement published')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Broadcast Inbox',
        subtitle: 'Admin announcements',
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _compose,
        backgroundColor: AppColors.indigo,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.campaign_rounded),
        label: Text('Compose',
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
            child: _statTile('Unread', _unread, Icons.mark_email_unread_rounded,
                AppColors.rose),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: _statTile('Total', _messages.length, Icons.inbox_rounded,
                AppColors.indigo),
          ),
        ],
      ),
    );
  }

  Widget _statTile(String label, int value, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadow.tinted(color),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: color, size: 20),
          const SizedBox(height: 8),
          Text('$value',
              style: GoogleFonts.outfit(
                  fontSize: 20, fontWeight: FontWeight.w800, color: AppColors.ink)),
          Text(label,
              style: GoogleFonts.outfit(
                  fontSize: 11.5, fontWeight: FontWeight.w600, color: AppColors.muted)),
        ],
      ),
    );
  }

  Widget _buildList() {
    if (_messages.isEmpty) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.campaign_outlined, size: 42, color: AppColors.sky),
            const SizedBox(height: 10),
            Text('No announcements',
                style: GoogleFonts.outfit(
                    fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.ink)),
            const SizedBox(height: 4),
            Text('Broadcasts from admin will appear here.',
                style: GoogleFonts.poppins(fontSize: 12, color: AppColors.muted)),
          ],
        ),
      );
    }
    return ListView.builder(
      padding: EdgeInsets.fromLTRB(
          14, 8, 14, 90 + MediaQuery.of(context).padding.bottom),
      itemCount: _messages.length,
      itemBuilder: (_, i) => _broadcastCard(_messages[i]),
    );
  }

  Widget _broadcastCard(BroadcastMessage m) {
    final color = _priorityColor(m.priority);
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      decoration: AppDecor.card(),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => _open(m),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(width: 6, color: color),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        if (!m.read) ...[
                          Container(
                            width: 8,
                            height: 8,
                            decoration: const BoxDecoration(
                              color: AppColors.indigo,
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: 7),
                        ],
                        Expanded(
                          child: Text(m.title,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.outfit(
                                  fontSize: 14,
                                  fontWeight:
                                      m.read ? FontWeight.w600 : FontWeight.w800,
                                  color: AppColors.ink)),
                        ),
                        const SizedBox(width: 8),
                        Text(_friendly(m.createdAt),
                            style: GoogleFonts.outfit(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w600,
                                color: AppColors.faded)),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(m.body,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.poppins(
                            fontSize: 12,
                            color: AppColors.muted,
                            height: 1.35)),
                    const SizedBox(height: 8),
                    Container(
                      padding:
                          const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                      decoration: AppDecor.pill(color),
                      child: Text(_priorityLabel(m.priority),
                          style: GoogleFonts.outfit(
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              color: color)),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _friendly(DateTime d) {
    final diff = DateTime.now().difference(d);
    if (diff.inMinutes < 1) return 'Just now';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24) return '${diff.inHours}h ago';
    return _stamp(d);
  }

  String _stamp(DateTime d) {
    final l = d.toLocal();
    final h = l.hour % 12 == 0 ? 12 : l.hour % 12;
    final m = l.minute.toString().padLeft(2, '0');
    return '${l.day}/${l.month} $h:$m ${l.hour < 12 ? 'AM' : 'PM'}';
  }
}

/// Bottom-sheet form used to compose a new announcement.
class _BroadcastFormSheet extends StatefulWidget {
  const _BroadcastFormSheet();

  @override
  State<_BroadcastFormSheet> createState() => _BroadcastFormSheetState();
}

class _BroadcastFormSheetState extends State<_BroadcastFormSheet> {
  final _formKey = GlobalKey<FormState>();
  final _title = TextEditingController();
  final _body = TextEditingController();
  String _priority = 'info';
  bool _saving = false;

  static const List<String> _priorities = ['info', 'warning', 'critical'];

  @override
  void dispose() {
    _title.dispose();
    _body.dispose();
    super.dispose();
  }

  Color _color(String p) => switch (p) {
        'critical' => AppColors.rose,
        'warning' => AppColors.amber,
        _ => AppColors.sky,
      };

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    await SecurityOpsService.addBroadcast(
      BroadcastMessage(
        id: const Uuid().v4(),
        title: _title.text.trim(),
        body: _body.text.trim(),
        priority: _priority,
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
                Text('Compose Announcement',
                    style: GoogleFonts.outfit(
                        fontSize: 17,
                        fontWeight: FontWeight.w800,
                        color: AppColors.ink)),
                const SizedBox(height: 2),
                Text('Broadcast a message to all officers.',
                    style: GoogleFonts.poppins(fontSize: 12, color: AppColors.muted)),
                const SizedBox(height: 16),
                _titleField(),
                const SizedBox(height: 4),
                _prioritySegment(),
                const SizedBox(height: 14),
                _bodyField(),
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
                        : const Icon(Icons.send_rounded),
                    label: Text(_saving ? 'Publishing…' : 'Publish',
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

  Widget _titleField() {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextFormField(
        controller: _title,
        textCapitalization: TextCapitalization.sentences,
        style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
        validator: (v) =>
            (v == null || v.trim().isEmpty) ? 'Title is required' : null,
        decoration: InputDecoration(
          labelText: 'Title',
          labelStyle: GoogleFonts.poppins(fontSize: 12.5, color: AppColors.muted),
          prefixIcon:
              const Icon(Icons.title_rounded, size: 19, color: AppColors.indigo),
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

  Widget _bodyField() {
    return TextFormField(
      controller: _body,
      minLines: 4,
      maxLines: 6,
      textCapitalization: TextCapitalization.sentences,
      style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
      validator: (v) =>
          (v == null || v.trim().isEmpty) ? 'Body is required' : null,
      decoration: InputDecoration(
        labelText: 'Body',
        alignLabelWithHint: true,
        labelStyle: GoogleFonts.poppins(fontSize: 12.5, color: AppColors.muted),
        prefixIcon: const Padding(
          padding: EdgeInsets.only(bottom: 76),
          child: Icon(Icons.notes_rounded, size: 19, color: AppColors.indigo),
        ),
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
    );
  }

  Widget _prioritySegment() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Priority',
            style: GoogleFonts.outfit(
                fontSize: 11.5, fontWeight: FontWeight.w700, color: AppColors.muted)),
        const SizedBox(height: 6),
        Container(
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(
            color: const Color(0xFFE7EDF7),
            borderRadius: BorderRadius.circular(AppRadius.pill),
          ),
          child: Row(
            children: _priorities
                .map((p) => Expanded(child: _segment(p)))
                .toList(),
          ),
        ),
      ],
    );
  }

  Widget _segment(String p) {
    final selected = _priority == p;
    final color = _color(p);
    return GestureDetector(
      onTap: () => setState(() => _priority = p),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.symmetric(vertical: 9),
        decoration: BoxDecoration(
          color: selected ? Colors.white : Colors.transparent,
          borderRadius: BorderRadius.circular(AppRadius.pill),
          boxShadow: selected ? AppShadow.card : null,
        ),
        child: Text(
          p[0].toUpperCase() + p.substring(1),
          textAlign: TextAlign.center,
          style: GoogleFonts.outfit(
            fontSize: 12.5,
            fontWeight: FontWeight.w700,
            color: selected ? color : AppColors.muted,
          ),
        ),
      ),
    );
  }
}
