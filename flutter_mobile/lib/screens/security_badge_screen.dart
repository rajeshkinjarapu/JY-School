import 'dart:io';

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../config/branding.dart';
import '../services/security_ops_service.dart';
import '../theme/app_theme.dart';

/// Visitor Badge — a printable gate badge for a checked-in visitor.
/// Security_Officer_App_Plan.md §4.3.
class SecurityBadgeScreen extends StatelessWidget {
  const SecurityBadgeScreen({super.key, required this.visitor});

  final VisitorEntry visitor;

  DateTime get _validTill => visitor.checkedInAt.add(const Duration(hours: 8));

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppDecor.securityAppBar(
        title: 'Visitor Badge',
        subtitle: 'Show at gate',
      ),
      body: ListView(
        padding: EdgeInsets.fromLTRB(
            18, 20, 18, 24 + MediaQuery.of(context).padding.bottom),
        children: [
          _badgeCard(),
          const SizedBox(height: 20),
          _actions(context),
        ],
      ),
    );
  }

  Widget _badgeCard() {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: AppRadius.rLg,
        boxShadow: AppShadow.hero,
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          _headerBand(),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 22, 20, 22),
            child: Column(
              children: [
                _photo(),
                const SizedBox(height: 14),
                Text(
                  visitor.name,
                  textAlign: TextAlign.center,
                  style: AppText.heading(size: 19),
                ),
                const SizedBox(height: 4),
                Text(
                  'VISITOR PASS',
                  style: AppText.label(size: 10.5, color: AppColors.indigo),
                ),
                const SizedBox(height: 20),
                _row('Purpose', visitor.purpose),
                _row('Host', visitor.host),
                _row('Gate', visitor.gate),
                _row('Check-in time', _fmt(visitor.checkedInAt)),
                _row('Valid till', _fmt(_validTill), last: true),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _headerBand() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 16),
      decoration: const BoxDecoration(gradient: AppColors.navyBanner),
      child: Row(
        children: [
          const Icon(Icons.school_rounded, color: Colors.white, size: 22),
          const SizedBox(width: 9),
          Text(
            Branding.schoolShortName,
            style: AppText.heading(size: 16, color: Colors.white),
          ),
          const Spacer(),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.16),
              borderRadius: BorderRadius.circular(AppRadius.pill),
              border:
                  Border.all(color: Colors.white.withValues(alpha: 0.3)),
            ),
            child: Text(
              'VISITOR',
              style: AppText.label(size: 10, color: Colors.white),
            ),
          ),
        ],
      ),
    );
  }

  Widget _photo() {
    final hasPhoto = visitor.photoPath != null && visitor.photoPath!.isNotEmpty;
    return Container(
      width: 104,
      height: 104,
      decoration: BoxDecoration(
        color: AppColors.indigoTint,
        shape: BoxShape.circle,
        border: Border.all(
            color: AppColors.indigo.withValues(alpha: 0.35), width: 2),
      ),
      clipBehavior: Clip.antiAlias,
      child: hasPhoto && !kIsWeb
          ? Image.file(File(visitor.photoPath!),
              fit: BoxFit.cover,
              errorBuilder: (_, __, ___) => _initials())
          : _initials(),
    );
  }

  Widget _initials() {
    final parts = visitor.name.trim().split(RegExp(r'\s+'));
    final initials =
        parts.take(2).map((p) => p.isEmpty ? '' : p[0]).join().toUpperCase();
    return Center(
      child: Text(
        initials.isEmpty ? '?' : initials,
        style: AppText.heading(size: 34, color: AppColors.indigo),
      ),
    );
  }

  Widget _row(String label, String value, {bool last = false}) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 11),
      decoration: BoxDecoration(
        border: last
            ? null
            : const Border(
                bottom: BorderSide(color: AppColors.borderSoft),
              ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 104,
            child: Text(
              label,
              style: AppText.body(
                  size: 12, color: AppColors.faded, weight: FontWeight.w600),
            ),
          ),
          Expanded(
            child: Text(
              value.isEmpty ? '—' : value,
              style: AppText.body(
                  size: 13, color: AppColors.ink, weight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }

  Widget _actions(BuildContext context) {
    return Column(
      children: [
        SizedBox(
          width: double.infinity,
          child: FilledButton.icon(
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.indigo,
              padding: const EdgeInsets.symmetric(vertical: 14),
              shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
            ),
            onPressed: () => _copy(context),
            icon: const Icon(Icons.copy_rounded, size: 18),
            label: Text('Copy Details',
                style: AppText.heading(size: 14, color: Colors.white)),
          ),
        ),
        const SizedBox(height: 10),
        SizedBox(
          width: double.infinity,
          child: OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.navy,
              padding: const EdgeInsets.symmetric(vertical: 14),
              side: const BorderSide(color: AppColors.border),
              shape: const RoundedRectangleBorder(borderRadius: AppRadius.rMd),
            ),
            onPressed: () => Navigator.pop(context),
            icon: const Icon(Icons.check_rounded, size: 18),
            label: Text('Done',
                style: AppText.heading(size: 14, color: AppColors.navy)),
          ),
        ),
      ],
    );
  }

  Future<void> _copy(BuildContext context) async {
    final text = '${Branding.schoolShortName} — Visitor Badge\n'
        'Name: ${visitor.name}\n'
        'Purpose: ${visitor.purpose}\n'
        'Host: ${visitor.host}\n'
        'Gate: ${visitor.gate}\n'
        'Check-in: ${_fmt(visitor.checkedInAt)}\n'
        'Valid till: ${_fmt(_validTill)}';
    await Clipboard.setData(ClipboardData(text: text));
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Badge details copied')),
      );
    }
  }

  String _fmt(DateTime d) {
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    final l = d.toLocal();
    final day = l.day.toString().padLeft(2, '0');
    final h = l.hour % 12 == 0 ? 12 : l.hour % 12;
    final m = l.minute.toString().padLeft(2, '0');
    return '$day ${months[l.month - 1]}, $h:$m ${l.hour < 12 ? 'AM' : 'PM'}';
  }
}
