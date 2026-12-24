import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../config/branding.dart';
import '../services/api_service.dart';

class GatePassStatusMeta {
  final String label;
  final Color color;
  final Color bgColor;
  final Color borderColor;
  final IconData icon;

  const GatePassStatusMeta({
    required this.label,
    required this.color,
    required this.bgColor,
    required this.borderColor,
    required this.icon,
  });
}

GatePassStatusMeta getGatePassStatusMeta(String? rawStatus) {
  switch ((rawStatus ?? '').toUpperCase()) {
    case 'APPROVED':
      return const GatePassStatusMeta(
        label: 'APPROVED · READY AT GATE',
        color: Color(0xFF4F46E5),
        bgColor: Color(0xFFEEF2FF),
        borderColor: Color(0xFFC7D2FE),
        icon: Icons.verified_rounded,
      );
    case 'ACTIVE':
      return const GatePassStatusMeta(
        label: 'OUTSIDE CAMPUS',
        color: Color(0xFFD97706),
        bgColor: Color(0xFFFEF3C7),
        borderColor: Color(0xFFFDE68A),
        icon: Icons.directions_run_rounded,
      );
    case 'COMPLETED':
      return const GatePassStatusMeta(
        label: 'SAFELY RETURNED',
        color: Color(0xFF059669),
        bgColor: Color(0xFFECFDF5),
        borderColor: Color(0xFFA7F3D0),
        icon: Icons.check_circle_rounded,
      );
    case 'REJECTED':
      return const GatePassStatusMeta(
        label: 'REJECTED',
        color: Color(0xFFE11D48),
        bgColor: Color(0xFFFFF1F2),
        borderColor: Color(0xFFFECDD3),
        icon: Icons.cancel_rounded,
      );
    case 'PENDING':
    default:
      return const GatePassStatusMeta(
        label: 'PENDING APPROVAL',
        color: Color(0xFFB45309),
        bgColor: Color(0xFFFFFBEB),
        borderColor: Color(0xFFFDE68A),
        icon: Icons.hourglass_top_rounded,
      );
  }
}

class GatePassViewScreen extends StatefulWidget {
  final dynamic pass;
  final bool isStudentTab;
  final Color statusColor;
  final String? userRole;
  final bool justIssued;

  const GatePassViewScreen({
    super.key,
    required this.pass,
    required this.isStudentTab,
    required this.statusColor,
    this.userRole,
    this.justIssued = false,
  });

  @override
  State<GatePassViewScreen> createState() => _GatePassViewScreenState();
}

class _GatePassViewScreenState extends State<GatePassViewScreen> {
  late Map<String, dynamic> _pass;
  bool _actionBusy = false;

  @override
  void initState() {
    super.initState();
    _pass = widget.pass is Map<String, dynamic>
        ? Map<String, dynamic>.from(widget.pass)
        : Map<String, dynamic>.from((widget.pass as Map?) ?? {});
  }

  String _formatStamp(dynamic raw) {
    if (raw == null || raw.toString().trim().isEmpty) return '--';
    final s = raw.toString().trim();
    try {
      final dt = DateTime.parse(s).toLocal();
      return DateFormat('dd MMM yyyy, hh:mm a').format(dt);
    } catch (_) {
      return s;
    }
  }

