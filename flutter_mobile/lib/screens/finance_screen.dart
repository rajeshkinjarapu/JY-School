import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../services/api_service.dart';
import '../widgets/app_drawer.dart';
import 'student_fee_search_screen.dart';
import 'fee_structure_management_screen.dart';
import 'finance_reports_screen.dart';
import 'fee_installment_report_screen.dart';
import 'fee_receipts_screen.dart';
import 'add_student_fee_screen.dart';
import 'transactions_screen.dart';
import 'student_fee_details_screen.dart';
import 'admin_pending_fees_screen.dart';
import 'admin_payment_settings_screen.dart';
import 'daily_collection_teacher_screen.dart';

class FinanceScreen extends StatefulWidget {
  const FinanceScreen({super.key});

  @override
  State<FinanceScreen> createState() => _FinanceScreenState();
}

class _FinanceScreenState extends State<FinanceScreen> {
  static const Color _navy = Color(0xFF00114F);
  static const Color _navyDark = Color(0xFF000A30);
  static const Color _bg = Color(0xFFF4F7FC);
  static const Color _border = Color(0xFFE2E8F0);
  static const Color _textPrimary = Color(0xFF0F172A);
  static const Color _textMuted = Color(0xFF64748B);
  static const Color _emerald = Color(0xFF10B981);
  static const Color _rose = Color(0xFFF43F5E);
  static const Color _sky = Color(0xFF38BDF8);

  bool _isLoading = true;
  String? _errorMessage;

  List<dynamic> _payments = [];
  List<dynamic> _structures = [];

  double _totalCollected = 0.0;
  double _todayCollected = 0.0;
  double _pendingDues = 0.0;
  double _totalExpected = 0.0;

  String _formatInr(double value) =>
      NumberFormat.currency(locale: 'en_IN', symbol: '₹', decimalDigits: 0).format(value);

  @override
  void initState() {
    super.initState();
    _fetchData();
  }

  Future<void> _fetchData() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final results = await Future.wait([
        ApiService.getFeePayments(),
        ApiService.getFeeStructures(),
        ApiService.getUserInfo().then((u) => (u?['role'] ?? '').toString().toUpperCase() == 'ACCOUNTANT'
            ? ApiService.getAccountantDashboardStats()
            : ApiService.getAdminDashboardStats()),
      ]);

      final paymentsRes = results[0];
      final structuresRes = results[1];
      final adminStatsRes = results[2];

