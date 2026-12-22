import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';

import '../services/api_service.dart';

class StudentGatePassScreen extends StatefulWidget {
  const StudentGatePassScreen({super.key});

  @override
  State<StudentGatePassScreen> createState() => _StudentGatePassScreenState();
}

class _StudentGatePassScreenState extends State<StudentGatePassScreen> {
  bool _isLoading = true;
  List<dynamic> _passes = [];

  @override
  void initState() {
    super.initState();
    _fetchMyPasses();
  }

  Future<void> _fetchMyPasses() async {
    setState(() => _isLoading = true);
    try {
      final res = await ApiService.get('/api/gatepass/my');
      List<dynamic> list = [];
      if (res is List) {
        list = res;
      } else if (res is Map && res['data'] is List) {
        list = res['data'] as List;
      } else if (res is Map && res['gatePasses'] is List) {
        list = res['gatePasses'] as List;
      } else {
        // Fallback to general endpoint if /my is not present
        final alt = await ApiService.get('/api/gatepass');
        if (alt is List) {
          list = alt;
        } else if (alt is Map && alt['data'] is List) {
          list = alt['data'] as List;
        } else if (alt is Map && alt['gatePasses'] is List) {
          list = alt['gatePasses'] as List;
        }
      }
      if (mounted) {
        setState(() {
          _passes = list;
          _isLoading = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _passes = [];
          _isLoading = false;
        });
      }
    }
  }

  Color _statusColor(String status) {
    switch (status.toUpperCase()) {
      case 'APPROVED':
      case 'ACTIVE':
      case 'EXITED':
        return const Color(0xFF059669);
      case 'RETURNED':
      case 'COMPLETED':
        return const Color(0xFF2563EB);
      case 'REJECTED':
      case 'CANCELLED':
        return const Color(0xFFDC2626);
      default:
        return const Color(0xFFD97706);
    }
  }

  String _formatDate(dynamic raw) {
    if (raw == null || raw.toString().trim().isEmpty) return '—';
    try {
      return DateFormat('dd MMM yyyy, hh:mm a').format(DateTime.parse(raw.toString()).toLocal());
    } catch (_) {
      return raw.toString();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FE),
      appBar: AppBar(
        toolbarHeight: 62,
        backgroundColor: Colors.transparent,
        surfaceTintColor: Colors.transparent,
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF00114F), Color(0xFF000A30)],
              begin: Alignment.centerLeft,
              end: Alignment.centerRight,
            ),
          ),
        ),
        elevation: 0,
        foregroundColor: Colors.white,
        iconTheme: const IconThemeData(color: Colors.white),
        title: Text(
          'My Gate Passes',
          style: GoogleFonts.outfit(
            fontWeight: FontWeight.bold,
            fontSize: 19,
            color: Colors.white,
          ),
        ),
        actions: [
          IconButton(
            onPressed: _fetchMyPasses,
            icon: const Icon(Icons.refresh_rounded, color: Colors.white),
            tooltip: 'Refresh',
          ),
        ],
      ),
      body: SafeArea(
        bottom: true,
        child: _isLoading
            ? const Center(child: CircularProgressIndicator(color: Color(0xFF00114F)))
            : _passes.isEmpty
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(28),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            padding: const EdgeInsets.all(20),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              shape: BoxShape.circle,
                              boxShadow: [
                                BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 16),
                              ],
                            ),
                            child: const Icon(Icons.qr_code_2_rounded, size: 54, color: Color(0xFF94A3B8)),
                          ),
                          const SizedBox(height: 16),
                          Text(
                            'No Gate Passes Found',
                            style: GoogleFonts.outfit(
                              fontSize: 18,
                              fontWeight: FontWeight.w700,
                              color: const Color(0xFF1E293B),
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'Your issued gate passes will appear here automatically.',
                            textAlign: TextAlign.center,
                            style: GoogleFonts.poppins(fontSize: 12.5, color: const Color(0xFF64748B)),
                          ),
                        ],
                      ),
                    ),
                  )
                : RefreshIndicator(
                    onRefresh: _fetchMyPasses,
                    color: const Color(0xFF00114F),
                    child: ListView.builder(
                      padding: EdgeInsets.fromLTRB(
                        16,
                        16,
                        16,
                        20 + MediaQuery.of(context).padding.bottom,
                      ),
                      itemCount: _passes.length,
                      itemBuilder: (ctx, idx) {
                        final p = Map<String, dynamic>.from(_passes[idx] as Map);
                        final passNo = (p['passNumber'] ?? p['passNo'] ?? 'GP-${idx + 1}').toString();
                        final status = (p['status'] ?? 'PENDING').toString().toUpperCase();
                        final reason = (p['reason'] ?? 'No reason provided').toString();
                        final createdAt = p['exitTime'] ?? p['createdAt'] ?? p['date'];
                        final sColor = _statusColor(status);

                        return Container(
                          margin: const EdgeInsets.only(bottom: 12),
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(18),
                            border: Border.all(color: const Color(0xFFE2E8F0)),
                            boxShadow: [
                              BoxShadow(
                                color: const Color(0xFF0F172A).withOpacity(0.04),
                                blurRadius: 10,
                                offset: const Offset(0, 4),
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
                                      color: sColor.withOpacity(0.12),
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                    child: Icon(Icons.qr_code_rounded, color: sColor, size: 22),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          passNo,
                                          style: GoogleFonts.outfit(
                                            fontSize: 15,
                                            fontWeight: FontWeight.w800,
                                            color: const Color(0xFF0F172A),
                                          ),
                                        ),
                                        Text(
                                          _formatDate(createdAt),
                                          style: GoogleFonts.poppins(
                                            fontSize: 11,
                                            color: const Color(0xFF64748B),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                    decoration: BoxDecoration(
                                      color: sColor.withOpacity(0.12),
                                      borderRadius: BorderRadius.circular(20),
                                    ),
                                    child: Text(
                                      status,
                                      style: GoogleFonts.poppins(
                                        fontSize: 10,
                                        fontWeight: FontWeight.w700,
                                        color: sColor,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 10),
                              const Divider(height: 1, color: Color(0xFFF1F5F9)),
                              const SizedBox(height: 8),
                              Text(
                                reason,
                                style: GoogleFonts.poppins(
                                  fontSize: 12.5,
                                  color: const Color(0xFF334155),
                                ),
                              ),
                            ],
                          ),
                        );
                      },
                    ),
                  ),
      ),
    );
  }
}