  Future<void> _updatePassStatus(String nextStatus, {String? rejectionReason}) async {
    final id = _pass['id']?.toString() ?? '';
    if (id.isEmpty) return;

    setState(() => _actionBusy = true);
    try {
      final payload = <String, dynamic>{'status': nextStatus};
      if (rejectionReason != null && rejectionReason.isNotEmpty) {
        payload['rejectionReason'] = rejectionReason;
      }
      final res = await ApiService.updateGatePass(id, payload);
      if (!mounted) return;
      if (res['success'] == true) {
        setState(() {
          if (res['data'] is Map) {
            _pass = Map<String, dynamic>.from(res['data']);
          } else {
            _pass['status'] = nextStatus;
          }
          _actionBusy = false;
        });
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Gate Pass updated to ${getGatePassStatusMeta(nextStatus).label}'),
            backgroundColor: const Color(0xFF059669),
            behavior: SnackBarBehavior.floating,
          ),
        );
      } else {
        setState(() => _actionBusy = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(res['message'] ?? 'Failed to update Gate Pass'),
            backgroundColor: const Color(0xFFE11D48),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        setState(() => _actionBusy = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error: $e'), backgroundColor: const Color(0xFFE11D48)),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final isStudent = (_pass['requestType'] ?? (widget.isStudentTab ? 'STUDENT' : 'TEACHER')) == 'STUDENT';
    final name = isStudent
        ? ((_pass['student'] as Map?)?['user']?['name'] ?? 'Student')
        : ((_pass['requester'] as Map?)?['name'] ?? 'Staff Member');
    final photoRaw = isStudent
        ? (_pass['student'] as Map?)?['user']?['photoUrl']
        : (_pass['requester'] as Map?)?['photoUrl'];
    final photoUrl = (photoRaw != null && photoRaw.toString().isNotEmpty)
        ? ApiService.getImageUrl(photoRaw.toString())
        : '';
    final classSec = isStudent && _pass['student']?['class'] != null
        ? '${_pass['student']['class']['name'] ?? ''}${(_pass['student']['class']['section'] ?? '').toString().isNotEmpty ? ' - ${_pass['student']['class']['section']}' : ''}'
        : (_pass['requester']?['role'] ?? 'Teaching Staff');
    final rollOrId = isStudent
        ? ((_pass['student'] as Map?)?['rollNo'] ?? '')
        : '';
    final fatherName = isStudent ? ((_pass['student'] as Map?)?['fatherName'] ?? '') : '';

    final slipNumber = (_pass['slipNumber'] ?? '').toString().trim().isNotEmpty
        ? _pass['slipNumber'].toString().trim()
        : 'GP-${(_pass['id'] ?? '000000').toString().substring(0, (_pass['id'] ?? '').toString().length >= 6 ? 6 : (_pass['id'] ?? '').toString().length).toUpperCase()}';
    final qrPayload = slipNumber;

    final destination = (_pass['destination'] ?? '').toString().trim().isNotEmpty
        ? _pass['destination'].toString().trim()
        : 'Not specified';
    final reason = (_pass['reason'] ?? '').toString().trim().isNotEmpty
        ? _pass['reason'].toString().trim()
        : 'Not specified';

    final rawPhone = isStudent
        ? ((_pass['student'] as Map?)?['mobileNumber'] ??
            (_pass['student'] as Map?)?['user']?['phone'] ??
            (_pass['student'] as Map?)?['user']?['phoneNumber'] ??
            '')
        : ((_pass['requester'] as Map?)?['phone'] ??
            (_pass['requester'] as Map?)?['phoneNumber'] ??
            '');
    final phoneStr = rawPhone.toString().trim().isNotEmpty ? rawPhone.toString().trim() : 'On School Record';

    final status = (_pass['status'] ?? 'PENDING').toString().toUpperCase();
    final meta = getGatePassStatusMeta(status);
    final approvedBy = _pass['approvedBy'] is Map ? (_pass['approvedBy']['name'] ?? 'Admin') : 'Awaiting Approval';

    final role = (widget.userRole ?? '').toUpperCase();
    final isAdmin = role == 'ADMIN' || role == 'SUPER_ADMIN' || role == 'GROUP_CHAIRMAN';
    final isSecurity = role == 'SECURITY';
    final canGateAction = isAdmin || isSecurity;

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FC),
      appBar: AppBar(
        elevation: 0,
        backgroundColor: const Color(0xFF00114F),
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF00114F), Color(0xFF000A30)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
        ),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: Colors.white, size: 22),
          onPressed: () => Navigator.pop(context, true),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Digital Gate Pass',
              style: GoogleFonts.outfit(
                fontWeight: FontWeight.w800,
                color: Colors.white,
                fontSize: 18,
              ),
            ),
            Text(
              'Pass No: $slipNumber',
              style: GoogleFonts.poppins(
                color: Colors.white70,
                fontSize: 11,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: () => printGatePassSlip(context, _pass),
            icon: const Icon(Icons.print_rounded, color: Colors.white),
            tooltip: 'Print Dual-Copy PDF',
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
        child: Column(
          children: [
            if (widget.justIssued)
              Container(
                margin: const EdgeInsets.only(bottom: 14),
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                decoration: BoxDecoration(
                  color: const Color(0xFFECFDF5),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFA7F3D0)),
                ),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: const Color(0xFF10B981),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Icon(Icons.qr_code_2_rounded, color: Colors.white, size: 20),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Gate Pass Generated!',
                            style: GoogleFonts.outfit(
                              color: const Color(0xFF065F46),
                              fontWeight: FontWeight.w800,
                              fontSize: 14,
                            ),
                          ),
                          Text(
                            'Present this QR Code or Pass Number ($slipNumber) at the Security Gate.',
                            style: GoogleFonts.poppins(
                              color: const Color(0xFF047857),
                              fontSize: 11.5,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),

            // Main Crisp Light Digital Gate Pass Card
            Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: const Color(0xFFE2E8F0)),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF4F46E5).withOpacity(0.06),
                    blurRadius: 24,
                    offset: const Offset(0, 10),
                  ),
                ],
              ),
              child: Column(
                children: [
                  // Gradient Accent Bar
                  Container(
                    height: 6,
                    decoration: const BoxDecoration(
                      borderRadius: BorderRadius.vertical(top: Radius.circular(23)),
                      gradient: LinearGradient(
                        colors: [Color(0xFF4F46E5), Color(0xFF7C3AED), Color(0xFF10B981)],
                      ),
                    ),
                  ),

                  // Header Strip inside card
                  Padding(
                    padding: const EdgeInsets.fromLTRB(20, 16, 20, 12),
                    child: Row(
                      children: [
                        Container(
                          width: 42,
                          height: 42,
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(
                              colors: [Color(0xFF00114F), Color(0xFF4F46E5)],
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                            ),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Center(
                            child: Text(
                              'JY',
                              style: GoogleFonts.outfit(
                                color: Colors.white,
                                fontSize: 15,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 0.5,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '${Branding.schoolShortName} · GATE PASS',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.outfit(
                                  color: const Color(0xFF0F172A),
                                  fontSize: 14,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 0.5,
                                ),
                              ),
                              Text(
                                'Issued: ${_formatStamp(_pass['createdAt'] ?? _pass['requestedDate'])}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.poppins(
                                  color: const Color(0xFF64748B),
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                          decoration: BoxDecoration(
                            color: isStudent ? const Color(0xFFEEF2FF) : const Color(0xFFECFDF5),
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: isStudent ? const Color(0xFFC7D2FE) : const Color(0xFFA7F3D0),
                            ),
                          ),
                          child: Text(
                            isStudent ? 'STUDENT' : 'STAFF',
                            style: GoogleFonts.poppins(
                              color: isStudent ? const Color(0xFF4F46E5) : const Color(0xFF059669),
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                  // Status Pill Banner
                  Container(
                    margin: const EdgeInsets.symmetric(horizontal: 20),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    decoration: BoxDecoration(
                      color: meta.bgColor,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: meta.borderColor),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(meta.icon, color: meta.color, size: 18),
                        const SizedBox(width: 8),
                        Text(
                          meta.label,
                          style: GoogleFonts.outfit(
                            color: meta.color,
                            fontWeight: FontWeight.w800,
                            fontSize: 13,
                            letterSpacing: 0.6,
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 18),

                  // Person Identity Section
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    child: Row(
                      children: [
                        Container(
                          width: 72,
                          height: 72,
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(
                              colors: [Color(0xFFEEF2FF), Color(0xFFE0E7FF)],
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                            ),
                            borderRadius: BorderRadius.circular(18),
                            border: Border.all(color: const Color(0xFFC7D2FE), width: 1.5),
                          ),
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(16.5),
                            child: photoUrl.isNotEmpty
                                ? Image.network(
                                    photoUrl,
                                    fit: BoxFit.cover,
                                    errorBuilder: (_, __, ___) => Center(
                                      child: Text(
                                        name.toString().isNotEmpty
                                            ? name.toString()[0].toUpperCase()
                                            : 'G',
                                        style: GoogleFonts.outfit(
                                          color: const Color(0xFF4F46E5),
                                          fontSize: 28,
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                    ),
                                  )
                                : Center(
                                    child: Text(
                                      name.toString().isNotEmpty
                                          ? name.toString()[0].toUpperCase()
                                          : 'G',
                                      style: GoogleFonts.outfit(
                                        color: const Color(0xFF4F46E5),
                                        fontSize: 28,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                  ),
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                name.toString(),
                                style: GoogleFonts.outfit(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 19,
                                  color: const Color(0xFF0F172A),
                                ),
                              ),
                              const SizedBox(height: 3),
                              Text(
                                rollOrId.toString().isNotEmpty
                                    ? '$classSec  •  Roll: $rollOrId'
                                    : classSec.toString(),
                                style: GoogleFonts.poppins(
                                  color: const Color(0xFF475569),
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              if (fatherName.toString().isNotEmpty) ...[
                                const SizedBox(height: 2),
                                Text(
                                  'Father: $fatherName',
                                  style: GoogleFonts.poppins(
                                    color: const Color(0xFF64748B),
                                    fontSize: 11.5,
                                  ),
                                ),
                              ],
                              const SizedBox(height: 4),
                              Row(
                                children: [
                                  const Icon(Icons.phone_rounded, size: 13, color: Color(0xFF64748B)),
                                  const SizedBox(width: 4),
                                  Text(
                                    phoneStr,
                                    style: GoogleFonts.poppins(
                                      color: const Color(0xFF475569),
                                      fontSize: 12,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 20),

                  // Ticket Perforation Divider
                  Row(
                    children: [
                      Container(
                        width: 14,
                        height: 28,
                        decoration: const BoxDecoration(
                          color: Color(0xFFF4F7FC),
                          borderRadius: BorderRadius.horizontal(right: Radius.circular(14)),
                        ),
                      ),
                      Expanded(
                        child: LayoutBuilder(
                          builder: (ctx, constraints) {
                            final dashCount = (constraints.maxWidth / 10).floor();
                            return Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: List.generate(
                                dashCount,
                                (_) => Container(
                                  width: 5,
                                  height: 1.5,
                                  color: const Color(0xFFCBD5E1),
                                ),
                              ),
                            );
                          },
                        ),
                      ),
                      Container(
                        width: 14,
                        height: 28,
                        decoration: const BoxDecoration(
                          color: Color(0xFFF4F7FC),
                          borderRadius: BorderRadius.horizontal(left: Radius.circular(14)),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 18),

                  // QR Code + Random Gate Pass Number Card
                  Container(
                    margin: const EdgeInsets.symmetric(horizontal: 20),
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      children: [
                        Text(
                          'SECURITY VERIFICATION QR & PASS NO',
                          style: GoogleFonts.poppins(
                            color: const Color(0xFF64748B),
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.1,
                          ),
                        ),
                        const SizedBox(height: 12),
                        Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(18),
                            border: Border.all(color: const Color(0xFFE2E8F0), width: 1.5),
                          ),
                          child: QrImageView(
                            data: qrPayload,
                            version: QrVersions.auto,
                            size: 160.0,
                            eyeStyle: const QrEyeStyle(
                              eyeShape: QrEyeShape.square,
                              color: Color(0xFF1E293B),
                            ),
                            dataModuleStyle: const QrDataModuleStyle(
                              dataModuleShape: QrDataModuleShape.square,
                              color: Color(0xFF1E293B),
                            ),
                          ),
                        ),
                        const SizedBox(height: 14),
                        InkWell(
                          onTap: () async {
                            await Clipboard.setData(ClipboardData(text: slipNumber));
                            if (mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text('Copied Pass Number: $slipNumber'),
                                  behavior: SnackBarBehavior.floating,
                                ),
                              );
                            }
                          },
                          borderRadius: BorderRadius.circular(14),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(color: const Color(0xFFC7D2FE), width: 1.5),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.confirmation_number_rounded,
                                    color: Color(0xFF4F46E5), size: 18),
                                const SizedBox(width: 8),
                                Text(
                                  slipNumber,
                                  style: GoogleFonts.outfit(
                                    color: const Color(0xFF312E81),
                                    fontWeight: FontWeight.w900,
                                    fontSize: 18,
                                    letterSpacing: 1.4,
                                  ),
                                ),
                                const SizedBox(width: 8),
                                const Icon(Icons.copy_rounded, color: Color(0xFF6366F1), size: 16),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 18),

                  // Details Grid
                  Container(
                    margin: const EdgeInsets.fromLTRB(20, 0, 20, 20),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      children: [
                        _buildDetailRow('Reason', reason),
                        const Divider(height: 20, color: Color(0xFFE2E8F0)),
                        _buildDetailRow('Destination', destination),
                        const Divider(height: 20, color: Color(0xFFE2E8F0)),
                        _buildDetailRow(
                          'Exit / Return Time',
                          '${_pass['exitTime'] ?? '--'}  →  ${_pass['returnTime'] ?? 'Open'}',
                        ),
                        if (_pass['actualExitTime'] != null) ...[
                          const Divider(height: 20, color: Color(0xFFE2E8F0)),
                          _buildDetailRow('Actual Gate Exit', _formatStamp(_pass['actualExitTime'])),
                        ],
                        if (_pass['actualReturnTime'] != null) ...[
                          const Divider(height: 20, color: Color(0xFFE2E8F0)),
                          _buildDetailRow('Actual Return', _formatStamp(_pass['actualReturnTime'])),
                        ],
                        const Divider(height: 20, color: Color(0xFFE2E8F0)),
                        _buildDetailRow('Authorized By', approvedBy.toString()),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: SafeArea(
        bottom: true,
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
          decoration: const BoxDecoration(
            color: Colors.white,
            border: Border(top: BorderSide(color: Color(0xFFE2E8F0))),
          ),
          child: Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => printGatePassSlip(context, _pass),
                  icon: const Icon(Icons.print_rounded, size: 18),
                  label: Text(
                    'Print Slip',
                    style: GoogleFonts.outfit(fontWeight: FontWeight.w700),
                  ),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: const Color(0xFF4F46E5),
                    side: const BorderSide(color: Color(0xFFC7D2FE)),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                ),
              ),
              if (canGateAction && status == 'PENDING' && isAdmin) ...[
                const SizedBox(width: 10),
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: _actionBusy ? null : () => _updatePassStatus('APPROVED'),
                    icon: const Icon(Icons.check_rounded, size: 18, color: Colors.white),
                    label: Text(
                      _actionBusy ? 'Saving...' : 'Approve Pass',
                      style: GoogleFonts.outfit(fontWeight: FontWeight.w700, color: Colors.white),
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF10B981),
                      elevation: 0,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                  ),
                ),
              ] else if (canGateAction && status == 'APPROVED') ...[
                const SizedBox(width: 10),
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: _actionBusy ? null : () => _updatePassStatus('ACTIVE'),
                    icon: const Icon(Icons.logout_rounded, size: 18, color: Colors.white),
                    label: Text(
                      _actionBusy ? 'Updating...' : 'Mark Gate Exit',
                      style: GoogleFonts.outfit(fontWeight: FontWeight.w700, color: Colors.white),
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFFD97706),
                      elevation: 0,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                  ),
                ),
              ] else if (canGateAction && status == 'ACTIVE') ...[
                const SizedBox(width: 10),
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: _actionBusy ? null : () => _updatePassStatus('COMPLETED'),
                    icon: const Icon(Icons.login_rounded, size: 18, color: Colors.white),
                    label: Text(
                      _actionBusy ? 'Updating...' : 'Mark Returned',
                      style: GoogleFonts.outfit(fontWeight: FontWeight.w700, color: Colors.white),
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF059669),
                      elevation: 0,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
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

  Widget _buildDetailRow(String label, String value) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          flex: 2,
          child: Text(
            label,
            style: GoogleFonts.poppins(
              color: const Color(0xFF64748B),
              fontSize: 12.5,
              fontWeight: FontWeight.w500,
            ),
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          flex: 3,
          child: Text(
            value,
            style: GoogleFonts.poppins(
              color: const Color(0xFF0F172A),
              fontSize: 13,
              fontWeight: FontWeight.w600,
            ),
            textAlign: TextAlign.right,
          ),
        ),
      ],
    );
  }
}

Future<void> printGatePassSlip(BuildContext context, dynamic pass) async {
  try {
    final pdfBytes = await _buildDualCopyPdfPass(pass);
    await Printing.layoutPdf(
      onLayout: (PdfPageFormat format) async => pdfBytes,
      name: 'GatePass_${pass['slipNumber'] ?? 'Pass'}.pdf',
    );
  } catch (e) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to print: $e')),
      );
    }
  }
}

Future<Uint8List> _buildDualCopyPdfPass(dynamic pass) async {
  final pdf = pw.Document();
  final isStudent = pass['requestType'] == 'STUDENT';
  final name = isStudent
      ? ((pass['student'] as Map?)?['user']?['name'] ?? 'Unknown')
      : ((pass['requester'] as Map?)?['name'] ?? 'Unknown');
  final slipNumber = (pass['slipNumber'] ?? 'GP-000000').toString();
  final destination = (pass['destination'] ?? 'N/A').toString();
  final reason = (pass['reason'] ?? 'N/A').toString();

  final rawPhone = (isStudent
          ? ((pass['student'] as Map?)?['mobileNumber'] ??
              (pass['student'] as Map?)?['user']?['phone'] ??
              (pass['student'] as Map?)?['user']?['phoneNumber'] ??
              '')
          : ((pass['requester'] as Map?)?['phone'] ??
              (pass['requester'] as Map?)?['phoneNumber'] ??
              ''))
      .toString();
  final String maskedPhone = (rawPhone.length >= 4)
      ? 'xxxx ${rawPhone.substring(rawPhone.length - 4)}'
      : (rawPhone.isNotEmpty ? rawPhone : 'N/A');

  final String classSec = isStudent && pass['student']?['class'] != null
      ? '${pass['student']['class']['name'] ?? pass['student']['class']['className'] ?? ''} - ${pass['student']['class']['section'] ?? ''}'
          .trim()
      : 'N/A';
  final String fatherName = isStudent ? (pass['student']?['fatherName'] ?? 'N/A').toString() : 'N/A';
  final String designation = !isStudent
      ? (pass['requester']?['designation'] ?? pass['requester']?['role'] ?? 'Staff Member').toString()
      : 'N/A';

  pw.ImageProvider? photoProvider;
  final photoUrl = isStudent
      ? ((pass['student'] as Map?)?['user']?['photoUrl'])
      : ((pass['requester'] as Map?)?['photoUrl']);
  if (photoUrl != null && photoUrl.toString().isNotEmpty) {
    try {
      final fullUrl = ApiService.getImageUrl(photoUrl.toString());
      photoProvider = await networkImage(fullUrl);
    } catch (_) {}
  }

  pdf.addPage(
    pw.Page(
      pageFormat: PdfPageFormat.a4.landscape,
      margin: const pw.EdgeInsets.all(24),
      build: (pw.Context context) {
        return pw.Row(
          mainAxisAlignment: pw.MainAxisAlignment.spaceEvenly,
          crossAxisAlignment: pw.CrossAxisAlignment.stretch,
          children: [
            _buildPdfPassBox('HOLDER COPY', isStudent, name, maskedPhone, slipNumber, destination, reason,
                classSec, fatherName, designation, photoProvider),
            pw.SizedBox(width: 20),
            pw.Container(
              width: 1,
              decoration: const pw.BoxDecoration(
                border: pw.Border(
                  left: pw.BorderSide(color: PdfColors.grey400, style: pw.BorderStyle.dashed),
                ),
              ),
            ),
            pw.SizedBox(width: 20),
            _buildPdfPassBox('SECURITY COPY', isStudent, name, maskedPhone, slipNumber, destination, reason,
                classSec, fatherName, designation, photoProvider),
          ],
        );
      },
    ),
  );
  return pdf.save();
}

pw.Widget _buildPdfPassBox(
  String copyType,
  bool isStudent,
  String name,
  String maskedPhone,
  String slipNumber,
  String destination,
  String reason,
  String classSec,
  String fatherName,
  String designation,
  pw.ImageProvider? photoProvider,
) {
  return pw.Expanded(
    child: pw.Container(
      decoration: pw.BoxDecoration(
        border: pw.Border.all(width: 1.5, color: PdfColors.indigo700),
        borderRadius: const pw.BorderRadius.all(pw.Radius.circular(12)),
      ),
      child: pw.Column(
        crossAxisAlignment: pw.CrossAxisAlignment.stretch,
        children: [
          pw.Container(
            padding: const pw.EdgeInsets.symmetric(vertical: 9),
            decoration: const pw.BoxDecoration(
              color: PdfColors.indigo700,
              borderRadius: pw.BorderRadius.only(
                topLeft: pw.Radius.circular(10),
                topRight: pw.Radius.circular(10),
              ),
            ),
            child: pw.Text(
              '${Branding.schoolShortName} - $copyType',
              style: pw.TextStyle(
                color: PdfColors.white,
                fontSize: 13,
                fontWeight: pw.FontWeight.bold,
                letterSpacing: 1.4,
              ),
              textAlign: pw.TextAlign.center,
            ),
          ),
          pw.Expanded(
            child: pw.Padding(
              padding: const pw.EdgeInsets.all(14),
              child: pw.Column(
                crossAxisAlignment: pw.CrossAxisAlignment.stretch,
                children: [
                  pw.Row(
                    crossAxisAlignment: pw.CrossAxisAlignment.start,
                    children: [
                      pw.Container(
                        width: 68,
                        height: 84,
                        decoration: pw.BoxDecoration(
                          color: PdfColors.grey200,
                          borderRadius: pw.BorderRadius.circular(6),
                          border: pw.Border.all(color: PdfColors.grey400),
                        ),
                        child: photoProvider != null
                            ? pw.ClipRRect(
                                horizontalRadius: 5,
                                verticalRadius: 5,
                                child: pw.Image(photoProvider, fit: pw.BoxFit.cover),
                              )
                            : pw.Center(
                                child: pw.Text(
                                  'PHOTO',
                                  style: const pw.TextStyle(color: PdfColors.grey600, fontSize: 9),
                                ),
                              ),
                      ),
                      pw.SizedBox(width: 14),
                      pw.Expanded(
                        child: pw.Column(
                          crossAxisAlignment: pw.CrossAxisAlignment.start,
                          children: [
                            pw.FittedBox(
                              fit: pw.BoxFit.scaleDown,
                              alignment: pw.Alignment.centerLeft,
                              child: pw.Text(
                                name.toUpperCase(),
                                style: pw.TextStyle(
                                  fontSize: 15,
                                  fontWeight: pw.FontWeight.bold,
                                  color: PdfColors.indigo900,
                                ),
                              ),
                            ),
                            pw.SizedBox(height: 4),
                            pw.Text(
                              '${isStudent ? 'STUDENT' : 'STAFF'} | Phone: $maskedPhone',
                              style: pw.TextStyle(
                                fontSize: 10,
                                color: PdfColors.grey700,
                                fontWeight: pw.FontWeight.bold,
                              ),
                            ),
                            pw.SizedBox(height: 10),
                            pw.Container(
                              padding: const pw.EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                              decoration: pw.BoxDecoration(
                                color: PdfColors.indigo50,
                                border: pw.Border.all(color: PdfColors.indigo200),
                                borderRadius: pw.BorderRadius.circular(6),
                              ),
                              child: pw.Text(
                                'PASS NO: $slipNumber',
                                style: pw.TextStyle(
                                  fontWeight: pw.FontWeight.bold,
                                  fontSize: 11,
                                  color: PdfColors.indigo800,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  pw.SizedBox(height: 14),
                  pw.Container(
                    padding: const pw.EdgeInsets.all(10),
                    decoration: pw.BoxDecoration(
                      color: PdfColors.grey100,
                      borderRadius: pw.BorderRadius.circular(8),
                      border: pw.Border.all(color: PdfColors.grey300),
                    ),
                    child: pw.Column(
                      crossAxisAlignment: pw.CrossAxisAlignment.stretch,
                      children: [
                        if (isStudent) ...[
                          _buildPdfDetailRow('Class / Sec', classSec),
                          pw.SizedBox(height: 5),
                          pw.Divider(color: PdfColors.grey300, height: 1),
                          pw.SizedBox(height: 5),
                          _buildPdfDetailRow('Father Name', fatherName),
                        ] else ...[
                          _buildPdfDetailRow('Designation', designation),
                        ],
                        pw.SizedBox(height: 5),
                        pw.Divider(color: PdfColors.grey300, height: 1),
                        pw.SizedBox(height: 5),
                        _buildPdfDetailRow('Destination', destination),
                        pw.SizedBox(height: 5),
                        pw.Divider(color: PdfColors.grey300, height: 1),
                        pw.SizedBox(height: 5),
                        _buildPdfDetailRow('Reason', reason),
                      ],
                    ),
                  ),
                  pw.Spacer(),
                  pw.Center(
                    child: pw.Container(
                      padding: const pw.EdgeInsets.all(6),
                      decoration: pw.BoxDecoration(
                        color: PdfColors.white,
                        border: pw.Border.all(color: PdfColors.grey300),
                        borderRadius: pw.BorderRadius.circular(8),
                      ),
                      child: pw.BarcodeWidget(
                        data: slipNumber,
                        barcode: pw.Barcode.qrCode(),
                        width: 75,
                        height: 75,
                      ),
                    ),
                  ),
                  pw.SizedBox(height: 12),
                  pw.Row(
                    mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                    children: [
                      pw.Column(
                        crossAxisAlignment: pw.CrossAxisAlignment.center,
                        children: [
                          pw.Container(width: 95, height: 1, color: PdfColors.grey700),
                          pw.SizedBox(height: 4),
                          pw.Text(
                            'Authorized Signature',
                            style: pw.TextStyle(
                              fontSize: 8.5,
                              fontWeight: pw.FontWeight.bold,
                              color: PdfColors.grey800,
                            ),
                          ),
                        ],
                      ),
                      pw.Column(
                        crossAxisAlignment: pw.CrossAxisAlignment.center,
                        children: [
                          pw.Container(width: 95, height: 1, color: PdfColors.grey700),
                          pw.SizedBox(height: 4),
                          pw.Text(
                            'Security Stamp',
                            style: pw.TextStyle(
                              fontSize: 8.5,
                              fontWeight: pw.FontWeight.bold,
                              color: PdfColors.grey800,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  pw.SizedBox(height: 8),
                  pw.Center(
                    child: pw.Text(
                      'Scan QR or verify Pass No ($slipNumber) at the main gate.',
                      style: pw.TextStyle(
                        fontSize: 8,
                        color: PdfColors.grey600,
                        fontStyle: pw.FontStyle.italic,
                      ),
                    ),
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

pw.Widget _buildPdfDetailRow(String label, String value) {
  return pw.Row(
    crossAxisAlignment: pw.CrossAxisAlignment.start,
    children: [
      pw.SizedBox(
        width: 78,
        child: pw.Text(label, style: const pw.TextStyle(color: PdfColors.grey700, fontSize: 9.5)),
      ),
      pw.Text(':', style: const pw.TextStyle(color: PdfColors.grey500, fontSize: 9.5)),
      pw.SizedBox(width: 8),
      pw.Expanded(
        child: pw.Text(
          value.toUpperCase(),
          style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 9.5, color: PdfColors.indigo900),
        ),
      ),
    ],
  );
}