      if (paymentsRes['success'] && structuresRes['success']) {
        if (!mounted) return;
        setState(() {
          _payments = paymentsRes['data'] ?? [];
          _structures = structuresRes['data'] ?? [];
          _calculateKPIs(adminStatsRes['success'] ? adminStatsRes['data'] : null);
          _isLoading = false;
        });
      } else {
        if (!mounted) return;
        setState(() {
          _errorMessage = paymentsRes['message'] ?? structuresRes['message'] ?? 'Failed to load finance data';
          _isLoading = false;
        });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _errorMessage = 'An unexpected error occurred: $e';
        _isLoading = false;
      });
    }
  }

  void _calculateKPIs(Map<String, dynamic>? adminStats) {
    _totalCollected = 0.0;
    _todayCollected = 0.0;
    _pendingDues = 0.0;
    _totalExpected = 0.0;

    final now = DateTime.now();
    final todayStr = '${now.year.toString().padLeft(4, '0')}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';

    for (final payment in _payments) {
      final amount = double.tryParse(payment['amountPaid']?.toString() ?? '0.0') ?? 0.0;
      _totalCollected += amount;

      final rawPayDate = payment['paymentDate']?.toString() ?? payment['createdAt']?.toString() ?? '';
      DateTime? parsedDate = rawPayDate.isNotEmpty ? DateTime.tryParse(rawPayDate)?.toLocal() : null;
      if (parsedDate == null || parsedDate.year < 2000) {
        final createdStr = payment['createdAt']?.toString() ?? '';
        parsedDate = createdStr.isNotEmpty ? DateTime.tryParse(createdStr)?.toLocal() : null;
      }
      if (parsedDate != null) {
        final dStr = '${parsedDate.year.toString().padLeft(4, '0')}-${parsedDate.month.toString().padLeft(2, '0')}-${parsedDate.day.toString().padLeft(2, '0')}';
        if (dStr == todayStr) {
          _todayCollected += amount;
        }
      }
    }

    for (final struct in _structures) {
      _totalExpected += double.tryParse(struct['amount']?.toString() ?? '0.0') ?? 0.0;
    }

    if (adminStats != null && adminStats['totalRevenue'] != null) {
      _totalCollected = (adminStats['totalRevenue'] ?? 0).toDouble();
    }

    _pendingDues = _totalExpected - _totalCollected;
    if (_pendingDues < 0) _pendingDues = 0.0;
  }

  double get _collectionRate {
    if (_totalExpected <= 0) return 0.0;
    return (_totalCollected / _totalExpected).clamp(0.0, 1.0);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _bg,
      drawer: const AppDrawer(currentRoute: 'fees'),
      appBar: AppBar(
        toolbarHeight: 62,
        title: Text(
          'Finance & Fees',
          style: GoogleFonts.outfit(fontWeight: FontWeight.bold, color: Colors.white, fontSize: 19),
        ),
        backgroundColor: Colors.transparent,
        flexibleSpace: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [_navy, _navyDark],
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
            icon: const Icon(Icons.refresh_rounded),
            tooltip: 'Refresh',
            onPressed: _fetchData,
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: _navy))
          : _errorMessage != null
              ? _buildErrorView()
              : RefreshIndicator(
                  onRefresh: _fetchData,
                  color: _navy,
                  child: SingleChildScrollView(
                    physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
                    padding: EdgeInsets.fromLTRB(16, 16, 16, 28 + MediaQuery.of(context).padding.bottom),
                    child: _buildDashboardContent(),
                  ),
                ),
    );
  }

  Widget _buildDashboardContent() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _buildPremiumHeroCard(),
        const SizedBox(height: 14),
        _buildQuickActionsRow(),
        const SizedBox(height: 22),
        Row(
          children: [
            Text(
              'Finance Services',
              style: GoogleFonts.outfit(fontSize: 18, fontWeight: FontWeight.w800, color: _textPrimary),
            ),
            const Spacer(),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: const Color(0xFFEEF2FF),
                borderRadius: BorderRadius.circular(99),
              ),
              child: Text(
                '11 Modules',
                style: GoogleFonts.poppins(fontSize: 10.5, fontWeight: FontWeight.w600, color: _navy),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        _buildModulesGrid(),
      ],
    );
  }

  Widget _buildPremiumHeroCard() {
    final pct = (_collectionRate * 100).round();
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [_navy, Color(0xFF1E3A8A), Color(0xFF0F2557)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: _navy.withOpacity(0.28),
            blurRadius: 20,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Top row: Label + Rate badge
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.14),
                  borderRadius: BorderRadius.circular(11),
                ),
                child: const Icon(Icons.account_balance_wallet_rounded, color: Colors.white, size: 18),
              ),
              const SizedBox(width: 10),
              Text(
                'TOTAL COLLECTED',
                style: GoogleFonts.poppins(
                  color: Colors.white70,
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  letterSpacing: 0.8,
                ),
              ),
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: _emerald.withOpacity(0.22),
                  borderRadius: BorderRadius.circular(99),
                  border: Border.all(color: _emerald.withOpacity(0.45)),
                ),
                child: Text(
                  '$pct% Collected',
                  style: GoogleFonts.poppins(
                    color: const Color(0xFF6EE7B7),
                    fontSize: 10.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          // Main Revenue Amount
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              _formatInr(_totalCollected),
              style: GoogleFonts.outfit(
                color: Colors.white,
                fontSize: 31,
                fontWeight: FontWeight.w800,
                letterSpacing: -0.4,
              ),
            ),
          ),
          const SizedBox(height: 12),
          // Progress Bar
          ClipRRect(
            borderRadius: BorderRadius.circular(99),
            child: LinearProgressIndicator(
              value: _collectionRate,
              minHeight: 7,
              backgroundColor: Colors.white.withOpacity(0.16),
              valueColor: const AlwaysStoppedAnimation<Color>(Color(0xFF34D399)),
            ),
          ),
          const SizedBox(height: 6),
          Text(
            'of ${_formatInr(_totalExpected)} total expected',
            style: GoogleFonts.poppins(color: Colors.white70, fontSize: 11),
          ),
          const SizedBox(height: 16),
          // Bottom 2-column sub-KPI strip
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.10),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.white.withOpacity(0.12)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: _heroSubMetric(
                    icon: Icons.warning_amber_rounded,
                    iconColor: const Color(0xFFFDA4AF),
                    label: 'Pending Dues',
                    value: _formatInr(_pendingDues),
                    valueColor: const Color(0xFFFFE4E6),
                  ),
                ),
                Container(width: 1, height: 34, color: Colors.white24),
                const SizedBox(width: 12),
                Expanded(
                  child: InkWell(
                    onTap: () => Navigator.push(
                      context,
                      MaterialPageRoute(builder: (ctx) => const DailyCollectionTeacherScreen()),
                    ),
                    borderRadius: BorderRadius.circular(10),
                    child: _heroSubMetric(
                      icon: Icons.today_rounded,
                      iconColor: _sky,
                      label: "Today's Collection",
                      value: _formatInr(_todayCollected),
                      valueColor: Colors.white,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _heroSubMetric({
    required IconData icon,
    required Color iconColor,
    required String label,
    required String value,
    required Color valueColor,
  }) {
    return Row(
      children: [
        Icon(icon, color: iconColor, size: 18),
        const SizedBox(width: 8),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.poppins(color: Colors.white70, fontSize: 10, fontWeight: FontWeight.w500),
              ),
              FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.centerLeft,
                child: Text(
                  value,
                  style: GoogleFonts.outfit(color: valueColor, fontSize: 15.5, fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildQuickActionsRow() {
    return Row(
      children: [
        Expanded(
          child: _quickActionBtn(
            label: 'Collect Fee',
            icon: Icons.add_card_rounded,
            bgColor: _emerald,
            fgColor: Colors.white,
            onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const StudentFeeSearchScreen())),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: _quickActionBtn(
            label: 'Receipts',
            icon: Icons.receipt_long_rounded,
            bgColor: Colors.white,
            fgColor: _navy,
            borderColor: _border,
            onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const FeeReceiptsScreen())),
          ),
        ),
      ],
    );
  }

  Widget _quickActionBtn({
    required String label,
    required IconData icon,
    required Color bgColor,
    required Color fgColor,
    Color? borderColor,
    required VoidCallback onTap,
  }) {
    return Material(
      color: bgColor,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 13),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: borderColor != null ? Border.all(color: borderColor) : null,
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.04),
                blurRadius: 8,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 19, color: fgColor),
              const SizedBox(width: 8),
              Text(
                label,
                style: GoogleFonts.outfit(fontSize: 14, fontWeight: FontWeight.w700, color: fgColor),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildErrorView() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32.0),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.all(18),
              decoration: const BoxDecoration(color: Color(0xFFFFE4E6), shape: BoxShape.circle),
              child: const Icon(Icons.error_outline_rounded, size: 46, color: _rose),
            ),
            const SizedBox(height: 16),
            Text(
              _errorMessage!,
              textAlign: TextAlign.center,
              style: GoogleFonts.poppins(color: _textMuted, fontSize: 14),
            ),
            const SizedBox(height: 20),
            ElevatedButton.icon(
              onPressed: _fetchData,
              icon: const Icon(Icons.refresh_rounded),
              label: Text('Retry', style: GoogleFonts.outfit(fontWeight: FontWeight.w700)),
              style: ElevatedButton.styleFrom(
                backgroundColor: _navy,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildModulesGrid() {
    final modules = [
      {'title': 'Pending', 'desc': 'Approvals', 'icon': Icons.pending_actions_rounded, 'color': const Color(0xFFEF4444), 'screen': const AdminPendingFeesScreen()},
      {'title': 'Collect Fee', 'desc': 'Search & Pay', 'icon': Icons.account_balance_wallet_rounded, 'color': const Color(0xFF10B981), 'screen': const StudentFeeSearchScreen()},
      {'title': 'Receipts', 'desc': 'Print Invoices', 'icon': Icons.receipt_long_rounded, 'color': const Color(0xFF0EA5E9), 'screen': const FeeReceiptsScreen()},
      {'title': 'Reports', 'desc': 'Class Analytics', 'icon': Icons.analytics_rounded, 'color': const Color(0xFF6366F1), 'screen': const FinanceReportsScreen()},
      {'title': "Today's Fee", 'desc': 'With Teacher', 'icon': Icons.fact_check_rounded, 'color': const Color(0xFF4F46E5), 'screen': const DailyCollectionTeacherScreen()},
      {'title': 'Installments', 'desc': 'Timeline View', 'icon': Icons.history_rounded, 'color': const Color(0xFF8B5CF6), 'screen': const FeeInstallmentReportScreen()},
      {'title': 'Fee Structure', 'desc': 'Manage Templates', 'icon': Icons.account_tree_rounded, 'color': const Color(0xFFF59E0B), 'screen': const FeeStructureManagementScreen()},
      {'title': 'Payment Setup', 'desc': 'Bank & QR Code', 'icon': Icons.qr_code_2_rounded, 'color': const Color(0xFF475569), 'screen': const AdminPaymentSettingsScreen()},
      {'title': 'Fee Category', 'desc': 'Add Custom Fee', 'icon': Icons.category_rounded, 'color': const Color(0xFFEC4899), 'screen': const AddStudentFeeScreen()},
      {'title': 'Transactions', 'desc': 'Payments List', 'icon': Icons.sync_alt_rounded, 'color': const Color(0xFF14B8A6), 'screen': const TransactionsScreen()},
      {'title': 'Fee Details', 'desc': 'Export & Share', 'icon': Icons.table_chart_rounded, 'color': const Color(0xFF3B82F6), 'screen': const StudentFeeDetailsScreen()},
    ];

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: modules.length,
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 3,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
        childAspectRatio: 0.90,
      ),
      itemBuilder: (context, index) {
        final mod = modules[index];
        return _buildGridModule(
          title: mod['title'] as String,
          desc: mod['desc'] as String,
          icon: mod['icon'] as IconData,
          color: mod['color'] as Color,
          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (ctx) => mod['screen'] as Widget)),
        );
      },
    );
  }

  Widget _buildGridModule({
    required String title,
    required String desc,
    required IconData icon,
    required Color color,
    required VoidCallback onTap,
  }) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        splashColor: color.withOpacity(0.10),
        highlightColor: color.withOpacity(0.05),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 10),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: color.withOpacity(0.16)),
            boxShadow: [
              BoxShadow(
                color: color.withOpacity(0.08),
                blurRadius: 12,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 46,
                height: 46,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [color.withOpacity(0.16), color.withOpacity(0.07)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: color.withOpacity(0.24)),
                ),
                child: Icon(icon, color: color, size: 23),
              ),
              const SizedBox(height: 9),
              Text(
                title,
                textAlign: TextAlign.center,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.outfit(fontWeight: FontWeight.w700, fontSize: 12, color: _textPrimary),
              ),
              const SizedBox(height: 2),
              Text(
                desc,
                textAlign: TextAlign.center,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.poppins(fontSize: 9, color: _textMuted, fontWeight: FontWeight.w500),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
