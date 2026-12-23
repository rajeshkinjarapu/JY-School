import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_service.dart';
import '../widgets/app_drawer.dart';
import 'fee_reminder_search_screen.dart';
import 'salary_screen.dart';

class TeacherFinanceHubScreen extends StatefulWidget {
  const TeacherFinanceHubScreen({super.key});

  @override
  State<TeacherFinanceHubScreen> createState() => _TeacherFinanceHubScreenState();
}

class _TeacherFinanceHubScreenState extends State<TeacherFinanceHubScreen> {
  bool _isLoading = true;
  String? _errorMessage;
  List<dynamic> _salaries = [];

  @override
  void initState() {
    super.initState();
    _loadSalarySnapshot();
  }

  Future<void> _loadSalarySnapshot() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });
    try {
      final res = await ApiService.getSalary();
      if (!mounted) return;
      if (res['success'] == true) {
        setState(() {
          _salaries = res['data'] is List ? res['data'] : [];
          _isLoading = false;
        });
      } else {
        setState(() {
          _errorMessage = (res['message'] ?? 'Failed to load salary records.').toString();
          _isLoading = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _errorMessage = 'Network error while loading finance details.';
          _isLoading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final latest = _salaries.isNotEmpty ? _salaries.first : null;
    final latestAmt = latest != null ? (double.tryParse(latest['amount']?.toString() ?? '0') ?? 0) : 0;
    final latestMonth = latest != null ? (latest['month'] ?? 'Recent').toString() : 'N/A';
    final latestStatus = latest != null ? (latest['status'] ?? 'PENDING').toString().toUpperCase() : 'NO RECORD';
    final isPaid = latestStatus == 'PAID';

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FE),
      drawer: const AppDrawer(currentRoute: 'finance'),
      appBar: AppBar(
        toolbarHeight: 62,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Finance & Payroll',
              style: GoogleFonts.outfit(
                color: Colors.white,
                fontSize: 19,
                fontWeight: FontWeight.bold,
              ),
            ),
            Text(
              'Salary & Student Fee Reminders',
              style: GoogleFonts.poppins(
                color: Colors.white70,
                fontSize: 11,
                fontWeight: FontWeight.w400,
              ),
            ),
          ],
        ),
        backgroundColor: Colors.transparent,
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF00114F), Color(0xFF1E1B4B)],
              begin: Alignment.centerLeft,
              end: Alignment.centerRight,
            ),
          ),
        ),
        foregroundColor: Colors.white,
        iconTheme: const IconThemeData(color: Colors.white),
        elevation: 0,
        actions: [
          IconButton(
            tooltip: 'Refresh',
            icon: const Icon(Icons.refresh_rounded, color: Colors.white),
            onPressed: _loadSalarySnapshot,
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _loadSalarySnapshot,
        color: const Color(0xFF00114F),
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: EdgeInsets.fromLTRB(16, 16, 16, 24 + MediaQuery.of(context).padding.bottom),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Premium Navy Salary Snapshot Card
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFF00114F), Color(0xFF312E81)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(22),
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFF00114F).withOpacity(0.22),
                      blurRadius: 18,
                      offset: const Offset(0, 8),
                    ),
                  ],
                ),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(13),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.14),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: Colors.white24),
                      ),
                      child: const Icon(Icons.account_balance_wallet_rounded, color: Colors.white, size: 28),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'LATEST SALARY SNAPSHOT',
                            style: GoogleFonts.poppins(
                              color: Colors.white70,
                              fontSize: 10.5,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.7,
                            ),
                          ),
                          const SizedBox(height: 4),
                          _isLoading
                              ? const SizedBox(
                                  height: 22,
                                  width: 22,
                                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                                )
                              : Text(
                                  latest != null ? '₹${latestAmt.toStringAsFixed(0)} • $latestMonth' : 'No Payroll Record',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: GoogleFonts.outfit(
                                    color: Colors.white,
                                    fontSize: 20,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                        ],
                      ),
                    ),
                    if (!_isLoading && latest != null)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                        decoration: BoxDecoration(
                          color: isPaid ? const Color(0xFF10B981) : const Color(0xFFF59E0B),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          latestStatus,
                          style: GoogleFonts.poppins(
                            color: Colors.white,
                            fontSize: 10.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // Quick Action Cards Row
              Row(
                children: [
                  Expanded(
                    child: _buildActionTile(
                      title: 'Fee Reminder',
                      subtitle: 'Check class dues & notify parents',
                      icon: Icons.notifications_active_rounded,
                      accent: const Color(0xFFD97706),
                      bgTint: const Color(0xFFFFFBEB),
                      borderColor: const Color(0xFFFDE68A),
                      onTap: () => Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => const FeeReminderSearchScreen()),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _buildActionTile(
                      title: 'My Salary',
                      subtitle: 'View monthly salary & payment dates',
                      icon: Icons.payments_rounded,
                      accent: const Color(0xFF059669),
                      bgTint: const Color(0xFFECFDF5),
                      borderColor: const Color(0xFFA7F3D0),
                      onTap: () => Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => const SalaryScreen()),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),

              // Recent Salary History
              Text(
                'Recent Salary History',
                style: GoogleFonts.outfit(
                  color: const Color(0xFF0F172A),
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 10),
              if (_isLoading)
                const Center(
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: CircularProgressIndicator(color: Color(0xFF00114F)),
                  ),
                )
              else if (_errorMessage != null)
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF2F2),
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: const Color(0xFFFECACA)),
                  ),
                  child: Column(
                    children: [
                      const Icon(Icons.cloud_off_rounded, color: Color(0xFFEF4444), size: 32),
                      const SizedBox(height: 8),
                      Text(
                        _errorMessage!,
                        textAlign: TextAlign.center,
                        style: GoogleFonts.poppins(color: const Color(0xFF991B1B), fontSize: 12.5, fontWeight: FontWeight.w500),
                      ),
                      const SizedBox(height: 10),
                      TextButton.icon(
                        onPressed: _loadSalarySnapshot,
                        icon: const Icon(Icons.refresh_rounded, size: 17),
                        label: Text('Retry', style: GoogleFonts.poppins(fontWeight: FontWeight.w600)),
                      ),
                    ],
                  ),
                )
              else if (_salaries.isEmpty)
                Container(
                  padding: const EdgeInsets.all(24),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Center(
                    child: Text(
                      'No salary records available yet.',
                      style: GoogleFonts.poppins(color: const Color(0xFF64748B), fontSize: 13),
                    ),
                  ),
                )
              else
                ..._salaries.take(6).map((item) {
                  final amt = double.tryParse(item['amount']?.toString() ?? '0') ?? 0;
                  final st = (item['status'] ?? 'PENDING').toString().toUpperCase();
                  final month = (item['month'] ?? 'Month').toString();
                  final paidDate = item['paymentDate'] != null
                      ? item['paymentDate'].toString().split('T')[0]
                      : 'Pending processing';
                  return Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 44,
                          height: 44,
                          decoration: BoxDecoration(
                            color: const Color(0xFFEEF2FF),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Icon(Icons.currency_rupee_rounded, color: Color(0xFF00114F), size: 22),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                month,
                                style: GoogleFonts.outfit(
                                  color: const Color(0xFF0F172A),
                                  fontSize: 15,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              Text(
                                st == 'PAID' ? 'Paid on $paidDate' : 'Payment Pending',
                                style: GoogleFonts.poppins(color: const Color(0xFF64748B), fontSize: 11.5),
                              ),
                            ],
                          ),
                        ),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              '₹${amt.toStringAsFixed(0)}',
                              style: GoogleFonts.outfit(
                                color: const Color(0xFF0F172A),
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              st,
                              style: GoogleFonts.poppins(
                                color: st == 'PAID' ? const Color(0xFF15803D) : const Color(0xFFB45309),
                                fontSize: 10.5,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  );
                }),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildActionTile({
    required String title,
    required String subtitle,
    required IconData icon,
    required Color accent,
    required Color bgTint,
    required Color borderColor,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: bgTint,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: borderColor),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(9),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, color: accent, size: 22),
            ),
            const SizedBox(height: 10),
            Text(
              title,
              style: GoogleFonts.outfit(
                color: const Color(0xFF0F172A),
                fontSize: 15,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              subtitle,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.poppins(
                color: const Color(0xFF475569),
                fontSize: 11,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
