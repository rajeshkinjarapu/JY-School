import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:uuid/uuid.dart';

import '../services/security_ops_service.dart';
import '../theme/app_theme.dart';

/// Emergency & SOS — one-tap panic alert plus quick-dial to the control room
/// and emergency services. Security_Officer_App_Plan.md §4.5.
class SecurityEmergencyScreen extends StatefulWidget {
  const SecurityEmergencyScreen({super.key});

  @override
  State<SecurityEmergencyScreen> createState() => _SecurityEmergencyScreenState();
}

class _SecurityEmergencyScreenState extends State<SecurityEmergencyScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pulse;
  bool _loading = true;
  bool _arming = false;
  DateTime? _lastAlert;
  String _gate = SecurityOpsService.gates.first;
  List<SosEvent> _recent = [];

  /// Emergency contacts. Numbers are placeholders — wire them to the school's
  /// control-room directory (backend) before production release.
  static const List<_Contact> _contacts = [
    _Contact('Control Room', '+91 98765 43210', Icons.support_agent_rounded),
    _Contact('Principal', '+91 98765 43211', Icons.school_rounded),
    _Contact('Security Head', '+91 98765 43212', Icons.shield_rounded),
    _Contact('Police', '100', Icons.local_police_rounded),
    _Contact('Ambulance', '108', Icons.local_hospital_rounded),
    _Contact('Fire', '101', Icons.fire_truck_rounded),
  ];

  @override
  void initState() {
    super.initState();
    _pulse = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat(reverse: true);
    _load();
  }

  @override
  void dispose() {
    _pulse.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    final recent = await SecurityOpsService.loadSosEvents();
    final gate = await SecurityOpsService.loadActiveGate();
    if (!mounted) return;
    setState(() {
      _recent = recent;
      _gate = gate;
      _lastAlert = recent.isNotEmpty ? recent.first.createdAt : null;
      _loading = false;
    });
  }

  Future<void> _triggerSos() async {
    if (_arming) return;
    setState(() => _arming = true);
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: AppRadius.rMd),
        icon: const Icon(Icons.warning_amber_rounded,
            color: AppColors.rose, size: 40),
        title: Text('Send emergency alert?',
            textAlign: TextAlign.center,
            style: GoogleFonts.outfit(fontWeight: FontWeight.w800)),
        content: Text(
          'This will alert the control room and admin with your location ($_gate).',
          textAlign: TextAlign.center,
          style: GoogleFonts.poppins(fontSize: 13),
        ),
        actionsAlignment: MainAxisAlignment.center,
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          FilledButton.icon(
            style: FilledButton.styleFrom(backgroundColor: AppColors.rose),
            onPressed: () => Navigator.pop(ctx, true),
            icon: const Icon(Icons.sos_rounded, size: 18),
            label: const Text('SEND SOS'),
          ),
        ],
      ),
    );
    if (confirm != true) {
      if (mounted) setState(() => _arming = false);
      return;
    }
    final now = DateTime.now();
    await SecurityOpsService.addSosEvent(
      SosEvent(id: const Uuid().v4(), gate: _gate, createdAt: now),
    );
    if (!mounted) return;
    setState(() {
      _lastAlert = now;
      _arming = false;
      _recent = [SosEvent(id: 'local', gate: _gate, createdAt: now), ..._recent];
    });
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        backgroundColor: AppColors.rose,
        content: Text('SOS sent — control room notified'),
      ),
    );
  }

  Future<void> _call(String number) async {
    final uri = Uri(scheme: 'tel', path: number);
    try {
      final ok = await launchUrl(uri, mode: LaunchMode.externalApplication);
      if (!ok && mounted) _callFallback(number);
    } catch (_) {
      if (mounted) _callFallback(number);
    }
  }

  void _callFallback(String number) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Call $number (dialer unavailable in preview)')),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Emergency',
        subtitle: 'SOS · Panic · Quick call',
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: EdgeInsets.fromLTRB(
                  16, 18, 16, 24 + MediaQuery.of(context).padding.bottom),
              children: [
                _buildSosArea(),
                const SizedBox(height: 22),
                _sectionLabel('Emergency Contacts'),
                const SizedBox(height: 10),
                _buildContacts(),
                const SizedBox(height: 22),
                _sectionLabel('Recent SOS Activity'),
                const SizedBox(height: 10),
                _buildRecent(),
              ],
            ),
    );
  }

  Widget _buildSosArea() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(vertical: 26, horizontal: 18),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF2A0B14), Color(0xFF4A1220)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(color: AppColors.rose.withValues(alpha: 0.5)),
        boxShadow: AppShadow.tinted(AppColors.rose, opacity: 0.28),
      ),
      child: Column(
        children: [
          Text('PANIC BUTTON',
              style: GoogleFonts.outfit(
                  color: Colors.white70,
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 2)),
          const SizedBox(height: 18),
          GestureDetector(
            onTap: _triggerSos,
            child: AnimatedBuilder(
              animation: _pulse,
              builder: (_, __) {
                final glow = 0.35 + (_pulse.value * 0.35);
                return Container(
                  width: 168,
                  height: 168,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.rose.withValues(alpha: glow),
                        blurRadius: 30 + (_pulse.value * 26),
                        spreadRadius: 2 + (_pulse.value * 6),
                      ),
                    ],
                  ),
                  child: Container(
                    decoration: const BoxDecoration(
                      shape: BoxShape.circle,
                      gradient: AppColors.dangerAction,
                    ),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(Icons.sos_rounded,
                            color: Colors.white, size: 52),
                        const SizedBox(height: 6),
                        Text('SOS',
                            style: GoogleFonts.outfit(
                                color: Colors.white,
                                fontSize: 22,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 3)),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 18),
          Text('Tap to alert the control room with your gate location',
              textAlign: TextAlign.center,
              style: GoogleFonts.poppins(
                  color: Colors.white.withValues(alpha: 0.82),
                  fontSize: 12,
                  fontWeight: FontWeight.w500)),
          const SizedBox(height: 6),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.sensor_door_rounded,
                  color: Colors.white60, size: 14),
              const SizedBox(width: 5),
              Text('Gate: $_gate',
                  style: GoogleFonts.outfit(
                      color: Colors.white70,
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700)),
            ],
          ),
          if (_lastAlert != null) ...[
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.10),
                borderRadius: BorderRadius.circular(AppRadius.pill),
                border: Border.all(color: Colors.white.withValues(alpha: 0.22)),
              ),
              child: Text(
                'Last alert: ${_fmt(_lastAlert!)}',
                style: GoogleFonts.outfit(
                    color: Colors.white,
                    fontSize: 11,
                    fontWeight: FontWeight.w700),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _sectionLabel(String text) {
    return Text(text,
        style: GoogleFonts.outfit(
            fontSize: 15, fontWeight: FontWeight.w800, color: AppColors.ink));
  }

  Widget _buildContacts() {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadow.card,
      ),
      child: Column(
        children: [
          for (var i = 0; i < _contacts.length; i++) ...[
            if (i > 0)
              const Divider(height: 1, thickness: 1, color: AppColors.borderSoft),
            _contactRow(_contacts[i]),
          ],
        ],
      ),
    );
  }

  Widget _contactRow(_Contact c) {
    return InkWell(
      onTap: () => _call(c.number),
      borderRadius: AppRadius.rMd,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        child: Row(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: AppColors.roseTint,
                borderRadius: BorderRadius.circular(11),
              ),
              child: Icon(c.icon, color: AppColors.rose, size: 19),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(c.label,
                      style: GoogleFonts.outfit(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w700,
                          color: AppColors.ink)),
                  Text(c.number,
                      style: GoogleFonts.poppins(
                          fontSize: 12, color: AppColors.muted)),
                ],
              ),
            ),
            Container(
              width: 36,
              height: 36,
              decoration: const BoxDecoration(
                color: AppColors.emeraldTint,
                shape: BoxShape.circle,
              ),
              child: const Icon(Icons.call_rounded,
                  color: AppColors.emerald, size: 18),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRecent() {
    if (_recent.isEmpty) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(vertical: 22, horizontal: 16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppRadius.md),
          border: Border.all(color: AppColors.border),
        ),
        child: Column(
          children: [
            const Icon(Icons.health_and_safety_rounded,
                color: AppColors.emerald, size: 32),
            const SizedBox(height: 8),
            Text('All clear — no alerts raised',
                style: GoogleFonts.outfit(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                    color: AppColors.ink)),
          ],
        ),
      );
    }
    return Column(
      children: _recent.take(6).map((e) {
        return Container(
          margin: const EdgeInsets.only(bottom: 8),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(AppRadius.sm),
            border: Border.all(color: AppColors.roseBorder),
          ),
          child: Row(
            children: [
              const Icon(Icons.sos_rounded, color: AppColors.rose, size: 20),
              const SizedBox(width: 10),
              Expanded(
                child: Text('SOS raised at ${e.gate}',
                    style: GoogleFonts.outfit(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                        color: AppColors.ink)),
              ),
              Text(_fmt(e.createdAt),
                  style: GoogleFonts.outfit(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w600,
                      color: AppColors.faded)),
            ],
          ),
        );
      }).toList(),
    );
  }

  String _fmt(DateTime d) {
    final l = d.toLocal();
    final h = l.hour % 12 == 0 ? 12 : l.hour % 12;
    final m = l.minute.toString().padLeft(2, '0');
    return '${l.day}/${l.month} $h:$m ${l.hour < 12 ? 'AM' : 'PM'}';
  }
}

class _Contact {
  final String label;
  final String number;
  final IconData icon;
  const _Contact(this.label, this.number, this.icon);
}
