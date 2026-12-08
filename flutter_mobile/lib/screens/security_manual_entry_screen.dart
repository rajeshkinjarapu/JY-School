import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:uuid/uuid.dart';

import '../services/security_ops_service.dart';
import '../theme/app_theme.dart';
import 'security_offline_queue_screen.dart';

/// Manual Entry — a fallback capture path for the gate officer when the QR /
/// barcode scan is unavailable. Entries are queued offline for later sync
/// (Security_Officer_App_Plan.md §4.6 Offline & Field Reliability).
class SecurityManualEntryScreen extends StatefulWidget {
  const SecurityManualEntryScreen({super.key});

  @override
  State<SecurityManualEntryScreen> createState() =>
      _SecurityManualEntryScreenState();
}

class _SecurityManualEntryScreenState extends State<SecurityManualEntryScreen> {
  final _name = TextEditingController();
  bool _loading = true;
  bool _isIn = true;
  String _gate = SecurityOpsService.gates.first;
  List<VisitorEntry> _inside = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    final visitors = await SecurityOpsService.loadVisitors();
    final gate = await SecurityOpsService.loadActiveGate();
    if (!mounted) return;
    setState(() {
      _inside = visitors.where((v) => v.isInside).toList();
      _gate = gate;
      _loading = false;
    });
  }

  Future<void> _record() async {
    final name = _name.text.trim();
    if (name.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter a name or ID')),
      );
      return;
    }
    await SecurityOpsService.enqueue(
      QueuedAction(
        id: const Uuid().v4(),
        label: '$name • ${_isIn ? 'IN' : 'OUT'}',
        type: _isIn ? 'SCAN_IN' : 'SCAN_OUT',
        createdAt: DateTime.now(),
      ),
    );
    _name.clear();
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Entry queued for sync')),
    );
  }

  Future<void> _checkOut(VisitorEntry v) async {
    await SecurityOpsService.checkOutVisitor(v.id);
    await _load();
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('${v.name} marked OUT')),
    );
  }

  void _openQueue() {
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => const SecurityOfflineQueueScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Manual Entry',
        subtitle: 'Fallback when QR scan fails',
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: EdgeInsets.fromLTRB(
                  16, 16, 16, 24 + MediaQuery.of(context).padding.bottom),
              children: [
                _infoCard(),
                const SizedBox(height: 16),
                _formCard(),
                const SizedBox(height: 22),
                _sectionLabel('Currently Inside'),
                const SizedBox(height: 10),
                _insideList(),
                const SizedBox(height: 22),
                _queueButton(),
              ],
            ),
    );
  }

  Widget _infoCard() {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: AppDecor.card(borderColor: AppColors.amberTint),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: AppColors.amberTint,
              borderRadius: BorderRadius.circular(11),
            ),
            child: const Icon(Icons.edit_note_rounded,
                color: AppColors.amber, size: 21),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Manual gate entry',
                    style: GoogleFonts.outfit(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w700,
                        color: AppColors.ink)),
                const SizedBox(height: 3),
                Text(
                  'Use this when the QR / scan is unavailable. Entries are stored '
                  'locally and synced once connectivity returns.',
                  style: GoogleFonts.poppins(
                      fontSize: 11.5,
                      height: 1.4,
                      color: AppColors.muted,
                      fontWeight: FontWeight.w500),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _formCard() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: AppDecor.card(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          TextField(
            controller: _name,
            textCapitalization: TextCapitalization.words,
            style: GoogleFonts.poppins(fontSize: 13.5, color: AppColors.ink),
            decoration: InputDecoration(
              labelText: 'Name or ID',
              labelStyle:
                  GoogleFonts.poppins(fontSize: 12.5, color: AppColors.muted),
              prefixIcon: const Icon(Icons.badge_rounded,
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
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(flex: 3, child: _toggle()),
              const SizedBox(width: 10),
              Expanded(flex: 4, child: _gateDropdown()),
            ],
          ),
          const SizedBox(height: 16),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor: AppColors.indigo,
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
              ),
              onPressed: _record,
              icon: const Icon(Icons.login_rounded, size: 18),
              label: Text('Record Entry',
                  style: GoogleFonts.outfit(
                      fontSize: 14, fontWeight: FontWeight.w700)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _toggle() {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: const Color(0xFFE7EDF7),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Row(
        children: [
          _segment('IN', true),
          _segment('OUT', false),
        ],
      ),
    );
  }

  Widget _segment(String label, bool isIn) {
    final selected = _isIn == isIn;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _isIn = isIn),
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
              color: selected ? AppColors.navy : AppColors.muted,
            ),
          ),
        ),
      ),
    );
  }

  Widget _gateDropdown() {
    return DropdownButtonFormField<String>(
      initialValue: _gate,
      onChanged: (g) => setState(() => _gate = g ?? _gate),
      style: GoogleFonts.poppins(fontSize: 13, color: AppColors.ink),
      isExpanded: true,
      decoration: InputDecoration(
        labelText: 'Gate',
        labelStyle:
            GoogleFonts.poppins(fontSize: 12.5, color: AppColors.muted),
        prefixIcon: const Icon(Icons.sensor_door_rounded,
            size: 19, color: AppColors.indigo),
        filled: true,
        fillColor: const Color(0xFFF7F9FC),
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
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
      items: SecurityOpsService.gates
          .map((g) => DropdownMenuItem(value: g, child: Text(g)))
          .toList(),
    );
  }

  Widget _sectionLabel(String text) {
    return Text(text,
        style: GoogleFonts.outfit(
            fontSize: 15, fontWeight: FontWeight.w800, color: AppColors.ink));
  }

  Widget _insideList() {
    final list = _inside.take(6).toList();
    if (list.isEmpty) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(vertical: 20, horizontal: 16),
        decoration: AppDecor.card(),
        child: Column(
          children: [
            const Icon(Icons.how_to_reg_rounded,
                color: AppColors.teal, size: 30),
            const SizedBox(height: 8),
            Text('No visitors inside',
                style: GoogleFonts.outfit(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: AppColors.ink)),
          ],
        ),
      );
    }
    return Column(
      children: list.map(_insideRow).toList(),
    );
  }

  Widget _insideRow(VisitorEntry v) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: AppDecor.card(),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: AppColors.indigoTint,
              borderRadius: BorderRadius.circular(11),
            ),
            child: const Icon(Icons.person_rounded,
                color: AppColors.indigo, size: 19),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(v.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.outfit(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w700,
                        color: AppColors.ink)),
                const SizedBox(height: 2),
                Text('Host: ${v.host}  •  ${_fmtTime(v.checkedInAt)}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.poppins(
                        fontSize: 11.5,
                        color: AppColors.muted,
                        fontWeight: FontWeight.w500)),
              ],
            ),
          ),
          const SizedBox(width: 8),
          OutlinedButton(
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.emerald,
              side: const BorderSide(color: AppColors.emeraldBorder),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(AppRadius.sm)),
            ),
            onPressed: () => _checkOut(v),
            child: Text('Mark OUT',
                style: GoogleFonts.outfit(
                    fontSize: 11, fontWeight: FontWeight.w700)),
          ),
        ],
      ),
    );
  }

  Widget _queueButton() {
    return SizedBox(
      width: double.infinity,
      child: OutlinedButton.icon(
        style: OutlinedButton.styleFrom(
          foregroundColor: AppColors.navy,
          side: const BorderSide(color: AppColors.border),
          backgroundColor: Colors.white,
          padding: const EdgeInsets.symmetric(vertical: 14),
          shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
        ),
        onPressed: _openQueue,
        icon: const Icon(Icons.cloud_sync_rounded, size: 19),
        label: Text('View Offline Queue',
            style:
                GoogleFonts.outfit(fontSize: 13.5, fontWeight: FontWeight.w700)),
      ),
    );
  }

  String _fmtTime(DateTime d) {
    final local = d.toLocal();
    final h = local.hour % 12 == 0 ? 12 : local.hour % 12;
    final m = local.minute.toString().padLeft(2, '0');
    return '$h:$m ${local.hour < 12 ? 'AM' : 'PM'}';
  }
}
