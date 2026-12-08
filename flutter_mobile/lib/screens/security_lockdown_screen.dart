import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../services/security_ops_service.dart';
import '../theme/app_theme.dart';

/// Lockdown & Mustering — campus-wide emergency control for the Security
/// Officer (Security_Officer_App_Plan.md §4.5 Emergency campus control).
class SecurityLockdownScreen extends StatefulWidget {
  const SecurityLockdownScreen({super.key});

  @override
  State<SecurityLockdownScreen> createState() => _SecurityLockdownScreenState();
}

class _SecurityLockdownScreenState extends State<SecurityLockdownScreen> {
  bool _loading = true;
  bool _active = false;
  List<VisitorEntry> _inside = [];

  static const List<String> _steps = [
    'Secure all gates',
    'Lock classroom blocks',
    'Escort students to muster point',
    'Account for all visitors',
    'Await all-clear from control room',
  ];
  late final List<bool> _stepDone = List<bool>.filled(_steps.length, false);

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final active = await SecurityOpsService.loadLockdown();
    final visitors = await SecurityOpsService.loadVisitors();
    if (!mounted) return;
    setState(() {
      _active = active;
      _inside = visitors.where((v) => v.isInside).toList();
      _loading = false;
    });
  }

  Future<void> _toggle() async {
    final goingActive = !_active;
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
        icon: Icon(
          goingActive ? Icons.lock_rounded : Icons.lock_open_rounded,
          color: goingActive ? AppColors.rose : AppColors.emerald,
          size: 40,
        ),
        title: Text(goingActive ? 'Activate lockdown?' : 'Lift lockdown?',
            textAlign: TextAlign.center,
            style: GoogleFonts.outfit(fontWeight: FontWeight.w800)),
        content: Text(
          goingActive
              ? 'This will secure all gates and alert every officer on campus.'
              : 'This will return the campus to normal operations.',
          textAlign: TextAlign.center,
          style: GoogleFonts.poppins(fontSize: 13),
        ),
        actionsAlignment: MainAxisAlignment.center,
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor:
                  goingActive ? AppColors.rose : AppColors.emerald,
            ),
            onPressed: () => Navigator.pop(ctx, true),
            child: Text(goingActive ? 'Activate' : 'Lift'),
          ),
        ],
      ),
    );
    if (confirm != true) return;
    await SecurityOpsService.saveLockdown(goingActive);
    if (!mounted) return;
    setState(() => _active = goingActive);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: goingActive ? AppColors.rose : AppColors.emerald,
        content: Text(goingActive
            ? 'Lockdown activated — all gates secured'
            : 'Lockdown lifted — campus normal'),
      ),
    );
  }

  void _soundAlarm() {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        backgroundColor: AppColors.rose,
        content: Text('Alarm sounding — all officers alerted'),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Lockdown & Mustering',
        subtitle: 'Emergency campus control',
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: EdgeInsets.fromLTRB(
                  16, 18, 16, 24 + MediaQuery.of(context).padding.bottom),
              children: [
                _buildStateCard(),
                const SizedBox(height: 14),
                _buildAlarmButton(),
                const SizedBox(height: 24),
                _sectionLabel('Mustering Point'),
                const SizedBox(height: 10),
                _buildMustering(),
                const SizedBox(height: 24),
                _sectionLabel('Lockdown Steps'),
                const SizedBox(height: 10),
                _buildSteps(),
              ],
            ),
    );
  }

  Widget _buildStateCard() {
    final gradient = _active
        ? const LinearGradient(
            colors: [Color(0xFF2A0B14), Color(0xFF4A1220)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          )
        : AppColors.navyBanner;
    final accent = _active ? AppColors.rose : AppColors.emerald;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(vertical: 26, horizontal: 18),
      decoration: BoxDecoration(
        gradient: gradient,
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(color: accent.withValues(alpha: 0.5)),
        boxShadow: AppShadow.tinted(accent, opacity: 0.28),
      ),
      child: Column(
        children: [
          Container(
            width: 74,
            height: 74,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.12),
              shape: BoxShape.circle,
            ),
            child: Icon(_active ? Icons.lock_rounded : Icons.shield_rounded,
                color: Colors.white, size: 34),
          ),
          const SizedBox(height: 16),
          Text(_active ? 'LOCKDOWN ACTIVE' : 'Campus Normal',
              textAlign: TextAlign.center,
              style: GoogleFonts.outfit(
                  color: Colors.white,
                  fontSize: 21,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.4)),
          const SizedBox(height: 6),
          Text(_active ? 'All gates secured' : 'All gates open · normal patrol',
              textAlign: TextAlign.center,
              style: GoogleFonts.poppins(
                  color: Colors.white.withValues(alpha: 0.82),
                  fontSize: 12.5,
                  fontWeight: FontWeight.w500)),
          const SizedBox(height: 18),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor: _active ? AppColors.emerald : AppColors.rose,
                padding: const EdgeInsets.symmetric(vertical: 13),
                shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
              ),
              onPressed: _toggle,
              icon: Icon(_active ? Icons.lock_open_rounded : Icons.lock_rounded,
                  size: 19),
              label: Text(_active ? 'Deactivate Lockdown' : 'Activate Lockdown',
                  style: GoogleFonts.outfit(
                      fontSize: 14, fontWeight: FontWeight.w700)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAlarmButton() {
    return SizedBox(
      width: double.infinity,
      child: OutlinedButton.icon(
        style: OutlinedButton.styleFrom(
          foregroundColor: AppColors.rose,
          padding: const EdgeInsets.symmetric(vertical: 13),
          side: const BorderSide(color: AppColors.roseBorder, width: 1.4),
          shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
        ),
        onPressed: _soundAlarm,
        icon: const Icon(Icons.campaign_rounded, size: 19),
        label: Text('Sound Alarm',
            style:
                GoogleFonts.outfit(fontSize: 14, fontWeight: FontWeight.w700)),
      ),
    );
  }

  Widget _sectionLabel(String text) {
    return Text(text,
        style: GoogleFonts.outfit(
            fontSize: 15, fontWeight: FontWeight.w800, color: AppColors.ink));
  }

  Widget _buildMustering() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: AppDecor.card(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text('${_inside.length}',
                  style: GoogleFonts.outfit(
                      fontSize: 40,
                      fontWeight: FontWeight.w900,
                      color: AppColors.indigo)),
              const SizedBox(width: 8),
              Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Text('visitors inside campus',
                    style: GoogleFonts.poppins(
                        fontSize: 12.5, color: AppColors.muted)),
              ),
            ],
          ),
          const SizedBox(height: 12),
          if (_inside.isEmpty)
            Row(
              children: [
                const Icon(Icons.check_circle_rounded,
                    color: AppColors.emerald, size: 18),
                const SizedBox(width: 8),
                Text('No visitors to account for',
                    style: GoogleFonts.outfit(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                        color: AppColors.emerald)),
              ],
            )
          else
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Head-count reference',
                    style: AppText.label(color: AppColors.faded)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: _inside
                      .take(8)
                      .map((v) => _nameChip(v))
                      .toList(),
                ),
              ],
            ),
        ],
      ),
    );
  }

  Widget _nameChip(VisitorEntry v) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: AppColors.indigoTint,
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.person_rounded, size: 13, color: AppColors.indigo),
          const SizedBox(width: 5),
          Text(v.name,
              style: GoogleFonts.outfit(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                  color: AppColors.indigo)),
        ],
      ),
    );
  }

  Widget _buildSteps() {
    return Container(
      decoration: AppDecor.card(),
      child: Column(
        children: [
          for (var i = 0; i < _steps.length; i++) ...[
            if (i > 0)
              const Divider(height: 1, thickness: 1, color: AppColors.borderSoft),
            CheckboxListTile(
              value: _stepDone[i],
              onChanged: (v) => setState(() => _stepDone[i] = v ?? false),
              activeColor: AppColors.emerald,
              controlAffinity: ListTileControlAffinity.leading,
              dense: true,
              title: Text(_steps[i],
                  style: GoogleFonts.outfit(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: _stepDone[i] ? AppColors.muted : AppColors.ink,
                      decoration: _stepDone[i]
                          ? TextDecoration.lineThrough
                          : TextDecoration.none)),
            ),
          ],
        ],
      ),
    );
  }
}
