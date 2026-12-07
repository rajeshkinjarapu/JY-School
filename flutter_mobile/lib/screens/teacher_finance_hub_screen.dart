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
  List<dynamic> _salaries = [];

  @override
  void initState() {
    super.initState();
    _loadSalarySnapshot();
  }

  Future<void> _loadSalarySnapshot() async {
    setState(() => _isLoading = true);
    final res = await ApiService.getSalary();
    if (!mounted) return;
    setState(() {
      _salaries = res['success'] == true && res['data'] is List ? res['data'] : [];
      _isLoading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final latest = _salaries.isNotEmpty ? _salaries.first : null;
    final latestAmt = latest != null ? (double.tryParse(latest['amount']?.toString() ?? '0') ?? 0) : 0;
    final latestMonth = latest != null ? (latest['month'] ?? 'Recent').toString() : 'N/A';
    final latestStatus = latest != null ? (latest['status'] ?? 'PENDING').toString() : 'NO RECORD';

    return Scaffold(
      backgroundColor: const Color(0xFFF4F7FE),
      drawer: const AppDrawer(currentRoute: 'finance'),
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        elevation: 0,
        iconTheme: const IconThemeData(color: Color(0xFF1E293B)),
        title: Text(
          'Teacher Finance & Payroll',
          style: GoogleFonts.outfit(
            color: const Color(0xFF0F172A),
            fontSize: 18,
            fontWeight: FontWeight.w800,
          ),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded, color: Color(0xFF4F46E5)),
            onPressed: _loadSalarySnapshot,
          ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(height: 1, color: const Color(0xFFE2E8F0)),
        ),
      ),
      body: RefreshIndicator(
        onRefresh: _loadSalarySnapshot,
        color: const Color(0xFF4F46E5),
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: EdgeInsets.fromLTRB(16, 16, 16, 20 + MediaQuery.of(context).padding.bottom),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Light-Theme Salary Overview Card
              Container(
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFFEEF2FF), Color(0xFFF0FDF4)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: const Color(0xFFC7D2FE)),
                ),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: const Color(0xFFE0E7FF)),
                      ),
                      child: const Icon(Icons.account_balance_wallet_rounded, color: Color(0xFF4F46E5), size: 28),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'LATEST SALARY SNAPSHOT',
                            style: GoogleFonts.poppins(
                              color: const Color(0xFF4338CA),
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
                                  child: CircularProgressIndicator(strokeWidth: 2),
                                )
                              : Text(
                                  latest != null ? '₹${latestAmt.toStringAsFixed(0)} ($latestMonth)' : 'No Payroll Record',
                                  style: GoogleFonts.outfit(
                                    color: const Color(0xFF0F172A),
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
                          color: latestStatus == 'PAID' ? const Color(0xFFDCFCE7) : const Color(0xFFFEF3C7),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          latestStatus,
                          style: GoogleFonts.poppins(
                            color: latestStatus == 'PAID' ? const Color(0xFF15803D) : const Color(0xFFB45309),
                            fontSize: 11,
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
              const SizedBox(height: 18),

              // Recent Salary History
              Text(
                'Recent Salary History',
                style: GoogleFonts.outfit(
                  color: const Color(0xFF0F172A),
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 10),
              if (_isLoading)
                const Center(
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: CircularProgressIndicator(color: Color(0xFF4F46E5)),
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
                  final st = (item['status'] ?? 'PENDING').toString();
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
                          child: const Icon(Icons.currency_rupee_rounded, color: Color(0xFF4F46E5), size: 22),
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
