import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:uuid/uuid.dart';

import '../services/security_ops_service.dart';
import '../theme/app_theme.dart';

/// Shift & Handover — roster, duty checklist and shift history for the
/// Security Officer (Security_Officer_App_Plan.md §4.7 Shift & Handover).
class SecurityShiftScreen extends StatefulWidget {
  const SecurityShiftScreen({super.key});

  @override
  State<SecurityShiftScreen> createState() => _SecurityShiftScreenState();
}

class _SecurityShiftScreenState extends State<SecurityShiftScreen> {
  static const List<String> _shiftLabels = [
    'Morning (6am–2pm)',
    'Afternoon (2pm–10pm)',
    'Night (10pm–6am)',
  ];

  bool _loading = true;
  bool _ending = false;
  String _officer = 'Security Officer';
  String _gate = SecurityOpsService.gates.first;
  String _shiftLabel = _shiftLabels.first;
  List<HandoverTask> _tasks = [];
  List<ShiftRecord> _history = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final officer = await _readOfficer();
    final gate = await SecurityOpsService.loadActiveGate();
    final tasks = await SecurityOpsService.loadHandover();
    final history = await SecurityOpsService.loadShifts();
    if (!mounted) return;
    setState(() {
      _officer = officer;
      _gate = gate;
      _tasks = tasks;
      _history = history;
      _loading = false;
    });
  }

  Future<String> _readOfficer() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString('user');
    if (raw == null || raw.isEmpty) return 'Security Officer';
    try {
      final decoded = jsonDecode(raw);
      if (decoded is Map && decoded['name'] != null) {
        final name = decoded['name'].toString().trim();
        if (name.isNotEmpty) return name;
      }
    } catch (_) {
      // Corrupt payload — fall back to the generic label.
    }
    return 'Security Officer';
  }

  int get _completed => _tasks.where((t) => t.done).length;

  Future<void> _toggleTask(int index) async {
    setState(() => _tasks[index].done = !_tasks[index].done);
    await SecurityOpsService.saveHandover(_tasks);
  }

  Future<void> _endShift() async {
    setState(() => _ending = true);
    final now = DateTime.now();
    final note = _completed == _tasks.length
        ? 'All handover tasks complete'
        : '${_tasks.length - _completed} handover task(s) pending';
    await SecurityOpsService.addShift(
      ShiftRecord(
        id: const Uuid().v4(),
        officer: _officer,
        gate: _gate,
        shiftLabel: _shiftLabel,
        startAt: now.subtract(const Duration(hours: 8)),
        endAt: now,
        note: note,
      ),
    );
    final reset =
        _tasks.map((t) => HandoverTask(id: t.id, label: t.label, done: false)).toList();
    await SecurityOpsService.saveHandover(reset);
    final history = await SecurityOpsService.loadShifts();
    if (!mounted) return;
    setState(() {
      _tasks = reset;
      _history = history;
      _ending = false;
    });
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Shift ended & handed over')),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Shift & Handover',
        subtitle: 'Roster & duty checklist',
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: EdgeInsets.fromLTRB(
                  16, 18, 16, 24 + MediaQuery.of(context).padding.bottom),
              children: [
                _buildCurrentShift(),
                const SizedBox(height: 24),
                _sectionRow('Handover Checklist',
                    '$_completed / ${_tasks.length}'),
                const SizedBox(height: 10),
                _buildProgress(),
                const SizedBox(height: 10),
                _buildChecklist(),
                const SizedBox(height: 18),
                _buildEndShift(),
                const SizedBox(height: 24),
                _sectionLabel('Recent Shifts'),
                const SizedBox(height: 10),
                _buildHistory(),
              ],
            ),
    );
  }

  Widget _buildCurrentShift() {
    return Container(
      width: double.infinity,
      decoration: AppDecor.card(),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          Container(
            width: double.infinity,
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
            decoration: const BoxDecoration(gradient: AppColors.navyBanner),
            child: Row(
              children: [
                Container(
                  width: 46,
                  height: 46,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.14),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: const Icon(Icons.badge_rounded,
                      color: Colors.white, size: 23),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('ON DUTY',
                          style: GoogleFonts.outfit(
                              color: AppColors.onNavyMuted,
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 1.2)),
                      const SizedBox(height: 2),
                      Text(_officer,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.outfit(
                              color: Colors.white,
                              fontSize: 17,
                              fontWeight: FontWeight.w800)),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text('GATE', style: AppText.label(color: AppColors.faded)),
                    const SizedBox(width: 6),
                    const Icon(Icons.sensor_door_rounded,
                        size: 14, color: AppColors.indigo),
                    const SizedBox(width: 5),
                    Text(_gate,
                        style: GoogleFonts.outfit(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w700,
                            color: AppColors.indigo)),
                  ],
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  initialValue: _shiftLabel,
                  onChanged: (v) =>
                      setState(() => _shiftLabel = v ?? _shiftLabel),
                  style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
                  decoration: InputDecoration(
                    labelText: 'Shift',
                    labelStyle: GoogleFonts.poppins(
                        fontSize: 12.5, color: AppColors.muted),
                    prefixIcon: const Icon(Icons.schedule_rounded,
                        size: 19, color: AppColors.indigo),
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
                  items: _shiftLabels
                      .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                      .toList(),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildProgress() {
    final total = _tasks.isEmpty ? 1 : _tasks.length;
    final ratio = _tasks.isEmpty ? 0.0 : _completed / total;
    return ClipRRect(
      borderRadius: BorderRadius.circular(AppRadius.pill),
      child: LinearProgressIndicator(
        value: ratio,
        minHeight: 8,
        backgroundColor: AppColors.border,
        valueColor: const AlwaysStoppedAnimation<Color>(AppColors.emerald),
      ),
    );
  }

  Widget _buildChecklist() {
    return Container(
      decoration: AppDecor.card(),
      child: Column(
        children: [
          for (var i = 0; i < _tasks.length; i++) ...[
            if (i > 0)
              const Divider(height: 1, thickness: 1, color: AppColors.borderSoft),
            CheckboxListTile(
              value: _tasks[i].done,
              onChanged: (_) => _toggleTask(i),
              activeColor: AppColors.emerald,
              controlAffinity: ListTileControlAffinity.leading,
              dense: true,
              title: Text(_tasks[i].label,
                  style: GoogleFonts.outfit(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: _tasks[i].done ? AppColors.muted : AppColors.ink,
                      decoration: _tasks[i].done
                          ? TextDecoration.lineThrough
                          : TextDecoration.none)),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildEndShift() {
    return SizedBox(
      width: double.infinity,
      child: FilledButton.icon(
        style: FilledButton.styleFrom(
          backgroundColor: AppColors.indigo,
          padding: const EdgeInsets.symmetric(vertical: 14),
          shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
        ),
        onPressed: _ending ? null : _endShift,
        icon: _ending
            ? const SizedBox(
                width: 16,
                height: 16,
                child:
                    CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
              )
            : const Icon(Icons.handshake_rounded, size: 19),
        label: Text(_ending ? 'Ending…' : 'End Shift & Handover',
            style:
                GoogleFonts.outfit(fontSize: 14, fontWeight: FontWeight.w700)),
      ),
    );
  }

  Widget _buildHistory() {
    if (_history.isEmpty) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(vertical: 22, horizontal: 16),
        decoration: AppDecor.card(),
        child: Column(
          children: [
            const Icon(Icons.history_rounded, color: AppColors.muted, size: 32),
            const SizedBox(height: 8),
            Text('No shifts recorded yet',
                style: GoogleFonts.outfit(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                    color: AppColors.ink)),
          ],
        ),
      );
    }
    return Column(
      children: _history.take(5).map(_historyCard).toList(),
    );
  }

  Widget _historyCard(ShiftRecord s) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: AppDecor.card(),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: AppColors.indigoTint,
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Icon(Icons.event_available_rounded,
                color: AppColors.indigo, size: 20),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(s.officer,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w700,
                        color: AppColors.ink)),
                const SizedBox(height: 2),
                Text('${s.shiftLabel}  •  ${s.gate}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.poppins(
                        fontSize: 11.5,
                        color: AppColors.muted,
                        fontWeight: FontWeight.w500)),
                const SizedBox(height: 3),
                Text('${_fmt(s.startAt)} → ${_fmt(s.endAt)}',
                    style: GoogleFonts.outfit(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w600,
                        color: AppColors.faded)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _sectionLabel(String text) {
    return Text(text,
        style: GoogleFonts.outfit(
            fontSize: 15, fontWeight: FontWeight.w800, color: AppColors.ink));
  }

  Widget _sectionRow(String title, String trailing) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        _sectionLabel(title),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
          decoration: AppDecor.pill(AppColors.emerald),
          child: Text(trailing,
              style: GoogleFonts.outfit(
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  color: AppColors.emerald)),
        ),
      ],
    );
  }

  String _fmt(DateTime d) {
    final l = d.toLocal();
    final h = l.hour % 12 == 0 ? 12 : l.hour % 12;
    final m = l.minute.toString().padLeft(2, '0');
    return '${l.day}/${l.month} $h:$m ${l.hour < 12 ? 'AM' : 'PM'}';
  }
}
